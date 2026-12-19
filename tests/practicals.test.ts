import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { practicals } from '../src/systems/practicals.ts';
import { organs } from '../src/v2/organCatalog.ts';
import { readSpecimen, layerSize, previewLayers } from '../src/systems/geometry.ts';
import type { Catalog } from '../src/systems/catalog.ts';
import { answerPoint, specimen } from './practicePicking.ts';

const load=(file:string)=>readFileSync('public/anatomy/'+file);
const data=(body:string):Catalog=>JSON.parse(load(body+'/index.json').toString());

for (const body of ['male','female']) test(body+': temporary preview retains source IDs and bounds',()=>{
  const original=data(body).parts.filter(p=>previewLayers.includes(p.system));
  const pack=load(body+'/preview.bin');
  assert.ok(pack.length<900000);
  const layers=readSpecimen(Uint8Array.from(gunzipSync(pack)).buffer,original.map(p=>p.id));
  for(const {batch} of layers) {
    for(const {part} of batch.spans) {
      const p=original.find(m=>m.id===part.id)!;
      assert.deepEqual(part.bounds,p.bounds);
      assert.ok(part.indexCount>0 && part.indexCount<=p.indexCount);
    }
    assert.ok(batch.positions.every(Number.isFinite));
  }
});

test('the sides of the female brain match the body convention',()=>{
  const labels=data('female').parts.filter(p=>p.system==='brain' && /\b(right|left)\b/i.test(p.name) && Math.abs(p.bounds[0]+p.bounds[3])>.012);
  assert.equal(labels.length,230);
  for (const p of labels) assert.equal(p.bounds[0]+p.bounds[3]>0,/\bleft\b/i.test(p.name),p.name);
});

test('one question per structure and distinct study links',()=>{
  assert.equal(new Set(practicals.map(p=>p.id)).size,practicals.length);
  for (const id of ['heart','aorta','lungs','abdomen','kidney','brain','shoulder']) {
    assert.ok(practicals.some(p=>p.id===id),id);
  }
  const questions=practicals.flatMap(p=>p.items.map(i=>i.question));
  assert.ok(questions.length>=59);
  for (const locale of [0,1]) assert.equal(new Set(questions.map(q=>q[locale])).size,questions.length);
});

for(const station of practicals) {
  test(station.id+': each full-resolution mesh maps to one reachable answer with bilingual feedback',()=>{
    const parts=data(station.body).parts;
    const ids=station.items.flatMap(i=>i.ids);
    const bytes=load('study/'+station.id+'.bin');
    assert.ok(bytes.length<550000, station.id+' size '+bytes.length);
    const full=gunzipSync(bytes);
    const decoded=readSpecimen(Uint8Array.from(full).buffer, ids);
    assert.throws(()=>readSpecimen(Uint8Array.from(full).buffer,ids.slice(1)));
    let offset=4+full.readUInt32LE();
    for(const {system,batch} of decoded){
      const source=gunzipSync(load(station.body+'/'+system+'.bin'));
      let at=0;
      for(const part of parts.filter(p=>p.system===system)){
        const length=layerSize(part);
        if(ids.includes(part.id)){
          assert.deepEqual(batch.spans.find(s=>s.part.id===part.id)?.part,part);
          assert.ok(source.subarray(at,at+length).equals(full.subarray(offset,offset+length)),part.id);
          offset+=length;
        }
        at+=length;
      }
    }
    assert.equal(offset,full.byteLength);
    assert.equal(ids.length,new Set(ids).size);
    assert.ok(station.sources.length>=2 && station.sources.every(([,url])=>url.startsWith('https://')));
    const bits=specimen(station);
    for(const [i,s] of station.items.entries()){
      for (const pair of [s.title,s.locate,s.explain,s.question]) assert.ok(pair.every(v=>v.trim().length>0));
      const organ=s.organ ?? station.organ;
      if(organ)assert.ok(organs.some(o=>o.id===organ),organ);
      for(const id of s.uncover??[])assert.ok(ids.includes(id)&&!s.ids.includes(id));
      for (const [w,h] of [[390,410],[1044,762]]) {
        const point=answerPoint(bits,station,i,w,h);
        assert.ok(point.radius>=2, s.latin+' at '+w);
      }
    }
  });
}
