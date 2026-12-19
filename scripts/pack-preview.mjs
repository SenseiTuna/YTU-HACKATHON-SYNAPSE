// Temporary levels of detail. The originals and the exam always use full resolution.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { MeshoptSimplifier } from 'meshoptimizer';
import { previewLayers, unpack, layerSize } from '../src/systems/geometry.ts';
import { practicals } from '../src/systems/practicals.ts';

await MeshoptSimplifier.ready;
function simplify(parts, raw, ratio) {
  const mini=[],buffers=[];
  const {positions,indices,spans}=unpack(parts,Uint8Array.from(raw).buffer);
  let offset=0;
  for (const {part,vertex,index} of spans) {
    const pos=positions.subarray(vertex*3,(vertex+part.vertexCount)*3);
    const faces=indices.slice(index,index+part.indexCount).map(n=>n-vertex);
    // Imported seams sometimes duplicate the same point with different normals.
    if (ratio===100) {
      const unique=new Map();
      for (let i=0;i<faces.length;i++) {
        const n=faces[i], at=offset+n*6;
        const point=raw.readUIntLE(at,6);
        if (!unique.has(point)) unique.set(point,n);
        faces[i]=unique.get(point);
      }
    }
    const target=Math.max(48,3*Math.floor(part.indexCount/ratio));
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
  return {mini,buffers};
}
function encode(mini,buffers) {
  const meta=Buffer.from(JSON.stringify(mini));
  const prefix=Buffer.alloc(4);
  prefix.writeUInt32LE(meta.length);
  return gzipSync(Buffer.concat([prefix,meta,...buffers]),{level:9});
}
for (const body of ['male','female']) {
  const root = 'public/anatomy/'+body+'/';
  const {parts}=JSON.parse(readFileSync(root+'index.json'));
  const mini=[],buffers=[];
  for (const system of previewLayers) {
    const group=parts.filter(p=>p.system===system);
    if (!group.length) continue;
    const result=simplify(group,gunzipSync(readFileSync(root+system+'.bin')),120);
    mini.push(...result.mini);
    buffers.push(...result.buffers);
  }
  const pack=encode(mini,buffers);
  writeFileSync(root+'preview.bin',pack);
  console.log(body, mini.length, 'meshes',mini.reduce((sum,p)=>sum+p.indexCount/3,0),'triangles',pack.length,'bytes');
}
const root='public/anatomy/';
mkdirSync(root+'quick',{recursive:true});
for (const {id} of practicals) {
  const file=readFileSync(root+'study/'+id+'.bin');
  if (file.length<190000) continue;
  const raw=gunzipSync(file);
  const end=4+raw.readUInt32LE(0);
  const {mini,buffers}=simplify(JSON.parse(raw.subarray(4,end)),raw.subarray(end),100);
  const pack=encode(mini,buffers);
  if(pack.length>file.length*.25) { console.log('skip',id,pack.length,'/',file.length); continue; }
  writeFileSync(root+'quick/'+id+'.bin',pack);
  console.log(id,pack.length,'/',file.length);
}
