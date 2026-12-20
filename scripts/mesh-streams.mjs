import { gzipSync, gunzipSync } from 'node:zlib';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { loadTriangleDecoder, restoreMesh, streamMagic, triangleMagic } from '../src/systems/meshStreams.ts';

const [decodeJS]=await Promise.all([loadTriangleDecoder(false),MeshoptEncoder.ready,MeshoptDecoder.ready]);

// Meshopt may rotate a triangle cyclically. Two bits per triangle preserve
// the original first vertex, even for meshes containing degenerate faces.
function encodeTriangles(raw,offset,width,m){
  const indices=new Uint32Array(m), decoded=new Uint32Array(m);
  let prev=0;
  for(let i=0;i<m;i++){
    indices[i]=prev=width===2?(prev+raw.readUInt16LE(offset))&65535:(prev+raw.readUInt32LE(offset))>>>0;
    offset+=width;
  }
  const block=MeshoptEncoder.encodeIndexBuffer(new Uint8Array(indices.buffer),m,4);
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(decoded.buffer),m,4,block);
  const bytes=Buffer.alloc(4+block.length+Math.ceil(m/12));
  bytes.writeUInt32LE(block.length);
  bytes.set(block,4);
  for(let i=0,face=0;i<m;i+=3,face++){
    let r=0;
    while(r<3 && (indices[i]!==decoded[i+r] || indices[i+1]!==decoded[i+(r+1)%3] ||
        indices[i+2]!==decoded[i+(r+2)%3]))r++;
    if(r===3)throw Error('Unexpected triangle order');
    bytes[4+block.length+(face>>2)]|=r<<((face&3)*2);
  }
  return bytes;
}

// Store low and high bytes separately, with differences along each axis.
// Input indices are already delta-coded. The caller retains the smaller file.
export function compactMesh(raw, prefix, parts, original){
  if(!parts.length || original.length<4096)return original;
  const first=12+8*parts.length;
  const packed=Buffer.alloc(first+raw.length);
  packed.writeUInt32LE(streamMagic,0);
  packed.writeUInt32LE(prefix,4);
  packed.writeUInt32LE(parts.length,8);
  raw.copy(packed,first,0,prefix);
  const vertices=parts.reduce((n,p)=>n+p.vertexCount,0);
  let xyz=first+prefix, normal=xyz+6*vertices, index=normal+4*vertices, offset=prefix;
  const triangles=parts.every(p=>p.indexCount && p.indexCount%3===0)?[packed.subarray(0,index)]:null;
  for(const [part,{vertexCount:n,indexCount:m}] of parts.entries()){
    packed.writeUInt32LE(n,12+part*8);
    packed.writeUInt32LE(m,16+part*8);
    for(let axis=0;axis<3;axis++){
      let prev=0;
      for(let i=0;i<n;i++){
        const value=raw.readUInt16LE(offset+6*i+2*axis), delta=value-prev;
        packed[xyz+i]=delta;
        packed[xyz+n+i]=delta>>8;
        prev=value;
      }
      xyz+=n*2;
    }
    offset+=n*6;
    for(let channel=0;channel<4;channel++){
      let prev=0;
      for(let i=0;i<n;i++){
        const value=raw[offset+4*i+channel];
        packed[normal++]=value-prev;
        prev=value;
      }
    }
    offset+=n*4;
    const width=n>65535?4:2;
    if(triangles)triangles.push(encodeTriangles(raw,offset,width,m));
    for(let byte=0;byte<width;byte++){
      for(let i=0;i<m;i++)packed[index++]=raw[offset+width*i+byte];
    }
    offset+=m*width;
  }
  if(offset!==raw.length)throw Error('Mismatched mesh metadata');
  let candidate=gzipSync(packed,{level:9});
  if(triangles){
    packed.writeUInt32LE(triangleMagic,0);
    const v2=gzipSync(Buffer.concat(triangles),{level:9});
    if(v2.length<candidate.length)candidate=v2;
  }
  if(candidate.length>=original.length)return original;
  const data=Uint8Array.from(gunzipSync(candidate)).buffer;
  const codecs=[MeshoptDecoder.decodeIndexBuffer];
  if(new DataView(data).getUint32(0,true)===triangleMagic)codecs.push(decodeJS);
  for(const decode of codecs){
    const restored=restoreMesh(data,decode);
    if(!raw.equals(new Uint8Array(restored)))throw Error('Mesh stream round trip failed');
  }
  return candidate;
}
