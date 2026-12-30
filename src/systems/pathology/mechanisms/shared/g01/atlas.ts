import { Color, Float32BufferAttribute, type Mesh, type MeshStandardMaterial } from 'three';
import type { P, Studio } from './tissue.ts';

// The original atlas is in metres. Keep restPosition untouched for the shared
// tissue shader. The separate writable attribute is always rebuilt from rest.
export function specimen(s:Studio, parts:ReadonlyMap<string,Mesh>) {
  return (id:number,base:string,opacity=1,alter?:(p:P,t:number,c:Color,i:number)=>P)=>{
    const m=parts.get('HRAF0'+id)!;
    s.root.add(m); m.scale.setScalar(1000);
    const mat=m.material as MeshStandardMaterial;
    mat.transparent=opacity<1; mat.opacity=opacity; mat.depthWrite=opacity===1;
    mat.color.set(base);
    if(alter) {
      const g=m.geometry,rest=g.getAttribute('position');
      const xyz=new Float32BufferAttribute(new Float32Array(rest.count*3),3);
      const rgb=new Float32BufferAttribute(new Float32Array(rest.count*3),3);
      g.setAttribute('position',xyz);g.setAttribute('color',rgb);
      mat.vertexColors=true;mat.color.set(0xffffff);
      const c=new Color(),initial=new Color(base);
      const origin:P[]=Array.from({length:rest.count},(_,i)=>[rest.getX(i)*1000,rest.getY(i)*1000,rest.getZ(i)*1000]);
      const update=(t:number)=>{
        for(let i=0;i<origin.length;i++){
          const [x,y,z]=alter(origin[i],t,c.copy(initial),i);
          xyz.setXYZ(i,x*.001,y*.001,z*.001);
          rgb.setXYZ(i,c.r,c.g,c.b);
        }
        xyz.needsUpdate=true;rgb.needsUpdate=true;g.computeVertexNormals();g.boundingSphere=null;g.boundingBox=null;
      };
      update(0);s.drive(update);
    }
    return mat;
  };
}
