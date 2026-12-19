import * as T from 'three';
import type { unpack } from './geometry.ts';

type MeshData = ReturnType<typeof unpack>;

// Moderate triangulation artefacts in shading only. Never move a source landmark
// or blend through the opposite side of a valve leaflet.
export function soften({normals, shade, indices}: MeshData) {
  const sums = new Float32Array(shade.length * 5);
  for (let i = 0; i < indices.length; i++) {
    const a = indices[i], b = indices[i % 3 === 2 ? i - 2 : i + 1];
    const x = normals[3*b], y = normals[3*b+1], z = normals[3*b+2];
    const similarity = (normals[3*a]*x + normals[3*a+1]*y + normals[3*a+2]*z) / 16129;
    const weight = Math.max(0, similarity - .43);
    sums[5*a] += weight*x;
    sums[5*a+1] += weight*y;
    sums[5*a+2] += weight*z;
    sums[5*a+3] += weight*shade[b];
    sums[5*a+4] += weight;
  }
  for (let i = 0; i < shade.length; i++) {
    const j = 5*i, k = 3*i;
    const w = sums[j+4];
    if (w < .1) continue;
    const x = normals[k] + sums[j], y = normals[k+1] + sums[j+1], z = normals[k+2] + sums[j+2];
    const scale = 127 / Math.max(1, Math.sqrt(x*x+y*y+z*z));
    normals[k] = Math.round(x*scale);
    normals[k+1] = Math.round(y*scale);
    normals[k+2] = Math.round(z*scale);
    shade[i] = Math.round(.28*shade[i] + .72*sums[j+3]/w);
  }
}

// The principal axis supplies a continuous direction for illustrative muscle grain.
// This is a visual cue only, not a measurement of fascicle direction.
export function fibreAxes({positions,spans}: MeshData) {
  const axes = new Float32Array(positions.length);
  for (const {part,vertex} of spans) {
    const b = part.bounds;
    const cx = (b[0]+b[3])/2, cy = (b[1]+b[4])/2, cz = (b[2]+b[5])/2;
    let xx=0, xy=0, xz=0, yy=0, yz=0, zz=0;
    const end = 3*(vertex + part.vertexCount);
    for (let i=vertex*3; i<end; i+=3) {
      const x=positions[i]-cx, y=positions[i+1]-cy, z=positions[i+2]-cz;
      xx+=x*x; xy+=x*y; xz+=x*z; yy+=y*y; yz+=y*z; zz+=z*z;
    }
    const axis = new T.Vector3(1,.8,.6);
    for (let i=0; i<9; i++) {
      const {x,y,z} = axis;
      axis.set(xx*x+xy*y+xz*z,xy*x+yy*y+yz*z,xz*x+yz*y+zz*z).normalize();
    }
    // In these broad cuff muscles the long dimension can cross the fibres.
    if (part.id === 'FJ1504' || part.id === 'FJ1500') axis.set(1,-.42,0).normalize();
    for (let i=3*vertex; i<end; i+=3) axis.toArray(axes,i);
  }
  return new T.BufferAttribute(axes,3);
}

export function makeGrain() {
  const side = 64;
  const pixels = new Uint8Array(side ** 3);
  let seed = 1523;
  for (let i=0; i<pixels.length; i++) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    pixels[i] = seed >>> 24;
  }
  const tex = new T.Data3DTexture(pixels, side, side, side);
  tex.format = T.RedFormat;
  tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export const isMuscle = (layer: string) => layer === 'muscular' || layer === 'donor-muscle';

