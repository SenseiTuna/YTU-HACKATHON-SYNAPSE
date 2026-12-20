import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { offlineLayers } from '../scripts/offline-layers.mjs';
import { expandLayer, sliceMagic } from '../src/systems/layerSlices.ts';
import { unpack } from '../src/systems/geometry.ts';
import { restoreMesh, streamMagic } from '../src/systems/meshStreams.ts';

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
    const bytes=restoreMesh(slice(gunzipSync(data)));
    const decoded=bytes.byteLength===raw.byteLength ? bytes : await expandLayer(bytes,raw.byteLength,async name=>{
      assert.ok(!requested.has(name));
      requested.add(name);
      const id='anatomy/study/'+name+'.bin';
      return restoreMesh(slice(gunzipSync(packed.get(id)??readFileSync(join('public',id)))));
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
  assert.ok(saved>9_500_000);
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
