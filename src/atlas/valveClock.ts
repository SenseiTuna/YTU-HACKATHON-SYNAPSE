import { pumpingEnd } from './cardiacCycle.ts';

// Educational timings only. The valve animation starts part-way through filling.
// The diagram starts with ejection, then wraps to filling at pumpingEnd.
export const ejectionStart = .18;
export const ejectionEnd = .78;
export const valveChannel = 'vitruvian:aortic-clock';
export function ejecting(t:number) { return t > ejectionStart && t < ejectionEnd; }
export function diagramPosition(t:number) {
  const duration = ejectionEnd-ejectionStart;
  if (ejecting(t)) return pumpingEnd * (t-ejectionStart) / duration;
  const elapsed = t < ejectionEnd ? t+1-ejectionEnd : t-ejectionEnd;
  return Math.min(1, pumpingEnd + (1-pumpingEnd)*elapsed/(1-duration));
}
