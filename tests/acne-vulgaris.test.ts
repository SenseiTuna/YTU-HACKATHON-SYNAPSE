import assert from 'node:assert/strict';
import test from 'node:test';
import {Mesh} from 'three';
import {createSkin} from '../src/models/acne-vulgaris/skin.ts';

test('sebum continues moving in healthy follicles and remains below the surface after closure', () => {
  for (const diseased of [false, true]) {
    const skin = createSkin(diseased);
    const droplets = skin.group.children.filter((item): item is Mesh =>
      item instanceof Mesh && item.name === 'sebum-droplet');
    assert.equal(droplets.length, 10);
    skin.update(.735);
    const firstPositions = droplets.map(drop => drop.position.clone());
    skin.update(1);
    assert.equal(droplets.every((drop, i) => drop.position.distanceTo(firstPositions[i]) < 1e-8), diseased);
    if (diseased) assert.ok(droplets.every(drop => drop.position.y < skin.anchors()[2][1]));
  }
});

test('only one of the two closed follicles develops additional surface swelling', () => {
  const skin = createSkin(true);
  const domes = skin.group.children.filter((item): item is Mesh =>
    item instanceof Mesh && item.name === 'closed-skin-cap');
  assert.equal(domes.length, 2);
  skin.update(.735);
  const initial = domes.map(dome => dome.scale.y);
  assert.ok(domes.every(dome => dome.visible));
  assert.equal(initial[0], initial[1]);
  skin.update(1);
  assert.equal(domes[0].scale.y, initial[0]);
  assert.ok(domes[1].scale.y > initial[1]);
  skin.update(0);
  assert.ok(domes.every(dome => !dome.visible));
});

test('the plugs first appear inside both follicles, ahead of the surface bumps', () => {
  const reference = createSkin(false);
  const affected = createSkin(true);
  for (const scene of [reference, affected]) {
    const plugs = scene.group.children.filter(part => part.name === 'keratin-plug');
    const caps = scene.group.children.filter(part => part.name === 'closed-skin-cap');
    assert.equal(plugs.length, 2);
    assert.equal(caps.length, 2);
    scene.update(0);
    assert.ok(plugs.every(part => !part.visible));
    scene.update(.49);
    assert.ok(plugs.every(part => part.visible === (scene === affected)));
    assert.ok(caps.every(part => !part.visible));
    scene.update(.735);
    assert.ok(caps.every(part => part.visible === (scene === affected)));
  }
});
