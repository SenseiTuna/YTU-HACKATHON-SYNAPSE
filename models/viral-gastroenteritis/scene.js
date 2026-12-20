import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {palette} from './tissue.js';
import {bowel} from './bowel.js';
import {villi} from './villi.js';
import {transport} from './flow.js';
import {balance} from './balance.js';
import {stateAt} from './narrative.js';

function layout(canvas,view) {
  const stacked=view.mode==='pair'&&matchMedia('(max-width:600px)').matches;
  const w=canvas.clientWidth/(view.mode==='pair'&&!stacked?2:1);
  const h=canvas.clientHeight/(stacked?2:1);
  const height=Math.max(4.6,6.08*h/w),width=height*w/h;
  return {w,h,width,height,k:Math.min(width/6.21,height/4.82),stacked};
}

export function specimen(affected,dimensions) {
  const scene=new T.Scene(),cells=new T.Scene();
  const group=new T.Group(),field=new T.Group(),patch=new T.Group();
  scene.add(group);cells.add(field);field.add(patch);
  const materials=palette(),microscopic=palette();
  const segment=bowel(group,materials.paint);
  const setBalance=balance(scene,materials.paint);
  const setVilli=villi(patch,microscopic.paint);
  const setWater=transport(patch,microscopic.paint);
  const targets={},detail={};
  function state(view) {
    const s=stateAt(view,affected);
    materials.update(view,s);
    microscopic.update(view,s);
    return s;
  }
  const macro={group,targets,update({view}){
    const {k}=dimensions(view),s=state(view);
    const m=segment.model;
    const a=view.overview;
    m.scale.setScalar(k*(1+.026*view.close-.465*a));
    m.position.set(-1.303*k*a,.754*k*a,0);
    m.rotation.set(.123,.339,-.059);
    m.updateMatrix();
    segment.flow(s);
    setBalance(view,s,k);
    const spot=segment.spot.clone();
    targets.bowel=new T.Vector3(-1.55,-1.13,0).applyMatrix4(m.matrix);
    targets.transit=new T.Vector3(.628,-.235+.466*s.retention,.15).applyMatrix4(m.matrix);
    for(const id of ['villi','enterocyte','capillary','lumen'])targets[id]=spot.clone().applyMatrix4(m.matrix);
    targets.losses=new T.Vector3(1.51,-.34,.38).multiplyScalar(k);
    targets.dehydration=new T.Vector3(-.91,-1.21,0).multiplyScalar(k);
  }};
  const micro={group:field,targets:detail,update(view){
    const s=state(view),{k}=dimensions(view);
    const tops=setVilli(s);
    const y=setWater(s,tops);
    patch.scale.setScalar(k);
    patch.rotation.x=.093;
    patch.updateMatrix();
    const points={
      villi:[0,tops.apex-.105,.087],enterocyte:[-.396,.37-.30*s.impaired,.10],
      capillary:[.168,-.43,.12],lumen:[1.74,y-.132,.59],
    };
    for(const [key,p] of Object.entries(points))detail[key]=new T.Vector3(...p).applyMatrix4(patch.matrix);
  }};
  return {scene,cells,macro,micro,affected};
}

export function createViewer(canvas){
  const dimensions=view=>layout(canvas,view);
  const specimens=[specimen(false,dimensions),specimen(true,dimensions)];
  const draw=createPairViewer(canvas,{
    specimens,
    point:(view,sample)=>sample.micro.targets[view.focus]??sample.micro.targets.villi,
    showRing:view=>view.close>.05&&view.reveal<.05,
    showMarker:view=>view.labels&&(!view.reveal||view.reveal===1)&&view.overview===0,
  });
  let last;
  function paint(view,panes) {
    last=view;
    draw({...view,pan:-view.pan},panes);
  }
  // During the stencil enlargement the shared viewer exposes no macro picks.
  // Intersect the scene currently on screen, including the outcome indicator.
  paint.pick=(x,y)=>{
    const {w,h,width,height,stacked}=dimensions(last);
    const i=last.mode==='case'?1:last.mode==='ref'?0:Number(stacked?y>=h:x>=w);
    const panel=specimens[i];
    const u=x%w/w*2-1,v=1-y%h/h*2;
    const half=height*.5/last.zoom,side=width*.5/last.zoom;
    const camera=new T.OrthographicCamera(-side,side,half,-half,.1,40);
    camera.position.z=12;camera.updateMatrixWorld();
    const enlarged=last.reveal>=.5;
    const active=enlarged?panel.micro:panel.macro;
    let key,best=11;
    if(last.overview===0)for(const [name,point] of Object.entries(active.targets)){
      if(!enlarged&&!['bowel','transit','villi'].includes(name))continue;
      const p=active.group.localToWorld(point.clone()).project(camera);
      const d=Math.hypot((p.x-u)*w/2,(p.y-v)*h/2);
      if(d<best){best=d;key=name;}
    }
    if(key)return key;
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(u,v),camera);
    const hits=ray.intersectObject(enlarged?panel.cells:panel.scene).filter(({object})=>{
      for(let e=object;e;e=e.parent)if(!e.visible)return false;
      return object.userData.structure;
    });
    if(enlarged){
      const tissue=hits.find(({object})=>object.userData.structure!=='lumen');
      return (tissue??hits[0])?.object.userData.structure;
    }
    const hit=hits.find(({object})=>object.material.uniforms?.opacity?.value!==.40);
    const id=hit?.object.userData.structure;
    return id==='lumen'?'transit':id;
  };
  return paint;
}
