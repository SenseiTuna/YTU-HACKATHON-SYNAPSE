import * as T from 'three';
import {makeAbdomen} from './abdomen.js';
import {makeCells} from './cells.js';

function specimen(variant) {
  const macro = makeAbdomen(variant);
  const micro = makeCells(variant);
  const scene = new T.Scene();
  const cells = new T.Scene();
  const key = new T.DirectionalLight(0xfff3e8, 1.95);
  const rim = new T.DirectionalLight(0xa2dafa, .93);
  key.position.set(-4, 5, 7);
  rim.position.set(6, -3, 3);
  scene.add(macro.group, new T.HemisphereLight(0xe9f9ff, 0xb7acba, 1.12), key, rim);
  cells.add(micro.group);
  return {macro, micro, scene, cells};
}

import {createPairViewer} from '../comparison/scene.js';

export function createViewer(canvas) {
  return createPairViewer(canvas,{
    specimens:[specimen(0),specimen(1)],
    scalebar:true,
    showRing:view=>view.chapter===2,
    showMarker:view=>view.chapter>0 && (view.chapter!==2||view.reveal===1),
    point:(view,{micro})=>view.focus==='nucleus'?micro.targets.nucleus:micro.targets.cell,
    pick,
  });
}

function pick(x,y,height,panels) {
  const ray=new T.Raycaster();
  for(const p of panels) {
    const u=(x-p.x)/p.sw, v=(height-y-p.y)/p.sh;
    if(u<0||v<0||u>1||v>1) continue;
    ray.setFromCamera({x:u*2-1,y:v*2-1},p.camera);
    const surfaces=p.sample.macro.group.children.filter(mesh=>mesh.name in p.sample.macro.targets||mesh.name==='anatomy');
    const hit=ray.intersectObjects(surfaces,false)[0]?.object.name;
    if (hit && Object.hasOwn(p.sample.macro.targets,hit))return hit;
  }
}
