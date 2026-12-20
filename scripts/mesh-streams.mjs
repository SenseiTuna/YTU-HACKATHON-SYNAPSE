import { gzipSync, gunzipSync } from 'node:zlib';
import { restoreMesh, streamMagic } from '../src/systems/meshStreams.ts';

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
    for(let byte=0;byte<width;byte++){
      for(let i=0;i<m;i++)packed[index++]=raw[offset+width*i+byte];
    }
    offset+=m*width;
  }
  if(offset!==raw.length)throw Error('Mismatched mesh metadata');
  const candidate=gzipSync(packed,{level:9});
  if(candidate.length>=original.length)return original;
  const restored=restoreMesh(Uint8Array.from(gunzipSync(candidate)).buffer);
  if(!raw.equals(new Uint8Array(restored)))throw Error('Mesh stream round trip failed');
  return candidate;
}
