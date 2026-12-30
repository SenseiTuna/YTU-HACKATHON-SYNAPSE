import * as T from 'three';

export type P=[number,number,number];
export const {sin,cos,PI}=Math,TAU=2*PI;
export const lerp=(a:number,b:number,u:number)=>a+(b-a)*u;
export const bell=(x:number)=>Math.exp(-x*x);
export function ramp(t:number,a:number,b:number){
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
}
export const pulse=(t:number,a:number,b:number)=>sin(PI*ramp(t,a,b));
export function noise(i:number){
  const n=sin(31.713*i+1.317)*1742.78;
  return n-Math.floor(n);
}
export const ellipsoid=(x:number,y:number,z:number)=>1-ramp(Math.hypot(x,y,z),0,1);
export function tint(m:T.Mesh,a:number,b:number,u:number){
  const c=m.material as T.MeshStandardMaterial;
  c.color.setHex(a).lerp(second.setHex(b),u);
}
const second=new T.Color();

export function mesh(parent:T.Object3D,geo:T.BufferGeometry,color:number,alpha=1){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.57,side:alpha<1?T.FrontSide:T.DoubleSide,
    transparent:alpha<1,opacity:alpha,depthWrite:alpha>=1}));
  parent.add(m);
  return m;
}
export function ball(parent:T.Object3D,c:number,p:P,r:P,alpha=1){
  const m=mesh(parent,new T.SphereGeometry(1,24,16),c,alpha);
  m.position.set(...p);m.scale.set(...r);
  return m;
}

// One instanced surface for a family of cells, granules, or trabecular nodes.
export function cloud(parent:T.Object3D,n:number,color:number,segments=12,geo?:T.BufferGeometry){
  const g=geo??new T.SphereGeometry(1,segments,Math.max(6,segments>>1));
  const inst=new T.InstancedMesh(g,new T.MeshStandardMaterial({color,roughness:.54,side:T.DoubleSide}),n);
  inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
  inst.frustumCulled=false;
  parent.add(inst);
  const one=new T.Object3D(),hue=new T.Color();
  function put(i:number,x:number,y:number,z:number,w:number,h=w,d=w,roll=0,tilt=0,yaw=0){
    one.position.set(x,y,z);
    one.scale.set(Math.max(.00001,w),Math.max(.00001,h),Math.max(.00001,d));
    one.rotation.set(tilt,yaw,roll);
    one.updateMatrix();
    inst.setMatrixAt(i,one.matrix);
  }
  function shade(i:number,c:number){inst.setColorAt(i,hue.setHex(c))}
  function end(){inst.instanceMatrix.needsUpdate=true;if(inst.instanceColor)inst.instanceColor.needsUpdate=true}
  return {inst,put,shade,end};
}

// Parametric surface with stable indices and reusable vertex buffers.
type Sample=(u:number,v:number,t:number,p:T.Vector3)=>void;
export function sheet(parent:T.Object3D,color:number,n:number,m:number,sample:Sample,alpha=1,wrap=false){
  const g=new T.BufferGeometry(),stride=wrap?n:n+1;
  const pos=new T.BufferAttribute(new Float32Array(3*stride*(m+1)),3).setUsage(T.DynamicDrawUsage);
  const faces:number[]=[];
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const a=j*stride+i,b=j*stride+(i+1)%stride;
    faces.push(a,b,a+stride,b,b+stride,a+stride);
  }
  g.setIndex(faces);g.setAttribute('position',pos);
  const obj=mesh(parent,g,color,alpha),p=new T.Vector3();
  obj.frustumCulled=false;
  function update(t:number){
    for(let j=0,k=0;j<=m;j++)for(let i=0;i<stride;i++){
      sample(i/n,j/m,t,p);pos.setXYZ(k++,p.x,p.y,p.z);
    }
    pos.needsUpdate=true;g.computeVertexNormals();
  }
  update(0);
  return {obj,update};
}

