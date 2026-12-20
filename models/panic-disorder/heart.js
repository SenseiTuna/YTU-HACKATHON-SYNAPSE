import * as T from 'three';
import {v,group,oval,mesh,grid,deform,tau,tissue,mark} from './forms.js';
import {smooth} from './narrative.js';

// Anterior view. +x is the person's left, +z is anterior. The basal plane
// descends towards a relatively stationary apex during systole.
const base=v(.076,.227,.552),apex=v(.799,-1.061,.847);
const axis=apex.clone().sub(base).normalize();
const lateral=v(-axis.y,axis.x,0).normalize(),front=axis.clone().cross(lateral);
const {sin,cos,pow,PI}=Math;
const groove=t=>1.411-.215*sin(t*PI)+.099*t;
export function ventricle(t,a,offset=0){
  const center=base.clone().lerp(apex,t);
  const size=pow(Math.max(0,sin(PI*pow(t,.686))),.542)*(1.04-.227*t);
  const trough=.043*Math.exp(-(((a-groove(t))/.089)**2))+.012*cos(5*a+3*t);
  const r=(1-trough)*size;
  return center.addScaledVector(lateral,(.815*r+offset)*cos(a))
    .addScaledVector(front,(.549*r+offset)*sin(a))
    .add(v(-.125*sin(PI*t),-.048*sin(PI*t),.039*sin(PI*t)));
}
export function contract(p){
  const t=T.MathUtils.clamp(p.clone().sub(base).dot(axis)/base.distanceTo(apex),0,1);
  const c=base.clone().lerp(apex,t);
  const d=p.clone().sub(c);
  const radial=d.clone().addScaledVector(axis,-d.dot(axis));
  const rot=T.MathUtils.lerp(-.067,.114,t);
  return p.addScaledVector(radial,-.087).sub(c).applyAxisAngle(axis,rot).add(c)
    .addScaledVector(axis,.132*(1-t));
}

export function heart(parent){
  const root=group(parent),main=group(root);
  root.scale.setScalar(1.08);
  const muscle=tissue(0xc54e60),venous=tissue(0x486cb2),arterial=tissue(0xf17461);
  muscle.defines={...muscle.defines,MYOCARDIUM:1};
  const atrial=tissue(0xaf4758),coronary=tissue(0xffad6a),vein=tissue(0x644366);
  const beating=[];
  const vent=mesh(main,grid(66,112,(t,a)=>ventricle(t,a*tau)),muscle,0,0,0);
  beating.push(deform(vent,contract));

  // Surface vessels are laid along the ventricular contours so their
  // attachments move with the myocardium, including in oblique views.
  function vessel(color,r,points,motion){
    const curve=new T.CatmullRomCurve3(points);
    const shape=new T.TubeGeometry(curve,Math.max(20,points.length*3),r,10,false);
    const m=mesh(main,shape,color,0,0,0);
    if(motion)beating.push(deform(m,motion));
    return m;
  }
  function track(color,r,start,end,a,n=23){
    const points=Array.from({length:n},(_,i)=>{
      const t=T.MathUtils.lerp(start,end,i/(n-1));
      return ventricle(t,a(t,i/(n-1)),.008);
    });
    vessel(color,r,points,contract);
  }
  track(vein,.026,.145,.903,t=>groove(t)+.063);
  track(coronary,.022,.101,.922,groove);
  for(const [i,t] of [.22,.335,.476,.601,.701].entries()){
    const side=i%2===0?-1:1;
    track(coronary,.012,t,t+.146,(s,k)=>groove(s)+side*(.54*k+.019*sin(k*12)),9);
    track(vein,.009,t+.061,t+.211,(s,k)=>groove(s)+.063-side*.58*k,9);
  }
  track(coronary,.021,.16,.246,(_,k)=>1.4+1.87*k);
  track(coronary,.018,.217,.633,(_,k)=>2.62-.035*sin(k*10)+.24*k);
  track(coronary,.012,.345,.55,(_,k)=>2.637-.424*k);
  for(let j=0;j<21;j++){
    const a=.15+j*.136;
    track(atrial,.004,.222+.083*cos(j*2),.761+.078*sin(j*4),(_,k)=>a+.192*sin(k*2.8),13);
  }
  const chambers=group(main);
  oval(chambers,atrial,-.442,.057,.374,.371,.454,.336).rotation.z=-.36;
  oval(chambers,muscle,-.379,.206,.611,.245,.193,.172);
  oval(chambers,atrial,.289,.172,.144,.451,.37,.316);
  oval(chambers,muscle,.519,.167,.571,.219,.208,.166).rotation.z=.5;
  const great=(color,r,points)=>vessel(color,r,points.map(p=>v(...p)),p=>
    p.addScaledVector(axis,.111*(1-smooth(p.y,.01,.675))));
  // Superior and inferior venae cavae, aortic arch with three branches,
  // pulmonary trunk anterior to the ascending aorta, and paired hila.
  great(venous,.124,[[-.481,-1.056,.097],[-.482,-.71,.187],[-.544,-.073,.361]]);
  great(venous,.131,[[-.507,.077,.353],[-.506,.593,.301],[-.475,1.09,.134],[-.431,2.095,-.064]]);
  great(venous,.096,[[.392,2.094,-.13],[.357,1.274,.139],[-.045,1.079,.204],[-.481,1.003,.205]]);
  great(arterial,.181,[[-.056,.011,.536],[-.167,.429,.462],[-.103,.797,.214],[.212,.963,-.126],[.44,.735,-.447],[.379,.198,-.654],[.275,-.69,-.711],[.224,-1.212,-.716]]);
  great(arterial,.081,[[-.099,.808,.194],[-.203,1.148,.017],[-.252,1.531,-.077],[-.247,2.093,-.223]]);
  great(arterial,.066,[[.118,.934,.012],[.189,1.237,-.064],[.234,2.093,-.189]]);
  for(const s of [-1,1]){
    great(arterial,.067,[[s*.272,s>0 ? .93 : 1.346,-.151],[s*.57,1.493,-.176],[s*1.182,1.47,-.226]]);
    great(venous,.087,[[s*.444,1.34,-.05],[s*.792,1.419,.097],[s*1.224,1.346,-.131]]);
  }
  great(venous,.162,[[.074,-.047,.767],[.127,.271,.678],[.307,.487,.374],[.451,.51,.071]]);
  for(const s of [-1,1]){
    great(venous,.107,[[.438,.51,.068],[s*.621,.404,-.031],[s*1.047,.286,-.219]]);
    for(const y of [.09,-.096])great(arterial,.069,[[.219,.154,.044],[s*.637,y,-.111],[s*1.004,y-.143,-.239]]);
  }
  mark(root,'heart');
  return view=>{
    for(const m of beating)m.morphTargetInfluences[0]=view.ventricles;
    chambers.scale.set(1-.081*view.atria,1-.096*view.atria,1-.062*view.atria);
    chambers.position.y=-.081*view.ventricles;
    root.position.y=-.072-.205*view.inhale;
  };
}
