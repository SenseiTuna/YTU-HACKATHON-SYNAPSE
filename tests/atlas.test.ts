import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cases, correctAnswer, getValveStates } from '../src/atlas/data.ts';

test('six case and phase combinations have correct flow paths', () => {
  for (const item of cases) {
    assert.deepEqual(item.flows.filling, ['atrium-to-ventricle']);
    assert.deepEqual(item.flows.pumping, item.id === 'mitral' ? ['ventricle-to-aorta', 'ventricle-to-atrium'] : ['ventricle-to-aorta']);
    assert.equal(correctAnswer(item, 'filling'), 'fill');
    assert.equal(correctAnswer(item, 'pumping'), item.id === 'mitral' ? 'both' : 'forward');
  }
});
test('an optional prediction can hide the valve states shown in the case view', () => {
  for (const item of cases) {
    for (const phase of ['filling', 'pumping'] as const) {
      assert.deepEqual(getValveStates(item, phase, false), { mitral: 'neutral', aortic: 'neutral' });
    }
    assert.deepEqual(getValveStates(item, 'filling', true), { mitral: 'open', aortic: 'closed' });
  }

  assert.deepEqual(getValveStates(cases[0], 'pumping', true), { mitral: 'closed', aortic: 'open' });
  assert.deepEqual(getValveStates(cases[1], 'pumping', true), { mitral: 'closed', aortic: 'narrow' });
  assert.deepEqual(getValveStates(cases[2], 'pumping', true), { mitral: 'leak', aortic: 'open' });
});
