import type { Phase } from './data.ts';

/** One slowed-down reference cycle. Its duration is independent of a pulse recording. */
export const cycleDurationMs = 4800;
export const pumpingEnd = 0.42;

export interface CardiacCycleClock {
  /** Fraction of the current cycle, from the start of pumping to the end of filling. */
  position: number;
}

export function phaseAt(position: number): Phase {
  return position < pumpingEnd ? 'pumping' : 'filling';
}

export function phaseMidpoint(phase: Phase) {
  return phase === 'pumping' ? pumpingEnd / 2 : (pumpingEnd + 1) / 2;
}

export function phaseProgress(position: number, phase: Phase) {
  const fraction = phase === 'pumping' ? position / pumpingEnd : (position - pumpingEnd) / (1 - pumpingEnd);
  return Math.min(1, Math.max(0, fraction));
}

export function caseContraction(position: number) {
  const phase = phaseAt(position);
  const progress = phaseProgress(position, phase);
  const eased = progress * progress * (3 - 2 * progress);
  return phase === 'pumping' ? eased : 1 - eased;
}

export function caseHeartScale(position: number): readonly [number, number, number] {
  const contraction = caseContraction(position);
  return [1 - contraction * 0.14, 1 - contraction * 0.10, 1 - contraction * 0.13];
}
