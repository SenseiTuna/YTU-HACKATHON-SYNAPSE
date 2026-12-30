import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { portableLayers } from '../scripts/offline-layers.mjs';
import { decodeBundle, readSpecimen } from '../src/systems/geometry.ts';
import { predictedMagic, predictedTriangleMagic } from '../src/systems/meshStreams.ts';

test('local previews load losslessly in streaming and embedded viewers without aliasing remote layers',async()=>{
  const packed=await portableLayers('hybrid');
  const paths=[
    'male/preview.bin','female/preview.bin','overview/male.bin','overview/female.bin',
    ...readdirSync('public/anatomy/quick').filter(name=>name.endsWith('.bin')).map(name=>'quick/'+name),
    ...readdirSync('public/anatomy/study').filter(name=>name.endsWith('.bin')).map(name=>'study/'+name),
  ].map(file=>'anatomy/'+file);
  for(const path of packed.keys())assert.ok(paths.includes(path),'Unexpected hybrid override: '+path);
  const {signal}=new AbortController();
  let saved=0;
  for(const path of paths) {
    const source=readFileSync(join('public',path)), raw=gunzipSync(source);
    const local=packed.get(path)??source;
    // Startup previews intentionally skip the new shading prediction pass.
    const magic=gunzipSync(local).readUInt32LE();
    if(!path.startsWith('anatomy/study/'))assert.ok(magic!==predictedMagic && magic!==predictedTriangleMagic,path);
    if(packed.has(path))assert.ok(local.length<source.length,path);
    saved+=source.length-local.length;
    const data=Uint8Array.from(local);
    const streamed=await decodeBundle(new Response(data),signal);
    // Emulate a local WebView response with no ReadableStream.
    const fallback=await decodeBundle({ok:true,arrayBuffer:async()=>data.buffer} as Response,signal);
    assert.ok(Buffer.from(streamed).equals(raw),path+' (stream)');
    assert.ok(Buffer.from(fallback).equals(raw),path+' (fallback)');
    const parts=JSON.parse(raw.subarray(4,4+raw.readUInt32LE(0)).toString());
    const layers=readSpecimen(streamed,parts.map((part:{id:string})=>part.id));
    assert.equal(layers.reduce((n,item)=>n+item.batch.spans.length,0),parts.length,path);
  }
  assert.ok(saved>1_400_000,'Unexpected local preview size, saved '+saved+' bytes');
});
