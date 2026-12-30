import * as T from 'three';
import type {Step} from '../types.ts';

export type P=[number,number,number];
export type XY=[number,number];
export type Host=T.Object3D;
export type Tick=(p:number)=>void;
type Mat=T.MeshStandardMaterial;
type Field=(u:number,v:number,p:number)=>P;
export const {sin,cos,exp,sqrt,PI,abs,max,min,pow}=Math;
export const tau=PI*2, mix=T.MathUtils.lerp, rise=T.MathUtils.smoothstep;
export const bell=(x:number,width:number)=>exp(-x*x/(width*width));
export const rand=(i:number)=>T.MathUtils.euclideanModulo(47463.236*sin(i*127.23+27.97),1);
export const seq=<A>(n:number,f:(i:number,u:number)=>A)=>Array.from({length:n},(_,i)=>f(i,i/n));
export const v3=(p:P)=>new T.Vector3(...p);
export const blend=(a:P,b:P,s:number):P=>[mix(a[0],b[0],s),mix(a[1],b[1],s),mix(a[2],b[2],s)];
export function stage(at:number,point:P,tr:string,en:string,a:string,b:string):Step{
  return {at,point,title:[tr,en],text:[a,b]};
}
export function group(host:Host,name:string){
  const g=new T.Group();g.name=name;host.add(g);return g;
}
export function mat(color:number,roughness=.51,opacity=1){
  return new T.MeshStandardMaterial({color,roughness,transparent:opacity<1,depthWrite:opacity>=1,opacity,side:T.DoubleSide});
}
export function tint(m:Mat,c:number){
  const base=m.color.clone(),end=new T.Color(c);
  return (t:number)=>{m.color.lerpColors(base,end,t);};
}
export function add(host:Host,name:string,geo:T.BufferGeometry,m:Mat){
  // A material shared with a pigmented patch can start reading colours
  // after this solid is built. Keep its own albedo neutral in that case.
  if(!geo.hasAttribute('color')){
    const white=new Uint8Array(geo.attributes.position.count*3).fill(255);
    geo.setAttribute('color',new T.BufferAttribute(white,3,true));
  }
  const o=new T.Mesh(geo,m);o.name=name;host.add(o);return o;
}
export function ball(host:Host,name:string,m:Mat,p:P,r:P){
  const o=add(host,name,new T.SphereGeometry(1,28,18),m);
  o.position.set(...p);o.scale.set(...r);return o;
}
export function path(points:P[],closed=false){
  return new T.CatmullRomCurve3(points.map(v3),closed,'catmullrom',.42);
}
export function cord(host:Host,name:string,m:Mat,points:P[],r:number,closed=false,n=points.length*5){
  return add(host,name,new T.TubeGeometry(path(points,closed),n,r,9,closed),m);
}
// A single buffer for a bed of branch vessels, connective fibres or nerves.
export function bundle(host:Host,name:string,m:Mat,lines:[P[],number][],sides=6){
  const pos:number[]=[],normal:number[]=[],idx:number[]=[];
  for(const [line,r] of lines){
    const g=new T.TubeGeometry(path(line),line.length*3,r,sides);
    const offset=pos.length/3;
    for(const k of g.index!.array)idx.push(k+offset);
    for(const v of g.attributes.position.array)pos.push(v);
    for(const v of g.attributes.normal.array)normal.push(v);
    g.dispose();
  }
  const g=new T.BufferGeometry();g.setIndex(idx);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  return add(host,name,g,m);
}
// Register absolute poses at construction. No retessellation or integration
// during playback. Per-pose normals keep grazing highlights on moving tissue.
export function pose(o:T.Mesh,keys:number[],make:(p:number)=>T.BufferAttribute):Tick{
  const g=o.geometry,base=g.getAttribute('position'),norm=g.getAttribute('normal');
  const attrs=keys.slice(1).map(make);
  const normals=attrs.map(a=>{
    g.setAttribute('position',a);
    g.deleteAttribute('normal');g.computeVertexNormals();return g.getAttribute('normal') as T.BufferAttribute;
  });
  g.setAttribute('position',base);g.setAttribute('normal',norm);
  g.morphAttributes.position=attrs;g.morphAttributes.normal=normals;
  g.boundingSphere=null;g.boundingBox=null;
  o.updateMorphTargets();
  const weights=o.morphTargetInfluences!;
  return t=>{
    let k=1;
    while(k<keys.length-1&&t>keys[k])k++;
    const u=T.MathUtils.clamp((t-keys[k-1])/(keys[k]-keys[k-1]),0,1);
    weights.fill(0);weights[k-1]=u;if(k>1)weights[k-2]=1-u;
  };
}
export function patch(host:Host,name:string,m:Mat,n:number,h:number,field:Field,keys?:number[]){
  const geo=new T.BufferGeometry(),index:number[]=[];
  function attr(t:number){
    const p=new Float32Array((n+1)*(h+1)*3);
    let k=0;
    for(let j=0;j<=h;j++)for(let i=0;i<=n;i++)p.set(field(i/n,j/h,t),k++*3);
    return new T.BufferAttribute(p,3);
  }
  for(let j=0;j<h;j++)for(let i=0;i<n;i++){
    const k=j*(n+1)+i;index.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);
  }
  geo.setAttribute('position',attr(0));geo.setIndex(index);geo.computeVertexNormals();
  const a=geo.attributes.position,colors=new Float32Array(a.count*3);
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
    const d=.954+.073*sin(8*x+2*sin(4*z))*cos(7*y+3*z)+.039*sin(29*y-17*z+32*x);
    colors.set([d,d,d],3*i);
  }
  m.vertexColors=true;geo.setAttribute('color',new T.BufferAttribute(colors,3));
  const o=add(host,name,geo,m);
  const seek:Tick=keys?pose(o,keys,attr):()=>{};
  return {o,seek};
}
// Rounded margins on a cut surface. The outline is a continuous tissue
// boundary, with fronts facing +Z and the uncut volume extending posteriorly.
export function solid(host:Host,name:string,m:Mat,points:XY[],z:number,depth:number,bevel=.035){
  const c=path(points.map(([x,y])=>[x,y,0]),true);
  const outline=seq(points.length*5,(_,u)=>{const p=c.getPoint(u);return new T.Vector2(p.x,p.y);});
  const g=new T.ExtrudeGeometry(new T.Shape(outline),{depth,bevelEnabled:true,bevelSegments:3,
    bevelSize:bevel,bevelThickness:bevel,steps:1});
  g.translate(0,0,z-depth-bevel);return add(host,name,g,m);
}
export function flex(o:T.Mesh,keys:number[],warp:(x:number,y:number,z:number,p:number)=>P){
  const a=o.geometry.attributes.position;
  return pose(o,keys,t=>{
    const b=new Float32Array(a.count*3);
    for(let i=0;i<a.count;i++)b.set(warp(a.getX(i),a.getY(i),a.getZ(i),t),3*i);
    return new T.BufferAttribute(b,3);
  });
}
// Instanced moving cells. An optional axis vector orients the local Y axis.
export function cells(host:Host,name:string,m:Mat,n:number,geo:T.BufferGeometry=new T.SphereGeometry(1,10,7)){
  const o=new T.InstancedMesh(geo,m,n);o.name=name;host.add(o);o.frustumCulled=false;
  const up=new T.Vector3(0,1,0),temp=new T.Object3D(),axis=new T.Vector3();
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const place=(i:number,p:P,r:P,d?:P|number)=>{
    temp.position.set(...p);temp.scale.set(...r);
    if(typeof d==='number'||d===undefined)temp.rotation.set(0,0,d??0);
    else temp.quaternion.setFromUnitVectors(up,axis.set(...d).normalize());
    temp.updateMatrix();o.setMatrixAt(i,temp.matrix);
    if(i===n-1)o.instanceMatrix.needsUpdate=true;
  };
  return {o,place};
}
export function play(...ticks:Tick[]){
  const seek=(p:number)=>{for(const f of ticks)f(p);};
  seek(0);return seek;
}