export function curve(points:P[]){
  const spline=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return (v:number,_t:number,p:T.Vector3)=>{spline.getPoint(v,p)};
}
type Axis=(v:number,t:number,p:T.Vector3)=>void;
type Width=number|((v:number,t:number)=>number);
// Transport a local frame along each strand. Reinitialise it at every pose,
// so the cross section cannot retain any twist from a previous seek.
export function cable(parent:T.Object3D,color:number,axis:Axis,width:Width,steps=28,sides=9,alpha=1,depth?:Width,guide:P=[1,0,0]){
  const a=new T.Vector3(),b=new T.Vector3(),tangent=new T.Vector3(),first=new T.Vector3(),second=new T.Vector3(),o=new T.Vector3();
  let w=0,h=0;
  return sheet(parent,color,sides,steps,(u,v,t,p)=>{
    if(u===0){
      axis(v,t,o);axis(Math.min(1,v+.001),t,b);axis(Math.max(0,v-.001),t,a);
      tangent.subVectors(b,a).normalize();
      if(v===0)first.set(...guide);
      if(Math.abs(first.dot(tangent))>.98)first.set(0,1,0);
      if(Math.abs(first.dot(tangent))>.98)first.set(0,0,1);
      first.addScaledVector(tangent,-first.dot(tangent)).normalize();
      second.crossVectors(tangent,first);
      w=typeof width==='number'?width:width(v,t);
      h=typeof depth==='function'?depth(v,t):depth??w;
    }
    p.copy(o).addScaledVector(first,w*cos(TAU*u)).addScaledVector(second,h*sin(TAU*u));
  },alpha,true);
}

// Cut a regional working section at exact transverse planes. Interpolate
// the supplied HRA normals, grain coordinates, and baked cavity shading.
function clip(g:T.BufferGeometry,lo:number,hi:number,seal:boolean){
  const channels=Object.entries(g.attributes);
  const out=channels.map(()=>[] as number[]), idx=g.index!.array;
  const points=g.getAttribute('position'), cache=new Map<number,number>();
  const faces:number[]=[];
  const y=(i:number)=>points.getY(i)*1000;
  function vertex(i:number,j=i,u=0){
    if(i===j&&cache.has(i))return cache.get(i)!;
    const id=out[0].length/channels[0][1].itemSize;
    if(i===j)cache.set(i,id);
    channels.forEach(([,a],k)=>{
      for(let l=0;l<a.itemSize;l++)out[k].push(lerp(a.getComponent(i,l),a.getComponent(j,l),u));
    });
    return id;
  }
  for(let i=0;i<idx.length;i+=3){
    const tri=[idx[i],idx[i+1],idx[i+2]],polygon:number[]=[];
    for(let k=0;k<3;k++){
      const a=tri[k],b=tri[(k+1)%3],ya=y(a),yb=y(b);
      if(ya>=lo&&ya<=hi)polygon.push(vertex(a));
      for(const h of ya<yb?[lo,hi]:[hi,lo]){
        if((ya-h)*(yb-h)<0)polygon.push(vertex(a,b,(h-ya)/(yb-ya)));
      }
    }
    for(let j=2;j<polygon.length;j++)faces.push(polygon[0],polygon[j-1],polygon[j]);
  }
  // Only seal a single closed contour of a cut bone. Never bridge gaps
  // between separate anatomical parts or span the carpal tunnel itself.
  if(seal){
    const xyz=out[channels.findIndex(([name])=>name==='position')];
    for(const h of [lo,hi]){
      const next=new Map<string,number>(),vertexAt=new Map<string,number>();
      const key=(i:number)=>Math.fround(xyz[3*i])+','+Math.fround(xyz[3*i+2]);
      const cut=(i:number)=>Math.abs(xyz[3*i+1]*1000-h)<1e-5;
      for(let i=0;i<faces.length;i+=3)for(let k=0;k<3;k++){
        const u=faces[i+k],v=faces[i+(k+1)%3];
        if(cut(u)&&cut(v)&&key(u)!==key(v)){
          next.set(key(u),v);
          vertexAt.set(key(u),u);
        }
      }
      if(next.size<3)continue;
      const start=vertexAt.keys().next().value!;
      let id=start;
      const border:number[]=[];
      while(next.has(id)){
        border.push(vertexAt.get(id)!);
        const other=next.get(id)!;
        next.delete(id);id=key(other);
      }
      if(id!==start||next.size)continue;
      const outline=border.map(i=>new T.Vector2(xyz[3*i],xyz[3*i+2]));
      const cap=T.ShapeUtils.triangulateShape(outline,[]);
      const offset=xyz.length/3;
      for(const idx of border)channels.forEach(([name,a],n)=>{
        const data=out[n];
        if(name==='normal')data.push(0,h===lo?-1:1,0);
        else for(let j=0;j<a.itemSize;j++)data.push(data[idx*a.itemSize+j]);
      });
      for(const [a,b,c] of cap){
        faces.push(offset+a,offset+(h===lo?b:c),offset+(h===lo?c:b));
      }
    }
  }
  g.setIndex(faces);
  channels.forEach(([k,a],i)=>g.setAttribute(k,new T.Float32BufferAttribute(out[i],a.itemSize)));
}

