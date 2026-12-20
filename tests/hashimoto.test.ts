import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Raycaster} from 'three';
import {makeNeck} from '../models/hashimoto-hypothyroidism/neck.js';
import {makeFollicles} from '../models/hashimoto-hypothyroidism/follicles.js';
import {en,tr,positions,frameAt} from '../models/hashimoto-hypothyroidism/narrative.js';

test('both anatomical anchors hit the thyroid from the front of the dissection',()=>{
  const {group,targets,update}=makeNeck();
  update({open:1});
  group.updateMatrixWorld();
  for(const point of Object.values(targets)){
    const ray=new Raycaster(new Vector3(point.x,point.y,6),new Vector3(0,0,-1));
    const front=ray.intersectObjects(group.children.filter(m=>m.name!=='neck envelope'))[0];
    assert.equal(front.object.name,'thyroid');
    assert.ok(front.point.distanceTo(point)<.003);
  }
});

test('follicle loss precedes diminished output and the delayed TSH response',()=>{
  assert.deepEqual(Object.keys(en).sort(),Object.keys(tr).sort());
  for(const [name,t] of Object.entries(positions))assert.equal(frameAt(t).focus,name);
  const samples=[makeFollicles(0),makeFollicles(1)];
  const [a,b]=samples.map(s=>s.group.children[0]);
  assert.equal(a.geometry,b.geometry);
  assert.notEqual(a.material,b.material);
  for(let step=0;step<=1000;step++){
    const frame=frameAt(step/1000);
    const {infiltration,loss,reveal,reducedOutput,strongerStimulus}=frame;
    assert.ok(1>=reveal&&reveal>=infiltration&&infiltration>=loss&&loss>=reducedOutput);
    assert.ok(reducedOutput>=strongerStimulus&&strongerStimulus>=0);
    for(const model of samples)model.update(frame);
    assert.equal(a.material.uniforms.loss.value,0);
    assert.equal(a.material.uniforms.infiltration.value,0);
    assert.equal(b.material.uniforms.loss.value,loss);
    assert.equal(b.material.uniforms.infiltration.value,infiltration);
  }
  assert.equal(frameAt(1).strongerStimulus,1);
  samples[1].update(frameAt(0));
  assert.deepEqual(samples[1].targets.colloid,samples[0].targets.colloid);
});
