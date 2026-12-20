import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { offlineLayers } from '../scripts/offline-layers.mjs';
import { expandLayer, sliceMagic } from '../src/systems/layerSlices.ts';
import { unpack } from '../src/systems/geometry.ts';

const root='public/anatomy';
const slice=(buf:Uint8Array)=>Uint8Array.from(buf).buffer;

test('all compacted anatomical layers reconstruct the original, ordered source bytes',async()=>{
  const packed=await offlineLayers();
  let saved=0;
  const kinds=new Set<string>();
  for(const [key,data] of packed){
    const [,body,file]=key.split('/');
    const source=readFileSync(join('public',key));
    const raw=gunzipSync(source);
    const requested=new Set<string>();
    const decoded=await expandLayer(slice(gunzipSync(data)),raw.byteLength,async name=>{
      assert.ok(!requested.has(name));
      requested.add(name);
      return slice(gunzipSync(readFileSync(join(root,'study',name+'.bin'))));
    });
    assert.ok(Buffer.from(decoded).equals(raw),key);
    const {parts}=JSON.parse(readFileSync(join(root,body,'index.json'),'utf8'));
    const items=parts.filter((p:{system:string})=>p.system+'.bin'===file);
    assert.equal(unpack(items,decoded).spans.length,items.length);
    assert.ok(requested.size>0 && data.length<source.length);
    kinds.add(body);
    saved+=source.length-data.length;
  }
  assert.deepEqual([...kinds].sort(),['female','male']);
  assert.ok(saved>7_500_000);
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
