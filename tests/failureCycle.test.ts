import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EJECTION_START, END_SYSTOLE, FILLING_START, getFailureCycle } from '../src/models/failure/timing.ts';

test('closed-valve periods retain the corresponding end-diastolic or end-systolic cavity', () => {
  const endDiastole = getFailureCycle(0);
  const endSystole = getFailureCycle(END_SYSTOLE);
  assert.equal(endDiastole.contraction, 0);
  assert.equal(endSystole.contraction, 1);
  assert.equal(getFailureCycle(1).contraction, endDiastole.contraction);

  for (const time of [0, EJECTION_START / 2, END_SYSTOLE, (END_SYSTOLE + FILLING_START) / 2, 1]) {
    const state = getFailureCycle(time);
    assert.equal(state.aorticOpen, false);
    assert.equal(state.mitralOpen, false);
    assert.equal(state.aorticAperture, 0);
    assert.equal(state.mitralAperture, 0);
    assert.equal(state.contraction, time >= END_SYSTOLE && time < 1 ? 1 : 0);
  }
});

test('ejection and filling change the cavity only in the matching open-valve window', () => {
  const ejection = getFailureCycle((EJECTION_START + END_SYSTOLE) / 2);
  const filling = getFailureCycle((FILLING_START + 1) / 2);
  assert.equal(ejection.phase, 'ejection');
  assert.equal(ejection.aorticAperture, 1);
  assert.equal(ejection.mitralAperture, 0);
  assert.ok(ejection.ejection > 0.5 && ejection.ejection < 1);
  assert.equal(ejection.contraction, ejection.ejection);
  assert.equal(filling.phase, 'filling');
  assert.equal(filling.aorticAperture, 0);
  assert.equal(filling.mitralAperture, 1);
  assert.ok(filling.filling > 0.7 && filling.filling < 1);
  assert.equal(filling.contraction, 1 - filling.filling);
});