// Atlas working coordinates are millimetres. The original mesh still shades
// its undeformed surface in metres.
export function native(root:T.Object3D,parts:ReadonlyMap<string,T.Mesh>,id:string,color:number,alpha=1,limits?:[number,number],seal=false){
  const obj=parts.get(id);
  if(!obj)throw Error('Missing atlas part '+id);
  if(limits){
    clip(obj.geometry,...limits,seal);
    if(!obj.geometry.getAttribute('position').count||!obj.geometry.index?.count){
      obj.removeFromParent();
      obj.visible=false;
      return obj;
    }
  }
  const mat=obj.material as T.MeshStandardMaterial;
  mat.color.setHex(color);mat.opacity=alpha;mat.transparent=alpha<1;mat.depthWrite=alpha>=1;
  if(alpha<1)mat.side=T.FrontSide;
  obj.scale.setScalar(1000);obj.frustumCulled=false;
  root.add(obj);return obj;
}
export function warp(obj:T.Mesh,fn:(p:T.Vector3,t:number)=>void){
  const geo=obj.geometry,a=geo.getAttribute('position') as T.BufferAttribute;
  const orig=new Float32Array(a.array),v=new T.Vector3();
  if(geo.getAttribute('restPosition')===a)geo.setAttribute('restPosition',a.clone());
  a.setUsage(T.DynamicDrawUsage);
  return (t:number)=>{
    for(let i=0;i<a.count;i++){
      v.fromArray(orig,i*3).multiplyScalar(1000);fn(v,t);a.setXYZ(i,v.x/1000,v.y/1000,v.z/1000);
    }
    a.needsUpdate=true;geo.computeVertexNormals();
  };
}

// Anchor the footprint and the muscle-to-tendon transition to the actual
// atlas surface, keeping each vertex's original tissue identity under load.
export function pigment(m:T.Mesh,bg:number,fg:number,weight:(x:number,y:number,z:number)=>number){
  const a=m.geometry.getAttribute('position'),mask=new Float32Array(a.count);
  const c=new T.Color(bg),d=new T.Color(fg);
  for(let i=0;i<a.count;i++)mask[i]=weight(1000*a.getX(i),1000*a.getY(i),1000*a.getZ(i));
  const mat=m.material as T.MeshStandardMaterial;
  mat.color.setHex(0xffffff);mat.vertexColors=true;mat.needsUpdate=true;
  const buf=new T.BufferAttribute(new Float32Array(3*a.count),3);
  m.geometry.setAttribute('color',buf);
  let last=-1;
  const apply=(v:number)=>{
    if(last===v)return;
    last=v;
    for(let i=0;i<a.count;i++){
      const k=mask[i]*v;
      buf.setXYZ(i,lerp(c.r,d.r,k),lerp(c.g,d.g,k),lerp(c.b,d.b,k));
    }
    buf.needsUpdate=true;
  };
  apply(1);return apply;
}
