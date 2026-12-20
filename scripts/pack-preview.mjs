// General views use reduced geometry. Explicit layers and exams use the originals.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { previewLayers, unpack, layerSize } from '../src/systems/geometry.ts';
import { presetLayers } from '../src/systems/catalog.ts';
import { practicals } from '../src/systems/practicals.ts';

await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready]);
function simplify(parts, raw, ratio, overview=false) {
  const mini=[],buffers=[];
  const {positions,indices,spans}=unpack(parts,Uint8Array.from(raw).buffer);
  let offset=0;
  for (const {part,vertex,index} of spans) {
    const pos=positions.subarray(vertex*3,(vertex+part.vertexCount)*3);
    let faces=indices.slice(index,index+part.indexCount).map(n=>n-vertex);
    // Imported seams sometimes duplicate the same point with different normals.
    {
      const unique=new Map();
      for (let i=0;i<faces.length;i++) {
        const n=faces[i], at=offset+n*6;
        const point=raw.readUIntLE(at,6);
        if (!unique.has(point)) unique.set(point,n);
        faces[i]=unique.get(point);
      }
    }
    if(overview) {
      let j=0;
      const seen=new Set();
      for(let i=0;i<faces.length;i+=3) {
        const a=faces[i],b=faces[i+1],c=faces[i+2];
        if(a===b || b===c || a===c) continue;
        const key=[a,b,c].sort((l,r)=>l-r).join(',');
        if(seen.has(key)) continue;
        seen.add(key);
        faces[j++]=a; faces[j++]=b; faces[j++]=c;
      }
      if(j) faces=faces.subarray(0,j);
    }
    // Preserve the silhouette and sutures where neighbouring skull bones meet.
    const skull=ratio===120 && /frontal bone|parietal bone|occipital bone|temporal bone|maxilla|mandible/i.test(part.name);
    const target=Math.min(faces.length, Math.max(48,3*Math.floor(part.indexCount/(skull?12:ratio))));
    const [simple]=MeshoptSimplifier.simplify(faces,pos,3,target,skull ? .003 : overview ? .033 : .042);
    let idx=simple.length?simple:faces;
    if(ratio!==100) {
      // Remove only flat triangles after dequantization, keeping every part.
      let j=0;
      for(let i=0;i<idx.length;i+=3) {
        const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
        const x=pos[b]-pos[a], y=pos[b+1]-pos[a+1], z=pos[b+2]-pos[a+2];
        const u=pos[c]-pos[a], v=pos[c+1]-pos[a+1], w=pos[c+2]-pos[a+2];
        if(y*w===z*v && z*u===x*w && x*v===y*u)continue;
        idx[j++]=a/3;idx[j++]=b/3;idx[j++]=c/3;
      }
      idx=idx.subarray(0,j);
    }
    const [remap,count]=ratio===100 ? MeshoptSimplifier.compactMesh(idx) : MeshoptEncoder.reorderMesh(idx,true,true);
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
  // The two disjoint files cover the default body. Never include a hidden
  // reproductive or skin layer, or duplicate the four early preview layers.
  const systems=presetLayers([...new Set(parts.map(p=>p.system))],'body');
  const detail=[],segments=[];
  for (const system of systems.filter(s=>!previewLayers.includes(s))) {
    const group=parts.filter(p=>p.system===system);
    const reduced=simplify(group,gunzipSync(readFileSync(root+system+'.bin')),80,true);
    detail.push(...reduced.mini);
    segments.push(...reduced.buffers);
  }
  const overview=encode(detail,segments);
  mkdirSync('public/anatomy/overview',{recursive:true});
  writeFileSync('public/anatomy/overview/'+body+'.bin',overview);
  console.log(body,'overview',detail.length,overview.length,'bytes');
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
