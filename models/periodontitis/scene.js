import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {materials} from './tissue.js';
import {tooth} from './tooth.js';
import {support,landmarks} from './support.js';

export function specimen(affected,aspect){
  const scene=new T.Scene(),group=new T.Group(),model=new T.Group(),targets={};
  scene.add(group);
  group.add(model);
  const m=materials(), showPlaque=tooth(model,m), updateSupport=support(model,m,affected);
  const macro={group,targets,update({view}){
    const s=updateSupport(view);
    m.update(view,affected);
    showPlaque(affected?view.plaque:0);
    const ratio=aspect(view);
    const height=Math.max(4.6,6.08/ratio);
    const scale=Math.min(height*.87/4.8,height*ratio*.925/4.22)*(.817+.183*view.settle);
    model.scale.setScalar(scale);
    model.position.set(0,.686*scale,0);
    model.rotation.set(.129,-.184-.36*(1-view.settle),0);
    model.updateMatrix();
    for(const [key,p] of Object.entries(landmarks(s))){
      targets[key]??=new T.Vector3();
      targets[key].fromArray(p).applyMatrix4(model.matrix);
    }
    macro.state=s;
  }};
  return {scene,macro,micro:{group:new T.Group()}};
}

function pick(x,y,height,panels){
  const p=panels.find(a=>x>=a.x && x<a.x+a.sw && height-y>=a.y && height-y<a.y+a.sh);
  if(!p) return;
  const {camera,sw,sh,sample:{macro}}=p;
  const uv=new T.Vector2((x-p.x)*2/sw-1,(height-y-p.y)*2/sh-1);
  const cavity=macro.state.loss>0?'pocket':'sulcus';
  let best=8,key;
  // Let the empty space in the sulcus respond to a tap as well as the wall.
  for(const [id,location] of Object.entries(macro.targets)){
    if((id==='sulcus'||id==='pocket') && id!==cavity) continue;
    const point=macro.group.localToWorld(location.clone()).project(camera);
    const dist=Math.hypot((point.x-uv.x)*sw/2,(point.y-uv.y)*sh/2);
    if(dist<best){best=dist;key=id;}
  }
  if(key) return key;
  const ray=new T.Raycaster();
  ray.setFromCamera(uv,camera);
  const hit=ray.intersectObject(macro.group,true).find(({object})=>{
    for(let o=object;o;o=o.parent) if(!o.visible) return false;
    return object.userData.structure;
  });
  const id=hit?.object.userData.structure;
  return id==='sulcus'?cavity:id;
}

export function createViewer(canvas){
  const aspect=view=>{
    const vertical=view.mode==='pair'&&matchMedia('(max-width:600px)').matches;
    return canvas.clientWidth/canvas.clientHeight*(view.mode!=='pair'?1:vertical?2:.5);
  };
  return createPairViewer(canvas,{
    specimens:[specimen(false,aspect),specimen(true,aspect)],
    showRing:()=>false, showMarker:view=>view.labels, pick,
  });
}
