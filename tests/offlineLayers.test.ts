import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { offlineLayers } from '../scripts/offline-layers.mjs';
import { expandLayer, sliceMagic } from '../src/systems/layerSlices.ts';
import { unpack } from '../src/systems/geometry.ts';
import {
  loadTriangleDecoder, predictedMagic, predictedTriangleMagic, restoreMesh, restorePortableMesh, streamMagic, triangleMagic,
} from '../src/systems/meshStreams.ts';

const root='public/anatomy';
const slice=(buf:Uint8Array)=>Uint8Array.from(buf).buffer;

test('all compacted anatomical layers reconstruct the original, ordered source bytes',async()=>{
  const packed=await offlineLayers();
  let saved=0, shared=0;
  const kinds=new Set<string>();
  const codecs=new Set<number>();
  for(const [key,data] of packed){
    const [,body,file]=key.split('/');
    const source=readFileSync(join('public',key));
    const raw=gunzipSync(source);
    const requested=new Set<string>();
    const streams=gunzipSync(data);
    codecs.add(streams.readUInt32LE());
    const bytes=await restorePortableMesh(slice(streams));
    const decoded=bytes.byteLength===raw.byteLength ? bytes : await expandLayer(bytes,raw.byteLength,async name=>{
      assert.ok(!requested.has(name));
      requested.add(name);
      const id='anatomy/study/'+name+'.bin';
      return restorePortableMesh(slice(gunzipSync(packed.get(id)??readFileSync(join('public',id)))));
    });
    assert.ok(Buffer.from(decoded).equals(raw),key);
    assert.ok(data.length<source.length);
    saved+=source.length-data.length;
    if(body==='study')continue;
    if(requested.size)shared++;
    const {parts}=JSON.parse(readFileSync(join(root,body,'index.json'),'utf8'));
    const items=parts.filter((p:{system:string})=>p.system+'.bin'===file);
    assert.equal(unpack(items,decoded).spans.length,items.length);
    kinds.add(body);
  }
  assert.deepEqual([...kinds].sort(),['female','male']);
  assert.ok(codecs.has(predictedMagic) && codecs.has(predictedTriangleMagic));
  assert.ok(shared>=25);
  assert.ok(saved>18_700_000);
});

test('VMS1 remains readable and VMS2 restores rotated 16- and 32-bit triangles with or without WASM',async()=>{
  const js=await loadTriangleDecoder(false);
  const wasm=await loadTriangleDecoder();
  assert.notEqual(js,wasm);
  for(const n of [3,65536]){
    const start=20+n*10, data=Buffer.alloc(start+4+18+1);
    data.writeUInt32LE(triangleMagic);
    data.writeUInt32LE(1,8);
    data.writeUInt32LE(n,12);
    data.writeUInt32LE(3,16);
    data.writeUInt32LE(18,start);
    data.set([0xe1,0xf0],start+4); // One sequential triangle, then the 16-byte table.
    data[start+22]=2; // [0,1,2] must become [2,0,1].
    const width=n===3?2:4, legacy=Buffer.alloc(start+3*width);
    data.copy(legacy,0,0,start);
    legacy.writeUInt32LE(streamMagic);
    for(let i=0;i<width;i++)legacy.set(i===0?[2,254,1]:[0,255,0],start+3*i);
    const expected=restoreMesh(slice(legacy));
    assert.deepEqual(restoreMesh(slice(data),js),expected);
    assert.deepEqual(restoreMesh(slice(data),wasm),expected);
    const abort=new AbortController();
    const pending=restorePortableMesh(slice(data),abort.signal);
    abort.abort();
    await assert.rejects(pending,{name:'AbortError'});
    data[start+22]=3;
    assert.throws(()=>restoreMesh(slice(data),js),/rotation/);
    data[start+5]=0x0f;
    assert.throws(()=>restoreMesh(slice(data),js),/delta/);
    data.writeUInt32LE(0xffffffff,start);
    assert.throws(()=>restoreMesh(slice(data),wasm),/block/);
  }
});

