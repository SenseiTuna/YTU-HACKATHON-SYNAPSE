import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { makeAbdomen } from '../models/obesity/abdomen.js';
import { makeCells } from '../models/obesity/cells.js';
import { frameAt, chapters, tr, en } from '../models/obesity/narrative.js';

test('both abdominal sections have the same outer surface and sample the intended adipose depot', () => {
  const samples=[makeAbdomen(0),makeAbdomen(1)];
  const shell = ({group}) => group.children.at(-1).geometry.attributes.position.array;
  assert.deepEqual(shell(samples[0]),shell(samples[1]));
  for (const sample of samples) {
    sample.update({open:1});
    sample.group.updateMatrixWorld();
    const exposed=sample.group.children.slice(0,-1);
    for(const [depot,point] of Object.entries(sample.targets)) {
      const ray=new Raycaster(new Vector3(point.x,point.y,5),new Vector3(0,0,-1));
      assert.equal(ray.intersectObjects(exposed)[0]?.object.name,depot);
    }
  }
});

test('the cellular reference stays fixed and only the case changes reversibly at constant scale', () => {
  const ref=makeCells(0), sample=makeCells(1);
  const start=ref.targets.nucleus.clone();
  assert.deepEqual(sample.targets.nucleus,start);
  for(const growth of [0,.25,.5,.75,1,0]) {
    for(const model of [ref,sample]) {
      model.update({growth,depot:'visceral'});
      assert.deepEqual(model.group.scale.toArray(),[1,1,1]);
      assert.equal(model.group.children[0].material.uniforms.phase.value,model===ref?0:growth);
    }
    assert.deepEqual(ref.targets.nucleus,start);
    assert.equal(sample.targets.nucleus.equals(start),growth===0);
  }
});

test('opening precedes magnification and growth begins only after sampling in each depot',()=>{
  assert.deepEqual(Object.keys(en).sort(),Object.keys(tr).sort());
  assert.deepEqual(chapters.map(t=>frameAt(t).chapter),[0,1,2,3]);
  for (const depot of ['subcutaneous','visceral','omentum']) {
    let prev=frameAt(0,depot);
    for(let n=0;n<=1000;n++) {
      const frame=frameAt(n/1000,depot);
      assert.equal(frame.depot,depot);
      for(const key of ['open','approach','reveal','growth']) assert.ok(frame[key]>=prev[key] && frame[key]<=1);
      if(frame.approach>0)assert.equal(frame.open,1);
      if(frame.growth>0)assert.equal(frame.reveal,1);
      prev=frame;
    }
    assert.equal(prev.growth,1);
    assert.equal(prev.focus,'nucleus');
  }
});
