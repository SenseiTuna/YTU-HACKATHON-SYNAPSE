import type { Part } from './catalog.ts';
import { expandLayer } from './layerSlices.ts';
import { predictedMagic, predictedTriangleMagic, restorePortableMesh } from './meshStreams.ts';

declare const __PACKED_CATALOGS__:boolean;
async function decodeMesh(data:ArrayBuffer,signal:AbortSignal) {
  if(typeof __PACKED_CATALOGS__!=='undefined' && __PACKED_CATALOGS__ &&
      typeof Worker!=='undefined' && data.byteLength>=1024*1024) {
    const magic=new DataView(data).getUint32(0,true);
    if(magic===predictedMagic || magic===predictedTriangleMagic){
      const {backgroundMesh}=await import('./backgroundMesh.ts');
      const result=await backgroundMesh(data,signal);
      if(result)return result;
      if(signal.aborted)throw new DOMException('Aborted','AbortError');
    }
  }
  return restorePortableMesh(data,signal);
}

export const previewLayers = ['skeletal','borrowed','cardiac','respiratory'];

// See scripts/pack-anatomy.mjs. Offsets depend on the manifest order within a layer.
export const layerSize = (p: Part) => p.vertexCount * 10 + p.indexCount * (p.vertexCount > 65535 ? 4 : 2);
export function unpack(parts: Part[], data: ArrayBuffer) {
  const length = parts.reduce((total, p) => total + layerSize(p), 0);
  if (length !== data.byteLength) throw Error('Incomplete layer');
  const positions = new Float32Array(parts.reduce((n, p) => n + p.vertexCount * 3, 0));
  const normals = new Int8Array(positions.length);
  const shade = new Uint8Array(positions.length / 3);
  const indices = new Uint32Array(parts.reduce((n,p) => n + p.indexCount, 0));
  const bytes = new DataView(data);
  let offset = 0, vertex = 0, index = 0;
  const spans = parts.map(part => {
    const {vertexCount: count, bounds} = part;
    const span = { part, vertex, index };
    for (let i = 0; i < count; i++) {
      const n = offset + count*6 + i*4;
      for (let axis = 0; axis < 3; axis++) {
        const fraction = bytes.getUint16(offset + i*6 + axis*2, true) / 65535;
        positions[vertex*3 + axis] = bounds[axis] + fraction * (bounds[axis+3] - bounds[axis]);
        normals[vertex*3 + axis] = bytes.getInt8(n+axis);
      }
      shade[vertex++] = bytes.getUint8(n+3);
    }
    offset += count * 10;
    let prev = 0;
    for (let i = 0; i < part.indexCount; i++) {
      if (count > 65535) {
        prev = (prev + bytes.getUint32(offset, true)) >>> 0;
        offset += 4;
      } else {
        prev = (prev + bytes.getUint16(offset, true)) & 65535;
        offset += 2;
      }
      if (prev >= count) throw Error('Invalid index for ' + part.id);
      indices[index++] = span.vertex + prev;
    }
    return span;
  });
  return { positions, normals, shade, indices, spans };
}

export async function fetchBundle(url: string, signal: AbortSignal, received?:(bytes:number)=>void) {
  return decodeBundle(await fetch(url, {signal}), signal, received);
}

export async function decodeBundle(response:Response, signal:AbortSignal, received?:(bytes:number)=>void) {
  if (!response.ok) throw Error('Missing layer');
  if (response.body?.pipeThrough && typeof DecompressionStream === 'function') {
    let bytes=0;
    const input=received && typeof TransformStream==='function'
      ? response.body.pipeThrough(new TransformStream<Uint8Array<ArrayBuffer>,Uint8Array<ArrayBuffer>>({
          transform(chunk,controller) {
            received(bytes+=chunk.byteLength);
            controller.enqueue(chunk);
          },
        }))
      : response.body;
    const stream = input.pipeThrough(new DecompressionStream('gzip'));
    const data = await new Response(stream).arrayBuffer();
    if (signal.aborted) throw new DOMException('Aborted','AbortError');
    return decodeMesh(data,signal);
  }
  // Some embedded browsers have fetch but no streaming gzip decoder.
  const [{gunzipSync}, compressed] = await Promise.all([
    import('three/examples/jsm/libs/fflate.module.js'), response.arrayBuffer(),
  ]);
  if (signal.aborted) throw new DOMException('Aborted','AbortError');
  const bytes=gunzipSync(new Uint8Array(compressed));
  return decodeMesh(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer,signal);
}

export async function loadLayer(url: string, parts: Part[], signal: AbortSignal) {
  const bytes=await fetchBundle(url,signal);
  const size=parts.reduce((n,part)=>n+layerSize(part),0);
  if(bytes.byteLength===size)return unpack(parts,bytes);
  return unpack(parts,await expandLayer(bytes,size,id=>
    fetchBundle(new URL('../study/'+id+'.bin',url).href,signal)));
}

// Pack the metadata and the original, ordered system slices in one compressed file.
export function readSpecimen(data: ArrayBuffer, ids: string[]) {
  const length = new DataView(data).getUint32(0,true);
  const parts: Part[] = JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,length)));
  const remaining = new Set(ids);
  if (!parts.every(p=>remaining.delete(p.id)) || remaining.size) throw Error('Wrong specimen');
  const groups = new Map<string,Part[]>();
  for (const part of parts) {
    if (!groups.has(part.system)) groups.set(part.system,[]);
    groups.get(part.system)!.push(part);
  }
  let offset = 4 + length;
  const layers = [...groups].map(([system,pieces])=>{
    const end = offset + pieces.reduce((n,p)=>n + layerSize(p),0);
    const batch = unpack(pieces, data.slice(offset,end));
    offset = end;
    return {system,batch};
  });
  if (offset !== data.byteLength) throw Error('Unexpected specimen length');
  return layers;
}
