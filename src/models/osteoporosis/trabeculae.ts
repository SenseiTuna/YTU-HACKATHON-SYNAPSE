import { BufferAttribute, BufferGeometry, CatmullRomCurve3, MeshBasicMaterial, Vector3 } from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';

// Local millimetre-free coordinates. The cut exposes the positive-z portion of the body.
const columns = 7, levels = 7, layers = 4;
const focusColumn = 3, focusLayer = layers - 1;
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
export function trabecularGeometry(diseased: boolean, gridSize = 68, vertebralDetail = false, lining?: (z:number,diseased:boolean)=>(x:number)=>number[]) {
  // The marrow viewer uses the compact field. Only the vertebral comparison
  // needs the deep posterior laminae and the endplate attachment zone.
  const size = vertebralDetail ? new Vector3(1.63,1.50,1.43) : boxSize;
  const centre = vertebralDetail ? new Vector3(-.68,0,-.257) : boxCenter;
  const sites=vertebralDetail?junctions.map((p,n)=>{
    const q=p.clone();
    q.z=.23+(p.z-.23)*1.35;
    // Terminal longitudinal struts seat inside the endplate.
    q.y*=1.07;
    q.x+=.029*Math.cos(5*p.y+n%columns);
    return q;
  }):junctions;
  const material = new MeshBasicMaterial();
  const iso = new MarchingCubes(gridSize, material, false, false, vertebralDetail?182000:85000);
  iso.isolation = .65;
  const spacing = size.clone().divideScalar(gridSize);
  const low = centre.clone().addScaledVector(size, -.5);
  const points = new Vector3();
  function connect(a: number, b: number, longitudinal: boolean, trace: boolean, broken: boolean) {
    const key = a * 3 + b;
    if (diseased && (broken || (!trace && offset(key + 8) < (longitudinal ? .28 : .68)))) return;
    const start = sites[a], end = sites[b];
    const small = vertebralDetail && !longitudinal;
    const radius = (small ? .77 : 1)*(.038 + .018 * offset(key + 55)) * (diseased ? (vertebralDetail?.62:.53) : 1);
    // Occasional depth-extended members create short trabecular plates.
    const depthScale = vertebralDetail ? (longitudinal ? (diseased?1.14:1.58+1.57*offset(key+2)) : 1) : !diseased && longitudinal && offset(key + 2) > .42 ? 2.35 : 1.15;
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
          // A bowed trabecula changes orientation continuously between nodes.
          const arc=vertebralDetail?4*t*(1-t)*(.36*Math.sin(key*9.26)):0;
          const distanceSquared = (px-dx*t-(longitudinal?arc:0))**2
            + (py-dy*t-(longitudinal?0:arc))**2 + (pz-dz*t)**2;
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
  if(vertebralDetail){
    // Oblique braces and thin sagittal plates span neighbouring depth planes.
    // Perforation predominantly removes cross-links, sparing axial load paths.
    for(let k=0;k<layers-1;k++)for(let j=0;j<levels-1;j++)for(let i=0;i<columns;i++){
      const n=index(i,j,k);
      if(offset(279+n)>.44)connect(n,index(i,j+1,k+1),false,false,false);
      if(!diseased && offset(n+945)>.63){
        const a=sites[n],b=sites[n+columns];
        const c=sites[index(i,j,k+1)],d=sites[index(i,j+1,k+1)];
        for(const blend of [.33,.67]){
          const h=sites.length;
          sites.push(a.clone().lerp(c,blend),b.clone().lerp(d,blend));
          connect(h,h+1,true,false,false);
        }
      }
    }
  }
  // Trim the marrow space against the inside of the cortical envelope.
  // This clips the actual field, so cut struts have closed, continuous ends.
  for (let z=0; z<gridSize; z++) {
    const worldZ = low.z + spacing.z*z;
    const at=lining?.(worldZ,diseased);
    const spans=at?Array.from({length:gridSize},(_,x)=>at(low.x+spacing.x*x)):null;
    const innerWidth = (vertebralDetail?.722:.695) * Math.sqrt(Math.max(.02,1-Math.abs(worldZ/1.05)**2.4));
    for (let y=0; y<gridSize; y++) {
      const worldY = low.y + spacing.y*y;
      for (let x=0; x<gridSize; x++) {
        const cell=x+gridSize*(y+gridSize*z);
        if (!iso.field[cell]) continue;
        const u=Math.abs((low.x+spacing.x*x+.68)/innerWidth);
        const v=Math.abs(worldY/.568);
        const edge=spans?Math.min(worldY-spans[x][0],spans[x][1]-worldY):.58*(1-(u**3.7+v**3.7)**(1/3.7));
        const depth=vertebralDetail?Math.min(.32-worldZ,worldZ+.887):Math.min(.295-worldZ,worldZ+.55);
        iso.field[cell]=Math.min(iso.field[cell], Math.max(0,.65+Math.min(edge,depth)*35));
      }
    }
  }
  iso.update();
  const geometry = new BufferGeometry();
  for (const key of ['position','normal']) {
    const stream = iso.geometry.getAttribute(key).array;
    geometry.setAttribute(key, new BufferAttribute(new Float32Array(stream.slice(0, iso.count*3)), 3));
  }
  geometry.scale(size.x/2, size.y/2, size.z/2);
  geometry.translate(centre.x,centre.y,centre.z);
  // Baked shading gently separates deep members from the cut face, also in grayscale.
  const vertices = geometry.getAttribute('position');
  const rays=[[4,0,0],[-4,0,0],[0,4,0],[0,-4,0],[0,0,5],[3,3,4],[-3,3,4],[3,-3,4],[-3,-3,4]];
  const colors = new Float32Array(vertices.count*3);
  for (let n=0; n<vertices.count; n++) {
    points.fromBufferAttribute(vertices,n);
    const depth = Math.max(0, Math.min(1,(points.z+.59)/.91));
    let shade=.32+.68*depth;
    if(vertebralDetail){
      // Short, deterministic samples into the volume darken recesses, while
      // freshly cut bone is brighter at the shared sagittal plane.
      const x=Math.round((points.x-low.x)/spacing.x),y=Math.round((points.y-low.y)/spacing.y),z=Math.round((points.z-low.z)/spacing.z);
      let covered=0;
      for(const [dx,dy,dz] of rays){
        const k=(x+dx)+gridSize*(y+dy+gridSize*(z+dz));
        if(iso.field[k]>.57)covered++;
      }
      shade=(.24+.77*depth)*(1-.043*covered)+.16*Math.max(0,(points.z-.296)/.024);
    }
    colors.fill(shade,n*3,n*3+3);
  }
  geometry.setAttribute('color',new BufferAttribute(colors,3));
  iso.geometry.dispose();
  material.dispose();
  return geometry;
}

const tracePoints = Array.from({length:levels}, (_,i) => junctions[index(focusColumn, levels-1-i, focusLayer)]);
export const route = new CatmullRomCurve3(tracePoints, false, 'centripetal', .1);
