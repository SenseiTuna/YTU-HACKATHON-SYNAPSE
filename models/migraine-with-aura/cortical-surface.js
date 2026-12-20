import * as T from 'three';
import { dissect, tone } from '../../src/models/epilepsy/atlas.ts';
import right from './right.json';

// Looking from the midline at the right hemisphere. Screen right is posterior.
// Retain the HRA mesh, including the cuneus and lingual gyrus on opposite
// banks of the calcarine sulcus. No floating ribbon across the sulci.
const mm=.019;
const cut=dissect(right,(x,y,z)=>[-z*mm,y*mm,x*mm]);
const occipital=id=>id>=292 && id<=297;
const visual=id=>id===292||id===293||id===294;
const cortex=cut(occipital), surround=cut(id=>!occipital(id));
const shade=p=>.75+.27*T.MathUtils.smoothstep(p.z,-.45,0);
tone(surround,id=>id===253?'#d8c9ae':id>=251&&id<=256?'#bcae97':
  id===232?'#c49581':id===262||id>=308?'#977a73':'#b28a7f',shade);
tone(cortex,id=>id===293?'#d89986':id===294?'#c68274':'#c48e80',shade);

const p=cortex.attributes.position,region=cortex.attributes.region;
const param=new Float32Array(p.count*2);
const anchors={cortex:new T.Vector3(),occipital:new T.Vector3()};
const best={cortex:Infinity,occipital:Infinity};
for(let i=0;i<p.count;i++){
  const u=p.getX(i)/mm, y=p.getY(i)/mm, medial=p.getZ(i)/mm;
  // Approximate polar-to-anterior course between the sampled sulcal banks
  // in this particular specimen. This is not an individual retinotopic map.
  const center=-11-16*T.MathUtils.smoothstep(u,55,76);
  const d=y-center;
  const id=region.getX(i);
  param[2*i]=u-.012*d*d;
  param[2*i+1]=visual(id)?T.MathUtils.smoothstep(medial,-21,-10)*
    (1-T.MathUtils.smoothstep(Math.abs(d),9,16)):0;
  if(!visual(id))continue;
  for(const key of Object.keys(anchors)){
    const target=key==='cortex'?[63,-17]:[70,-6];
    const score=(u-target[0])**2+(y-target[1])**2+.35*(medial-4)**2;
    if(score<best[key]){best[key]=score;anchors[key].fromBufferAttribute(p,i)}
  }
}
cortex.setAttribute('aura',new T.BufferAttribute(param,2));
export {cortex,surround,anchors};
