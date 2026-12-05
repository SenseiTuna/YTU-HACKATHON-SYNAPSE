import test from 'node:test';
import assert from 'node:assert/strict';
import { filterPath, inlet, loops, outlet, tubule } from '../src/models/chronic-kidney-disease/geometry.ts';

test('all glomerular blood paths connect the afferent and efferent vessels', () => {
  for (const loop of loops) {
    assert.ok(loop.getPointAt(0).distanceTo(inlet.getPointAt(1)) < 1e-6);
    assert.ok(loop.getPointAt(1).distanceTo(outlet.getPointAt(0)) < 1e-6);
  }
});

test('the filtration path leaves a capillary for the opposite urinary pole', () => {
  for (const [index, loop] of loops.entries()) {
    const path = filterPath(index);
    assert.ok(path.getPointAt(0).distanceTo(loop.getPointAt(.52)) < 1e-6);
    const end = path.getPointAt(1);
    assert.ok(end.distanceTo(tubule.getPointAt(0)) < 1e-6);
    assert.ok(end.distanceTo(outlet.getPointAt(0)) > 1);
  }
});
