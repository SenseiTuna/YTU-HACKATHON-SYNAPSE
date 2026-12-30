import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { layerSize } from '../src/systems/geometry.ts';
import { expandLayer, sliceMagic } from '../src/systems/layerSlices.ts';
import { compactMesh } from './mesh-streams.mjs';

// Both installed bundles keep these previews locally. They are standalone
// specimens with their own part lists, never references to a remote layer.
export async function portableLayers(mode,root='public/anatomy') {
  if(mode!=='hybrid' && mode!=='offline')throw Error('Invalid portable mode: '+mode);
  const output=mode==='offline'?await offlineLayers(root):compactStudies(root,false).output;
  const previews=['male/preview.bin','female/preview.bin','overview/male.bin','overview/female.bin'];
  for(const file of readdirSync(join(root,'quick')).filter(f=>f.endsWith('.bin')).sort())
    previews.push('quick/'+file);
  for(const file of previews) {
    const source=readFileSync(join(root,file)), raw=gunzipSync(source);
    const prefix=4+raw.readUInt32LE(0);
    const parts=JSON.parse(raw.subarray(4,prefix));
    // These appear during startup. Preserve the faster VMS1/2 decoding path.
    const compact=compactMesh(raw,prefix,parts,source,{predict:false});
    if(compact!==source)output.set('anatomy/'+file,compact);
  }
  return output;
}

// Both installed modes carry the same lossless local studies. Only an offline
// build needs the uncompressed parts retained to deduplicate full body layers.
function compactStudies(root,indexParts) {
  const slices=new Map(), studies=new Map(), output=new Map();
  for(const file of readdirSync(join(root,'study')).filter(f=>f.endsWith('.bin')).sort()){
    const id=file.slice(0,-4);
    const source=readFileSync(join(root,'study',file)), data=gunzipSync(source);
    let at=4+data.readUInt32LE(0);
    const parts=JSON.parse(data.subarray(4,at));
    const compact=compactMesh(data,at,parts,source);
    if(compact!==source)output.set('anatomy/study/'+file,compact);
    if(!indexParts)continue;
    studies.set(id,data);
    for(const part of parts){
      const end=at+layerSize(part);
      const previous=slices.get(part.id);
      if(!previous||studies.get(previous.id).length>data.length)
        slices.set(part.id,{id,offset:at,bytes:data.subarray(at,end)});
      at=end;
    }
    if(at!==data.length)throw Error('Invalid local study: '+file);
  }
  return {slices,studies,output};
}

// Keep web and on-demand files independent, including their URLs and checksums.
export async function offlineLayers(root='public/anatomy') {
  const {slices,studies,output}=compactStudies(root,true);
  for(const body of ['male','female']){
    const {parts}=JSON.parse(readFileSync(join(root,body,'index.json')));
    for(const [system,group] of Object.entries(Object.groupBy(parts,p=>p.system))){
      const file=body+'/'+system+'.bin';
      const source=readFileSync(join(root,file)), raw=gunzipSync(source);
      const table=new Map(), blocks=[], localParts=[];
      let offset=0,local=0;
      for(const part of group){
        const length=layerSize(part), bytes=raw.subarray(offset,offset+length);
        const ref=slices.get(part.id);
        // Never substitute a similarly named mesh, even from another version.
        const shared=ref && bytes.equals(ref.bytes);
        const id=shared?ref.id:'', start=shared?ref.offset:local;
        if(!table.has(id))table.set(id,[]);
        const spans=table.get(id), last=spans.at(-1);
        if(last && last[0]+last[2]===offset && last[1]+last[2]===start)last[2]+=length;
        else spans.push([offset,start,length]);
        if(!shared){blocks.push(bytes);localParts.push(part);local+=length;}
        offset+=length;
      }
      if(offset!==raw.length)throw Error('Invalid body layer: '+file);
      const path='anatomy/'+file;
      if(local===raw.length){
        const compact=compactMesh(raw,0,group,source);
        if(compact!==source)output.set(path,compact);
        continue;
      }
      const json=Buffer.from(JSON.stringify([...table]));
      if(8+json.length+local===raw.length)continue;
      const prefix=Buffer.alloc(8);
      prefix.writeUInt32LE(sliceMagic,0);
      prefix.writeUInt32LE(json.length,4);
      const payload=Buffer.concat([prefix,json,...blocks]);
      const packed=gzipSync(payload,{level:9});
      if(packed.length>=source.length)continue;
      const decoded=await expandLayer(Uint8Array.from(gunzipSync(packed)).buffer,raw.length,
        async id=>studies.get(id));
      if(!raw.equals(new Uint8Array(decoded)))throw Error('Changed anatomy data: '+file);
      output.set(path,compactMesh(payload,8+json.length,localParts,packed));
    }
  }
  return output;
}
