import { BufferGeometry, Color, Float32BufferAttribute } from 'three';

export type Point = [number, number, number];
export type Condition = 'healthy' | 'gastritis' | 'ulcer';
export const HALF_WIDTH = 2.36;
export const BACK = -1.32;
export const FRONT = 1.32;
export function ease(value:number, from:number, to:number) {
  const p=Math.max(0,Math.min(1,(value-from)/(to-from)));
  return p*p*(3-2*p);
}

type Sample = (u:number,v:number) => Point;
export function grid(nx:number, ny:number, position:Sample, shade?:(u:number,v:number,p:Point)=>Color) {
  const verts:number[]=[], colors:number[]=[], indices:number[]=[];
  for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++) {
    const u=i/nx,v=j/ny,p=position(u,v);
    verts.push(...p);
    if(shade) colors.push(...shade(u,v,p).toArray());
    if(j<ny && i<nx) {
      const a=j*(nx+1)+i,b=a+nx+1;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(verts,3));
  if(shade) g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}
const {sin,cos,exp,sqrt,min}=Math;
const col=(s:string)=>new Color(s);
const mucosa=col('#6bb6a0'), pitShade=col('#315e64'), swollen=col('#b69793'), craterWall=col('#4c6869'), craterBed=col('#283b45'), craterLip=col('#a5c6b0');
const pigment=['#514966','#627d8b','#d3b689','#669990'].map(col);
export function pitDepth(x:number,z:number){
  const row=Math.round(z/.24),cx=Math.round((x-.11*(row%2))/.26)*.26+.11*(row%2);
  const cz=row*.24 + .03*sin(8*cx);
  return exp(-((x-cx)**2/.0017+(z-cz)**2/.0028));
}
export function top(x:number,z:number,c:Condition) {
  const r=sqrt((x/.99)**2+(z/.86)**2);
  const wave=.075*cos(7*x+1.4*sin(2.2*z))+.046*sin(3.5*z+x);
  const normal=.65+wave-.092*pitDepth(x,z);
  if(c==='gastritis') return normal+.14*exp(-.75*r*r)*(.8+.2*sin(10*x+3*z));
  if(c==='ulcer') {
    const rim=.17*exp(-((r-.89)**2)/.035);
    const hollow=1-ease(r,.18,1);
    const bed=-1.03+.024*sin(17*x+8*z)*cos(15*z-4*x);
    return normal*(1-hollow)+bed*hollow+rim;
  }
  return normal;
}
// Increasing heights from the outer muscle through submucosa and muscularis mucosae to lumen.
export function boundary(layer:number,x:number,z:number,c:Condition) {
  const surface=top(x,z,c),w=.035*sin(2.4*x+.6*z)+.027*sin(2*z);
  const heights=[-1.52+w,-1.26+w,-.36+w,-.22+w,surface];
  return min(surface,heights[layer]);
}
function faceTint(layer:number,x:number,y:number,z:number,c:Condition) {
  let f=.98+.035*sin(32*x+14*y+3*z);
  if(layer===3) {
    const bottom=boundary(3,x,z,c),v=Math.max(0,y-bottom);
    const pit=.5+.5*cos(24*x+1.1*sin(6*v)+.6*sin(2*z));
    f*=.86+.17*pit-.16*pit**6*Math.min(1,v*8);
  } else if(layer===1) f+=.10*sin(26*y+2.3*sin(5*x)+z);
  else f+=.07*cos(42*y+.9*sin(4*x));
  return pigment[layer].clone().multiplyScalar(f);
}
export function tissue(c:Condition,zEnd:number) {
  const pieces:BufferGeometry[]=[];
  const xx=(u:number)=>(u*2-1)*HALF_WIDTH;
  const zz=(v:number)=>BACK+(zEnd-BACK)*v;
  pieces.push(grid(108,58,(u,v)=>[xx(u),top(xx(u),zz(v),c),zz(v)],(_u,_v,[x,,z])=>{
    const r=Math.hypot(x/.99,z/.86);
    const base=mucosa.clone().lerp(pitShade,.66*pitDepth(x,z));
    if(c==='gastritis') base.lerp(swollen,.62*exp(-.8*r*r));
    if(c==='ulcer') {
      // Light reaches the rim first. The exposed sloping wall leads to a
      // darker, granular bed recessed below the cut ends of the muscle band.
      const depth=ease(.70-top(x,z,c),.05,1.65);
      const inside=1-ease(r,.75,1.01);
      base.lerp(craterLip,.52*exp(-((r-.93)**2)/.009));
      const wall=craterWall.clone().lerp(craterBed,.86*depth);
      const terrace=.87+.09*cos(42*r+2*sin(9*x+4*z))+.035*sin(38*x)*cos(31*z);
      wall.multiplyScalar(terrace*(1-.23*depth));
      base.lerp(wall,inside);
    }
    return base.multiplyScalar(.98+.055*sin(16*x+7*z));
  }));
  for(let l=0;l<4;l++){
    const yAt=(x:number,z:number,v:number)=>boundary(l,x,z,c)*(1-v)+boundary(l+1,x,z,c)*v;
    for(const z of [BACK,zEnd]) pieces.push(grid(108,12,(u,v)=>[xx(u),yAt(xx(u),z,v),z],
      (_u,_v,[x,y,d])=>faceTint(l,x,y,d,c)));
    for(const x of [-HALF_WIDTH,HALF_WIDTH]) pieces.push(grid(44,8,(u,v)=>[x,yAt(x,zz(u),v),zz(u)],
      (_u,_v,[a,y,z])=>faceTint(l,a,y,z,c)));
  }
  pieces.push(grid(8,6,(u,v)=>[xx(u),boundary(0,xx(u),zz(v),c),zz(v)],()=>pigment[0]));
  return pieces;
}
