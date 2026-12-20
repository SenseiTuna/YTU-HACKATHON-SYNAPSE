import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Vector3 } from 'three';

export type Point = [number, number, number];
export type Side = -1 | 1;
export const path = (p: Point[]) => new CatmullRomCurve3(p.map(v => new Vector3(...v)));
export const step = (t: number, a: number, b: number) => {
  const f = Math.min(1, Math.max(0, (t-a)/(b-a)));
  return f*f*(3-2*f);
};
const polarMax = 1.75;
export const neckY = -2.02;

function shape(y: number) {
  const u = Math.min(1, Math.max(0,(y-neckY)/1.99));
  return .14*(1-u) + 1.39*Math.pow(Math.sin(Math.PI*u), .67)*(.67+.51*u);
}
function surface(angle:number, y:number, inner:boolean):Point {
  const radius = shape(y) * (inner?.875:1);
  return [radius*Math.sin(angle),y,-radius*.74*Math.cos(angle)];
}
export function tunnelPoint(t:number, side:Side, short:boolean):Point {
  const a = (short ? 1.05+.30*t : .57+.78*t)*side;
  const y = short ? -.91+.24*t : -1.43+.76*t;
  const p = surface(a,y,true);
  const r = (.13*t-.045)*shape(y);
  return [p[0]+Math.sin(a)*r,y,p[2]-.74*Math.cos(a)*r];
}
export const tunnel = (side:Side,short:boolean) => path(Array.from({length:16},(_,i)=>tunnelPoint(i/15,side,short)));
export function ureter(side:Side) {
  const s=side, e=tunnelPoint(1,s,false);
  return path([e,[s*1.36,-.39,-.075],[s*1.38,-.05,.015],[s*1.34,.38,.025],
    [s*1.43,.79,0],[s*1.42,1.10,.025],[s*1.51,1.37,.045],[s*1.70,1.56,.148],[s*1.805,1.655,.205]]);
}
export const urethra=path([[0,neckY,-.016],[0,-2.18,.018],[.013,-2.44,.025],[.04,-2.78,.075]]);
export const forwardIn=path([[.12,-1.05,-.28],[.12,-1.34,-.24],[.063,-1.65,-.15],[0,neckY,-.016]]);
export function refluxIn(short:boolean) {
  const q=tunnelPoint(0,1,short);
  return path([[.23,-1.16,-.26],[.50,-1.23,-.28],[q[0]*.84,q[1]-.09,q[2]+.07],q]);
}
export function sample(paths:CatmullRomCurve3[],t:number) {
  const total=paths.reduce((sum,p)=>sum+p.getLength(),0);
  let d=Math.max(0,Math.min(1,t))*total;
  for(const p of paths) {
    if(d<=p.getLength())return p.getPointAt(d/p.getLength());
    d-=p.getLength();
  }
  return paths[paths.length-1].getPointAt(1);
}
export function bladderWall(short:boolean, inner:boolean) {
  const positions:number[]=[], colors:number[]=[], ix:number[]=[];
  const limits = (right:boolean,y:number) => {
    const diseased=right&&short;
    const low=diseased?-.91:-1.43, span=diseased?.24:.76;
    const t=Math.max(0,Math.min(1,(y-low)/span));
    const mid=diseased?1.05+.30*t:.57+.78*t;
    return [mid-.145,mid+.145];
  };
  // The boundary of the cut is a mesh edge in every row. The paired strips
  // interpolate continuously along the two oblique submucosal channels.
  const levels=Array.from(new Set([
    ...Array.from({length:97},(_,j)=>neckY+1.99*j/96),-1.47,-.95,-.64
  ])).sort((a,b)=>a-b);
  const counts=[13,9,38,38,9,13], n=counts.reduce((a,b)=>a+b,0);
  const tint=new Color(inner?'#397e87':'#70698a');
  const fiber=new Color(inner?'#72b0aa':'#a99bad');
  const trigone=new Color('#738f89');
  const left=tunnelPoint(0,-1,false),right=tunnelPoint(0,1,short);
  function trigonalTint(x:number,y:number) {
    const bary=(pt:Point,next:Point)=>((next[0]-pt[0])*(y-pt[1])-(next[1]-pt[1])*(x-pt[0]))/
      Math.hypot(next[0]-pt[0],next[1]-pt[1]);
    const neck:Point=[0,neckY+.045,0];
    const d=Math.min(bary(neck,right),bary(right,left),bary(left,neck));
    return step(d,-.045,.08);
  }
  for(let j=0;j<levels.length;j++){
    const y=levels[j], l=limits(false,y),r=limits(true,y);
    const knots=[-polarMax,-l[1],-l[0],0,r[0],r[1],polarMax];
    let col=0;
    for(let part=0;part<counts.length;part++) for(let k=0;k<=counts[part];k++){
      if(k===counts[part]&&part<counts.length-1)continue;
      const a=knots[part]+(knots[part+1]-knots[part])*k/counts[part];
      const p=surface(a,y,inner);
      positions.push(...p);
      const f=.28+.095*Math.sin(22*y+3*Math.cos(3*a))+.035*Math.cos(75*y-6*a);
      const shade=tint.clone().lerp(fiber,f);
      if(inner)shade.lerp(trigone,.64*trigonalTint(p[0],y));
      colors.push(...shade.toArray());
      if(j<levels.length-1 && col<n){
        const yc=(y+levels[j+1])/2;
        const cut=inner&&((part===1&&yc>-1.47&&yc<-.64)||
          (part===4&&yc>(short?-.95:-1.47)&&yc<-.64));
        const i=j*(n+1)+col;
        if(!cut)ix.push(i,i+1,i+n+1,i+1,i+n+2,i+n+1);
      }
      col++;
    }
  }
  if(inner){
    for(const sign of [-1,1]){
      const low=sign>0&&short?-.95:-1.47;
      const rows=levels.filter(y=>y>=low&&y<=-.64);
      for(const edge of [0,1]){
        const start=positions.length/3;
        for(let j=0;j<rows.length;j++){
          const y=rows[j],a=sign*limits(sign>0,y)[edge];
          const top=surface(a,y,true),base=surface(a,y,false);
          for(const depth of [0,.55,.93]){
            const v=top.map((x,k)=>x+(base[k]-x)*depth);
            positions.push(...v);
            const shade=new Color(depth===0?'#a1c4bc':depth<.9?'#9b92a6':'#675f78');
            colors.push(...shade.toArray());
          }
          if(j<rows.length-1){
            for(let d=0;d<2;d++){
              const k=start+3*j+d;ix.push(k,k+3,k+1,k+1,k+3,k+4);
            }
          }
        }
      }
    }
  }
  if(!inner){
    // Exposed coronal muscle thickness; both edges join the actual outer and inner walls.
    for(const sign of [-1,1]){
      const start=positions.length/3;
      for(let j=0;j<levels.length;j++){
        const y=levels[j], a=sign*polarMax;
        for(const inside of [false,true]) {
          positions.push(...surface(a,y,inside));
          const color=new Color('#a6a6b8').multiplyScalar(.93+.065*Math.sin(52*y+sign));
          colors.push(...color.toArray());
        }
        if(j<levels.length-1){
          const i=start+j*2;ix.push(i,i+1,i+2,i+1,i+3,i+2);
        }
      }
    }
  }
  const g=new BufferGeometry();
  g.setIndex(ix);g.setAttribute('position',new Float32BufferAttribute(positions,3));
  g.setAttribute('color',new Float32BufferAttribute(colors,3));g.computeVertexNormals();
  const target=positions.slice();
  for(let i=0;i<target.length;i+=3) {
    const f=step(target[i+1],-.66,-.04);
    target[i]*=1-.13*f; target[i+1]-=.24*f; target[i+2]*=1-.15*f;
  }
  g.morphAttributes.position=[new Float32BufferAttribute(target,3)];
  return g;
}
export function lumen(p:CatmullRomCurve3, radius:number, close:number, opened:boolean) {
  const verts:number[]=[], idx:number[]=[];
  const m=34,n=24;
  for(let j=0;j<=m;j++){
    const t=j/m, v=p.getPointAt(t), tangent=p.getTangentAt(t);
    const lateral=new Vector3(-tangent.y,tangent.x,0).normalize();
    const front=lateral.clone().cross(tangent).normalize().negate();
    const pinch=1-close*(.82+.18*Math.sin(Math.PI*t));
    for(let i=0;i<=n;i++){
      const a=opened?Math.PI*(.90+1.20*i/n):2*Math.PI*i/n;
      const position=v.clone().addScaledVector(lateral,radius*Math.cos(a)*pinch)
        .addScaledVector(front,radius*Math.sin(a));
      verts.push(...position.toArray());
      if(j<m&&i<n){const k=j*(n+1)+i;idx.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);}
    }
  }
  const g=new BufferGeometry();g.setIndex(idx);g.setAttribute('position',new Float32BufferAttribute(verts,3));g.computeVertexNormals();return g;
}
export function border(side:Side){
 const p:Point[]=[];
 for(let i=0;i<=48;i++) p.push(surface(side*polarMax,neckY+1.99*i/48,false));
 return path(p);
}
