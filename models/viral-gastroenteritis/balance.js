import * as T from 'three';
import {put,orb,grid,combine,instances,fract,tau,tube} from './tissue.js';
import {arrow} from './flow.js';

function outline(parent,paint) {
  // A translucent anatomical locator, distinct from the fluid balance symbol.
  const torso=new T.CatmullRomCurve3([
    [.125,-1.175,.175],[.46,-1.05,.33],[.50,-.78,.36],[.421,-.41,.335],
    [.52,.388,.37],[.695,.724,.296],[.57,.829,.26],[.245,.94,.218],[.192,1.24,.19],
  ].map(p=>new T.Vector3(...p)));
  const shell=grid(64,52,(u,v)=>{
    const {x,y,z}=torso.getPoint(u);
    return [x*Math.cos(tau*v),y,z*Math.sin(tau*v)];
  });
  const face=grid(44,40,(u,v)=>{
    const y=1.466-.462*Math.cos(u*Math.PI);
    const r=Math.sin(u*Math.PI);
    const taper=.59+.41*Math.sin(u*.777*Math.PI);
    return [.374*r*taper*Math.cos(v*tau),y,.385*r*Math.sin(v*tau)];
  });
  const parts=[shell,face];
  for(const s of [-1,1]) {
    const path=[[.507,.681,0],[.632,.559,0],[.726,.068,0],[.80,-.255,.024],[.883,-.874,.074]];
    const line=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x*s,y,z)));
    const arm=grid(44,18,(u,v)=>{
      const p=line.getPointAt(u),a=tau*v,r=.158-.074*u+.029*Math.sin(u*3.12*Math.PI);
      return [p.x+r*Math.cos(a),p.y,p.z+r*Math.sin(a)];
    });
    parts.push(arm);
    const hand=new T.SphereGeometry(1,18,12);
    hand.scale(.094,.187,.089);hand.translate(s*.896,-.956,.068);
    parts.push(hand);
    const hip=grid(25,30,(u,v)=>{
      const r=.213+.035*Math.sin(u*Math.PI);
      return [s*(.268+.012*u)+r*Math.cos(tau*v),-1.557+.723*u,r*Math.sin(tau*v)];
    });
    parts.push(hip);
  }
  put(parent,combine(parts),paint(0x569cb2,'SHELL',.86),'dehydration',2);
  const rims=[];
  for(const s of [-1,1]){
    rims.push(tube(Array.from({length:52},(_,i)=>{
      const {x,y}=torso.getPoint(.198+.802*i/51);
      return [x*s,y,.045];
    }),.012,53));
    rims.push(tube([[s*.50,-.78,.03],[s*.51,-1.09,.03],[s*.481,-1.557,.03]],.012,18));
    rims.push(tube([[s*.023,-1.17,.06],[s*.04,-1.30,.06],[s*.055,-1.557,.06]],.012,14));
    rims.push(tube([[s*.055,-1.557,.06],[s*.255,-1.557,.20],[s*.481,-1.557,.03]],.012,16));
    rims.push(tube(Array.from({length:28},(_,i)=>{
      const a=(.06+.94*i/27)*Math.PI;
      return [.374*s*Math.sin(a)*(.59+.41*Math.sin(.777*a)),1.466-.462*Math.cos(a),.017];
    }),.013,28));
  }
  put(parent,combine(rims),paint(0x84d7e1,'SYMBOL',.76),'dehydration',4);
}

function tract(parent,paint) {
  const g=new T.Group();
  g.position.z=.40;
  parent.add(g);
  const gut=paint(0xfac186,'SHINE');
  put(g,tube([[.098,1.318,0],[0,1.31,0],[0,1.079,0],[.026,.609,0],[.105,.347,0]],.04),gut,'losses');
  const body=new T.CatmullRomCurve3([
    [.09,.309,.07],[.167,.36,.143],[.244,.236,.131],[.16,.08,.104],[-.01,.053,.066],[-.106,.091,.035],
  ].map(p=>new T.Vector3(...p)));
  const stomach=grid(34,24,(u,v)=>{
    const p=body.getPoint(u),t=body.getTangent(u),r=p.z, a=v*tau;
    return [p.x+t.y*r*Math.cos(a),p.y-t.x*r*Math.cos(a),r*Math.sin(a)];
  });
  put(g,stomach,gut,'losses');
  const loops=[[-.106,.091],[-.213,.012],[-.165,-.118],[.172,-.102],[.152,-.225],[-.166,-.26],
    [-.129,-.351],[.169,-.351],[.152,-.46],[-.164,-.499],[-.097,-.62],[-.28,-.68]];
  put(g,tube(loops.map(([x,y])=>[x,y,.035]),.051,98),paint(0xffb185,'SHINE'),'bowel');
  const lower=[[-.28,-.665],[-.335,-.17],[-.254,-.064],[.207,-.048],[.312,-.059],[.32,-.59],
    [.264,-.731],[.055,-.811],[0,-1.018]];
  put(g,tube(lower.map(([x,y])=>[x,y,.023]),.06,64),paint(0xc27b71),'losses');
}

