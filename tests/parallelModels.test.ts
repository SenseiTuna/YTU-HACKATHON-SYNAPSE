import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const models = [
  { id: 'periodontitis', first: 'cej', last: 'bone', completed: ['detachment', 'resorption'] },
  { id: 'primary-dysmenorrhea', first: 'pelvis', last: 'report', completed: ['report'] },
  { id: 'endometriosis', first: 'uterus', last: 'adhesion', completed: ['adhesion', 'slide'] },
  { id: 'polycystic-ovary-syndrome', first: 'ovary', last: 'luteum', completed: [] },
  { id: 'benign-prostatic-hyperplasia', first: 'bladder', last: 'outcome', completed: ['growth', 'voiding'] },
  { id: 'varicocele', first: 'renal', last: 'plexus', completed: ['standing', 'filling'] },
];

function text(value: unknown, key: string) {
  assert.ok(typeof value === 'string' && value.trim(), 'Missing text for ' + key);
}

for (const { id, first, last, completed } of models) {
  const base = new URL('../models/' + id + '/', import.meta.url);
  const narrative = new URL('narrative.js', base);

  test(id + ' visits each structure and restores the same frames when seeking backwards', async () => {
    const { seconds, chapters, positions, frameAt } = await import(narrative.href);
    assert.equal(seconds, 18);
    assert.equal(chapters.length, 4);
    assert.equal(chapters[0], 0);
    // A chapter button may seek to an example inside its stage, e.g. gingivitis.
    for (const [i, t] of chapters.entries()) {
      assert.ok(t < 1 && (i === 0 || t > chapters[i - 1]));
      assert.equal(frameAt(t).chapter, i);
    }
    const focuses = Object.keys(positions).filter(key => key !== 'auto');
    // These pelvic landmarks are available on demand, outside automatic narration.
    const manual = id === 'endometriosis' ? ['rectum', 'peritoneum', 'pouch'] : [];
    for (const key of focuses) {
      const t = positions[key];
      assert.ok(t >= 0 && t <= 1, key);
      const selected = id === 'endometriosis' ? frameAt(t, true, key) : frameAt(t, key);
      assert.equal(selected.focus, key);
    }

    // Exercise every tick of the same 0–1000 range used by the player.
    const frames = Array.from({ length: 1001 }, (_, i) => structuredClone(frameAt(i / 1000)));
    const stages: number[] = [];
    const visited: string[] = [];
    for (const frame of frames) {
      if (frame.chapter !== stages.at(-1)) stages.push(frame.chapter);
      if (frame.focus !== visited.at(-1)) visited.push(frame.focus);
      for (const [field, value] of Object.entries(frame)) {
        if (typeof value === 'number') assert.ok(Number.isFinite(value), field);
      }
    }
    assert.deepEqual(stages, [0, 1, 2, 3]);
    assert.deepEqual(visited, focuses.filter(key => !manual.includes(key)));
    assert.equal(frames[0].focus, first);
    assert.equal(positions[last], 1);
    assert.equal(frames[1000].focus, last);
    for (const field of completed) {
      assert.equal(frames[0][field], 0, field);
      assert.equal(frames[1000][field], 1, field);
    }
    for (let i = 1000; i >= 0; i--) assert.deepEqual(frameAt(i / 1000), frames[i], 'Tick ' + i);
    assert.deepEqual(frameAt(1), frames[1000]);
    assert.deepEqual(frameAt(0), frames[0]);
  });

  test(id + ' supplies Turkish and English controls, stage captions and focus descriptions', async () => {
    const { tr, en, positions } = await import(narrative.href);
    const html = readFileSync(new URL('index.html', base), 'utf8');
    const menu = html.match(/<select[^>]*id="structure"[^>]*>([\s\S]*?)<\/select>/)?.[1];
    const phases = html.match(/<div[^>]*id="phases"[^>]*>([\s\S]*?)<\/div>/)?.[1];
    assert.ok(menu && phases);
    assert.equal([...phases.matchAll(/<button\b/g)].length, 4);
    const focuses = Object.keys(positions).filter(key => key !== 'auto');
    assert.deepEqual([...menu.matchAll(/value="([^"]+)"/g)].map(m => m[1]), ['auto', ...focuses]);
    assert.equal(tr.play, 'Oynat');
    assert.equal(en.play, 'Play');
    assert.notEqual(tr.title, en.title);
    for (const dict of [tr, en]) {
      for (const [, key] of html.matchAll(/data-i="([^"]+)"/g)) text(dict[key], key);
      for (const key of ['plate', 'timeline', 'phases', 'pause', 'restart', 'in', 'out', 'reset']) text(dict[key], key);
      if (id !== 'polycystic-ovary-syndrome') {
        assert.equal(dict.scales.length, 4);
        for (const [ref, patient] of dict.scales) {
          text(ref, 'reference caption');
          text(patient, 'case caption');
        }
      }
    }
    for (const key of focuses) {
      const notes = [tr, en].map(dict => {
        const entry = (dict.terms ?? dict)[key];
        // The ovarian model labels the two cycles independently at each focus.
        if (id === 'polycystic-ovary-syndrome') {
          for (const pair of [entry.names, entry.captions, entry.notes]) {
            text(pair[0], key);
            text(pair[1], key);
          }
          return entry.notes;
        }
        text(entry[0], key);
        text(entry[1], key);
        if (id === 'varicocele' && key === last) {
          text(dict.final, 'standing');
          return dict.final;
        }
        return entry[1];
      });
      assert.notDeepEqual(notes[0], notes[1], key);
    }
  });
}

test('switching off adhesions restores the ovary focus without rewinding the stage', async () => {
  const { frameAt } = await import('../models/endometriosis/narrative.js');
  const original = frameAt(1);
  const free = frameAt(1, false);
  assert.equal(free.chapter, original.chapter);
  assert.equal(free.focus, 'ovary');
  assert.equal(free.adhesion, 0);
  assert.deepEqual(frameAt(1, true), original);
});

test('the two ovarian cycles remain distinct at the last frame and after rewind', async () => {
  const { cycleAt } = await import('../models/polycystic-ovary-syndrome/cycle.js');
  const start = cycleAt(0, true);
  const end = cycleAt(1, true);
  assert.equal(start.lead.release, 0);
  assert.equal(end.lead.release, 1);
  assert.equal(end.lead.luteal, 1);
  assert.equal(cycleAt(1, false).lead, null);
  assert.deepEqual(cycleAt(0, true), start);
  assert.deepEqual(cycleAt(1, true), end);
});
