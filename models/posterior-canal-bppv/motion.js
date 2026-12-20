import {Vector3,Quaternion,MathUtils} from 'three';

export const seconds=18;
export const ease=(x,a,b)=>MathUtils.smoothstep(x,a,b);
// Mean normals of the LEFT canals from CT, Della Santina et al. (2005),
// Table 1. Reid coordinates are anterior, left, superior respectively.
// Reconstruct the third component after rounding the published x and y.
const normal=(x,y,sign)=>new Vector3(x,y,sign*Math.sqrt(1-x*x-y*y));
const P=normal(-.69432,-.66693,-1), A=normal(-.58930,.78839,-1), H=normal(-.32269,-.03837,1);
// Work in the posterior canal plane. Its normal is chosen towards the
// anterior limb. Local Y is the superior projection *in* that plane.
const Z=P.clone().negate(), Y=new Vector3(0,0,1).projectOnPlane(P).normalize();
const X=Y.clone().cross(Z);
const local=v=>new Vector3(X.dot(v),Y.dot(v),Z.dot(v));
export const axis=new Vector3(0,0,1);
export const normals=[axis,local(A),local(H)];
export const nose=local(new Vector3(1,0,0));
export const down=local(new Vector3(0,0,-1));
export const turn=t=>.968*ease(t,.23,.39);
export const headAt=t=>new Quaternion().setFromAxisAngle(axis,-turn(t));

// Only the moving portion of the posterior canal is circular. Its long
// arm joins the anterior duct before their common opening into the utricle.
export const R=1.26, bore=.192, neck=-.688;
export const radial=a=>new Vector3(Math.sin(a),-Math.cos(a),0);
export const tangent=a=>new Vector3(Math.cos(a),Math.sin(a),0);
export const arc=a=>new Vector3(1.4,.32,0).addScaledVector(radial(a),R);
export function width(a){
  return bore+.173*Math.exp(-(((a-neck)/.247)**2));
}

// The seven angular offsets describe a packed cluster, not new particles
// spawned on each frame. The outer radius of every grain stays in the lumen.
export const grains=[
  [-.116,-.013,.051],[-.038,.051,.047],[.038,.056,.046],[.116,.008,.048],
  [.045,-.052,.051],[-.04,-.063,.048],[.005,.003,.041]
];
export function grainAt(i,theta) {
  const [offset,z,size]=grains[i], a=theta+offset;
  const depth=i===6?.011:Math.sqrt((bore-.014-size)**2-z*z);
  // Pack the cluster against the gravity-dependent wall, including
  // the component of gravity perpendicular to the duct plane.
  const tilt=-down.z, projected=-down.y;
  return arc(a).addScaledVector(radial(a),depth*projected+z*tilt)
    .setZ(z*projected-depth*tilt);
}

// Tabulate a damped, gravity-driven slide. Only the projection of WORLD
// gravity onto the moving duct tangent accelerates the cluster. The rigid
// head stops first. Fluid drag and the elastic cupula relax on separate
// timescales. Values are illustrative and have no clinical units.
const rate=120, count=rate*seconds;
function integrate(){
  const samples=[];
  let theta=0,speed=0,drive=0,response=0,normal=0,travel=0,common=0;
  for(let i=0;i<=count;i++){
    const t=i/count, head=headAt(t);
    const pull=down.dot(tangent(theta).applyQuaternion(head));
    const rotation=(turn(t)-turn(Math.max(0,t-1/count)))*rate;
    speed+=(.44*pull-speed)/(.6*rate);
    // Ease only the tail of motion to rest. Fluid drag follows the
    // actual displacement, including this last fraction of travel.
    const previous=theta;
    theta=Math.min(turn(t),theta+speed/rate);
    theta=MathUtils.lerp(theta,turn(t),ease(t,.69,.79)**3);
    const slide=(theta-previous)*rate;
    drive+=(slide*4.17-drive)/(.35*rate);
    response+=(drive-response)/(1.35*rate);
    normal+=(rotation*.63-normal)/(.42*rate);
    const flow=drive*(1-ease(t,.79,.851));
    const pressure=response*(1-ease(t,.882,.974));
    const baseline=(rotation*.47-normal*.23)*(1-ease(t,.49,.56));
    travel+=flow/rate;
    common+=baseline/rate;
    samples.push({theta,flow,pressure,travel,baseline,common});
  }
  return samples;
}
const series=integrate();
export function motionAt(t){
  const f=MathUtils.clamp(t,0,1)*count,i=Math.floor(f),a=series[i],b=series[Math.min(count,i+1)];
  return Object.fromEntries(Object.keys(a).map(k=>[k,MathUtils.lerp(a[k],b[k],f-i)]));
}