function losses(parent,paint) {
  const tracks=[
    [[.055,1.318,.52],[.345,1.29,.54],[.723,1.125,.55],[.948,.837,.55],[1.097,.50,.55]],
    [[0,-.99,.52],[.026,-1.27,.55],[.172,-1.535,.54],[.466,-1.719,.55],[.713,-1.85,.55]],
  ].map(points=>new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))));
  const group=new T.Group();
  parent.add(group);
  const drops=instances(group,orb,10,paint(0x7dedff,'SHINE'),'losses');
  const markers=tracks.map(()=>arrow(group,paint,0x92fcff));
  return (view,state)=>{
    group.visible=state.depletion>0;
    if(!group.visible)return;
    const size=Math.min(1,.18+state.depletion*2.82);
    for(const [j,path] of tracks.entries()){
      const m=markers[j],t=path.getTangentAt(.63);
      m.position.copy(path.getPointAt(.63));m.position.z=.712;
      m.rotation.z=Math.atan2(-t.x,t.y);
      m.scale.setScalar(1.17*size);
      for(let i=0;i<5;i++){
        const f=fract(i/5+view.t*13+j*.1);
        const p=path.getPointAt(f);
        const w=(.039+.023*f)*size;
        drops.set(p.x,p.y,p.z,w,w*1.32,w,Math.atan2(-t.x,t.y));
      }
    }
    drops.finish();
  };
}

function drop(parent,paint) {
  const profile=new T.CatmullRomCurve3([[0,-.625],[.312,-.534],[.465,-.242],[.42,.041],
    [.215,.376],[.074,.625],[0,.76]].map(([x,y])=>new T.Vector3(x,y,0)));
  const symbol=grid(56,48,(u,v)=>{
    const p=profile.getPoint(u);
    return [p.x*Math.cos(tau*v),p.y,p.x*Math.sin(tau*v)*.55];
  });
  const center=put(parent,symbol,paint(0x31bfeb,'RESERVE'),'dehydration');
  center.position.set(-.91,-1.167,0);
  const lines=[-1,1].map(s=>tube(profile.getPoints(42).map(v=>[s*v.x,v.y,.04]),.018,52));
  const edge=put(parent,combine(lines),paint(0xadeeef,'SYMBOL'),'dehydration');
  edge.position.copy(center.position);
}

function clock(parent,paint) {
  const dial=new T.Group();
  dial.position.set(-2.146,-1.171,0);
  parent.add(dial);
  const ink=paint(0x87b0c2,'SYMBOL');
  put(dial,new T.TorusGeometry(.367,.019,8,54),ink,'losses');
  const notches=instances(dial,orb,12,ink,'losses');
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    notches.set(Math.sin(a)*.307,Math.cos(a)*.307,0,.012,.026,.012,-a);
  }
  notches.finish();
  const hands=[.178,.258].map(r=>put(dial,tube([[0,0,0],[0,r,0]],.022,3),paint(0xd7fffe,'SYMBOL'),'losses'));
  return view=>{
    hands[0].rotation.z=-.33-view.hours*1.571;
    hands[1].rotation.z=-view.hours*3*tau;
  };
}

export function balance(scene,paint) {
  const group=new T.Group(),person=new T.Group();
  scene.add(group);group.add(person);
  person.position.set(1.46,.018,0);
  outline(person,paint);
  tract(person,paint);
  const flow=losses(person,paint);
  drop(group,paint);
  const tick=clock(group,paint);
  return (view,state,k)=>{
    group.visible=view.overview>.005;
    if(!group.visible)return;
    group.scale.setScalar(k*view.overview/view.zoom);
    group.position.x=2.37*(1-view.overview)*k/view.zoom;
    tick(view);flow(view,state);
  };
}
