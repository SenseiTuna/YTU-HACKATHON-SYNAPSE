import test from 'node:test';
import assert from 'node:assert/strict';
import { forwardIn, refluxIn, tunnel, ureter, urethra } from '../src/models/vesicoureteral-reflux/geometry.ts';

test('forward and reflux routes both start in the bladder and leave by separate ostia', () => {
  const retrograde = refluxIn(true);
  assert.ok(forwardIn.getPointAt(1).distanceTo(urethra.getPointAt(0)) < 1e-6);
  assert.ok(retrograde.getPointAt(1).distanceTo(tunnel(1,true).getPointAt(0)) < 1e-6);
  assert.ok(retrograde.getPointAt(1).distanceTo(forwardIn.getPointAt(1)) > .5);
  assert.ok(urethra.getPointAt(1).y < forwardIn.getPointAt(0).y);
});

test('the shortened intramural segment remains connected to the same ascending ureter', () => {
  for (const side of [-1, 1] as const) {
    const shortened = tunnel(side,true);
    const normal = tunnel(side,false);
    const ascending = ureter(side);
    assert.ok(shortened.getLength() < normal.getLength() / 2);
    for (const segment of [shortened,normal]) {
      assert.ok(segment.getPointAt(1).distanceTo(ascending.getPointAt(0)) < 1e-6);
    }
    assert.ok(ascending.getPointAt(1).y > ascending.getPointAt(0).y);
  }
});
