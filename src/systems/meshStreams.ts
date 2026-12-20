// Portable mesh files may group like values before gzip. This reversible
// layout keeps the same coordinates, shading, index order and original header.
export const streamMagic=0x31534d56; // VMS1
export function restoreMesh(data:ArrayBuffer):ArrayBuffer {
  const header=new DataView(data);
  if(data.byteLength<4 || header.getUint32(0,true)!==streamMagic)return data;
  if(data.byteLength<12)throw Error('Truncated mesh streams');
  const prefix=header.getUint32(4,true), count=header.getUint32(8,true);
  const first=12+8*count;
  if(!count || first+prefix>data.byteLength)throw Error('Invalid mesh header');
  let vertices=0, indices=0;
  for(let at=12;at<first;at+=8){
    const n=header.getUint32(at,true);
    vertices+=n;
    indices+=header.getUint32(at+4,true)*(n>65535?4:2);
  }
  if(first+prefix+vertices*10+indices!==data.byteLength)throw Error('Invalid mesh lengths');
  const src=new Uint8Array(data), out=new Uint8Array(data.byteLength-first);
  out.set(src.subarray(first,first+prefix));
  let xyz=first+prefix, normal=xyz+vertices*6, index=normal+vertices*4, offset=prefix;
  for(let at=12;at<first;at+=8){
    const n=header.getUint32(at,true), m=header.getUint32(at+4,true);
    for(let axis=0;axis<3;axis++){
      let value=0;
      for(let i=0, dst=offset+2*axis;i<n;i++,dst+=6){
        value=(value+src[xyz+i]+(src[xyz+n+i]<<8))&65535;
        out[dst]=value;
        out[dst+1]=value>>>8;
      }
      xyz+=n*2;
    }
    offset+=n*6;
    for(let channel=0;channel<4;channel++){
      let value=0;
      for(let i=0;i<n;i++)out[offset+4*i+channel]=value=(value+src[normal++])&255;
    }
    offset+=n*4;
    const width=n>65535?4:2;
    for(let byte=0;byte<width;byte++){
      for(let i=0;i<m;i++)out[offset+width*i+byte]=src[index++];
    }
    offset+=m*width;
  }
  return out.buffer;
}
