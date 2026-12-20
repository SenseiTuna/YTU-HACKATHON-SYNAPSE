import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, TubeGeometry, Vector3 } from 'three';

export type Point = [number, number, number];
const tau = 2 * Math.PI;
export const tract = (points: Point[]) => new CatmullRomCurve3(points.map(p => new Vector3(...p)));
export const tube = (points: Point[], radius: number) => new TubeGeometry(tract(points), Math.max(18, points.length * 3), radius, 10, false);
function surface(rows: number, cols: number, at: (r: number, v: number) => Point) {
  const vertices: number[] = [], faces: number[] = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    vertices.push(...at(i / rows, j / cols));
    if (i < rows && j < cols) {
      const a = i * (cols + 1) + j, b = a + cols + 1;
      faces.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}
// The medial sinus indents the bean silhouette. +x is the patient's left.
export function renal(r: number, angle: number, z: number): Point {
  const c = Math.cos(angle), s = Math.sin(angle);
  const hilum = Math.exp(-Math.pow(s / .37, 2)) * Math.max(0, -c);
  return [1.10 + r * (.54 * c + .25 * hilum - .095 * s),
    1.61 + r * (.79 * s + .045 * c), z];
}
const ring = (start: number, end: number, depth: number) =>
  surface(5, 96, (u, v) => renal(start + (end - start) * u, tau * v, depth));
export const cortex = ring(.64, 1, -.018);
export const medulla = ring(.12, .72, -.019);
export const kidneyShell = surface(26, 96, (u, v) => renal(Math.sin(Math.PI * u / 2), tau * v, -.018 - .35 * Math.cos(Math.PI * u / 2)));
export const kidneyRoof = surface(25, 80, (u, v) => renal(Math.sin(Math.PI * u / 2), tau * v, -.018 + .35 * Math.cos(Math.PI * u / 2)));
const pelvisCenter:Point=[.87,1.59,.047];
const papillaryAxes = [-1.95,-1.33,-.74,-.18,.43,1.03,1.61,2.18];
export const pyramids = papillaryAxes.map(a =>
  surface(18,12,(u,v) => renal(.29+.48*u,a+(v-.5)*(.06+.47*u),-.013+.013*Math.sin(Math.PI*v))));
export const calyces = papillaryAxes.map(a => {
  const tip=renal(.30,a,.007);
  return tube([pelvisCenter,[(pelvisCenter[0]+tip[0])/2,(pelvisCenter[1]+tip[1])/2,.05],tip],.027);
});
export const leftUreter = tract([[.82,1.59,.045],[.75,1.40,.045],[.80,1.08,.045],[.81,.63,.03],
  [.76,.06,.045],[.71,-.4,.05],[.65,-.94,-.08],[.56,-1.22,-.23],[.47,-1.42,-.248],[.36,-1.54,-.211]]);
export const urethra = tract([[0,-2.52,.015],[.012,-2.31,.025],[.015,-2.09,.01],[0,-1.94,-.008]]);
export function gutter(path:CatmullRomCurve3, radius:number, from:number, to:number) {
  return surface(60,18,(u,v)=>{
    const center=path.getPointAt(u), axis=path.getTangentAt(u);
    const lateral=new Vector3(-axis.y,axis.x,0).normalize();
    const angle=from+(to-from)*v;
    return center.addScaledVector(lateral,Math.cos(angle)*radius).add(new Vector3(0,0,radius*Math.sin(angle))).toArray();
  });
}
export const ureterWall=gutter(leftUreter,.075,Math.PI,2*Math.PI);
export const ureterLips=[0,Math.PI].map(a=>tube(Array.from({length:30},(_,i)=>{
  const p=leftUreter.getPointAt(i/29), t=leftUreter.getTangentAt(i/29);
  return p.addScaledVector(new Vector3(-t.y,t.x,0).normalize(),Math.cos(a)*.075).toArray();
}),.009));
export const urethralWall=gutter(urethra,.091,Math.PI,Math.PI*2);
export function bladder(r:number,a:number,inner:boolean):Point {
  const s=Math.sin(a), c=Math.cos(a);
  const ry=s>0?.57:.55, taper=1+.31*s;
  const radius=inner?.89:1;
  return [.68*r*c*taper*radius,-1.44+ry*r*s*radius,inner?-.275*Math.sqrt(Math.max(0,1-r*r)):-.035];
}
export const vesicalBowl=surface(34,92,(r,v)=>bladder(r,tau*v,true));
export const vesicalRim=surface(4,92,(u,v)=>{
  const outer=bladder(1,tau*v,false), inn=bladder(1,tau*v,true);
  return new Vector3(...inn).lerp(new Vector3(...outer),u).toArray();
});
export const vesicalBack=surface(24,92,(u,v)=>{
  const p=bladder(Math.sin(Math.PI*u/2),tau*v,false);p[2]-=.32*Math.cos(Math.PI*u/2);return p;
});
export const vesicalRoof=surface(22,70,(u,v)=>{
  const p=bladder(Math.sin(Math.PI*u/2),tau*v,false);p[2]+=.34*Math.cos(Math.PI*u/2);return p;
});
// Keep the mucosa between the two ostia and the bladder neck smooth.
export const folds=Array.from({length:19},(_,i)=>i*tau/19)
  .filter(a=>Math.sin(a)>-.20).map((a,i)=>tube(Array.from({length:14},(_,j)=>{
    const u=j/13;
    const p=bladder(.48+.46*u,a+.10*Math.sin(4*u+i),true);p[2]+=.01;return p;
  }),.009));
// Swollen mucosal folds follow the posterior wall; the changes never float in the lumen.
export const inflamedFolds=Array.from({length:12},(_,i)=>{
  const a=.15+2.84*i/11;
  return tube(Array.from({length:18},(_,j)=>{
    const u=j/17;
    const p=bladder(.32+.62*u,a+.12*Math.sin(4*u+i),true);p[2]+=.027;return p;
  }),.023);
});
export const renalSpeckles=Array.from({length:19},(_,i)=>{
  const r=.38+.51*((i*.61803+.19)%1);
  return renal(r,.49+.66*r*Math.sin(i*74.7)*Math.cos(i*.37),.028);
});
