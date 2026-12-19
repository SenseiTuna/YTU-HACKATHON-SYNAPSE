import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Vector3 } from 'three';
import { cardiacPack, comparisons, coronaryEffect, displacement, landmarks, opening, structures } from '../src/systems/heartCycle.ts';
import { readSpecimen, layerSize } from '../src/systems/geometry.ts';
import { type Catalog, buildTargets, searchIndex } from '../src/systems/catalog.ts';
import { hiddenInOverview, counterpart, studyFor, studyTerms } from '../src/systems/library/references.ts';

const data=(file:string)=>readFileSync('public/anatomy/'+file);
const catalog=(body:string):Catalog=>JSON.parse(data(body+'/index.json').toString());
const male=catalog('male'), female=catalog('female');
const raw=gunzipSync(data('study/heart-cycle.bin'));
const layers=readSpecimen(Uint8Array.from(raw).buffer,cardiacPack.items[0].ids);
test('cardiac comparison uses one unchanged reference and assigns distinct structures to the examples',()=>{
  const ids=cardiacPack.items[0].ids;
  assert.equal(new Set(ids).size,ids.length);
  assert.equal(structures.aortic.length,3);
  assert.equal(structures.mitral.length,2);
  let offset=4+raw.readUInt32LE();
  for (const {system,batch} of layers) {
    const original=gunzipSync(data('male/'+system+'.bin'));
    let at=0;
    for (const part of male.parts.filter(p=>p.system===system)) {
      const length=layerSize(part);
      if (ids.includes(part.id)) {
        assert.deepEqual(batch.spans.find(s=>s.part.id===part.id)?.part,part);
        assert.ok(original.subarray(at,at+length).equals(raw.subarray(offset,offset+length)));
        offset+=length;
      }
      at+=length;
    }
  }
  assert.equal(offset,raw.byteLength);
});
test('cusp anchors and coronary territory are bound to the source mesh',()=>{
  let stop=0,wall=0;
  for(const {batch} of layers) for(const {part,vertex} of batch.spans){
    const valve=structures.aortic.includes(part.id)||structures.mitral.includes(part.id);
    let anchored=0, moving=0;
    for(let i=0;i<part.vertexCount;i++) {
      const p=new Vector3().fromArray(batch.positions,(vertex+i)*3);
      const shift=displacement(part.id,p).length();
      assert.ok(Number.isFinite(shift) && shift<.011);
      if (shift<1e-6) anchored++;
      if (shift>.002) moving++;
      if (structures.aortic.includes(part.id) && p.distanceTo(landmarks.aortic.centre)>.019) assert.ok(shift<.001);
      if (coronaryEffect(part.id,p,1)==='obstruction') {assert.equal(part.id,'FJ2631');stop++;}
      if (coronaryEffect(part.id,p,1)==='wall') {
        assert.equal(part.id,'FJ2428');
        assert.equal(coronaryEffect(part.id,p,0),undefined);
        wall++;
      }
    }
    if (valve) assert.ok(anchored>10 && moving>10,part.name);
    else assert.equal(anchored,part.vertexCount);
  }
  assert.ok(stop>=2 && wall>70 && wall<1200);
});
test('ejection, filling and impaired coaptation remain phase-locked',()=>{
  for(const c of comparisons) for (const changed of [true,false]) {
    assert.equal(opening(c,0,changed),opening(c,1,changed));
    for(let i=0;i<=100;i++) assert.ok(Number.isFinite(opening(c,i/100,changed)));
  }
  assert.ok(opening('aortic',.32,false)>opening('aortic',.32,true));
  assert.ok(opening('mitral',.32,false)<opening('mitral',.32,true));
  assert.equal(opening('mitral',.84,false),opening('mitral',.84,true));
  assert.equal(opening('aortic',.84,false),0);
});
test('the composite hides disconnected reproductive branches and preserves explicit study selections',()=>{
  for(const model of [male,female]){
    const active=new Set(['arterial','venous','urinary']);
    const hidden=hiddenInOverview(model.parts,active,new Set());
    const expected=model===male?'FJ3496':'HRAF0629';
    assert.ok(hidden.has(expected));
    assert.ok(!hidden.has('FJ3149')&&!hidden.has('FJ3470'));
    assert.ok(!hiddenInOverview(model.parts,active,new Set([expected])).has(expected));
    assert.ok(!hiddenInOverview(model.parts,new Set(['arterial']),new Set()).size);
    active.add('reproductive');
    assert.ok(!hiddenInOverview(model.parts,active,new Set()).size);
  }
});
test('Latin search and body changes respect laterality and source identity',()=>{
  const targets=buildTargets(female);
  const parts=new Map(female.parts.map(p=>[p.id,p]));
  const results=searchIndex(targets,parts,studyTerms('female'))('ventriculus sinister');
  assert.ok(results.some(r=>r.id==='HRAF0617'));
  const heart=counterpart(targets,parts,'heart','group')!;
  assert.equal(heart.id,'HRA:heart');
  assert.equal(studyFor('female',heart)?.body,'female');
  assert.equal(studyFor('male',buildTargets(male).find(t=>t.id==='FMA7088')!)?.body,'male');
  assert.equal(counterpart(targets,parts,'Left cardiac atrium','venous'),undefined);
});
