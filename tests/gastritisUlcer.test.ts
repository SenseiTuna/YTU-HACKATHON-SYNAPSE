import test from 'node:test';
import assert from 'node:assert/strict';
import { top, boundary } from '../src/models/gastritis-ulcer/geometry.ts';

test('antral inflammation leaves the muscularis mucosae continuous across the focus', () => {
  for (let i = -12; i <= 12; i++) {
    const x = i / 10;
    assert.ok(boundary(3,x,0,'gastritis') > boundary(2,x,0,'gastritis'));
    assert.ok(top(x,0,'gastritis') > boundary(3,x,0,'gastritis'));
  }
});

test('the ulcer cuts through the muscularis mucosae but retains a submucosal floor', () => {
  const floor = top(0,0,'ulcer');
  assert.ok(floor < boundary(2,0,0,'healthy'));
  assert.ok(floor > boundary(1,0,0,'healthy'));
  assert.equal(boundary(3,0,0,'ulcer'), boundary(2,0,0,'ulcer'));
  for (const x of [-1.5, 1.5]) assert.ok(boundary(3,x,0,'ulcer') > boundary(2,x,0,'ulcer'));
});
