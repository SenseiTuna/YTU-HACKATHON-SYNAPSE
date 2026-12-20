import { Vector3 } from 'three';
import { clamp, curve, ease, mix, type Point } from './geometry';
export type Variant = 'healthy'|'mechanical'|'ileus';
export const stations=220;
export const bowelPath:Point[]=[
  [-1.51,.73,.02],[-1.22,.78,.03],[-.92,.73,.045],[-.71,.56,.01],
  [-.64,.28,-.014],[-.66,-.13,-.022],[-.61,-.45,-.016],[-.45,-.68,.01],
  [-.20,-.77,.045],[.035,-.69,.060],[.19,-.46,.043],[.22,-.15,.018],
  [.245,.19,-.002],[.37,.43,-.035],[.58,.58,-.046],[.83,.61,-.04],
  [1.04,.48,-.01],[1.12,.24,.03],[1.067,-.017,.046],[1.04,-.24,.015],
  [1.084,-.405,-.012],[1.205,-.526,-.028],[1.37,-.57,-.028],[1.50,-.52,-.004],
];
const central=curve(bowelPath);
let nearest=0, distance=Infinity;
for(let i=0;i<=stations;i++){
  const p=central.getPointAt(i/stations);
  const d=p.distanceToSquared(new Vector3(.245,.19,-.002));
  if(d<distance){distance=d;nearest=i;}
}
export const pinch=nearest/stations;
function centerAt(t:number,kink:boolean) {
  const p=central.getPointAt(clamp(t));
  if(kink){
    const pull=Math.exp(-Math.abs(t-pinch)/.031);
    p.x-=.155*pull;p.y+=.070*pull;p.z+=.044*pull;
  }
  return p;
}
export interface Frame { c:Point; n:Point; tangent:Point }
function frames(kink:boolean):Frame[] {
  return Array.from({length:stations+1},(_,i)=>{
    const t=i/stations,c=centerAt(t,kink);
    const dir=centerAt(t+.0008,kink).sub(centerAt(t-.0008,kink)).normalize();
    const n=new Vector3(-dir.y,dir.x,0).normalize();
    return {c:c.toArray(),n:n.toArray(),tangent:dir.toArray()};
  });
}
const ordinary=frames(false), pulled=frames(true);
export function frameAt(t:number,v:Variant):Frame {
  const index=clamp(t)*stations, lo=Math.floor(index), hi=Math.min(stations,lo+1), f=index-lo;
  const source=v==='mechanical'?pulled:ordinary;
  if(f<.000001)return source[lo];
  const interpolate=(key:keyof Frame):Point=>source[lo][key].map((x,i)=>mix(x,source[hi][key][i],f)) as Point;
  return {c:interpolate('c'),n:interpolate('n'),tangent:interpolate('tangent')};
}
export const upstream = (t:number) => 1-ease((t-pinch+.092)/.092);
export function radius(t:number,v:Variant,amount:number) {
  const nominal=.161*(1+.016*Math.sin(t*66)+.010*Math.cos(39*t));
  // Atony distends the open lumen on BOTH sides of the usual transition site.
  // Ease dilation through tight bends to retain a smooth, patent inner wall.
  if(v==='ileus'){
    const curvature=Math.exp(-(((t-.938)/.054)**2))+.52*Math.exp(-(((t-.37)/.063)**2));
    return nominal+.074+.008*Math.cos(13*t-.7)-.032*curvature;
  }
  if(v!=='mechanical')return nominal;
  const throat=1-Math.exp(-((t-pinch)**2)/(.020**2));
  const distal=ease((t-pinch+.005)/.047);
  return nominal*mix(1,.67,distal)*throat + .091*clamp(amount)*upstream(t);
}
export function point(t:number,v:Variant,angle:number,r:number):Point {
  const {c,n}=frameAt(t,v), lateral=r*Math.cos(angle);
  return [c[0]+n[0]*lateral,c[1]+n[1]*lateral,c[2]+r*Math.sin(angle)];
}
export const outerRadius=(t:number,v:Variant,amount:number)=>radius(t,v,amount)+.034;
export function travel(phase:number,v:Variant) {
  if(v==='mechanical')return mix(.035,pinch-.029,ease(phase/.59));
  return mix(.035,1.072,ease(phase/.94));
}
