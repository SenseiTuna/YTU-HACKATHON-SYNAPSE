import { fj,series } from './library/shared.ts';
import { Vector3, MathUtils } from 'three';

export const comparisons = ['aortic','mitral','infarction'] as const;
export type Comparison = typeof comparisons[number];
export function isComparison(id?:string|null):id is Comparison {
  return comparisons.some(key=>key===id);
}

// A single, unscaled BodyParts3D specimen for both sides of each comparison.
// FJ2420 and FJ2432 include chordae. Never apply these bindings to an HRA mesh.
export const structures = {
  aortic:fj(2426,2431,2435),
  mitral:fj(2420,2432),
  infarction:fj(2428,2438,2439,3413,2737,2723,...series(2631,2654)),
};
export const cardiacPack = {id:'heart-cycle',body:'male',items:[{ids:Object.values(structures).flat()}]};

export const landmarks = {
  aortic: {centre:new Vector3(.0167,1.3266,.01875),axis:new Vector3(-.525,.85,-.035).normalize()},
  mitral: {centre:new Vector3(.025,1.298,-.0015),axis:new Vector3(-.66,.50,-.565).normalize()},
  infarction: {centre:new Vector3(.024,1.305,.025),axis:new Vector3(.4,.08,1).normalize()},
};
const commissures=new Vector3(.65,.73,-.23).normalize();
const separation=new Vector3().crossVectors(commissures,landmarks.mitral.axis).normalize();
const cuspCentre: Record<string,Vector3>={
  FJ2426:new Vector3(.02601,1.3263,.01633), FJ2431:new Vector3(.01388,1.32072,.01443),
  FJ2435:new Vector3(.01829,1.32109,.0265),
};
const smooth=MathUtils.smoothstep;

// Only the free cusp edges move substantially. Blend towards the source surface
// at the attachments. These weights illustrate motion, not measured valve areas.
export function displacement(id:string,p:Vector3): Vector3 {
  if (cuspCentre[id]) {
    const {centre,axis}=landmarks.aortic;
    const relative=p.clone().sub(centre);
    const depth=relative.dot(axis);
    relative.addScaledVector(axis,-depth);
    const outward=cuspCentre[id].clone().sub(centre).projectOnPlane(axis).normalize();
    const x=relative.dot(outward);
    const transverse=relative.clone().cross(outward).length();
    // Limit excursion by the available chord, not a rigid translation of the
    // whole cusp. The commissures and scalloped attachment stay in place.
    const chord=Math.sqrt(Math.max(0,.0118**2-transverse**2));
    const lift=.81*Math.max(0,chord-x)*(1-smooth(transverse,.006,.0105));
    const mobile=smooth(depth,-.014,-.004);
    return outward.multiplyScalar(lift).addScaledVector(axis,lift*.19).multiplyScalar(mobile);
  }
  if(id==='FJ2420'||id==='FJ2432') {
    const {centre,axis}=landmarks.mitral;
    const q=p.clone().sub(centre);
    const depth=q.dot(axis);
    const sweep=q.dot(separation);
    const nearEdge=smooth(depth,-.024,-.005)*(1-smooth(Math.abs(sweep),.004,.013))*
      (1-smooth(Math.abs(q.dot(commissures)),.003,.016));
    return separation.clone().multiplyScalar((id==='FJ2420'?.0065:-.0052)*nearEdge);
  }
  return new Vector3();
}

// The source mitral leaflets are separated. Bring the free margins together
// during systole. A central residual gap represents one regurgitation example.
export function opening(id:Comparison,t:number,affected:boolean) {
  const ejection=smooth(t,.10,.23)*(1-smooth(t,.42,.54));
  const filling=1-smooth(t,.01,.075)+smooth(t,.59,.73);
  if (id==='aortic') return ejection*(affected?.37:1);
  if (id==='mitral') return MathUtils.lerp(affected?.21:-.49,1,filling);
  return 0;
}

// A localized anterior wall illustration beside FJ2631. Territory varies with
// branching and collaterals. The shading is not a perfusion or viability map.
export function anteriorWallWeight(p:Vector3) {
  const radius=Math.hypot((p.x-.066)/.022,(p.y-1.283)/.026,(p.z-.065)/.016);
  return 1-smooth(radius,.23,1);
}
export const ladStop=1.305;
export function coronaryEffect(id:string,p:Vector3,progress:number) {
  if(id==='FJ2631') {
    const distance= Math.abs(p.y-ladStop);
    if (distance<.003) return 'obstruction';
    if (p.y<ladStop) return 'downstream';
  }
  return id==='FJ2428' && anteriorWallWeight(p)*smooth(progress,.32,.88)>0 ? 'wall' : undefined;
}
