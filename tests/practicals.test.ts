import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { practicals } from '../src/systems/practicals.ts';
import { organs } from '../src/v2/organCatalog.ts';
import { readSpecimen, layerSize, previewLayers } from '../src/systems/geometry.ts';
import { presetLayers, type Catalog, type Part } from '../src/systems/catalog.ts';
import { answerPoint, specimen } from './practicePicking.ts';

const load=(file:string)=>readFileSync('public/anatomy/'+file);
const data=(body:string):Catalog=>JSON.parse(load(body+'/index.json').toString());

function checkReducedPack(pack:Buffer, expected:Part[]) {
  const original=new Map(expected.map(p=>[p.id,p]));
  assert.equal(original.size,expected.length);
  const layers=readSpecimen(Uint8Array.from(gunzipSync(pack)).buffer,[...original.keys()]);
  for(const {system,batch:{spans,positions,indices}} of layers) {
    assert.ok(positions.every(Number.isFinite),system);
    for(const {part,vertex,index} of spans) {
      const source=original.get(part.id)!;
      const {vertexCount,indexCount}=part;
      assert.deepEqual(part,{...source,vertexCount,indexCount},part.id);
      assert.ok(vertexCount>=3 && vertexCount<=source.vertexCount,part.id);
      assert.ok(indexCount>=3 && indexCount%3===0 && indexCount<=source.indexCount,part.id);
      const end=vertex+vertexCount;
      let surface=false;
      for(let i=index;i<index+indexCount;i+=3) {
        const a=indices[i], b=indices[i+1], c=indices[i+2];
        assert.ok(a>=vertex && a<end && b>=vertex && b<end && c>=vertex && c<end,part.id);
        assert.ok(a!==b && b!==c && a!==c,part.id);
        // Quantization can flatten individual faces. Each part must still have area.
        if(!surface) {
          const x=positions[3*b]-positions[3*a], y=positions[3*b+1]-positions[3*a+1], z=positions[3*b+2]-positions[3*a+2];
          const u=positions[3*c]-positions[3*a], v=positions[3*c+1]-positions[3*a+1], w=positions[3*c+2]-positions[3*a+2];
          surface=y*w!==z*v || z*u!==x*w || x*v!==y*u;
        }
      }
      assert.ok(surface,part.id+' has no triangle with area');
      original.delete(part.id);
    }
  }
  assert.equal(original.size,0);
}

for (const body of ['male','female']) test(body+': preview and overview cover the default body exactly once within budget',()=>{
  const {parts}=data(body);
  const systems=presetLayers([...new Set(parts.map(p=>p.system))],'body');
  const visible=parts.filter(p=>systems.includes(p.system));
  assert.ok(visible.every(p=>!['integumentary','pregnancy','reproductive'].includes(p.system)));
  const preview=load(body+'/preview.bin');
  const overview=load('overview/'+body+'.bin');
  assert.ok(preview.length<900_000,body+' preview bytes '+preview.length);
  assert.ok(preview.length+overview.length<6_000_000,body+' combined bytes '+(preview.length+overview.length));
  checkReducedPack(preview,visible.filter(p=>previewLayers.includes(p.system)));
  checkReducedPack(overview,visible.filter(p=>!previewLayers.includes(p.system)));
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
