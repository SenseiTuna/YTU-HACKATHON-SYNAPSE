import { BufferGeometry, CatmullRomCurve3, ExtrudeGeometry, Float32BufferAttribute, Shape, TubeGeometry, Vector3 } from 'three';

export type Point = [number, number, number];
const tau = Math.PI * 2;
export const bottom = -2.12, step = .68, count = 6;
// The long central internode makes the full extent of focal myelin loss visible.
const nodeHeights = [bottom, -1.56, -1.01, -.48, .84, 1.40, bottom + count * step];
export const nodeY = (n: number) => nodeHeights[n];
export const axis = (y: number): Point => [
  .15 * y + .055 * Math.sin(1.8 * y), y, .048 * Math.cos(y * 1.8),
];
export function tube(points: Point[], radius: number, sides = 10) {
  const path = new CatmullRomCurve3(points.map(p => new Vector3(...p)));
  return new TubeGeometry(path, Math.max(16, points.length * 3), radius, sides, false);
}
function surface(rows: number, cols: number, point: (u: number, v: number) => Point) {
  const p: number[] = [], indices: number[] = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    p.push(...point(i / rows, j / cols));
    if (i < rows && j < cols) {
      const a = i * (cols + 1) + j, b = a + cols + 1;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}
export const core = tube(Array.from({length:48}, (_,i) => axis(bottom - .13 + (count * step + .26) * i / 47)), .088, 24);
function mantle(n:number, radius:number, damaged:boolean, layer:number) {
  const low=nodeY(n)+.046, length=nodeY(n+1)-nodeY(n)-.092;
  return surface(22,50,(u,v)=>{
    const a=v*tau, x=Math.cos(a),z=Math.sin(a);
    let height = low + u*length;
    if (damaged) {
      // A ragged cuff persists at the proximal lip; the distal span is bare.
      const reach=.13+.075*(1-z)+.088*Math.sin(3*a+.7)+.045*Math.sin(7*a);
      height=low+u*Math.max(.035,reach+(2-layer)*.05);
    }
    const [cx,cy,cz]=axis(height);
    const taper=.86+.14*Math.min(1,Math.sin(Math.PI*u)*5);
    const r=radius*taper*(1+.025*Math.cos(2*a+height*4));
    return [cx+r*x,cy+.024*z,cz+r*z];
  });
}
function sheath(n:number,damaged:boolean) {
  return [.122,.15,.174].map((r,i)=>mantle(n,r,damaged,i));
}
export const internodes=Array.from({length:count},(_,n)=>sheath(n,false));
export const lesionIndex=3;
export const frayed= sheath(lesionIndex,true);
export const membraneEdges=Array.from({length:count},(_,n)=>{
  const lines:BufferGeometry[]=[];
  for(const fraction of [.09,.905,.95]) {
    const pts:Point[]=Array.from({length:37},(_,j)=>{
      const a=j/36*tau, y=nodeY(n)+.046+fraction*(nodeY(n+1)-nodeY(n)-.092)+.006*Math.sin(a);
      const [cx,cy,cz]=axis(y),r=.174*(.86+.14*Math.min(1,Math.sin(Math.PI*fraction)*5))*(1+.025*Math.cos(2*a+y*4));
      return [cx+r*Math.cos(a),cy+.024*Math.sin(a),cz+r*Math.sin(a)];
    });
    lines.push(tube(pts,.005,5));
  }
  return lines;
});
const body=[-.93,.08,-.20] as Point;
export const soma=body;
export const processes=[
  tube([body,[-.79,.23,-.17],[-.76,.57,-.14],[-.42,.80,-.07],[axis(1.12)[0]-.14,1.12,-.02]],.026),
  tube([body,[-.81,-.12,-.18],[-.68,-.42,-.12],[-.43,-.54,-.05],[axis(-.73)[0]-.14,-.73,-.02]],.034),
  tube([body,[-1.10,.20,-.28],[-1.20,.42,-.40],[-1.29,.51,-.52]],.027),
  tube([body,[-1.05,-.04,-.28],[-1.20,-.23,-.43],[-1.26,-.29,-.54]],.031),
];

function axialSection(points:[number,number][],depth:number,bevel:number) {
  const shape=new Shape();
  shape.moveTo(...points[0]);points.slice(1).forEach(p=>shape.lineTo(...p));shape.closePath();
  return new ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:24});
}
const outline:[number,number][]=Array.from({length:160},(_,i)=>{
  const a=tau*i/160,x=Math.cos(a),y=Math.sin(a);
  const fissure=y<0?.25*Math.exp(-x*x/.004):-.05*Math.exp(-x*x/.003);
  return [1.16*x*(1-.065*y),.89*y+fissure];
});
export const cord=axialSection(outline,1.73,.045);
const half:[number,number][]=[[0,.08],[.23,.20],[.40,.42],[.55,.61],[.61,.63],[.57,.40],[.43,.19],[.37,.03],[.42,-.13],[.57,-.29],[.61,-.44],[.51,-.48],[.31,-.39],[.19,-.19],[0,-.09]];
const smoothButterfly=new CatmullRomCurve3([...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])].map(([x,y])=>new Vector3(x,y,0)),true);
export const grey=axialSection(smoothButterfly.getPoints(120).map(v=>[v.x,v.y]),.025,.009);
export const tractPoint:Point=[.78,.21,1.79];
export const bundleOffsets:Point[]=[[-.65,0,-.46],[.66,0,-.50],[-.42,0,-.97],[.08,0,-.73],[.37,0,-1.04],[-.89,0,-1.05],[.89,0,-1.1]];
