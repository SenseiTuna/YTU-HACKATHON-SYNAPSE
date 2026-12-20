import { useMemo } from 'react';
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';

// Local millimetre-free coordinates. The cut exposes the positive-z portion of the body.
const columns = 7, levels = 7, layers = 4;
const focusColumn = 3, focusLayer = layers - 1;
const gridSize = 68;
const boxCenter = new Vector3(-.68, 0, -.12);
const boxSize = new Vector3(1.63, 1.50, 1.13);
const offset = (seed: number) => {
  const v = Math.sin(seed * 39.73 + 12.411) * 43758.54;
  return v - Math.floor(v);
};
const index = (i: number, j: number, k: number) => (k * levels + j) * columns + i;
const junctions: Vector3[] = [];
for (let k = 0; k < layers; k++) {
  for (let j = 0; j < levels; j++) {
    for (let i = 0; i < columns; i++) {
      const n = index(i, j, k);
      const x = -1.29 + i * .203 + (offset(n + 1) - .5) * .14;
      const y = -.595 + j * .198 + (j === 0 || j === levels - 1 ? 0 : (offset(n + 31) - .5) * .115);
      const z = -.53 + k * .258 + (offset(n + 96) - .5) * .12;
      junctions.push(new Vector3(x, y, z));
    }
  }
}

// Each member contributes a tapered field. Blending at the shared junctions
// gives the lattice continuous bone surfaces rather than intersecting rods.
function tissue(diseased: boolean) {
  const material = new MeshBasicMaterial();
  const iso = new MarchingCubes(gridSize, material, false, false, 85000);
  iso.isolation = .65;
  const spacing = boxSize.clone().divideScalar(gridSize);
  const low = boxCenter.clone().addScaledVector(boxSize, -.5);
  const points = new Vector3();
  function connect(a: number, b: number, longitudinal: boolean, trace: boolean, broken: boolean) {
    const key = a * 3 + b;
    if (diseased && (broken || (!trace && offset(key + 8) < (longitudinal ? .28 : .68)))) return;
    const start = junctions[a], end = junctions[b];
    const radius = (.038 + .018 * offset(key + 55)) * (diseased ? .53 : 1);
    // Occasional depth-extended members create short trabecular plates.
    const depthScale = !diseased && longitudinal && offset(key + 2) > .42 ? 2.35 : 1.15;
    const radiusZ = radius * depthScale;
    const delta = end.clone().sub(start);
    const dx = delta.x / radius, dy = delta.y / radius, dz = delta.z / radiusZ;
    const lengthSquared = dx*dx + dy*dy + dz*dz;
    const bounds = ['x', 'y', 'z'].map(axisName => {
      const axis = axisName as 'x' | 'y' | 'z';
      const reach = 2 * (axis === 'z' ? radiusZ : radius);
      return [
        Math.max(1, Math.floor((Math.min(start[axis], end[axis]) - reach - low[axis]) / spacing[axis])),
        Math.min(gridSize - 2, Math.ceil((Math.max(start[axis], end[axis]) + reach - low[axis]) / spacing[axis])),
      ];
    });
    for (let z = bounds[2][0]; z <= bounds[2][1]; z++) {
      for (let y = bounds[1][0]; y <= bounds[1][1]; y++) {
        for (let x = bounds[0][0]; x <= bounds[0][1]; x++) {
          const px = (low.x + spacing.x*x - start.x) / radius;
          const py = (low.y + spacing.y*y - start.y) / radius;
          const pz = (low.z + spacing.z*z - start.z) / radiusZ;
          const t = Math.max(0, Math.min(1, (dx*px + dy*py + dz*pz) / lengthSquared));
          const distanceSquared = (px-dx*t)**2 + (py-dy*t)**2 + (pz-dz*t)**2;
          const taper = .91 + .15 * Math.cos(2*Math.PI*t);
          const contribution = Math.max(0, 1 - distanceSquared / (3.6*taper*taper));
          iso.field[x + gridSize*(y + gridSize*z)] += contribution * contribution;
        }
      }
    }
  }
  for (let k = 0; k < layers; k++) {
    for (let j = 0; j < levels; j++) {
      for (let i = 0; i < columns; i++) {
        const n = index(i, j, k);
        const trace = k === focusLayer && i === focusColumn;
        if (j+1 < levels) connect(n, index(i,j+1,k), true, trace, trace && j === 3);
        if (i+1 < columns && offset(n+371) > .30) {
          const rise = j+1 < levels && offset(n+604) > .52 ? 1 : 0;
          connect(n, index(i+1,j+rise,k), false, false, false);
        }
        if (k+1 < layers && offset(n+733) > .42) connect(n, index(i,j,k+1), false, false, false);
      }
    }
  }
  // Trim the marrow space against the inside of the cortical envelope.
  // This clips the actual field, so cut struts have closed, continuous ends.
  for (let z=0; z<gridSize; z++) {
    const worldZ = low.z + spacing.z*z;
    const innerWidth = .695 * Math.sqrt(Math.max(.02,1-Math.abs(worldZ/1.05)**2.4));
    for (let y=0; y<gridSize; y++) {
      const worldY = low.y + spacing.y*y;
      for (let x=0; x<gridSize; x++) {
        const cell=x+gridSize*(y+gridSize*z);
        if (!iso.field[cell]) continue;
        const u=Math.abs((low.x+spacing.x*x+.68)/innerWidth);
        const v=Math.abs(worldY/.568);
        const border=1-(u**3.7+v**3.7)**(1/3.7);
        const depth=Math.min(.295-worldZ,worldZ+.55);
        iso.field[cell]=Math.min(iso.field[cell], Math.max(0,.65+Math.min(border*.58,depth)*35));
      }
    }
  }
  iso.update();
  const geometry = new BufferGeometry();
  for (const key of ['position','normal']) {
    const stream = iso.geometry.getAttribute(key).array;
    geometry.setAttribute(key, new BufferAttribute(new Float32Array(stream.slice(0, iso.count*3)), 3));
  }
  geometry.scale(boxSize.x/2, boxSize.y/2, boxSize.z/2);
  geometry.translate(boxCenter.x,boxCenter.y,boxCenter.z);
  // Baked shading gently separates deep members from the cut face, also in grayscale.
  const vertices = geometry.getAttribute('position');
  const colors = new Float32Array(vertices.count*3);
  for (let n=0; n<vertices.count; n++) {
    points.fromBufferAttribute(vertices,n);
    const depth = Math.max(0, Math.min(1,(points.z+.59)/.91));
    colors.fill(.32 + .68*depth, n*3, n*3+3);
  }
  geometry.setAttribute('color',new BufferAttribute(colors,3));
  iso.geometry.dispose();
  material.dispose();
  return geometry;
}

