import { BufferAttribute, BufferGeometry } from 'three';
import type { Part } from '../catalog.ts';
import { decodeBundle, fetchBundle, layerSize, unpack } from '../geometry.ts';
import { expandLayer } from '../layerSlices.ts';
import { cachedStudy, rememberStudy } from '../loadStudy.ts';
import { practicals } from '../practicals.ts';
import type { Study } from './types.ts';

export type Surface = { id:string; group:number; geometry:BufferGeometry };

type Atlas = {
  root:string;
  packed:boolean;
  studies:Record<string,{size:number}>;
  layers:Record<string,{size:number}>;
  remote?:(path:string,signal:AbortSignal)=>Promise<Response>;
};
declare const __PACKED_CATALOGS__:boolean;

async function atlasAssets():Promise<Atlas> {
  const [{anatomyAssets,studyBundles},{layerManifest,remoteAnatomy,remoteDetail}] =
    await Promise.all([import('../assets.ts'),import('../detailStore.ts')]);
  return {root:anatomyAssets,packed:__PACKED_CATALOGS__,studies:studyBundles,
    layers:layerManifest,remote:remoteAnatomy ? remoteDetail : undefined};
}

// Use only the full specimens. Preview and quick bundles contain decimated
// geometry. The regional packs are byte-identical subsets of the body layers.
const regions = practicals.map(({id,body,items})=>({
  id,body,ids:new Set(items.flatMap(item=>item.ids)),
}));

// A single atlas has two immutable catalogues. Do not retain data from an
// aborted request, or references to a scene's editable vertex attributes.
const catalogs = new Map<string,Part[]>();
async function catalog(atlas:Atlas,body:Study['body'],signal:AbortSignal):Promise<Part[]> {
  const url = atlas.root + body + (atlas.packed ? '/catalog.bin' : '/index.json');
  const cached = catalogs.get(url);
  if(cached)return cached;
  const response=await fetch(url,{signal});
  if(!response.ok)throw Error('Missing atlas catalog: '+body);
  const {parts} = atlas.packed
    ? JSON.parse(new TextDecoder().decode(await decodeBundle(response,signal)))
    : await response.json();
  signal.throwIfAborted();
  if(!Array.isArray(parts) || !parts.length)throw Error('Invalid atlas catalog: '+body);
  if(catalogs.size>=2)catalogs.clear();
  catalogs.set(url,parts);
  return parts;
}

const cacheBytes=4*1024*1024; // Same bound as the shared study LRU.
type Pack={path:string; ids:Set<string>; parts?:Part[]; cost:number; remote?:boolean};
async function selectPacks(atlas:Atlas,body:Study['body'],wanted:Map<string,number>,signal:AbortSignal) {
  const candidates:Pack[]=[];
  const ids=[...wanted.keys()];
  for(const region of regions) {
    const size=atlas.studies[region.id]?.size;
    if(size && region.body===body && ids.some(id=>region.ids.has(id))){
      const path='study/'+region.id+'.bin';
      candidates.push({path,ids:region.ids,cost:cachedStudy(atlas.root+path)?0:size});
    }
  }
  // Self-describing studies can be opened without downloading the body
  // catalogue. This is the common path for e.g. the lungs and gallbladder.
  const full=candidates.filter(c=>ids.every(id=>c.ids.has(id))).sort((a,b)=>a.cost-b.cost);
  if(full.length)return [full[0]];

  const parts=await catalog(atlas,body,signal);
  const layers=new Map<string,Part[]>();
  for(const part of parts){
    if(!layers.has(part.system))layers.set(part.system,[]);
    layers.get(part.system)!.push(part);
  }
  const remaining = new Set(ids);
  for(const [system,group] of layers) {
    const ids=new Set(group.filter(p=>wanted.has(p.id)).map(p=>p.id));
    if(!ids.size)continue;
    for(const id of ids)remaining.delete(id);
    const path=body+'/'+system+'.bin';
    const size=atlas.layers[path]?.size;
    if(!size)throw Error('Missing atlas layer: '+path);
    const cached=Boolean(cachedStudy(atlas.root+path));
    candidates.push({path,ids,parts:group,cost:cached?0:size,remote:!cached && Boolean(atlas.remote)});
  }
  if(remaining.size)throw Error('Unknown '+body+' atlas mesh: '+[...remaining].join(', '));
  // Prefer an installed study over network. A mesh exclusive to a layer
  // forces the download, so take all of that layer's pieces in one pass.
  const selected:Pack[]=[];
  const needs=new Set(wanted.keys());
  while(needs.size){
    let best:Pack|undefined,lowest=Infinity;
    for(const pack of candidates){
      const ids=[...needs].filter(id=>pack.ids.has(id));
      if(!ids.length)continue;
      const forced=ids.some(id=>!candidates.some(c=>c!==pack && c.ids.has(id)));
      if(forced){best=pack;break;}
      const cost=pack.cost/ids.length;
      if(!best || (best.remote && !pack.remote) || (Boolean(best.remote)===Boolean(pack.remote) && cost<lowest)){
        best=pack;lowest=cost;
      }
    }
    if(!best)throw Error('Incomplete atlas');
    selected.push(best);
    for(const id of best.ids)needs.delete(id);
  }
  return selected;
}

