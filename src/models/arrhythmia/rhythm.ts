export type RhythmVariant = 'healthy' | 'affected';

export const LOOP_SECONDS = 12;
// Times mark ventricular electrical activation. The mechanical squeeze follows.
const healthyBeats = Array.from({ length: 8 }, (_, index) => 0.52 + index * 1.5);
const affectedBeats = [0.52, 1.34, 3.58, 4.92, 6.73, 7.72, 9.68, 10.84];
export const REPLAY_RANGE = [affectedBeats[0], affectedBeats[2] + 0.38] as const;

export function beatTimes(variant: RhythmVariant): readonly number[] {
  return variant === 'healthy' ? healthyBeats : affectedBeats;
}

function wrap(time: number) {
  const remainder = time % LOOP_SECONDS;
  return remainder < 0 ? remainder + LOOP_SECONDS : remainder;
}

function ease(time: number, start: number, end: number) {
  const t = Math.min(1, Math.max(0, (time - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function progress(elapsed: number, duration: number) {
  return elapsed >= 0 && elapsed < duration ? elapsed / duration : -1;
}

interface AtrialWave {
  lane: number;
  progress: number;
  conducts: boolean;
}

interface WaveEvent extends Omit<AtrialWave, 'progress'> {
  start: number;
  duration: number;
}

const waveEvents: WaveEvent[] = [];
for (const [index, beat] of affectedBeats.entries()) {
  const next = affectedBeats[index + 1] ?? affectedBeats[0] + LOOP_SECONDS;
  const interval = next - beat;
  // The accepted front arrives at the AV node before ventricular activation.
  waveEvents.push({ start: beat - 0.44, duration: 0.34, lane: index % 2, conducts: true });
  // Other fronts end within atrial tissue or at the AV node. Their timing
  // varies by interval and lane, repeatably, including across the loop seam.
  const count = Math.round(interval / 0.29);
  for (let front = 0; front < count; front++) {
    const lane = (index + front) % 4;
    const fraction = (front + 0.25 + 0.07 * Math.sin(2 * index + front)) / count;
    waveEvents.push({
      start: beat + fraction * (interval - 0.24),
      duration: 0.24 + 0.05 * ((lane + index) % 3),
      lane,
      conducts: false,
    });
  }
}

function fillingAfter(elapsed: number) {
  return 1 - Math.exp(-1.9 * Math.max(0, elapsed - 0.58));
}

export function rhythmFrame(variant: RhythmVariant, timeSeconds: number) {
  const t = wrap(timeSeconds);
  const beats = beatTimes(variant);
  let index = beats.length - 1;
  while (index > 0 && beats[index] > t) index--;
  if (t < beats[0]) index = beats.length - 1;
  const since = wrap(t - beats[index]);
  const previous = beats[(index + beats.length - 1) % beats.length];
  const next = beats[(index + 1) % beats.length];
  const until = wrap(next - t);
  const squeeze = ease(since, 0.08, 0.30);
  const ventricular = squeeze * (1 - ease(since, 0.34, 0.62));
  const filling = since < 0.30
    ? fillingAfter(wrap(beats[index] - previous)) * (1 - squeeze)
    : fillingAfter(since);
  const sinus = variant === 'healthy' ? progress(0.48 - until, 0.34) : -1;
  const atrial = variant === 'healthy'
    ? ease(0.36 - until, 0, 0.15) * (1 - ease(0.36 - until, 0.18, 0.35))
    : 0;
  const atrialWaves: AtrialWave[] = [];
  if (variant === 'affected') {
    for (const event of waveEvents) {
      const phase = progress(wrap(t - event.start), event.duration);
      if (phase >= 0) atrialWaves.push({ lane: event.lane, progress: phase, conducts: event.conducts });
    }
  }
  return { ventricular, filling, atrial, sinus, conducted: progress(since, 0.20), atrialWaves };
}
