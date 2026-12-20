import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const v=(...p)=>new T.Vector3(...p);
const UP=v(0,1,0);
const ball=new T.SphereGeometry(1,20,14);
const block=new T.BoxGeometry();
const materials=new Map(),boxes=new Map(),bars=new Map();
export function surface(color){
  if(color.isMaterial)return color;
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.78}));
  return materials.get(color);
}
export function glow(color,opacity=1){
  return new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide});
}
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();
  parent.add(g);
  g.position.set(x,y,z);
  return g;
}
export function mesh(parent,shape,color,x,y,z){
  const m=new T.Mesh(shape,surface(color));
  m.position.set(x,y,z);
  parent.add(m);
  return m;
}
export function box(parent,color,x,y,z,w,h,d,r=0){
  if(!r){
    const m=mesh(parent,block,color,x,y,z);
    m.scale.set(w,h,d);
    return m;
  }
  const key=[w,h,d,r].join();
  if(!boxes.has(key))boxes.set(key,new RoundedBoxGeometry(w,h,d,2,r));
  return mesh(parent,boxes.get(key),color,x,y,z);
}
export function oval(parent,color,x,y,z,a,b,c){
  const m=mesh(parent,ball,color,x,y,z);
  m.scale.set(a,b,c);
  return m;
}
export function cylinder(parent,color,x,y,z,top,bottom,h){
  const key=[top,bottom,h].join();
  if(!bars.has(key))bars.set(key,new T.CylinderGeometry(top,bottom,h,24));
  return mesh(parent,bars.get(key),color,x,y,z);
}
const delta=v();
export function between(m,a,b){
  delta.subVectors(b,a);
  m.position.lerpVectors(a,b,.5);
  m.scale.y=delta.length();
  m.quaternion.setFromUnitVectors(UP,delta.normalize());
  return m;
}
export function rod(parent,color,a,b,r,s=r){
  return between(cylinder(parent,color,0,0,0,s,r,1),v(...a),v(...b));
}
export function path(parent,color,r,points){
  const curve=new T.CatmullRomCurve3(points.map(p=>v(...p)));
  return mesh(parent,new T.TubeGeometry(curve,points.length*5,r,7,false),color,0,0,0);
}
const shadows=glow(0x051019,.29);
export function shadow(parent,x,y,z,w,d){
  return oval(parent,shadows,x,y,z,w,.012,d);
}
export function drawing(width,height){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return {ctx:canvas.getContext('2d'),map};
}
export function mark(group,key){
  group.traverse(o=>{if(o.isMesh)o.userData.site=key;});
}
