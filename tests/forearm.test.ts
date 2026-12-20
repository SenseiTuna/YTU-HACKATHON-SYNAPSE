import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3, InstancedMesh, Matrix4, Vector3, type Group} from 'three';
import {makeArm} from '../models/secondary-lymphedema/arm.js';
import {makeSection} from '../models/secondary-lymphedema/section.js';
import {chapters,en,entry,frameAt,positions,tr} from '../models/secondary-lymphedema/narrative.js';

test('lymphatic impairment precedes swelling and late fibrosis through the last frame',()=>{
  let prior=frameAt(0);
  const stages=['drainage','edema','fibrosis'] as const;
  assert.deepEqual(stages.map(key=>prior[key]),[0,0,0]);
  for(let step=1;step<=1000;step++){
    const t=step/1000;
    const f=frameAt(t);
    assert.equal(f.chapter,chapters.findLastIndex(start=>start<=t));
    assert.ok(1>=f.drainage && f.drainage>=f.edema && f.edema>=f.fibrosis && f.fibrosis>=0);
    if(f.edema>0)assert.equal(f.drainage,1);
    if(f.fibrosis>0)assert.equal(f.edema,1);
    for(const key of stages)assert.ok(f[key]>=prior[key],key);
    prior=f;
  }
  assert.deepEqual(stages.map(key=>prior[key]),[1,1,1]);
  const early=frameAt(positions.fluid);
  assert.ok(early.edema>0 && early.edema<1);
  assert.equal(frameAt(positions.forearm).fibrosis,0);
  assert.equal(prior.focus,'fibrosis');
  assert.equal(prior.reveal,1);
});

test('label jumps use the matching arm or section and return to the forearm between close-ups',()=>{
  const arm=makeArm(1),section=makeSection(1);
  const stops=['hand','nodes','vein','capillary','fluid','forearm','fibrosis'];
  assert.deepEqual(Object.keys(positions),stops);
  for(const key of [...stops,...stops.slice().reverse()]){
    const f=frameAt(positions[key]);
    assert.equal(f.focus,key);
    for(const lang of [tr,en]){
      const label=lang.labels[key];
      assert.ok(label.length>=3 && label.every((text:string)=>text.trim().length>0),key);
    }
    const close=['capillary','fluid','fibrosis'].includes(key);
    assert.equal(f.reveal,close?1:0);
    const scene=close?section:arm;
    scene.update(f);
    const point=scene.targets[key];
    assert.ok(point instanceof Vector3 && point.toArray().every(Number.isFinite));
  }
  // As the circular aperture opens and closes, both renderers need a valid anchor.
  for(let step=0;step<=1000;step++){
    const f=frameAt(step/1000);
    assert.ok(f.reveal>=0 && f.reveal<=1);
    if(f.reveal<1)assert.ok(arm.targets[f.depot] instanceof Vector3);
    if(f.approach>0)assert.equal(f.depot,'forearm');
    if(f.reveal>=.5)assert.ok((section.targets[f.focus]??section.targets[entry]) instanceof Vector3);
  }
});

function bounds(group:Group,name:string){
  const mesh=group.getObjectByName(name);
  assert.ok(mesh,name);
  // Precise bounds evaluate the current morph, not its largest endpoint.
  return new Box3().setFromObject(mesh,true);
}

function centre(group:Group,name:string,index:number){
  const layer=group.getObjectByName(name);
  assert.ok(layer instanceof InstancedMesh && index<layer.count,name);
  const transform=new Matrix4();
  layer.getMatrixAt(index,transform);
  return new Vector3().setFromMatrixPosition(transform);
}

test('only the affected superficial tissue expands while both forearm bones stay fixed',()=>{
  const [control,patient]=[0,1].map(makeSection);
  const core=(group:Group)=>['Radius cortex','Ulna cortex','Interosseous membrane','Deep fascia']
    .map(name=>bounds(group,name));
  const skin=(group:Group)=>bounds(group,'Dermis').getSize(new Vector3());
  const gap=(group:Group)=>centre(group,'Superficial fat lobules',0).distanceTo(centre(group,'Deep fat lobules',0));
  const deep=core(control.group);
  const initial=skin(control.group),spacing=gap(control.group);
  assert.deepEqual(skin(patient.group),initial);
  let prior=initial,distance=spacing;
  for(const t of [.48,positions.fluid,positions.forearm]){
    for(const sample of [control,patient]){
      sample.update(frameAt(t));
      assert.deepEqual(core(sample.group),deep);
    }
    assert.deepEqual(skin(control.group),initial);
    assert.equal(gap(control.group),spacing);
    const size=skin(patient.group);
    assert.ok(size.x>prior.x && size.y>prior.y);
    prior=size;
    const measured=gap(patient.group);
    assert.ok(measured>distance);
    distance=measured;
    assert.ok(patient.targets.fluid.length()>control.targets.fluid.length());
  }
});

test('late septa appear after swelling, persist at the end, and reset on a seek',()=>{
  for(const variant of [0,1]){
    const {group,targets,update}=makeSection(variant);
    const septa=group.getObjectByName('Late fibrous septa');
    const snapshot=()=>({
      dermis:bounds(group,'Dermis'),
      fluid:bounds(group,'Interstitial space'),
      tip:centre(group,'Superficial fat lobules',0),
      tracer:centre(group,'Drainage tracers',5),
      anchor:targets.fluid.clone(),
      fibres:targets.fibrosis.clone(),
      opacity:septa.material.opacity,visible:septa.visible,
    });
    const start=snapshot();
    assert.equal(start.visible,false);
    update(frameAt(positions.forearm));
    const swollen=snapshot();
    assert.equal(swollen.visible,false);
    update(frameAt(.91));
    const middle=snapshot();
    assert.equal(middle.visible,Boolean(variant));
    if(variant)assert.ok(middle.opacity>0 && middle.opacity<1);
    update(frameAt(1));
    const end=snapshot();
    assert.equal(end.opacity,variant);
    assert.equal(end.visible,Boolean(variant));
    assert.deepEqual(end.dermis,swollen.dermis);
    if(!variant)assert.deepEqual(end.fluid,start.fluid);
    update(frameAt(0));
    assert.deepEqual(snapshot(),start);
    update(frameAt(1));
    assert.deepEqual(snapshot(),end);
    update(frameAt(positions.forearm));
    assert.deepEqual(snapshot(),swollen);
  }
});
