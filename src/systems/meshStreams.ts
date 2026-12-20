// Portable mesh files may group like values before gzip. This reversible
// layout keeps the same coordinates, shading, index order and original header.
import { predictShading } from './meshPrediction.ts';

export const streamMagic=0x31534d56; // VMS1
export const triangleMagic=0x32534d56; // VMS2
export const predictedMagic=0x33534d56; // VMS3, planar indices
export const predictedTriangleMagic=0x34534d56; // VMS4, meshopt indices
type Decode=typeof import('meshoptimizer/meshopt_decoder.module.js').MeshoptDecoder.decodeIndexBuffer;
declare const __PACKED_CATALOGS__:boolean;
const portable=typeof __PACKED_CATALOGS__==='undefined'||__PACKED_CATALOGS__;

export async function loadTriangleDecoder(allowWasm=typeof WebAssembly!=='undefined'):Promise<Decode>{
  if(allowWasm){
    try {
      const {MeshoptDecoder}=await import('meshoptimizer/meshopt_decoder.module.js');
      await MeshoptDecoder.ready;
      if(MeshoptDecoder.supported)return MeshoptDecoder.decodeIndexBuffer;
    } catch { /* Some WebViews block Wasm compilation. */ }
  }
  // @ts-expect-error meshoptimizer ships no types for the JavaScript decoder.
  const {MeshoptDecoder}=await import('meshoptimizer/meshopt_decoder_reference.js');
  return (target,count,width,src)=>{
    // Unlike WASM, the reference decoder does not bound its varint reads.
    // Check the v1 triangle payload between its codes and final 16-byte LUT.
    const start=1+count/3, end=src.length-16;
    let pos=start;
    for(let i=1;i<start;i++){
      const code=src[i];
      let deltas=Number((code&15)===15);
      if(code>=254){
        const aux=src[pos++];
        deltas+=Number((aux&15)===15)+Number(aux>=240);
      }
      for(let d=0;d<deltas;d++){
        const limit=Math.min(pos+5,end);
        while(pos<limit && src[pos]>=128)pos++;
        if(pos>=limit)throw Error('Invalid triangle delta');
        pos++;
      }
    }
    if(pos!==end)throw Error('Invalid triangle payload');
    MeshoptDecoder.decodeIndexBuffer(target,count,width,src);
  };
}

let decoder:Promise<Decode>|undefined;
export function restorePortableMesh(data:ArrayBuffer,signal?:AbortSignal){
  const magic=data.byteLength>=4?new DataView(data).getUint32(0,true):0;
  if(portable && (magic===triangleMagic || magic===predictedTriangleMagic)){
    return (decoder??=loadTriangleDecoder()).then(decode=>{
      if(signal?.aborted)throw new DOMException('Aborted','AbortError');
      return restoreMesh(data,decode);
    });
  }
  return restoreMesh(data);
}

export function restoreMesh(data:ArrayBuffer,decode?:Decode):ArrayBuffer {
  const header=new DataView(data);
  const magic=data.byteLength>=4?header.getUint32(0,true):0;
  const triangles=portable && (magic===triangleMagic || magic===predictedTriangleMagic);
  const predicted=portable && (magic===predictedMagic || magic===predictedTriangleMagic);
  if(!triangles && !predicted && magic!==streamMagic)return data;
  if(data.byteLength<12)throw Error('Truncated mesh streams');
  const prefix=header.getUint32(4,true), count=header.getUint32(8,true);
  // VMS3/4 insert a weighting flag and three uint16 scales per part, after
  // the usual table of counts. The original header and XYZ follow as before.
  const table=12+8*count;
  const first=table+(predicted?7*count:0);
  if(!count || first+prefix>data.byteLength)throw Error('Invalid mesh header');
  let vertices=0, indices=0, largest=0, largestPart=0;
  for(let at=12,mode=table;at<table;at+=8,mode+=7){
    const n=header.getUint32(at,true), m=header.getUint32(at+4,true);
    if(predicted && (!n || !m || m%3 || header.getUint8(mode)>1 ||
        Math.max(header.getUint16(mode+1,true),header.getUint16(mode+3,true),header.getUint16(mode+5,true))!==65535))
      throw Error('Invalid mesh prediction');
    vertices+=n;
    indices+=m*(n>65535?4:2);
    largest=Math.max(largest,m);
    largestPart=Math.max(largestPart,n);
  }
  let end=first+prefix+vertices*10;
  if(triangles){
    if(!decode)throw Error('Missing triangle decoder');
    for(let at=12;at<table;at+=8){
      const m=header.getUint32(at+4,true);
      if(!m || m%3 || end+4>data.byteLength)throw Error('Invalid triangle count');
      const length=header.getUint32(end,true);
      if(length<m/3+17 || end+4+length>data.byteLength || header.getUint8(end+4)!==0xe1)
        throw Error('Invalid triangle block');
      end+=4+length+Math.ceil(m/12);
    }
  }else end+=indices;
  if(end!==data.byteLength)throw Error('Invalid mesh lengths');
  const src=new Uint8Array(data), out=new Uint8Array(prefix+vertices*10+indices);
  out.set(src.subarray(first,first+prefix));
  const view=new DataView(out.buffer);
  const values=new Uint32Array(triangles?largest:0);
  const sums=new Float64Array(predicted?7*largestPart:0);
  let xyz=first+prefix, normal=xyz+vertices*6, index=normal+vertices*4, offset=prefix;
  for(let at=12,mode=table;at<table;at+=8,mode+=7){
    const n=header.getUint32(at,true), m=header.getUint32(at+4,true);
    const start=offset;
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
    if(!predicted)for(let channel=0;channel<4;channel++){
      let value=0;
      for(let i=0;i<n;i++)out[offset+4*i+channel]=value=(value+src[normal++])&255;
    }
    offset+=n*4;
    const width=n>65535?4:2;
    if(triangles && decode){
      const length=header.getUint32(index,true);
      index+=4;
      decode(new Uint8Array(values.buffer,0,m*4),m,4,src.subarray(index,index+length));
      index+=length;
      let prev=0;
      for(let i=0,face=0;i<m;i+=3,face++){
        const r=(src[index+(face>>2)]>>((face&3)*2))&3;
        if(r===3)throw Error('Invalid triangle rotation');
        const a=values[i+r], b=values[i+(r===2?0:r+1)], c=values[i+(r===0?2:r-1)];
        if(a>=n || b>=n || c>=n)throw Error('Invalid vertex index');
        if(width===2){
          view.setUint16(offset,a-prev,true);
          view.setUint16(offset+2,b-a,true);
          view.setUint16(offset+4,c-b,true);
        }else{
          view.setUint32(offset,a-prev,true);
          view.setUint32(offset+4,b-a,true);
          view.setUint32(offset+8,c-b,true);
        }
        prev=c;
        offset+=width*3;
      }
      index+=Math.ceil(m/12);
    }else{
      for(let byte=0;byte<width;byte++){
        for(let i=0;i<m;i++)out[offset+width*i+byte]=src[index++];
      }
      offset+=m*width;
    }
    if(predicted){
      predictShading(view,start,n,m,header,mode+1,header.getUint8(mode)===1,src.subarray(normal,normal+4*n),false,sums);
      normal+=4*n;
    }
  }
  return out.buffer;
}
