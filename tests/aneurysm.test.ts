import assert from 'node:assert/strict';
import test from 'node:test';
import { radiusAt, sectionY } from '../src/models/aneurysm/geometry.ts';

test('both necks retain their baseline calibre in systole and diastole', () => {
  for (const phase of [0, 0.35, 1]) {
    for (const level of [0, 1]) {
      const y = sectionY(level);
      assert.equal(radiusAt(y, 1, phase), radiusAt(y, 0, phase));
    }
  }
});

test('the infrarenal dilation persists between beats and evolves independently of phase', () => {
  const y = sectionY(0.5);
  const normal = radiusAt(y, 0, 0);
  const dilated = radiusAt(y, 1, 0);
  assert.ok(dilated > radiusAt(y, 0, 0.35));
  assert.ok(radiusAt(y, 1, 0.35) > dilated);
  assert.equal(radiusAt(y, 1, 1), dilated);
  assert.ok(radiusAt(y, 0.5, 0) > normal && radiusAt(y, 0.5, 0) < dilated);
});