// Object-space detail stays attached when the specimen rotates. The cool edge light
// separates adjacent surfaces, with broader highlights for dry tissue.
export function surface(layer: string, grain: T.Data3DTexture, plane: T.Vector4) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    defines: {
      FIBRE: isMuscle(layer), BONE: layer==='skeletal'||layer==='borrowed',
      LUNG: layer==='respiratory', SKIN: layer==='integumentary',
      CARDIAC: layer==='cardiac', VESSEL: layer==='arterial'||layer==='venous',
      SENSORY: layer==='sensory',
      SOFT_ORGAN: ['urinary','digestive','reproductive','brain','lymphatic'].includes(layer),
    },
    uniforms: {
      grain: {value:grain}, clipAt: {value:plane}, emphasis: {value:0},
      gloss: {value: ['digestive','cardiac','urinary','lymphatic','brain'].includes(layer) ? .21 :
        ['arterial','venous','respiratory'].includes(layer) ? .13 : .064},
    },
    vertexShader: `
      attribute vec3 pigment;
      attribute float cavity, selected;
      uniform float emphasis;
      varying vec3 vNormal, vPigment, vPosition;
      varying float vShade, vSelected;
      #ifdef SENSORY
        attribute vec2 iris;
        varying vec2 vIris;
      #endif
      #ifdef FIBRE
        attribute vec3 axis;
        varying vec3 vAxis;
      #endif
      void main() {
        #ifdef SENSORY
          vIris=iris;
        #endif
        #ifdef FIBRE
          vAxis = axis;
        #endif
        vNormal = normalMatrix * normal;
        vPosition = position;
        vShade = cavity;
        vPigment = pigment;
        vSelected = selected;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        // In study mode reveal the selected structure without moving its silhouette.
        gl_Position.z -= .19 * emphasis * selected;
      }`,
    fragmentShader: `
      uniform highp sampler3D grain;
      uniform float gloss, emphasis;
      uniform vec4 clipAt;
      varying vec3 vNormal, vPigment, vPosition;
      varying float vShade, vSelected;
      #ifdef SENSORY
        varying vec2 vIris;
      #endif
      #ifdef FIBRE
        varying vec3 vAxis;
      #endif
      float noiseAt(vec3 p) { return texture(grain,p).r - .5; }
      void main() {
        if (dot(clipAt.xyz,vPosition)>clipAt.w) discard;
        vec3 n = normalize(vNormal);
        if (n.z < 0.) n = -n;
        vec3 p = vPosition;
        float macro = noiseAt(p*1.4);
        float pore = noiseAt(p*22.);
        float fine = noiseAt(p*10. + macro*.026);
        vec3 base = vPigment;
        float bump = .024;
        #ifdef FIBRE
          vec3 axis = normalize(vAxis);
          vec3 crossSection = p - axis*dot(p,axis);
          vec3 fibres = crossSection*12. + p*1.3 + .018*macro;
          float strands = noiseAt(fibres) + .48*noiseAt(fibres*2.7);
          base *= 1. + strands*.58 + macro*.3;
          base += vec3(.26,.135,.088)*smoothstep(.15,.48,strands);
          fine = strands;
          bump = .045;
        #elif defined(BONE)
          base *= 1. + .17*macro + .19*fine + .19*pore;
          base.gb *= .97 + .11*macro;
          bump = .052;
        #elif defined(LUNG)
          base *= 1. + macro*.24 + fine*.33 + pore*.26;
          bump = .046;
        #elif defined(CARDIAC)
          // Distinguish collagen-rich pale leaflets from darker muscle by pigment.
          // This fine tissue grain is illustrative, not a histology section.
          float pale = smoothstep(.15,.38,base.g);
          vec3 q = p*vec3(6.,16.,11.) + .019*macro;
          float tissue = noiseAt(q) + .46*noiseAt(q*2.2);
          base *= 1. + (macro*.36+tissue*.22+pore*.12)*(1.-pale*.36);
          base += vec3(.07,.021,.011)*max(.0,macro+tissue);
          fine=tissue;
          bump=.042;
        #elif defined(VESSEL)
          base *= 1. + macro*.18 + fine*.12;
          bump=.018;
        #elif defined(SENSORY)
          float radius=length(vIris);
          if(radius>.1) {
            // Object-space radial grain around this specimen's pupil.
            vec2 radial=vIris/radius;
            float streak=noiseAt(vec3(radial*2.2,radius*.09))+.58*noiseAt(vec3(radial*.83,radius*.16));
            base *= (1.+streak*.92)*(1.-smoothstep(.82,1.,radius)*.66);
            base += vec3(.16,.073,.018)*max(0.,.56-radius);
            fine=streak;
          }
        #elif defined(SOFT_ORGAN)
          float tissue = noiseAt(p*4.9+.014*macro);
          base *= 1. + macro*.31 + tissue*.16 + fine*.15 + pore*.08;
          bump=.031;
        #else
          base *= 1. + .26*macro + .16*fine + .10*pore;
          base += vec3(.06,.021,.008)*max(.0,macro+fine);
        #endif
        vec2 tilt = vec2(dFdx(fine),dFdy(fine));
        n = normalize(n+vec3(tilt*bump*3.,0.));
        vec3 key = normalize(vec3(-.56,.82,.67));
        vec3 fill = normalize(vec3(.77,.22,.48));
        vec3 view = vec3(0.,0.,1.);
        float wrap = max(0.,(dot(n,key)+.32)/1.32);
        float edge = pow(1.-max(0.,n.z),3.);
        float shine = pow(max(dot(n,normalize(key+view)),0.),36.);
        float stripe = pow(max(dot(n,normalize(fill+view)),0.),72.);
        float back = pow(max(0.,dot(n,normalize(vec3(.83,.56,-.48)))),3.);
        vec3 color = base * (vec3(.145,.095,.09) + vec3(1.06,.98,.89)*wrap
          + vec3(.20,.24,.29)*max(dot(n,fill),0.));
        color += gloss*(shine+.53*stripe)*(.94+fine*.55)
          + vec3(.17,.31,.43)*back + vec3(.074,.104,.14)*edge;
        #if defined(CARDIAC) || defined(SOFT_ORGAN) || defined(VESSEL)
          float fresnel = pow(1.-clamp(n.z,0.,1.),4.);
          vec3 reflected = reflect(-view,n);
          float windowLight = smoothstep(.82,.97,dot(reflected,normalize(vec3(-.9,.46,.6))));
          color += vec3(.12,.11,.1)*windowLight*(.55+fine*.32)
            + vec3(.18,.19,.21)*fresnel*(.42+.58*wrap);
          color.r += .028*wrap*(1.-wrap);
        #endif
        color *= vShade*vShade;
        #ifdef SKIN
          color = mix(color,vec3(.05,.27,.38)+edge*vec3(.24,.60,.78),.62);
        #endif
        if (emphasis > .5) {
          vec3 context = mix(color, vec3(.31,.41,.52)*dot(color,vec3(.25,.61,.14)),.58)*.54;
          color = mix(context,color*1.22 + vec3(.035,.24,.21)*(.15+edge),vSelected);
        } else {
          color = mix(color,vec3(.018,.88,.78)*(.22+.83*wrap)+shine*.14, vSelected*.95);
        }
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
}
