import * as T from 'three';
import { anatomy, ease, Fibres, pigment, v } from '../g03.ts';

export const fovea=v(-35.4,1557.6,2.399),lens=v(-35.76,1558.06,20.81);

// Clip each crossing triangle, including its normals and cavity data.
// Preserve the true pupil, limbus, layered wall and local retinal contours.
function section(geo:T.BufferGeometry,plane:number){
  const pos=geo.attributes.position,normal=geo.attributes.normal,shade=geo.attributes.shade;
  const original=geo.index!,xyz:number[]=[],n:number[]=[],s:number[]=[],tri:number[]=[];
  const map=new Map<number,number>();
  function point(a:number,b=a,u=0){
    if(a===b&&map.has(a))return map.get(a)!;
    const i=s.length;
    if(a===b)map.set(a,i);
    xyz.push(...v().fromBufferAttribute(pos,a).lerp(v().fromBufferAttribute(pos,b),u).toArray());
    n.push(...v().fromBufferAttribute(normal,a).lerp(v().fromBufferAttribute(normal,b),u).normalize().toArray());
    s.push(T.MathUtils.lerp(shade.getX(a),shade.getX(b),u));
    return i;
  }
  for(let i=0;i<original.count;i+=3){
    const polygon:number[]=[];
    for(let j=0;j<3;j++){
      const a=original.getX(i+j),b=original.getX(i+(j+1)%3);
      const x=pos.getX(a)*1000-plane,y=pos.getX(b)*1000-plane;
      if(x>=0)polygon.push(point(a));
      if((x<0)!==(y<0))polygon.push(point(a,b,x/(x-y)));
    }
    for(let j=2;j<polygon.length;j++)tri.push(polygon[0],polygon[j-1],polygon[j]);
  }
  const rest=new T.Float32BufferAttribute(xyz,3);
  geo.setAttribute('restPosition',rest);
  geo.setAttribute('position',rest.clone());
  geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  geo.setAttribute('shade',new T.Float32BufferAttribute(s,1));
  geo.setIndex(tri);
  geo.computeBoundingSphere();
}

// Retinal arcades are examples. Project their branches back onto the
// dissected inner wall rather than drawing straight chords across the eye.
function arcades(root:T.Group,retina:T.Mesh){
  retina.updateMatrixWorld(true);
  const ray=new T.Raycaster(),centre=v(-35.32,1557.97,12.7);
  const project=(angle:number,azimuth:number)=>{
    const d=v(Math.cos(azimuth)*Math.sin(angle),Math.sin(azimuth)*Math.sin(angle),-Math.cos(angle));
    ray.set(centre,d);
    const hit=ray.intersectObject(retina,false)[0];
    return centre.clone().addScaledVector(d,(hit?.distance??10.3)-.095);
  };
  const tree=new Fibres();
  for(const sign of [1,-1]){
    for(let j=0;j<3;j++){
      const at=(u:number)=>project(.348+u*(1.65-.14*j),sign*(.073+(1.25-.53*j)*ease(-.16,.8,u)));
      tree.add(Array.from({length:18},(_,k)=>at(k/17)),.099,.018,40);
      for(let k=1;k<=5;k++){
        const u=.13*k,angle=.348+u*(1.65-.14*j);
        const a=sign*(.073+(1.25-.53*j)*ease(-.16,.8,u)),bend=sign*(k%2?1:-1)*.24;
        tree.add([at(u),project(angle+.087,a+bend*.64),project(angle+.225,a+bend)],.045,.009,8,5);
      }
    }
  }
  return tree.mesh(root,pigment(0x80262a));
}

const tissues:Record<number,[number,number]>={
  20:[0xb3553c,1],21:[0x792334,1],22:[0xb77829,1],23:[0xf2bc82,1],26:[0xead9bf,1],
  29:[0x8a3f27,1],30:[0xefe0ae,.67],33:[0xc3e4df,.36],36:[0x9b5536,1],39:[0x377875,1],41:[0x82bbcd,.58],
};
export function dissect(root:T.Group,parts:ReadonlyMap<string,T.Mesh>){
  const posterior:T.Mesh[]=[];
  for(const [key,m] of parts){
    const id=+key.slice(4),mat=anatomy(root,key,m,...tissues[id]);
    if(id!==33)section(m.geometry,id<=26?-35.84:-35.72);
    mat.side=T.DoubleSide;
    if(id===33||id===41){mat.roughness=.19;m.renderOrder=3}
    if(id<=26)posterior.push(m);
  }
  const vessels=arcades(root,parts.get('HRAF0020')!);
  const deform=[...posterior,vessels].map(m=>{
    const scale=m.scale.x,pos=m.geometry.attributes.position;
    const offsets=new Float32Array(pos.count),original=new Float32Array(pos.count);
    for(let i=0;i<pos.count;i++){
      original[i]=pos.getZ(i);
      offsets[i]=(1-ease(2.75,20,original[i]*scale))/scale;
    }
    m.frustumCulled=false;
    return (stretch:number)=>{
      for(let i=0;i<pos.count;i++)pos.setZ(i,original[i]-stretch*offsets[i]);
      pos.needsUpdate=true;
      m.geometry.computeVertexNormals();
    };
  });
  return (extension:number)=>{for(const deformWall of deform)deformWall(extension)};
}

// Cylinders follow the incident, refracted and outgoing segments exactly.
// Reuse one allocation even when the number of visible rays changes.
export function light(root:T.Group,count:number,color:number,opacity:number){
  const mat=pigment(color,opacity);
  mat.emissive.setHex(color);mat.emissiveIntensity=.39;
  const mesh=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,8),mat,count);
  mesh.frustumCulled=false;mesh.renderOrder=5;
  root.add(mesh);
  const obj=new T.Object3D(),dir=v(),up=v(0,1,0);
  return {
    start(alpha=opacity){
      mesh.count=0;
      mesh.instanceMatrix.array.fill(0);
      mat.opacity=alpha;
    },
    segment(a:T.Vector3,b:T.Vector3,r:number){
      dir.subVectors(b,a);
      const d=dir.length();
      if(d<.0001||r<.00001)return;
      obj.position.lerpVectors(a,b,.5);
      obj.quaternion.setFromUnitVectors(up,dir.normalize());
      obj.scale.set(r,d+.003,r);
      obj.updateMatrix();
      mesh.setMatrixAt(mesh.count++,obj.matrix);
    },
    finish(){mesh.instanceMatrix.needsUpdate=true},
  };
}
