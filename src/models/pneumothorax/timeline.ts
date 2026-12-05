export const durationMs = 12000;
const clamp = (n:number) => Math.min(1, Math.max(0,n));
function ramp(t:number, a:number, b:number) {
  const n = clamp((t-a)/(b-a));
  return n*n*(3-2*n);
}
function cycle(n:number) { return (1 - Math.cos(2*Math.PI*clamp(n))) / 2; }
export function shot(t:number) {
  return {
    cut: ramp(t,0,.10), progress: ramp(t,.32,.70),
    breath: t<.32 ? cycle(t/.32) : t<.70 ? .28*cycle((t-.32)/.38) : cycle((t-.70)/.30),
    close: ramp(t,.59,.75),
  };
}
