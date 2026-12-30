import {
  BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, SphereGeometry, type Group,
} from 'three';
import type {Step} from '../types.ts';

export type P=[number,number,number];
export const tau=2*Math.PI;
const {sin,cos,max,min,sqrt,hypot,abs}=Math;
export const mix=(a:number,b:number,f:number)=>a+(b-a)*f;
export const clamp=(f:number)=>max(0,min(1,f));
export const gauss=(x:number,w:number)=>Math.exp(-x*x/(w*w));
export function ease(a:number,b:number,t:number){const q=clamp((t-a)/(b-a));return q*q*(3-2*q);}
export function seed(k:number){const n=sin(k*89.07+2.31)*4717.81;return n-Math.floor(n);}
export function step(at:number,point:P,tr:string,en:string,a:string,b:string):Step {
  return {at,point,title:[tr,en],text:[a,b]};
}
const palette=new Map<number,Color>();
function tint(rgb:number){
  let c=palette.get(rgb);
  if(!c){c=new Color(rgb);palette.set(rgb,c);}
  return c;
}
export function shade(a:number,b:number,q:number){return tint(a).clone().lerp(tint(b),clamp(q)).getHex();}

// All parametric patches in a layer share indices and material. Only sample
// arrays are rewritten during scrubbing. Each study owns its geometry.
export function tissue(root:Group,label:string,capacity=1200) {
  const geo=new BufferGeometry(),mat=new MeshStandardMaterial({side:DoubleSide,vertexColors:true,roughness:.54});
  const mesh=new Mesh(geo,mat);
  mesh.name=label;mesh.frustumCulled=false;
  const details=new InstancedMesh(new SphereGeometry(1,10,7),new MeshStandardMaterial({roughness:.41}),capacity);
  details.name=label+' · detail';details.frustumCulled=false;
  details.instanceMatrix.setUsage(DynamicDrawUsage);
  root.add(mesh,details);
  let count=0,n=0;
  const faces:number[]=[],updates:(()=>void)[]=[];
  let xyz:Float32BufferAttribute,rgb:Float32BufferAttribute;
  const m=new Matrix4();
  function oval(x:number,y:number,z:number,w:number,h:number,d:number,color:number,rot=0){
    if(min(w,h,d)<.00005)return;
    m.makeRotationZ(rot);
    const a=m.elements;
    a[0]*=w;a[1]*=w;a[4]*=h;a[5]*=h;a[10]=d;m.setPosition(x,y,z);
    details.setMatrixAt(n,m);
    details.setColorAt(n++,tint(color));
  }
  function grid(nx:number,ny:number,emit:(u:number,v:number,i:number)=>void,fixed=false) {
    const start=count;
    count+=(nx+1)*(ny+1);
    for(let j=0;j<ny;j++)for(let k=0;k<nx;k++){
      const a=start+j*(nx+1)+k,b=a+nx+1;
      faces.push(a,a+1,b,b,a+1,b+1);
    }
    let ready=false;
    updates.push(()=>{
      if(ready&&fixed)return;
      let i=start;
      for(let j=0;j<=ny;j++)for(let k=0;k<=nx;k++)emit(k/nx,j/ny,i++);
      ready=true;
    });
  }
  function put(i:number,x:number,y:number,z:number,color:number,f=1){
    const c=tint(color);
    xyz.setXYZ(i,x,y,z);rgb.setXYZ(i,c.r*f,c.g*f,c.b*f);
  }
  type Curve=(u:number)=>P;
  type Field=number|((u:number)=>number);
  const value=(f:Field,u:number)=>typeof f==='number'?f:f(u);
  function tube(axis:Curve,r:Field,col:Field,segments=32,sides=8,fixed=false) {
    let x=0,y=0,z=0,nx=0,ny=0,rx=0,ry=0,rz=0,tone=0;
    grid(sides,segments,(v,u,i)=>{
      if(!v){
        [x,y,z]=axis(u);tone=value(col,u);
        const a=axis(max(0,u-.0005)),b=axis(min(1,u+.0005));
        const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],s=hypot(dx,dy),d=hypot(s,dz)||1;
        const R=value(r,u);
        nx=s?-dy/s:1;ny=s?dx/s:0;
        rx=-ny*dz/d*R;ry=nx*dz/d*R;rz=s/d*R;nx*=R;ny*=R;
      }
      const c=cos(tau*v),s=sin(tau*v);
      put(i,x+nx*c+rx*s,y+ny*c+ry*s,z+rz*s,tone,.945+.055*cos(tau*v+9*u));
    },fixed);
  }

  // Open anterior hemisection. The inner wall, serosa, muscular layers
  // and both cut edges use one moving centreline. A custom transverse
  // direction allows an asymmetric organ such as the gastric cardia.
  function lumen(axis:Curve,r:Field,thick:Field,options:{
    inner?:Field;outer?:Field;folds?:number;relief?:number;segments?:number;
    transverse?:[number,number];fixed?:boolean;
  }={}) {
    const {inner=0xe4917b,outer=0xb65a53,folds=8,relief=.062,segments=76,transverse,fixed}=options;
    const frames=Array.from({length:segments+1},()=>({x:0,y:0,z:0,nx:0,ny:0,r:0,w:0,col:0,coat:0}));
    let done=false;
    updates.push(()=>{
      if(fixed&&done)return;
      for(let j=0;j<=segments;j++){
        const u=j/segments,p=frames[j];
        [p.x,p.y,p.z]=axis(u);p.r=value(r,u);p.w=value(thick,u);
        p.col=value(inner,u);p.coat=value(outer,u);
        if(transverse)[p.nx,p.ny]=transverse;
        else {
          const a=axis(max(0,u-.001)),b=axis(min(1,u+.001)),dx=b[0]-a[0],dy=b[1]-a[1],s=hypot(dx,dy)||1;
          p.nx=-dy/s;p.ny=dx/s;
        }
      }
      done=true;
    });
    function sample(j:number,v:number,k:number,i:number){
      const p=frames[j],u=j/segments,angle=v*Math.PI;
      const fold=cos(folds*2*angle+1.34*sin(12*u)+.44*sin(34*u+angle*3));
      const ripple=sin(98*u+3*sin(7*angle)+8*v);
      const d=p.r+min(p.r*.19,relief)*(.66*fold+.27*ripple)*(1-k)+p.w*k;
      const pigment=k===0?p.col:k===1?p.coat:k<.29?0xf5be95:k<.53?0xe0a381:k<.88?0xb65b51:0xd98470;
      const light=k===0?.885-.128*fold+.048*ripple:k===1?.93+.048*ripple:.967+.061*ripple;
      put(i,p.x+p.nx*cos(angle)*d,p.y+p.ny*cos(angle)*d,p.z-sin(angle)*d,pigment,light);
    }
    for(const k of [0,1])grid(k?18:40,segments,(v,u,i)=>sample(Math.round(u*segments),v,k,i),fixed);
    for(const v of [0,1])grid(9,segments,(k,u,i)=>sample(Math.round(u*segments),v,k,i),fixed);
    for(const j of [0,segments])grid(40,8,(v,k,i)=>sample(j,v,k,i),fixed);
  }
  function run(pose:(t:number)=>void){
    xyz=new Float32BufferAttribute(new Float32Array(3*count),3);
    rgb=new Float32BufferAttribute(new Float32Array(3*count),3);
    xyz.setUsage(DynamicDrawUsage);rgb.setUsage(DynamicDrawUsage);
    geo.setAttribute('position',xyz);geo.setAttribute('color',rgb);geo.setIndex(faces);
    function seek(t:number){
      n=0;
      pose(clamp(t));
      for(const update of updates)update();
      if(n>capacity)throw Error(label+' instance capacity');
      details.count=n;
      details.instanceMatrix.array.fill(0,n*16);
      details.instanceMatrix.needsUpdate=true;
      if(details.instanceColor){
        details.instanceColor.array.fill(0,n*3);
        details.instanceColor.needsUpdate=true;
      }
      xyz.needsUpdate=rgb.needsUpdate=true;
      geo.computeVertexNormals();geo.computeBoundingSphere();
    }
    seek(0);
    return seek;
  }
  return {oval,grid,put,tube,lumen,run};
}
