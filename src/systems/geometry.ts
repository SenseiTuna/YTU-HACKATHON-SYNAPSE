import type { Part } from './catalog.ts';

// See scripts/pack-anatomy.mjs. Offsets depend on the manifest order within a layer.
export function unpack(parts: Part[], data: ArrayBuffer) {
  const length = parts.reduce((total, p) => total + p.vertexCount * 10 + p.indexCount * (p.vertexCount > 65535 ? 4 : 2), 0);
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

export async function loadLayer(url: string, parts: Part[], signal: AbortSignal) {
  const response = await fetch(url, {signal});
  if (!response.ok || !response.body) throw Error('Missing layer');
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  const data = await new Response(stream).arrayBuffer();
  signal.throwIfAborted();
  return unpack(parts, data);
}
