import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster, Vector3} from 'three';
import {makeDigestion} from '../models/b12-deficiency-anemia/digestion.js';
import {makeCells} from '../models/b12-deficiency-anemia/cells.js';
import {makeMarrowSection} from '../models/b12-deficiency-anemia/scene.js';
import {frameAt,positions,en,tr} from '../models/b12-deficiency-anemia/narrative.js';

test('B12 sequence keeps both languages, the tissue cut and all eight selection points in sync',()=>{
  assert.deepEqual(Object.keys(en).sort(),Object.keys(tr).sort());
  for(const [focus,t] of Object.entries(positions)){
    assert.equal(frameAt(t).focus,focus);
    for(const language of [en,tr])assert.equal(language[focus].length,2);
  }
  for(let i=0;i<=1000;i++){
    const f=frameAt(i/1000);
    const steps=[1,f.gastric,f.binding,f.transit,f.uptake,f.approach,f.maturation,f.flow,0];
    assert.ok(steps.every((x,i)=>i===0 || x<=steps[i-1]));
    if(f.reveal>0)assert.ok(f.bone && f.chapter>=2);
    if(f.focus==='marrow')assert.ok(f.uptake===1 && f.maturation===0);
    if(f.flow>0)assert.equal(f.chapter,3);
  }
  assert.equal(frameAt(1).flow,1);
});

test('B12 binds after haptocorrin release, moves with intrinsic factor and crosses the reference epithelium only',()=>{
  const [a,b]=[0,1].map(makeDigestion);
  const ref=(name:string)=>a.group.getObjectByName(name);
  const example=(name:string)=>b.group.getObjectByName(name);
  assert.equal(ref('Mucosa').geometry,example('Mucosa').geometry);
  const start=ref('B12').position.clone();
  for(let t=0;t<=445;t++){
    const frame=frameAt(t/1000);
    for(const s of [a,b])s.update(frame);
    assert.equal(example('Intrinsic factor').visible,false);
    assert.equal(example('Magnified intrinsic factor').visible,false);
    if(frame.binding===1){
      assert.equal(ref('Haptocorrin').visible,false);
      assert.ok(ref('Intrinsic factor').position.distanceTo(ref('B12').position)<1e-6);
    }
    if(frame.transit===1)assert.ok(b.targets.ileum.distanceTo(example('B12').position)<1e-6);
  }
  assert.equal(ref('B12').scale.x,0);
  assert.equal(example('B12').scale.x,1);
  assert.ok(ref('B12 uptake').position.y<example('B12 uptake').position.y);
  a.update(frameAt(0));
  assert.deepEqual(ref('B12').position,start);
  assert.equal(ref('B12 uptake').visible,false);
});

test('the highlighted site on the vertebral cut reaches marrow before bone',()=>{
  const {group,point}=makeMarrowSection();
  group.updateMatrixWorld(true);
  const ray=new Raycaster(new Vector3(point.x,point.y,5),new Vector3(0,0,-1));
  const hit=ray.intersectObject(group)[0];
  assert.equal(hit.object,group.children[1]);
});

test('late erythroblast nuclei differ before the switch to separate films with anucleate red cells',()=>{
  const [a,b]=[0,1].map(makeCells);
  const nucleus=s=>s.marrow.getObjectByName('Erythroblast nucleus');
  const original=nucleus(a).scale.clone();
  assert.deepEqual(original,nucleus(b).scale);
  for(const s of [a,b])s.update(frameAt(1));
  assert.ok(nucleus(a).scale.x<nucleus(b).scale.x);
  assert.equal(nucleus(a).material.uniforms.maturation.value,nucleus(b).material.uniforms.maturation.value);
  for(const [i,s] of [a,b].entries()){
    const cell=s.smear.getObjectByName('Neutrophil');
    assert.equal(cell.getObjectsByProperty('name','Nuclear lobe').length,i?6:3);
    assert.ok(cell.getObjectByName('Chromatin bridges'));
    assert.equal(s.smear.getObjectByName('Erythroblast nucleus'),undefined);
    const oval=s.smear.getObjectsByProperty('name','Macro-ovalocyte');
    assert.equal(oval.length,i?8:0);
    for(const red of oval)assert.ok(red.scale.x>red.scale.y && red.children.length===0);
    s.update(frameAt(0));
    assert.deepEqual(nucleus(s).scale,original);
  }
});