const geometryCache = new Map<boolean,BufferGeometry>();
const tracePoints = Array.from({length:levels}, (_,i) => junctions[index(focusColumn, levels-1-i, focusLayer)]);
const route = new CatmullRomCurve3(tracePoints, false, 'centripetal', .1);

export function Cancellous({diseased,phase,monochrome,visibility}:{diseased:boolean;phase:number;monochrome:boolean;visibility:number}) {
  const geometry = useMemo(() => {
    if (!geometryCache.has(diseased)) geometryCache.set(diseased,tissue(diseased));
    return geometryCache.get(diseased)!;
  },[diseased]);
  const cursor = Math.min(1, Math.max(0,(phase-.31)/.21));
  const reached = Math.min(cursor,diseased ? .32 : 1);
  const cursorUniform = useMemo(()=>({value:new Vector3()}),[]);
  const strength = useMemo(()=>({value:0}),[]);
  route.getPoint(reached,cursorUniform.value);
  strength.value=phase>.31 && phase<.55 ? 1 : 0;
  const shader = useMemo<MeshStandardMaterial['onBeforeCompile']>(() => program => {
    program.uniforms.routeCursor=cursorUniform;
    program.uniforms.routeStrength=strength;
    program.vertexShader='varying vec3 localTissue;\n'+program.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localTissue = position;');
    program.fragmentShader='uniform vec3 routeCursor; uniform float routeStrength; varying vec3 localTissue;\n'+program.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n float glow = routeStrength * (1.0 - smoothstep(0.04,0.13,distance(localTissue,routeCursor))); diffuseColor.rgb = mix(diffuseColor.rgb,vec3(1.),glow*.9);');
  },[cursorUniform,strength]);
  if (visibility < .01) return null;
  return <group name="vertebral-body-trabecular-section">
    <mesh geometry={geometry}>
      <meshStandardMaterial onBeforeCompile={shader} vertexColors color={monochrome?'#e3e3e3':'#e6dbbb'} roughness={.86}
        transparent={visibility<.98} opacity={visibility}/>
    </mesh>
  </group>;
}
