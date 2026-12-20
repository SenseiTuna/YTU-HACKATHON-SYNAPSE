import { gzipSync, gunzipSync } from 'node:zlib';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import {
  loadTriangleDecoder, predictedMagic, predictedTriangleMagic, restoreMesh, streamMagic, triangleMagic,
} from '../src/systems/meshStreams.ts';
import { predictShading } from '../src/systems/meshPrediction.ts';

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

// Estimate the cost of the signed residuals to choose between area and
// uniform weighting. Only the final gzip size decides which layout to ship.
function cost(bytes){
  let bits=0;
  for(let i=0;i<bytes.length;i++){
    const x=bytes[i];
    bits+=32-Math.clz32(Math.min(x,256-x));
  }
  return bits;
}

function predictedMesh(raw,prefix,parts,packed,triangles){
  const first=12+8*parts.length;
  const table=Buffer.alloc(7*parts.length);
  const input=new DataView(raw.buffer,raw.byteOffset,raw.length);
  const scales=new DataView(table.buffer,table.byteOffset,table.length);
  const vertices=parts.reduce((total,p)=>total+p.vertexCount,0);
  const start=first+prefix+6*vertices;
  const normals=Buffer.alloc(4*vertices);
  const sums=new Float64Array(parts.reduce((max,p)=>Math.max(max,7*p.vertexCount),0));
  let offset=prefix,normal=0;
  for(const [i,{vertexCount:n,indexCount:m,bounds}] of parts.entries()){
    const size=[0,1,2].map(axis=>bounds[axis+3]-bounds[axis]);
    const max=Math.max(...size);
    if(!(max>0))return;
    for(let axis=0;axis<3;axis++)table.writeUInt16LE(Math.round(65535*size[axis]/max),7*i+1+2*axis);
    const area=normals.subarray(normal,normal+4*n), unit=Buffer.alloc(4*n);
    predictShading(input,offset,n,m,scales,7*i+1,false,area,true,sums);
    predictShading(input,offset,n,m,scales,7*i+1,true,unit,true,sums);
    if(cost(unit)<cost(area)){
      table[7*i]=1;
      area.set(unit);
    }
    normal+=4*n;
    offset+=10*n+m*(n>65535?4:2);
  }
  const indices=triangles?triangles.slice(1):[packed.subarray(start+normals.length)];
  packed.writeUInt32LE(triangles?predictedTriangleMagic:predictedMagic);
  return gzipSync(Buffer.concat([packed.subarray(0,first),table,packed.subarray(first,start),normals,...indices]),{level:9});
}

// Store low and high bytes separately, with differences along each axis.
// Input indices are already delta-coded. The caller retains the smaller file.
export function compactMesh(raw, prefix, parts, original, {predict=true}={}){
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
  let useTriangles=false;
  if(triangles){
    packed.writeUInt32LE(triangleMagic,0);
    const v2=gzipSync(Buffer.concat(triangles),{level:9});
    if(v2.length<candidate.length){candidate=v2;useTriangles=true;}
    if(predict && parts.every(p=>p.vertexCount && p.bounds?.length===6)){
      const predicted=predictedMesh(raw,prefix,parts,packed,useTriangles?triangles:null);
      if(predicted && predicted.length<candidate.length)candidate=predicted;
    }
  }
  if(candidate.length>=original.length)return original;
  const data=Uint8Array.from(gunzipSync(candidate)).buffer;
  const codecs=[MeshoptDecoder.decodeIndexBuffer];
  if(useTriangles)codecs.push(decodeJS);
  for(const decode of codecs){
    const restored=restoreMesh(data,decode);
    if(!raw.equals(new Uint8Array(restored)))throw Error('Mesh stream round trip failed');
  }
  return candidate;
}
