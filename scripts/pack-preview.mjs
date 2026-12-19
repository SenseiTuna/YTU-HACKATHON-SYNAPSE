// A temporary level of detail for the body only. All original layer files and
// the study specimens are kept at their original resolution.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { MeshoptSimplifier } from 'meshoptimizer';
import { previewLayers, unpack, layerSize } from '../src/systems/geometry.ts';

await MeshoptSimplifier.ready;
for (const body of ['male','female']) {
  const root = 'public/anatomy/'+body+'/';
  const {parts}=JSON.parse(readFileSync(root+'index.json'));
  const mini=[],buffers=[];
  for (const system of previewLayers) {
    const group=parts.filter(p=>p.system===system);
    if (!group.length) continue;
    const raw=gunzipSync(readFileSync(root+system+'.bin'));
    const {positions,indices,spans}=unpack(group,Uint8Array.from(raw).buffer);
    let offset=0;
    for (const {part,vertex,index} of spans) {
      const pos=positions.subarray(vertex*3,(vertex+part.vertexCount)*3);
      const faces=indices.slice(index,index+part.indexCount).map(n=>n-vertex);
      const target=Math.max(48,3*Math.floor(part.indexCount/120));
      const [simple]=MeshoptSimplifier.simplify(faces,pos,3,target,.042);
      const idx=simple.length?simple:faces;
      const [remap,count]=MeshoptSimplifier.compactMesh(idx);
      const detail={...part,vertexCount:count,indexCount:idx.length};
      if(!count||count>65535)throw Error(part.id);
      const buf=Buffer.alloc(layerSize(detail));
      remap.forEach((n,i)=>{
        if (n>=count) return;
        const a=offset+i*6,b=offset+part.vertexCount*6+i*4;
        raw.copy(buf,n*6,a,a+6);
        raw.copy(buf,count*6+n*4,b,b+4);
      });
      let prev=0;
      idx.forEach((n,i)=>{
        buf.writeUInt16LE((n-prev)&65535,10*count+i*2);
        prev=n;
      });
      mini.push(detail);
      buffers.push(buf);
      offset+=layerSize(part);
    }
  }
  const meta=Buffer.from(JSON.stringify(mini));
  const prefix=Buffer.alloc(4);
  prefix.writeUInt32LE(meta.length);
  const pack=gzipSync(Buffer.concat([prefix,meta,...buffers]),{level:9});
  writeFileSync(root+'preview.bin',pack);
  console.log(body, mini.length, 'meshes',mini.reduce((sum,p)=>sum+p.indexCount/3,0),'triangles',pack.length,'bytes');
}
