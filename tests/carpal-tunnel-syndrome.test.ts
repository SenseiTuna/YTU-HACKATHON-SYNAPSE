import assert from 'node:assert/strict';
import test from 'node:test';
import {createSection} from '../src/models/carpal-tunnel-syndrome/section.ts';
import {createHand} from '../src/models/carpal-tunnel-syndrome/hand.ts';

test('wrist section preserves nine tendons and the external ulnar nerve while the median nerve flattens and its pulse arrives later', () => {
  const normal = createSection(false);
  const affected = createSection(true);
  for (const scene of [normal, affected]) {
    assert.equal(scene.group.children.filter(part => /^flexor-tendon-\d+$/.test(part.name)).length, 9);
    assert.ok(scene.group.getObjectByName('median-nerve-continuous'));
  }
  const tissue = 'median-nerve-cross-section';
  const a = normal.group.getObjectByName(tissue)!;
  const b = affected.group.getObjectByName(tissue)!;
  affected.update(.16);
  assert.equal(b.scale.y, a.scale.y);
  affected.update(.43);
  assert.ok(b.scale.y < a.scale.y && b.scale.x > a.scale.x);
  const external = 'ulnar-nerve-outside-tunnel';
  assert.deepEqual(normal.group.getObjectByName(external)!.position, affected.group.getObjectByName(external)!.position);
  const pulse = 'schematic-median-nerve-transmission-pulse';
  normal.update(.52);
  affected.update(.52);
  assert.ok(normal.group.getObjectByName(pulse)!.visible);
  assert.equal(affected.group.getObjectByName(pulse)!.visible, false);
  affected.update(.59);
  assert.ok(affected.group.getObjectByName(pulse)!.visible);
});

test('the sensory overlay appears only on the affected hand and remains at the last frame', () => {
  const affected = createHand(true);
  const patch = 'sensory-hatching-thumb-index-middle-radial-half-ring';
  assert.equal(createHand(false).group.getObjectByName(patch), undefined);
  assert.equal(affected.group.getObjectByName(patch)!.visible, false);
  affected.update(1);
  assert.equal(affected.group.getObjectByName(patch)!.visible, true);
  affected.update(0);
  assert.equal(affected.group.getObjectByName(patch)!.visible, false);
});
