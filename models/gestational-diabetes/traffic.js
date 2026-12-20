import * as T from 'three';
import {tau,mix,v} from './forms.js';
import {smooth} from './narrative.js';

const {sin,cos}=Math;
const phase=x=>x-Math.floor(x);
const fade=u=>smooth(u,0,.063)*(1-smooth(u,.913,1));
const cell=new T.LatheGeometry([0,.26,.56,.83,1,.87,.57,.28,0].map((r,i)=>
  new T.Vector2(r,[.134,.169,.285,.271,0,-.271,-.285,-.169,-.134][i])),14);
const hex=new T.CylinderGeometry(.91,1,.376,6).rotateX(Math.PI/2);
const loop=new T.TorusGeometry(.47,.143,7,18);

function pool(group,geometry,material) {
  const obj=new T.InstancedMesh(geometry,material,128);
  obj.frustumCulled=false;
  group.add(obj);
  const t=new T.Object3D();
  return {
    reset(){obj.count=0;},
    add(p,r,x=0,y=0,z=0){
      if(r<.0005)return;
      t.position.copy(p);t.rotation.set(x,y,z);t.scale.setScalar(r);t.updateMatrix();
      obj.setMatrixAt(obj.count++,t.matrix);
    },
    flush(){obj.instanceMatrix.needsUpdate=true;},
  };
}

// The only trajectory crossing the villus surface is a glucose trajectory.
// Red cells have independent loops. Each gland secretes into its own local bed.
export function crossing(cap,u) {
  const on=cap.getPointAt(.683);
  if(u<.48) {
    // Stretch the part of the trajectory crossing the trophoblast for
    // clarity. This is a teaching time scale, not a transport rate.
    const x=u<.23?.64*u/.23:.64+.36*(u-.23)/.25;
    return v([mix(-.605,on.x,x),on.y+.104*(1-x)**2,mix(.129,on.z,x)]);
  }
  return cap.getPointAt(mix(.683,1,(u-.48)/.52));
}

export function insulinPosition(organ,i,u) {
  const n=i%3;
  const entry=.31+n*.23, start=organ.islets[n];
  const p=organ.point(entry);
  if(u<.79) {
    const a=u/.79;
    p.lerpVectors(start,p,a);
    p.x+=.045*organ.scale*sin(tau*a);
  } else p.copy(organ.point(mix(entry,entry+.117,(u-.79)/.21)));
  p.y+=.087*organ.scale*u;
  p.z+=.09*organ.scale;
  return p;
}

export function traffic(group,m,caseMode,{cap,maternal,loops,bridge},{venous,arteries},organs) {
  const maternalBlood=pool(group,cell,m.cell),fetalBlood=pool(group,cell,m.red);
  const glucose=pool(group,hex,m.sugar),insulin=pool(group,loop,m.insulin);
  const batches=[maternalBlood,fetalBlood,glucose,insulin];
  function secretion(organ,count,t,extra) {
    for(let i=0;i<count;i++) {
      const u=phase(t*3.11+i%3*.21+Math.floor(i/3)*.5);
      const p=insulinPosition(organ,i,u);
      const size=organ.scale*.146*fade(u)*(i<2?1:extra);
      for(const sign of [-1,1]){
        insulin.add(p.clone().add(v([size*.42*sign,size*.161*sign,0])),size,.32*sign,.25*sign,.38);
      }
    }
  }
  function local(organ,n,t,extra) {
    for(let i=0;i<n;i++) {
      const u=phase(t*2.08+((4*i)%n)/n+.164);
      const p=organ.point(u);
      p.y-=organ.scale*.059;
      glucose.add(p,.078*organ.scale*fade(u)*(i<2?1:extra),.21,.1,u*.9);
    }
  }
  return view=>{
    const {t,load,response}=view;
    batches.forEach(b=>b.reset());
    for(const [j,path] of maternal.entries()){
      for(let i=0;i<10;i++) {
        const u=phase(i/10+t*1.936+j*.3);
        const p=path.getPointAt(u);
        p.z-=.052+.031*cos(i*2.4);
        maternalBlood.add(p,.064*fade(u),1+.49*sin(i+u*16),.35,3*u);
      }
    }
    for(let i=0;i<loops.length;i++){
      const u=phase(i*.618+t*(2.11+.29*cos(i)));
      fetalBlood.add(loops[i].getPointAt(u),.008*fade(u),1+.14*sin(i),.17,u*8);
    }
    for(let i=0;i<3;i++){
      const u=phase(i/3+t*2.86);
      fetalBlood.add(bridge.getPointAt(u),.016*fade(u),1.1,.17,u*5);
    }
    for(let i=0;i<10;i++){
      const u=phase(i/10+t*2.153);
      fetalBlood.add(cap.getPointAt(u),.046*fade(u),1.21+.312*cos(i+u*13),.17,u*8);
    }
    for(let i=0;i<12;i++) {
      const u=phase(i/12+t*1.79);
      fetalBlood.add(venous.getPointAt(u),.044*fade(u),1.02+.33*sin(i+u*14),.15,5*u);
    }
    for(const path of arteries) {
      for(let i=0;i<8;i++){
        const u=phase(i/8+t*1.46);
        fetalBlood.add(path.getPointAt(u),.03*fade(u),1,.27,u*8);
      }
    }
    const excess=caseMode?load:0;
    for(let i=0;i<7;i++){
      const u=phase(t*2.4+i*3/7+.09);
      const p=crossing(cap,u);
      p.z+=.056+.093*smooth(u,.16,.29)*(1-smooth(u,.38,.48));
      glucose.add(p,.044*fade(u)*(i<2?1:excess),.13,-.19,u*.7);
    }
    for(let i=0;i<4;i++){
      const u=phase(t*3.4+i/4);
      const q=maternal[0].getPointAt(u*.249);
      q.z+=.052;
      glucose.add(q,.042*fade(u)*(i===0?1:excess),.1,.17,u);
    }
    for(let i=0;i<10;i++){
      const u=phase(t*1.564+i*.38197+.016);
      const p=venous.getPointAt(u);p.z+=.047;
      glucose.add(p,.057*fade(u)*(i<3?1:excess),.2,.32,u*.66);
    }
    local(organs.mother,9,t,excess);
    secretion(organs.mother,6,t,caseMode?0:load);
    local(organs.fetal,9,t,excess*smooth(t,.635,.785));
    secretion(organs.fetal,6,t,caseMode?response:0);
    batches.forEach(b=>b.flush());
  };
}
