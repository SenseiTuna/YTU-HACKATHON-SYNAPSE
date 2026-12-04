import assert from 'node:assert/strict';
import { test } from 'node:test';
import { caseHeartScale, cycleDurationMs, phaseAt, phaseMidpoint, phaseProgress } from '../src/atlas/cardiacCycle.ts';

test('the reference clock places each inspection frame halfway through its own phase', () => {
  assert.equal(cycleDurationMs, 4800);
  assert.equal(phaseAt(0), 'pumping');
  assert.equal(phaseAt(0.4199), 'pumping');
  assert.equal(phaseAt(0.42), 'filling');
  assert.equal(phaseAt(0.9999), 'filling');
  for (const phase of ['pumping', 'filling'] as const) {
    const position = phaseMidpoint(phase);
    assert.equal(phaseAt(position), phase);
    assert.ok(Math.abs(phaseProgress(position, phase) - 0.5) < 1e-9);
    assert.equal(phaseProgress(0, phase), 0);
    assert.equal(phaseProgress(1, phase), 1);
  }
});

test('the heart contracts throughout pumping and expands throughout filling on every axis', () => {
  const full = caseHeartScale(0);
  const pumping = caseHeartScale(phaseMidpoint('pumping'));
  const contracted = caseHeartScale(0.42);
  const filling = caseHeartScale(phaseMidpoint('filling'));
  assert.deepEqual(full, [1, 1, 1]);
  for (let axis = 0; axis < 3; axis++) {
    assert.ok(full[axis] > pumping[axis] && pumping[axis] > contracted[axis]);
    assert.ok(contracted[axis] < filling[axis] && filling[axis] < full[axis]);
    assert.ok(Math.abs(caseHeartScale(0.42 - 1e-6)[axis] - contracted[axis]) < 1e-8);
    assert.ok(Math.abs(caseHeartScale(1 - 1e-6)[axis] - full[axis]) < 1e-8);
  }
});
