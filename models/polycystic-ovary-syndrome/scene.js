import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {ovary} from './ovary.js';

function specimen(variant) {
  const macro=ovary(variant==='ref');
  const scene=new T.Scene();
  scene.add(macro.group);
  return {scene,variant,macro,micro:{group:new T.Group()}};
}

function pick(x,y,height,panels) {
  const ray=new T.Raycaster();
  for(const panel of panels){
    const u=(x-panel.x)/panel.sw, v=(height-y-panel.y)/panel.sh;
    if (u<0||v<0||u>1||v>1) continue;
    ray.setFromCamera(new T.Vector2(2*u-1,2*v-1),panel.camera);
    const hits=ray.intersectObject(panel.sample.macro.group);
    // The cut surface has shader apertures. Prefer a follicle in its own pit.
    const usable=hits.filter(({object})=>object.visible&&object.userData.pick);
    const hit=usable.find(({object})=>object.userData.pick!=='ovary')??usable[0];
    return hit?.object.userData.pick;
  }
}

export function createViewer(canvas) {
  const draw=createPairViewer(canvas,{
    specimens:[specimen('ref'),specimen('case')],pick,
    showRing:()=>false,
    showMarker:view=>view.labels && view.focus!=='ovary',
  });
  // Screen y grows downwards. Translate to the section's positive-up y axis.
  const paint=(view,panes)=>draw({...view,pan:-view.pan},panes);
  paint.pick=draw.pick;
  return paint;
}
