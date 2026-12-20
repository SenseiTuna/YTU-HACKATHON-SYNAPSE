import * as T from 'three';
import {put,orb,grid,combine,instances,fract,tau,tube} from './tissue.js';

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
  const esophagus=[[.098,1.318,0],[0,1.31,0],[0,1.079,0],[.026,.609,0],[.105,.347,0]];
  put(g,tube(esophagus,.04),gut,'losses');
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
  const colon=new T.CatmullRomCurve3(lower.map(([x,y])=>new T.Vector3(x,y,.023)));
  put(g,grid(152,16,(u,v)=>{
    const p=colon.getPointAt(u),d=colon.getTangentAt(u);
    const a=v*tau,r=.061+.008*Math.cos(u*24*tau+.43*Math.sin(3*a))*(1-u**8);
    return [p.x+r*d.y*Math.cos(a),p.y-r*d.x*Math.cos(a),p.z+r*Math.sin(a)];
  }),paint(0xc27b71),'losses');
  // Project onto the anterior cut face of each segment. The oesophageal
  // stream moves from the stomach toward the mouth, the distal stream
  // follows the ileocaecal junction, colon and rectum toward the outlet.
  const upper=[[.205,.195,.555],...esophagus.slice().reverse().map(([x,y])=>[x,y,.448]),
    [.297,1.282,.47],[.557,1.170,.48],[.716,.931,.492]];
  const lowerPath=[...loops.slice(-4).map(([x,y])=>[x,y,.492]),
    ...colon.getSpacedPoints(64).map(p=>[p.x,p.y,.497]),[.006,-1.174,.484],[.018,-1.38,.479]];
  return [upper,lowerPath].map(path=>new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))));
}

function losses(parent,paint,tracks) {
  const group=new T.Group();
  parent.add(group);
  const streams=tracks.map((path,i)=>{
    const steps=i?170:84;
    const geom=grid(steps,7,()=>[0,0,0]);
    const mesh=put(group,geom,paint(0x78c8dc,'WATER SHINE',.93),'losses',6);
    const points=path.getSpacedPoints(steps);
    const normals=path.computeFrenetFrames(steps,false);
    return (size,time)=>{
      const a=geom.attributes.position;
      for(let k=0;k<=steps;k++){
        const f=k/steps,p=points[k],n=normals.normals[k],b=normals.binormals[k];
        const q=fract((i?4:3)*f-time*(i?15:12)+.16*i);
        const pulse=Math.max(0,Math.sin(Math.PI*Math.min(1,q/.79)))**.78;
        const width=(.008+.026*pulse)*size*Math.min(1,f*13,(1-f)*14);
        for(let j=0;j<=7;j++){
          const dx=width*Math.cos(tau*j/7),dy=width*Math.sin(tau*j/7);
          a.setXYZ(k*8+j,p.x+n.x*dx+b.x*dy,p.y+n.y*dx+b.y*dy,p.z+n.z*dx+b.z*dy);
        }
      }
      a.needsUpdate=true;mesh.geometry.computeVertexNormals();geom.boundingSphere=null;
    };
  });
  return (view,state)=>{
    group.visible=state.depletion>0;
    if(!group.visible)return;
    for(const stream of streams)stream(Math.min(1,state.depletion*3),view.t);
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
  const flow=losses(person,paint,tract(person,paint));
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
