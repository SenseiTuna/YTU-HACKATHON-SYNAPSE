import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { offlineLayers } from '../scripts/offline-layers.mjs';
import { expandLayer, sliceMagic } from '../src/systems/layerSlices.ts';
import { unpack } from '../src/systems/geometry.ts';
import { loadTriangleDecoder, restoreMesh, restorePortableMesh, streamMagic, triangleMagic } from '../src/systems/meshStreams.ts';

const root='public/anatomy';
const slice=(buf:Uint8Array)=>Uint8Array.from(buf).buffer;

test('all compacted anatomical layers reconstruct the original, ordered source bytes',async()=>{
  const packed=await offlineLayers();
  let saved=0, shared=0;
  const kinds=new Set<string>();
  for(const [key,data] of packed){
    const [,body,file]=key.split('/');
    const source=readFileSync(join('public',key));
    const raw=gunzipSync(source);
    const requested=new Set<string>();
    const bytes=await restorePortableMesh(slice(gunzipSync(data)));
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
  assert.ok(shared>=25);
  assert.ok(saved>13_500_000);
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
