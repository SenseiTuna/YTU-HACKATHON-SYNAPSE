import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test, { type TestContext } from 'node:test';
import { gzipSync, gunzipSync } from 'node:zlib';
import type { Part } from '../src/systems/catalog.ts';
import { layerSize, unpack } from '../src/systems/geometry.ts';
import { sliceMagic } from '../src/systems/layerSlices.ts';
import { loadSurfaces, type Surface } from '../src/systems/pathology/load.ts';
import type { Study } from '../src/systems/pathology/types.ts';

const read=(file:string)=>readFileSync('public/anatomy/'+file);
const size=(file:string)=>({size:statSync('public/anatomy/'+file).size});
const study=(...ids:string[][]):Study=>({
  body:'female',kind:'location',groups:ids.map(items=>({ids:items,tissue:'organ',name:['','']})),
  focus:0,eye:[0,0,1],note:['',''],effects:[],source:'',
});
function fixture(t:TestContext,packed=false) {
  const root='https://example.test/'+encodeURIComponent(t.name)+'/';
  const paths:string[]=[];
  const files=new Map<string,Buffer>();
  const atlas={root,packed,
    studies:{lungs:size('study/lungs.bin'),heart:size('study/heart.bin')},
    layers:{'female/cardiac.bin':size('female/cardiac.bin'),'female/respiratory.bin':size('female/respiratory.bin')},
  };
  if(packed)files.set('female/catalog.bin',gzipSync(read('female/index.json')));
  t.mock.method(globalThis,'fetch',async (url:string)=>{
    assert.ok(url.startsWith(root));
    const path=url.slice(root.length);
    paths.push(path);
    return new Response(Uint8Array.from(files.get(path)??read(path)));
  });
  return {atlas,files,paths,signal:new AbortController().signal};
}

// Compare against the full source, including side, winding and shading.
function compare(surface:Surface,layer:string) {
  const {geometry,id}=surface;
  const parts:Part[]=JSON.parse(read('female/index.json').toString()).parts;
  const group=parts.filter(p=>p.system===layer);
  const raw=gunzipSync(read('female/'+layer+'.bin'));
  const part=group.find(p=>p.id===id)!;
  const at=group.slice(0,group.indexOf(part)).reduce((n,p)=>n+layerSize(p),0);
  const ref=unpack([part],Uint8Array.from(raw.subarray(at,at+layerSize(part))).buffer);
  assert.deepEqual(geometry.getAttribute('position').array,ref.positions);
  assert.deepEqual(geometry.getAttribute('normal').array,Float32Array.from(ref.normals,n=>n/127));
  assert.deepEqual(geometry.getAttribute('shade').array,Float32Array.from(ref.shade,n=>n/255));
  assert.deepEqual(geometry.getIndex()?.array,ref.indices);
}

test('regional pathology surfaces preserve exact geometry, order and group without sharing editable arrays',async t=>{
  const {atlas,paths,signal}=fixture(t);
  const selection=study(['HRAF0625'],['HRAF0617','HRAF0615']);
  const rows=await loadSurfaces(selection,signal,atlas);
  assert.deepEqual(rows.map(s=>[s.id,s.group]),[['HRAF0625',0],['HRAF0617',1],['HRAF0615',1]]);
  rows.forEach(row=>compare(row,'cardiac'));
  rows[0].geometry.getAttribute('position').setX(0,99);
  const [again]=await loadSurfaces(selection,signal,atlas);
  compare(again,'cardiac');
  assert.deepEqual(paths,['study/heart.bin']);
});

test('hybrid pathology uses local specimens first and fetches only unavoidable remote layers',async t=>{
  const {atlas,paths,signal}=fixture(t,true);
  const remote=async (path:string,s:AbortSignal)=>{
    assert.equal(s,signal);
    assert.equal(path,'female/respiratory.bin');
    paths.push('remote/'+path);
    return new Response(Uint8Array.from(read(path)));
  };
  const rows=await loadSurfaces(study(['HRAF0617'],['HRAF0753','HRAF0769']),signal,{...atlas,remote});
  assert.deepEqual(paths,['female/catalog.bin','remote/female/respiratory.bin','study/heart.bin']);
  compare(rows[1],'respiratory');
  compare(rows[2],'respiratory');
});

test('offline pathology reads the same surfaces via packed catalog and layer slices',async t=>{
  const {atlas,paths,files,signal}=fixture(t,true);
  const raw=gunzipSync(read('female/cardiac.bin'));
  const json=Buffer.from(JSON.stringify([['',[[0,0,raw.length]]]]));
  const header=Buffer.alloc(8);
  header.writeUInt32LE(sliceMagic);
  header.writeUInt32LE(json.length,4);
  files.set('female/cardiac.bin',gzipSync(Buffer.concat([header,json,raw])));
  const [surface]=await loadSurfaces(study(['HRAF0617']),signal,{...atlas,studies:{}});
  compare(surface,'cardiac');
  assert.deepEqual(paths,['female/catalog.bin','female/cardiac.bin']);
});

test('aborted, duplicate, cross-body and truncated data cannot produce a partial or cached scene',async t=>{
  const {atlas,paths,files,signal}=fixture(t);
  const ref=study(['HRAF0617']);
  await assert.rejects(loadSurfaces(ref,AbortSignal.abort(),atlas),{name:'AbortError'});
  await assert.rejects(loadSurfaces(study(['HRAF0617'],['HRAF0617']),signal,atlas),/Repeated atlas mesh/);
  assert.deepEqual(paths,[]);
  await assert.rejects(loadSurfaces(study(['FJ3139']),signal,atlas),/Unknown female/);
  files.set('study/heart.bin',gzipSync(gunzipSync(read('study/heart.bin')).subarray(0,-4)));
  await assert.rejects(loadSurfaces(ref,signal,atlas),/Unexpected size/);
  files.clear();
  const [surface]=await loadSurfaces(ref,signal,atlas);
  compare(surface,'cardiac');
  assert.deepEqual(paths,['female/index.json','study/heart.bin','study/heart.bin']);
});

test('large layers reuse selected parts across studies with different group order',async t=>{
  const {atlas,paths,signal}=fixture(t);
  const assets={...atlas,layers:{'female/digestive.bin':size('female/digestive.bin')}};
  const [tooth]=await loadSurfaces(study(['HRAF0465'],['HRAF0457']),signal,assets);
  const [,again]=await loadSurfaces(study(['HRAF0457'],['HRAF0465']),signal,assets);
  assert.equal(again.group,1);
  assert.deepEqual(again.geometry.getAttribute('position').array,tooth.geometry.getAttribute('position').array);
  assert.deepEqual(paths,['female/index.json','female/digestive.bin']);
});
