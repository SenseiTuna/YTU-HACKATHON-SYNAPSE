export type FailurePhase = 'isovolumetric-contraction' | 'ejection' | 'isovolumetric-relaxation' | 'filling';

export interface FailureCycleState {
  phase: FailurePhase;
  /** Cavity shortening from end-diastole (0) to end-systole (1). */
  contraction: number;
  /** Cumulative progress through ejection and filling, respectively. */
  ejection: number;
  filling: number;
  aorticOpen: boolean;
  mitralOpen: boolean;
  aorticAperture: number;
  mitralAperture: number;
}

// Reference timing for both models, based on the order and relative duration of
// Doppler intervals in Alhakak et al. (https://doi.org/10.1007/s00392-023-02269-2).
export const EJECTION_START = 0.055;
export const END_SYSTOLE = 0.45;
export const FILLING_START = 0.58;
const RAPID_FILLING_END = 0.77;
const ATRIAL_FILLING_START = 0.88;

function interval(position: number, start: number, end: number) {
  return Math.max(0, Math.min(1, (position - start) / (end - start)));
}

function smooth(progress: number) {
  return progress ** 2 * (3 - 2 * progress);
}

// Cumulative pulse with an early peak in flow and a slower deceleration.
function earlyPulse(progress: number) {
  return progress ** 2 * (6 - 8 * progress + 3 * progress ** 2);
}

function aperture(position: number, start: number, end: number, transition: number) {
  return smooth(interval(position, start, start + transition))
    * smooth(1 - interval(position, end - transition, end));
}

export function getFailureCycle(position: number): FailureCycleState {
  const progress = interval(Number.isNaN(position) ? 0 : position, 0, 1);
  const aorticOpen = progress >= EJECTION_START && progress < END_SYSTOLE;
  const mitralOpen = progress >= FILLING_START && progress < 1;
  let phase: FailurePhase = 'isovolumetric-contraction';
  if (aorticOpen) phase = 'ejection';
  else if (mitralOpen) phase = 'filling';
  else if (progress >= END_SYSTOLE && progress < FILLING_START) phase = 'isovolumetric-relaxation';

  const ejection = earlyPulse(interval(progress, EJECTION_START, END_SYSTOLE));
  const filling = 0.78 * earlyPulse(interval(progress, FILLING_START, RAPID_FILLING_END))
    + 0.03 * smooth(interval(progress, RAPID_FILLING_END, ATRIAL_FILLING_START))
    + 0.19 * smooth(interval(progress, ATRIAL_FILLING_START, 1));

  return {
    phase,
    contraction: ejection - filling,
    ejection,
    filling,
    aorticOpen,
    mitralOpen,
    aorticAperture: aperture(progress, EJECTION_START, END_SYSTOLE, 0.025),
    mitralAperture: aperture(progress, FILLING_START, 1, 0.026),
  };
}
