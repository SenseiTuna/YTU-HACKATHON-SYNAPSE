import * as T from 'three';
import type { Step } from '../types.ts';
import { cases } from '../../g03.ts';

export type P = [number, number, number];
export const v = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
export const ease = (a:number,b:number,x:number) => T.MathUtils.smoothstep(x,a,b);
export const rand = (i:number) => T.MathUtils.euclideanModulo(Math.sin(i*87.231+16.721)*15972.63,1);
export const step = (at:number,point:P,tr:string,en:string,body:string,english:string):Step =>
  ({at,point,title:[tr,en],text:[body,english]});

// All HRA landmarks and artwork below use millimetres. Keep the restPosition
// attribute in its original units for contact shading and the tissue grain.
export function anatomy(root:T.Group,key:string,m:T.Mesh,color:number,alpha=1) {
  const mat = m.material as T.MeshStandardMaterial;
  m.name=key;
  m.scale.setScalar(1000);
  mat.color.setHex(color);
  mat.vertexColors=false;
  mat.transparent=alpha<1;
  mat.opacity=alpha;
  mat.depthWrite=!mat.transparent;
  mat.side=alpha<1?T.FrontSide:T.DoubleSide;
  mat.forceSinglePass=true;
  root.add(m);
  return mat;
}
export const trace = (id:string,n:number) => new T.CatmullRomCurve3(
  cases[id].paths![n].points.map(p=>v(...p).multiplyScalar(1000)));
export const pigment = (color:number,opacity=1) =>
  new T.MeshStandardMaterial({color,roughness:.46,opacity,transparent:opacity<1,depthWrite:opacity===1});

// Combine small branches into a single indexed surface, including a gradual
// change in diameter along each path. Material is shared within each bundle.
export class Fibres {
  private pos:number[]=[];
  private ix:number[]=[];
  add(points:T.Vector3[],r0:number,r1=r0,segments=14,sides=7){
    const c = new T.CatmullRomCurve3(points);
    const frame = c.computeFrenetFrames(segments,false);
    const base = this.pos.length/3;
    for(let i=0;i<=segments;i++){
      const u=i/segments,p=c.getPointAt(u),r=r0+(r1-r0)*u;
      for(let j=0;j<sides;j++){
        const a=2*Math.PI*j/sides;
        const q=p.clone().addScaledVector(frame.normals[i],r*Math.cos(a)).addScaledVector(frame.binormals[i],r*Math.sin(a));
        this.pos.push(q.x,q.y,q.z);
        if(!i)continue;
        const k=base+(i-1)*sides+j,h=base+(i-1)*sides+(j+1)%sides;
        this.ix.push(k,h,k+sides,h,h+sides,k+sides);
      }
    }
    return this;
  }
  mesh(root:T.Group,mat:T.MeshStandardMaterial){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setIndex(this.ix);
    g.computeVertexNormals();
    const m=new T.Mesh(g,mat);
    root.add(m);
    return m;
  }
}
export function grains(root:T.Group,count:number,color:number,detail=10){
  const m=new T.InstancedMesh(new T.SphereGeometry(1,detail,Math.max(5,detail-3)),pigment(color),count);
  m.frustumCulled=false;
  root.add(m);
  return m;
}
const compose = new T.Object3D(),axis=v(0,1,0);
export function grain(m:T.InstancedMesh,i:number,p:T.Vector3,x:number,y=x,z=x,dir?:T.Vector3){
  compose.position.copy(p);
  compose.scale.set(x,y,z);
  if(dir)compose.quaternion.setFromUnitVectors(axis,dir);
  else compose.quaternion.identity();
  compose.updateMatrix();
  m.setMatrixAt(i,compose.matrix);
}
export function overlay(m:T.Mesh,order:number){
  const mat=m.material as T.MeshStandardMaterial;
  mat.transparent=true;
  mat.depthWrite=mat.depthTest=false;
  m.renderOrder=order;
  return mat;
}

// A moving physiological field over the actual folds. Cache sparse weights
// once, so a scrub only updates the vertices within reach of each source.
export function field(m:T.Mesh,center:P,radius:P,target:number){
  const mat=m.material as T.MeshStandardMaterial;
  const start=mat.color.clone(),end=new T.Color(target),color=new T.Color();
  const pos=m.geometry.getAttribute('position');
  const attr=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  const list:number[]=[],weights:number[]=[];
  for(let i=0;i<pos.count;i++){
    const p=v().fromBufferAttribute(pos,i).multiplyScalar(1000);
    const d=p.sub(v(...center)).divide(v(...radius)).length();
    attr.setXYZ(i,start.r,start.g,start.b);
    if(d<1){list.push(i);weights.push(1-ease(.27,1,d))}
  }
  m.geometry.setAttribute('color',attr);
  mat.color.setHex(0xffffff);
  mat.vertexColors=true;
  return (amount:number)=>{
    for(let k=0;k<list.length;k++){
      color.copy(start).lerp(end,amount*weights[k]);
      attr.setXYZ(list[k],color.r,color.g,color.b);
    }
    attr.needsUpdate=true;
  };
}
