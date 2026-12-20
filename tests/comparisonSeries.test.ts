import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';

const cases = [
  ['age-related-cataract', 'vision'],
  ['acute-otitis-media', 'motion'],
  ['posterior-canal-bppv', 'recovery'],
  ['gestational-diabetes', 'fetal'],
  ['neonatal-jaundice', 'canal'],
  ['depressive-episode', 'calendar'],
] as const;

const load = (name: string, file = 'narrative') =>
  import(new URL(`../models/${name}/${file}.js`, import.meta.url).href);

for (const [name, last] of cases) {
  test(`${name} has reversible timing, bilingual controls and a reachable ending`, async () => {
    const { tr, en, seconds, chapters, frameAt, positions } = await load(name);
    assert.equal(seconds, 18);
    assert.equal(chapters.length, 4);
    assert.deepEqual(Object.keys(en).sort(), Object.keys(tr).sort());
    for (const [key, time] of Object.entries(positions)) {
      if (key !== 'auto') assert.equal(frameAt(time, key).focus, key);
    }
    const frames = Array.from({ length: 1001 }, (_, i) => frameAt(i / 1000));
    assert.equal(frames[1000].focus, last);
    assert.deepEqual([...new Set(frames.map(f => f.chapter))], [0, 1, 2, 3]);
    for (let i = 1000; i >= 0; i--) {
      assert.ok(Object.hasOwn(positions, frames[i].focus));
      assert.ok(Object.values(frames[i]).every(v => typeof v !== 'number' || Number.isFinite(v)));
      assert.deepEqual(frameAt(i / 1000), frames[i]);
    }
  });
}

test('direct rays focus together while stray rays scatter inside the lens and land on the retina', async () => {
  const eye = await load('age-related-cataract', 'optics');
  for (const height of eye.rayHeights) assert.deepEqual(eye.ray(height).at(-1), [eye.focusX, 0, 0]);
  const targets = new Set();
  for (let i = 0; i < 40; i++) {
    const [[origin], , [x, y, z]] = eye.stray(i, 40);
    assert.ok(Math.abs(origin - eye.nucleusX) <= eye.nuclearDepth);
    assert.ok(Math.abs(Math.hypot(x - eye.globeX, y, z) - eye.retinaRadius) < 1e-8);
    targets.add(y);
  }
  assert.equal(targets.size, 40);
});

test('effusion precedes pressure and the eardrum loses mobility without displacing its rim', async () => {
  const { frameAt } = await load('acute-otitis-media');
  const { membrane, mechanics } = await load('acute-otitis-media', 'mechanics');
  assert.ok(frameAt(.6).effusion > 0 && frameAt(.6).pressure === 0);
  const reference = mechanics(frameAt(1), false);
  const affected = mechanics(frameAt(1), true);
  assert.ok(Math.abs(affected.vibration) < Math.abs(reference.vibration));
  for (const u of [0, 1]) assert.ok(Math.abs(membrane(u, affected)[0] - membrane(u, reference)[0]) < 1e-8);
  assert.ok(membrane(.5, affected)[0] < membrane(.5, reference)[0]);
});

test('canal response persists briefly after the head stops and then settles', async () => {
  const { headAt, motionAt, down, tangent } = await load('posterior-canal-bppv', 'motion');
  assert.ok(headAt(.4).equals(headAt(1)));
  assert.ok(motionAt(.4).flow > motionAt(.6).flow);
  assert.ok(motionAt(.6).pressure > 0);
  assert.equal(motionAt(1).pressure, 0);
  assert.equal(motionAt(1).flow, 0);
  assert.ok(Math.abs(tangent(motionAt(1).theta).applyQuaternion(headAt(1)).dot(down)) < 1e-8);
});

test('placental transfer precedes fetal response, while insulin stays in its local circulation', async () => {
  const { frameAt } = await load('gestational-diabetes');
  const { crossing, insulinPosition } = await load('gestational-diabetes', 'traffic');
  assert.ok(frameAt(.6).load > 0 && frameAt(.6).response === 0);
  assert.ok(frameAt(1).response > 0);
  const point = (u: number) => new Vector3(u, 0, 0);
  const cap = { getPointAt: point };
  assert.ok(crossing(cap, 0).x < 0);
  assert.ok(crossing(cap, .48).distanceTo(crossing(cap, .48 - 1e-8)) < 1e-6);
  assert.ok(crossing(cap, 1).equals(point(1)));
  for (const sign of [-1, 1]) {
    const bed = (u: number) => new Vector3(sign * (1 + u), 0, 0);
    const organ = { scale: 1, point: bed, islets: [.1, .3, .5].map(bed) };
    for (let i = 0; i < 3; i++) for (let j = 0; j <= 100; j++) {
      assert.ok(insulinPosition(organ, i, j / 100).x * sign > 0);
    }
  }
});

test('neonatal liver scene shows a transient backlog with a later increase in processing', async () => {
  const { frameAt } = await load('neonatal-jaundice');
  assert.ok(frameAt(.6).load > frameAt(.4).load);
  assert.ok(frameAt(.6).load > frameAt(.8).load);
  assert.ok(frameAt(.6).maturation < frameAt(1).maturation);
  assert.equal(frameAt(1).load, 0);
});

test('diary and submission records span 21 days and are not interchangeable', async () => {
  const { entry, frameAt } = await load('depressive-episode');
  const days = Array.from({ length: 21 }, (_, i) => i + 1);
  assert.deepEqual([...new Set(Array.from({ length: 1001 }, (_, i) => frameAt(i / 1000).day))], days);
  for (const affected of [false, true]) {
    const entries = days.map(day => entry(day, affected));
    assert.ok(entries.some(e => e.handedIn) && entries.some(e => !e.handedIn));
    if (affected) {
      assert.ok(entries.some(e => e.handedIn && e.lowMood));
      assert.ok(entries.some(e => e.lowMood !== e.lowInterest));
    }
  }
});
