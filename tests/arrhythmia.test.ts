import assert from 'node:assert/strict';
import { test } from 'node:test';
import { beatTimes, LOOP_SECONDS, REPLAY_RANGE, rhythmFrame } from '../src/models/arrhythmia/rhythm.ts';

const variants = ['healthy', 'affected'] as const;

test('both sequences repeat eight beats at the same mean rate', () => {
  for (const variant of variants) {
    const beats = beatTimes(variant);
    assert.equal(beats.length, 8);
    const intervals = beats.map((beat, index) =>
      (beats[index + 1] ?? beats[0] + LOOP_SECONDS) - beat);
    assert.ok(intervals.every(interval => interval > 0));
    assert.equal(LOOP_SECONDS / intervals.length, 1.5);
    assert.equal(intervals.every(interval => Math.abs(interval - 1.5) < 1e-8), variant === 'healthy');
    for (const beat of beats) {
      assert.equal(rhythmFrame(variant, beat).conducted, 0);
      assert.equal(rhythmFrame(variant, beat).ventricular, 0);
      assert.equal(rhythmFrame(variant, beat + 0.31).ventricular, 1);
    }
  }
});

test('a normal atrial wave leads the shared atrial squeeze and ventricular activation', () => {
  const beat = beatTimes('healthy')[0];
  const early = rhythmFrame('healthy', beat - 0.42);
  const atrialSystole = rhythmFrame('healthy', beat - 0.19);
  assert.ok(early.sinus > 0);
  assert.equal(early.atrial, 0);
  assert.ok(atrialSystole.atrial > 0.9);
  assert.equal(atrialSystole.ventricular, 0);
  assert.equal(atrialSystole.conducted, -1);
  assert.equal(rhythmFrame('healthy', beat + 0.10).atrial, 0);
});

test('a reproducible short and long interval yield different end-diastolic filling', () => {
  const [first, second, third] = beatTimes('affected');
  assert.ok(REPLAY_RANGE[0] <= first && REPLAY_RANGE[1] > third);
  assert.ok(second - first < third - second);
  const short = rhythmFrame('affected', second - 0.001).filling;
  const long = rhythmFrame('affected', third - 0.001).filling;
  assert.ok(short > 0 && long > short);
  for (const beat of [first, second, third]) {
    assert.ok(Math.abs(rhythmFrame('affected', beat).filling - rhythmFrame('affected', beat - 0.0001).filling) < 0.001);
  }
});

test('affected atrial fronts continue during the long ventricular pause', () => {
  for (const beat of beatTimes('affected')) {
    const incoming = rhythmFrame('affected', beat - 0.11);
    assert.ok(incoming.atrialWaves.some(wave => wave.conducts && wave.progress > 0.9));
  }
  const pauses = Array.from({ length: 50 }, (_, i) => rhythmFrame('affected', 2.10 + i * 0.02));
  assert.ok(pauses.every(frame => frame.conducted === -1 && frame.ventricular === 0 && frame.atrial === 0));
  assert.ok(pauses.some(frame => frame.atrialWaves.some(wave => !wave.conducts && wave.lane < 2)));
  assert.ok(pauses.some(frame => frame.atrialWaves.some(wave => !wave.conducts && wave.lane >= 2)));
});

test('seeking backward or across loop boundaries reconstructs the same frame', () => {
  for (const variant of variants) {
    for (const time of [0.022, 1.131, 3.709, 7.001, 11.991]) {
      const original = rhythmFrame(variant, time);
      for (const offset of [-LOOP_SECONDS, LOOP_SECONDS * 2]) {
        const repeated = rhythmFrame(variant, time + offset);
        for (const key of ['sinus', 'conducted', 'ventricular', 'atrial', 'filling'] as const) {
          assert.ok(Math.abs(original[key] - repeated[key]) < 1e-8);
        }
        assert.equal(repeated.atrialWaves.length, original.atrialWaves.length);
        original.atrialWaves.forEach((wave, index) => {
          const other = repeated.atrialWaves[index];
          assert.equal(other.lane, wave.lane);
          assert.equal(other.conducts, wave.conducts);
          assert.ok(Math.abs(other.progress - wave.progress) < 1e-8);
        });
      }
    }
  }
});