test('VMS3 and VMS4 restore normals and shade after rotated or planar triangle indices',async()=>{
  const js=await loadTriangleDecoder(false),wasm=await loadTriangleDecoder();
  for(const n of [3,65536]){
    const width=n===3?2:4;
    const start=27, index=start+10*n;
    const planar=Buffer.alloc(index+3*width);
    planar.writeUInt32LE(predictedMagic);
    planar.writeUInt32LE(1,8);
    planar.writeUInt32LE(n,12);
    planar.writeUInt32LE(3,16);
    planar.fill(255,21,25); // x and y span the box, z is constant.
    planar.set([0,255,1],start);
    planar.set([0,255,0],start+n);
    planar[start+2*n+2]=planar[start+3*n+2]=255;
    for(let i=0;i<width;i++)planar.set(i===0?[2,254,1]:[0,255,0],index+3*i);
    const tri=Buffer.alloc(index+23);
    planar.copy(tri,0,0,index);
    tri.writeUInt32LE(predictedTriangleMagic);
    tri.writeUInt32LE(18,index);
    tri.set([0xe1,0xf0],index+4);
    tri[index+22]=2;
    // Nonzero residuals correct the unit Z normal to 126 and shade to 239.
    planar[start+8*n]=tri[start+8*n]=255;
    planar[start+9*n]=tri[start+9*n]=255;
    for(const mode of [0,1]){
      planar[20]=tri[20]=mode;
      const expected=restoreMesh(slice(planar));
      assert.deepEqual([...new Uint8Array(expected,6*n,12)],[0,0,126,239,0,0,127,240,0,0,127,240]);
      assert.deepEqual(restoreMesh(slice(tri),js),expected);
      assert.deepEqual(restoreMesh(slice(tri),wasm),expected);
    }
    planar[20]=2;
    assert.throws(()=>restoreMesh(slice(planar)),/prediction/);
    planar[20]=0;
    planar.fill(0,21,27);
    assert.throws(()=>restoreMesh(slice(planar)),/prediction/);
    planar.fill(255,21,27);
    planar[index]=255;
    if(width===4)planar[index+6]=1;
    assert.throws(()=>restoreMesh(slice(planar)),/prediction index/);
    assert.throws(()=>restoreMesh(slice(tri.subarray(0,index)),wasm),/triangle count/);
  }
});

test('the shading predictor matches fixed bytes on two unequal, sloping triangles',()=>{
  // Keep the vector independent of the encoder so arithmetic changes cannot
  // silently make a new viewer incompatible with earlier portable bundles.
  const data=Buffer.alloc(27+40+12);
  data.writeUInt32LE(predictedMagic);
  data.writeUInt32LE(1,8);
  data.writeUInt32LE(4,12);
  data.writeUInt32LE(6,16);
  data.writeUInt16LE(65535,21);
  data.writeUInt16LE(40758,23);
  data.writeUInt16LE(23677,25);
  data.set([
    0,64,194,254,0,156,107,247,
    0,200,56,26,0,50,74,135,
    0,100,156,4,0,0,124,41,
  ],27);
  data.set([0,1,1,254,2,1,0,0,0,255,0,0],67); // (0,1,2) and (0,2,3)
  const shading=()=>[...new Uint8Array(restoreMesh(slice(data)),24,16)];
  assert.deepEqual(shading(),[49,193,99,193,13,192,109,239,49,193,99,139,126,243,1,241]);
  data[20]=1;
  assert.deepEqual(shading(),[91,205,72,135,13,192,109,239,91,205,72,168,126,243,1,241]);
});

test('invalid mesh stream headers fail before allocation',()=>{
  const data=Buffer.alloc(20);
  data.writeUInt32LE(streamMagic);
  assert.throws(()=>restoreMesh(slice(data.subarray(0,8))),/Truncated/);
  data.writeUInt32LE(2,8);
  assert.throws(()=>restoreMesh(slice(data)),/header/);
  data.writeUInt32LE(1,8);
  data.writeUInt32LE(0xffffffff,12);
  assert.throws(()=>restoreMesh(slice(data)),/lengths/);
});

test('incomplete, overlapping and invalid local mesh ranges cannot load',async()=>{
  function header(rows:unknown) {
    const payload=Buffer.from(JSON.stringify(rows)), b=Buffer.alloc(8+payload.length);
    b.writeUInt32LE(sliceMagic);
    b.writeUInt32LE(payload.length,4);
    payload.copy(b,8);
    return slice(b);
  }
  const input=async()=>new ArrayBuffer(4);
  await assert.rejects(expandLayer(header([['example',[[0,0,3]]]]),4,input),/Incomplete/);
  await assert.rejects(expandLayer(header([['example',[[0,0,3],[2,2,2]]]]),4,input),/Invalid layer slice/);
  await assert.rejects(expandLayer(header([['example',[[0,1,4]]]]),4,input),/Missing layer/);
  await assert.rejects(expandLayer(header([['../example',[[0,0,4]]]]),4,input),/Invalid local study/);
});
