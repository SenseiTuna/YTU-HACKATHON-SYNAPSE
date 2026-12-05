import assert from 'node:assert/strict';
import test from 'node:test';
import { shot } from '../src/models/pneumothorax/timeline.ts';

test('a normal breath precedes separation and a full breath follows without reversing collapse', () => {
  assert.equal(shot(0).progress, 0);
  assert.equal(shot(.16).breath, 1);
  assert.equal(shot(.32).progress, 0);
  assert.ok(shot(.5).progress > 0 && shot(.5).progress < 1);
  for (const t of [.70, .85, 1]) assert.equal(shot(t).progress, 1);
  assert.equal(shot(.85).breath, 1);
  assert.equal(shot(1).breath, 0);
  assert.equal(shot(1).cut, 1);
});