// A typed-array loop avoids temporary boxed arrays for large cortical surfaces.
function normalized(values:Int8Array|Uint8Array,max:number) {
  const output=new Float32Array(values.length);
  for(let i=0;i<values.length;i++)output[i]=values[i]/max;
  return output;
}

function readPack(data:ArrayBuffer,pack:Pack,needed:Map<string,number>,output:Map<string,Surface>,cachePrefix?:string){
  const slices=new Map<string,ArrayBuffer>();
  let offset=0;
  let parts=pack.parts;
  if(!parts){
    offset=4+new DataView(data).getUint32(0,true);
    const list:Part[]=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,offset-4)));
    if(new Set(list.map(p=>p.id)).size!==pack.ids.size || list.length!==pack.ids.size ||
        !list.every(p=>pack.ids.has(p.id)))throw Error('Wrong atlas study');
    parts=list;
  }
  for(const part of parts){
    const end=offset+layerSize(part);
    const group=needed.get(part.id);
    if(group!==undefined && !output.has(part.id)){
      // Decoding one part at a time preserves the original local triangle
      // indices and bounds while allowing the surrounding layer to be freed.
      const slice=data.slice(offset,end);
      if(cachePrefix && slice.byteLength<=cacheBytes)slices.set(cachePrefix+part.id,slice);
      const {positions,normals,shade,indices}=unpack([part],slice);
      const geometry=new BufferGeometry();
      geometry.setAttribute('position',new BufferAttribute(positions,3));
      geometry.setAttribute('normal',new BufferAttribute(normalized(normals,127),3));
      geometry.setAttribute('shade',new BufferAttribute(normalized(shade,255),1));
      geometry.setIndex(new BufferAttribute(indices,1));
      output.set(part.id,{id:part.id,group,geometry});
    }
    offset=end;
  }
  if(offset!==data.byteLength)throw Error('Unexpected size for '+pack.path);
  for(const [key,slice] of slices)rememberStudy(key,slice);
}

export async function loadSurfaces(study:Study,signal:AbortSignal,assets?:Atlas):Promise<Surface[]> {
  signal.throwIfAborted();
  const wanted=new Map<string,number>();
  study.groups.forEach(({ids},group)=>ids.forEach(id=>{
    if(wanted.has(id))throw Error('Repeated atlas mesh: '+id);
    wanted.set(id,group);
  }));
  if(!wanted.size)throw Error('Empty atlas study');
  const atlas=assets??await atlasAssets();
  signal.throwIfAborted();
  const selected=await selectPacks(atlas,study.body,wanted,signal);
  const output=new Map<string,Surface>();
  try{
    // One decoded pack in flight limits peak memory on phones. Share the
    // existing four MiB LRU of immutable bytes with the anatomy viewer.
    for(const pack of selected){
      signal.throwIfAborted();
      const url=atlas.root+pack.path;
      // Large layers exceed the LRU budget. Keep just the requested slices,
      // e.g. the same dental arch across two oral pathology studies.
      if(pack.parts){
        for(const part of pack.parts)if(pack.ids.has(part.id) && !output.has(part.id)){
          const slice=cachedStudy(url+'#'+part.id);
          if(slice)readPack(slice,{...pack,parts:[part]},wanted,output);
        }
        if([...pack.ids].every(id=>output.has(id)))continue;
      }
      const cached=cachedStudy(url);
      let bytes=cached ?? (pack.parts && atlas.remote
        ? await decodeBundle(await atlas.remote(pack.path,signal),signal)
        : await fetchBundle(url,signal));
      if(pack.parts && atlas.packed){
        const size=pack.parts.reduce((n,p)=>n+layerSize(p),0);
        if(bytes.byteLength!==size)bytes=await expandLayer(bytes,size,async id=>{
          const source=atlas.root+'study/'+id+'.bin';
          return cachedStudy(source)??fetchBundle(source,signal);
        });
      }
      signal.throwIfAborted();
      const large=bytes.byteLength>cacheBytes;
      readPack(bytes,pack,wanted,output,large ? url+'#' : undefined);
      if(!cached && !large)rememberStudy(url,bytes);
    }
    if(output.size!==wanted.size)throw Error('Missing pathology surfaces');
    return [...wanted.keys()].map(id=>output.get(id)!);
  } catch(error) {
    for(const {geometry} of output.values())geometry.dispose();
    throw error;
  }
}
