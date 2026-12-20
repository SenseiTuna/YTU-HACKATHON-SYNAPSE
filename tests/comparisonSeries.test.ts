import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Vector3 } from 'three';

const cases = [
  ['age-related-cataract', 'vision'],
  ['acute-otitis-media', 'motion'],
  ['posterior-canal-bppv', 'recovery'],
  ['gestational-diabetes', 'fetal'],
  ['neonatal-jaundice', 'canal'],
  ['depressive-episode', 'calendar'],
  ['panic-disorder', 'trip'],
  ['invasive-breast-carcinoma', 'invasion'],
  ['colorectal-adenocarcinoma', 'invasion'],
  ['seasonal-influenza', 'fatigue'],
  ['viral-gastroenteritis', 'dehydration'],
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

test('new chapter buttons enter the right phase and leave time to play the last event', async () => {
  for (const [name, last] of cases.slice(-5)) {
    const { frameAt, chapters } = await load(name);
    assert.deepEqual(chapters.map((t: number) => frameAt(t).chapter), [0, 1, 2, 3], name);
    assert.notEqual(frameAt(chapters.at(-1)).focus, last, name);
  }
});

test('transient arousal resolves before the illustrated six weeks of follow-up', async () => {
  const { frameAt, events } = await load('panic-disorder');
  assert.ok(frameAt(.25).effort > frameAt(0).effort);
  assert.equal(frameAt(.5).effort, 0);
  assert.equal(events[0].length, 1);
  assert.ok(events[1].length > 1 && events[1].at(-1) < frameAt(1).days);
  assert.equal(frameAt(1).week, 6);
  assert.ok(frameAt(1).days - events[1][0] >= 31);
});

test('an intact mammary duct contains the in situ cells, with a stromal extension only in the invasive specimen', async () => {
  const { cellsFor, cx, basement, breach, halfGap } = await load('invasive-breast-carcinoma', 'histology');
  type Cell = { x: number, y: number, r: number };
  const radius = (c: Cell) => Math.hypot(c.x - cx, c.y);
  const contained: Cell[] = cellsFor(false);
  const invasive: Cell[] = cellsFor(true);
  assert.ok(contained.length && contained.every(c => radius(c) + c.r < basement));
  assert.ok(invasive.some(c => radius(c) - c.r > basement));
  const crossing = invasive.filter(c => Math.abs(radius(c) - basement) < c.r);
  assert.ok(crossing.length && crossing.every(c => Math.abs(Math.atan2(c.y, c.x - cx) - breach) < halfGap));
});

test('colorectal glands extend through the muscularis mucosae while sparing the muscularis propria', async () => {
  const { membrane, muscle, thickness } = await load('colorectal-adenocarcinoma', 'wall');
  const { toolkit } = await load('colorectal-adenocarcinoma', 'surface');
  const { invasiveFront } = await load('colorectal-adenocarcinoma', 'glands');
  const advance = invasiveFront(new Group(), toolkit());
  for (const {x, tip} of advance(.5).slice(0, 2)) assert.ok(tip > membrane(x));
  for (const {x, tip} of advance(1)) {
    assert.ok(tip < membrane(x) - thickness);
    assert.ok(tip > muscle(x));
  }
});

test('influenza reduces local ciliary motion before the systemic symptom overlay', async () => {
  const { frameAt } = await load('seasonal-influenza');
  const { state, tip } = await load('seasonal-influenza', 'epithelium');
  const excursion = (x: number, affected: boolean) => {
    const xs = Array.from({ length: 100 }, (_, i) => tip(x, 1, state(frameAt(.6 + i / 1000), affected))[0]);
    return Math.max(...xs) - Math.min(...xs);
  };
  assert.ok(excursion(0, true) < excursion(0, false));
  assert.equal(excursion(2.3, true), excursion(2.3, false));
  assert.ok(frameAt(.65).patch > 0 && frameAt(.65).signs.every((n: number) => n === 0));
  assert.ok(frameAt(1).signs.every((n: number) => n > 0));
});

test('fluid retention precedes cumulative fluid loss in the selected gastroenteritis example', async () => {
  const { stateAt, frameAt } = await load('viral-gastroenteritis');
  const early = stateAt(frameAt(.68), true);
  assert.ok(early.retention > 0 && early.depletion === 0);
  const ref = stateAt(frameAt(1), false);
  const late = stateAt(frameAt(1), true);
  assert.ok(ref.depletion === 0 && late.depletion > 0);
  assert.ok(late.inward < ref.inward && late.outward > ref.outward);
});
