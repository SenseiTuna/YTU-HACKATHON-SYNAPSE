import { DoubleSide, MeshStandardMaterial, Vector3, Vector4 } from 'three';
import type { BufferAttribute, Data3DTexture } from 'three';
import { makeGrain } from '../tissues.ts';
import type { Tissue } from './types.ts';

// Colour references are illustrative. The fine texture is surface relief only.
// Tissue-specific spacing in mm keeps the grain stable across camera distances.
type Finish = [
  pigment: number, roughness: number, spacing: number, variation: number,
  relief: number, elongation?: number,
];
const finish: Record<Tissue, Finish> = {
  bone:      [0xe5d2b2, .70, 1.10, .26, .14],
  cartilage: [0xbcd0cf, .39,  .83, .12, .05],
  artery:    [0xcc534b, .41,  .76, .18, .05],
  vein:      [0x5679a1, .42,  .85, .15, .04],
  nerve:     [0xf2ce7e, .54,  .34, .18, .06, .74],
  muscle:    [0xb35b51, .50,  .82, .42, .12, .93],
  organ:     [0xc97f72, .46, 1.74, .25, .06],
  lung:      [0xd3918b, .52, 2.04, .44, .13],
  brain:     [0xe3baa1, .52, 1.34, .15, .05],
  fat:       [0xe7bd76, .54, 1.97, .34, .16],
  tendon:    [0xe3dbc3, .43,  .45, .24, .08, .95],
  mucosa:    [0xdc8a81, .41,  .91, .31, .09],
  skin:      [0xd19a77, .61,  .65, .19, .08],
  eye:       [0xd4e1e0, .32,  .50, .08, .02],
  duct:      [0xb1ba78, .46,  .80, .16, .04],
  kidney:    [0xad5548, .41, 1.75, .31, .06],
  liver:     [0x91453d, .42, 1.37, .29, .06],
  heart:     [0xac5148, .43, 1.03, .34, .09, .64],
  gland:     [0xde9d74, .49, 2.08, .35, .14],
  blood:     [0xa4313e, .38,  .53, .13, .03],
  lesion:    [0xcd775f, .54, 1.55, .32, .11],
};

// One mipmapped noise volume per set of active materials. Release its GPU
// handle on the last dispose, including when switching between two diseases.
let grain: Data3DTexture | undefined;
let users = 0;

// The shape's principal direction only controls the anisotropy of the
// texture. It is not a measurement of the course of anatomical fibres.
function longAxis(attribute: BufferAttribute, axis: Vector3) {
  const step = Math.max(1, Math.ceil(attribute.count / 384));
  const centre = new Vector3();
  const p = new Vector3();
  for (let i=0; i<attribute.count; i+=step) centre.add(p.fromBufferAttribute(attribute, i));
  centre.divideScalar(Math.ceil(attribute.count / step));
  let xx=0, xy=0, xz=0, yy=0, yz=0, zz=0;
  for (let i=0; i<attribute.count; i+=step) {
    const {x,y,z} = p.fromBufferAttribute(attribute, i).sub(centre);
    xx+=x*x; xy+=x*y; xz+=x*z; yy+=y*y; yz+=y*z; zz+=z*z;
  }
  axis.set(1,.82,.63);
  for (let i=0; i<8; i++) {
    const {x,y,z} = axis;
    axis.set(xx*x+xy*y+xz*z, xy*x+yy*y+yz*z, xz*x+yz*y+zz*z).normalize();
  }
}

const detail = `
  // Sample the rest pose in metres. Projection, phase and camera distance
  // never change the grain attached to a surface point.
  vec3 p = vtRest * vtFinish.x;
  float broad = texture(vtGrain, p * .132).r - .5;
  vec3 q = p - vtAxis * dot(p, vtAxis) * vtFinish.w;
  q += vec3(.016,-.008,.012) * broad;
  float local = texture(vtGrain, q).r - .5;
  float pore = texture(vtGrain, q.zxy * 3.5).r - .5;
  float height = local + .44 * pore;
  float contrast = (broad + .92 * local + .48 * pore) * vtFinish.y;
  diffuseColor.rgb *= 1. + contrast * vec3(.76,1.,1.08);
  roughnessFactor = clamp(roughnessFactor + height * .075, .3, .85);
  // Interpolated contact shade comes from the original atlas, not the
  // diagnostic overlay. Keep folds legible without blackening recesses.
  float cavity = mix(.14, 1., vtShade * vtShade);
  diffuseColor.rgb *= cavity;
  // Cap the tilt on grazing silhouettes and in perspective. No displacement
  // of atlas vertices, landmarks or contours.
  vec2 tilt = vec2(dFdx(height), dFdy(height));
  normal = normalize(normal - vec3(tilt,0.) * vtFinish.z);
`;

export function surfaceMaterial(tissue: Tissue): MeshStandardMaterial {
  const [color, roughness, spacing, variation, relief, elongation=0] = finish[tissue];
  const material = new MeshStandardMaterial({
    color, roughness, metalness: 0, vertexColors: true, side: DoubleSide,
  });
  material.forceSinglePass = true;
  const volume = grain ??= makeGrain();
  users++;
  function release() {
    material.removeEventListener('dispose', release);
    if (--users === 0) {
      volume.dispose();
      grain = undefined;
    }
  }
  material.addEventListener('dispose', release);

  const axis = new Vector3();
  if (elongation) {
    let previous: BufferAttribute | undefined;
    material.onBeforeRender = (_renderer, _scene, _camera, geometry) => {
      const rest = geometry.getAttribute('restPosition') as BufferAttribute;
      if (rest && previous !== rest) {
        longAxis(rest, axis);
        previous = rest;
      }
    };
  }
  // Vary tissue properties via uniforms so all finishes share one program.
  material.customProgramCacheKey = () => 'vitruvian-tissue-v1';
  material.onBeforeCompile = shader => {
    shader.uniforms.vtGrain = {value: volume};
    shader.uniforms.vtAxis = {value: axis};
    shader.uniforms.vtFinish = {
      value: new Vector4(1000 / (spacing * volume.image.width), variation, relief, elongation),
    };
    shader.vertexShader = `
      attribute vec3 restPosition;
      attribute float shade;
      varying vec3 vtRest;
      varying float vtShade;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vtRest = restPosition;
      vtShade = shade;
    `);
    shader.fragmentShader = `
      uniform highp sampler3D vtGrain;
      uniform vec3 vtAxis;
      uniform vec4 vtFinish;
      varying vec3 vtRest;
      varying float vtShade;
    ` + shader.fragmentShader.replace('#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n' + detail);
  };
  return material;
}
