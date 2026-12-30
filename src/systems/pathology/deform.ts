import { Box3, Color, Float32BufferAttribute, Mesh, Vector3, type MeshStandardMaterial } from 'three';
import type { Study, Effect } from './types.ts';
import type { Surface } from './load.ts';

export function groupBounds(study:Study, surfaces:Surface[]) {
  const boxes=study.groups.map(()=>new Box3());
  for (const {geometry,group} of surfaces) {
    geometry.computeBoundingBox();
    boxes[group].union(geometry.boundingBox!);
  }
  if(boxes.some(b=>b.isEmpty())) throw Error('Empty anatomical group');
  return boxes;
}

// Preserve the reference coordinates. Only masks with actual position changes
// get a second set of normals. Three interpolates the targets on the GPU.
export function specimenMesh(surface:Surface, paint:MeshStandardMaterial, bounds:Box3, effects:Effect[]) {
  const {geometry}=surface;
  const pos=geometry.getAttribute('position'), n=pos.count;
  const base=new Float32Array(3*n).fill(1);
  geometry.setAttribute('color',new Float32BufferAttribute(base,3));
  geometry.setAttribute('restPosition',pos);
  const pulse=effects.some(e=>e.pulse);
  if(effects.length) {
    const points=new Float32Array(pos.array), colours=base.slice();
    const beat=pulse?new Float32Array(3*n):null;
    const middle=bounds.getCenter(new Vector3());
    let moved=false;
    for(const effect of effects) {
      const {scale, shift, radius, strength=.72}=effect;
      const origin=effect.center??middle.toArray();
      const pigment=effect.color?new Color(effect.color):null;
      const materialColor=paint.color.toArray();
      const tint=pigment?.toArray().map((v,k)=>v/Math.max(.001,materialColor[k]));
      for(let i=0;i<points.length;i+=3) {
        let w=1;
        if(radius) {
          const d=Math.hypot((pos.array[i]-origin[0])/radius[0], (pos.array[i+1]-origin[1])/radius[1],
            (pos.array[i+2]-origin[2])/radius[2]);
          if(d>=1) continue;
          w=(1-d)*(1-d)*(1+2*d);
        }
        for(let k=0;k<3;k++) {
          const distance=pos.array[i+k]-origin[k];
          if(tint) colours[i+k]+=(tint[k]-colours[i+k])*strength*w;
          if(shift||scale) {
            points[i+k]+=((shift?.[k]??0)+(scale?.[k]??0)*distance)*w;
            moved=true;
          }
          if(beat && effect.pulse) beat[i+k]+=distance*effect.pulse*w;
        }
      }
    }
    const target=new Float32BufferAttribute(points,3);
    const reference=geometry.getAttribute('normal');
    if(moved) {
      geometry.setAttribute('position',target);
      geometry.setAttribute('normal',new Float32BufferAttribute(new Float32Array(points.length),3));
      geometry.computeVertexNormals();
      const normal=geometry.getAttribute('normal');
      geometry.setAttribute('normal',reference);
      geometry.setAttribute('position',pos);
      geometry.morphAttributes.normal=beat?[normal,reference]:[normal];
    }
    geometry.morphAttributes.position=[target];
    const attr=new Float32BufferAttribute(colours,3);
    geometry.morphAttributes.color=[attr];
    if(beat) {
      for(let i=0;i<beat.length;i++)beat[i]+=pos.array[i];
      geometry.morphAttributes.position.push(new Float32BufferAttribute(beat,3));
      geometry.morphAttributes.color.push(geometry.getAttribute('color'));
    }
    geometry.computeBoundingSphere();
  }
  const mesh=new Mesh(geometry,paint);
  mesh.userData.group=surface.group;
  mesh.name=surface.id;
  return mesh;
}
