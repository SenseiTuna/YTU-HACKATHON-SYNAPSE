import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { readSpecimen } from '../src/systems/geometry.ts';
import type { Aspect, Practical } from '../src/systems/practicals.ts';

// Independent orthographic raster of each specimen. Use the point deepest inside
// the visible answer, rather than hard-coded browser coordinates or a test-only picker.
export function specimen(station:Practical) {
  const file='public/anatomy/study/'+station.id+'.bin';
  const meshes=readSpecimen(Uint8Array.from(gunzipSync(readFileSync(file))).buffer,station.items.flatMap(s=>s.ids));
  return meshes.flatMap(({batch:{positions,indices,spans}})=>spans.map(({part,vertex,index})=>{
    const item=station.items.findIndex(s=>s.ids.includes(part.id));
    return {part,vertex,positions,indices:indices.subarray(index,index+part.indexCount),item};
  }));
}
type Pieces = ReturnType<typeof specimen>;
const project:Record<Aspect,[number,number,number]> = {
  front:[1,2,3], back:[-1,2,-3], right:[3,2,-1], left:[-3,2,1], superior:[1,-3,2],
};
export function answerPoint(pieces:Pieces, station:Practical, i:number, width:number, height:number, side?:Aspect) {
  const item=station.items[i];
  const shown=pieces.filter(p=>!item.uncover?.includes(p.part.id));
  const [u,v,d]=project[side ?? item.aspect ?? station.aspect ?? 'front'];
  const bounds=(k:number)=>{
    const j=Math.abs(k)-1;
    const min=Math.min(...shown.map(p=>p.part.bounds[j]));
    const max=Math.max(...shown.map(p=>p.part.bounds[j+3]));
    return {centre:(min+max)*Math.sign(k)/2, span:Math.max(.009,max-min)*1.12};
  };
  const x=bounds(u), y=bounds(v);
  const scale=Math.min(320*height,(height-Math.min(162,height*.39))/y.span,.91*width/x.span);
  const stride=Math.ceil(width), h=Math.ceil(height);
  const z=new Float32Array(stride*h).fill(-Infinity);
  const mask=new Uint16Array(stride*h);
  for(const mesh of shown){
    const {part,positions,indices,vertex}=mesh;
    const projected=new Float64Array(3*part.vertexCount);
    for(let m=0;m<projected.length;m+=3){
      const coord=(k:number)=>positions[3*vertex+m+Math.abs(k)-1]*Math.sign(k);
      projected[m]=width/2+scale*(coord(u)-x.centre);
      projected[m+1]=height/2-scale*(coord(v)-y.centre);
      projected[m+2]=coord(d);
    }
    for(let t=0;t<indices.length;t+=3){
      const a=3*(indices[t]-vertex), b=3*(indices[t+1]-vertex), c=3*(indices[t+2]-vertex);
      const ax=projected[a], ay=projected[a+1], bx=projected[b], by=projected[b+1], cx=projected[c], cy=projected[c+1];
      const div=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
      if(Math.abs(div)<1e-8) continue;
      const right=Math.max(ax,bx,cx), bottom=Math.max(ay,by,cy);
      for(let py=Math.ceil(Math.min(ay,by,cy));py<=bottom;py++){
        for(let px=Math.ceil(Math.min(ax,bx,cx));px<=right;px++){
          const pa=((by-cy)*(px-cx)+(cx-bx)*(py-cy))/div;
          const pb=((cy-ay)*(px-cx)+(ax-cx)*(py-cy))/div;
          if(pa<0||pb<0||pa+pb>1) continue;
          const depth=pa*projected[a+2]+pb*projected[b+2]+(1-pa-pb)*projected[c+2];
          const idx=py*stride+px;
          if(depth>z[idx]) { z[idx]=depth; mask[idx]=mesh.item===i?1:0; }
        }
      }
    }
  }
  let best=0;
  for(let j=stride;j<mask.length-stride;j++) if(mask[j]) mask[j]=1+Math.min(mask[j-1],mask[j-stride]);
  for(let j=mask.length-stride-1;j>=stride;j--) if(mask[j]) {
    mask[j]=Math.min(mask[j],1+mask[j+1],1+mask[j+stride]);
    if(mask[j]>mask[best])best=j;
  }
  return {x:best%stride,y:Math.floor(best/stride),radius:mask[best]};
}
