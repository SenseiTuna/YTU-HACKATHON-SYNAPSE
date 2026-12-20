// Offline-only layer container. The body and study bundles use the very same
// quantized mesh bytes. Keep direct study loads unchanged, and let the offline
// body reference those bytes instead of shipping a second copy.
export const sliceMagic = 0x31534c56; // VLS1, little-endian
export type SliceTable = [name:string, spans:[to:number, from:number, length:number][]][];

export async function expandLayer(file:ArrayBuffer, size:number,
  study:(id:string)=>Promise<ArrayBuffer>):Promise<ArrayBuffer> {
  const header=new DataView(file);
  if (file.byteLength<8 || header.getUint32(0,true)!==sliceMagic) throw Error('Invalid offline layer');
  const payload=8+header.getUint32(4,true);
  if(payload>file.byteLength)throw Error('Truncated layer header');
  const table:SliceTable=JSON.parse(new TextDecoder().decode(new Uint8Array(file,8,payload-8)));
  const ranges=table.flatMap(([,spans])=>spans).sort((a,b)=>a[0]-b[0]);
  let end=0;
  for (const [to,from,len] of ranges) {
    if(![to,from,len].every(Number.isSafeInteger)||from<0||len<=0||to!==end||to+len>size)
      throw Error('Invalid layer slice');
    end=to+len;
  }
  if(end!==size)throw Error('Incomplete offline layer');
  const out=new Uint8Array(size);
  // Read one local study at a time so a large body layer doesn't keep all studies in memory.
  for (const [name,spans] of table) {
    if (name!=='' && !/^[a-z][a-z0-9-]*$/.test(name)) throw Error('Invalid local study ID');
    const bytes=name ? new Uint8Array(await study(name)) : new Uint8Array(file,payload);
    for (const [to,from,len] of spans) {
      if(from+len>bytes.length)throw Error('Missing layer bytes');
      out.set(bytes.subarray(from,from+len),to);
    }
  }
  return out.buffer;
}
