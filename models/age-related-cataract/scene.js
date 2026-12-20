import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {palette} from './surface.js';
import {eye} from './eye.js';
import {light} from './light.js';
import {landscape,vision} from './vista.js';
import {aperture,corneaFront,focusX,lensFront,nucleusX} from './optics.js';

const sites={
  cornea:[corneaFront(3.9),3.9,0],
  iris:[-8.73,-aperture-.39,0],
  lens:[-6.9,2.46,0],
  capsule:[lensFront(3.73),3.73,0],
  nucleus:[nucleusX,0,0],
  retina:[focusX,0,0],
};
export function specimen(affected,aspect,picture){
  const scene=new T.Scene(),group=new T.Group(),model=new T.Group();
  scene.add(group);group.add(model);
  const colors=palette(),targets={};
  eye(model,colors);
  const beams=light(model,colors);
  const window=vision(scene,colors,picture);
  const macro={group,targets,update({view}){
    const ratio=aspect(view);
    const height=Math.max(4.6,6.08/ratio);
    const width=height*ratio;
    const k=Math.min(width/37.35,height/40.25);
    model.scale.setScalar(k);
    model.rotation.set(0,.12,0);
    model.position.set(.4*k,5.15*k,0);
    model.updateMatrix();
    // Screen-anchored field of view. It does not turn or zoom with the anatomical specimen.
    window.scale.set(34.65*k/view.zoom,8.66*k/view.zoom,1);
    window.position.set(0,-12.52*k/view.zoom,5);
    for(const [key,point] of Object.entries(sites)){
      targets[key]??=new T.Vector3();
      targets[key].fromArray(point).applyMatrix4(model.matrix);
    }
    targets.vision??=new T.Vector3();
    targets.vision.set(0,0,0);
    colors.cloud.value=affected?view.opacity:0;
    colors.mono.value=Number(view.mono);
    colors.glass.value=view.glass;
    beams(view);
  }};
  return {scene,macro,window,micro:{group:new T.Group()}};
}

function pick(x,y,height,panels){
  const panel=panels.find(p=>x>=p.x&&x<p.x+p.sw&&height-y>=p.y&&height-y<p.y+p.sh);
  if(!panel)return;
  const {camera,sw,sh,sample:{macro,window}}=panel;
  const point=new T.Vector2((x-panel.x)*2/sw-1,(height-y-panel.y)*2/sh-1);
  const cast=new T.Raycaster();
  cast.setFromCamera(point,camera);
  if(cast.intersectObject(window).length)return 'vision';
  let key,best=10;
  for(const [name,position] of Object.entries(macro.targets)){
    if(name==='vision')continue;
    const v=macro.group.localToWorld(position.clone()).project(camera);
    const delta=Math.hypot((point.x-v.x)*sw/2,(point.y-v.y)*sh/2);
    if(delta<best){key=name;best=delta;}
  }
  if(key)return key;
  const hit=cast.intersectObject(macro.group).find(({object})=>object.userData.structure);
  return hit?.object.userData.structure;
}

export function createViewer(canvas) {
  const aspect=view=>canvas.clientWidth/canvas.clientHeight*(view.mode!=='pair'?1:
    matchMedia('(max-width:600px)').matches?2:.5);
  const picture=landscape();
  const draw=createPairViewer(canvas,{
    specimens:[specimen(false,aspect,picture),specimen(true,aspect,picture)],
    showRing:()=>false,showMarker:view=>view.labels&&view.focus!=='vision',pick,
  });
  const paint=(view,panes)=>draw({...view,pan:-view.pan},panes);
  paint.pick=draw.pick;
  return paint;
}
