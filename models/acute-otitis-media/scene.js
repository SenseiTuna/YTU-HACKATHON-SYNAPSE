import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {materials} from './tissue.js';
import {auditoryTube,section,lumen} from './section.js';
import {eardrum,effusion,ossicles,signal,mechanics,membrane,umbo} from './mechanics.js';

function landmarks(s){
  const drum=membrane(.61,s);
  return {
    canal:[-2.43,.146,.03],drum,malleus:[-.107-.19*s.vibration+.019*s.pressure,1.338,.127],incus:[.394,1.301,.048],
    stapes:[1.085+.285*s.vibration-.012*s.pressure,.574,-.041],tube:lumen(.624,s)[0],pharynx:[3.494,-1.764,0],
    cavity:[.737,-.261,-.19],fluid:[.534,(s.level-.951)*.5,.068],
    bulge:membrane(.526,s),motion:umbo(s),
  };
}

export function specimen(affected,aspect){
  const scene=new T.Scene(),group=new T.Group(),model=new T.Group(),targets={};
  scene.add(group);
  group.add(model);
  const m=materials();
  section(model,m);
  const update=[auditoryTube(model,m),eardrum(model,m),ossicles(model,m),effusion(model,m),signal(model,m,affected)];
  const macro={group,targets,update({view}){
    const s=mechanics(view,affected);
    m.update(view,s);
    update.forEach(fn=>fn(s));
    const ratio=aspect(view);
    const height=Math.max(4.6,6.08/ratio);
    const scale=Math.min(height*.884/4.72,height*ratio*.938/7.68)*(.796+.204*view.settle);
    model.scale.setScalar(scale);
    model.position.set(-.094*scale,.093*scale,0);
    model.rotation.set(.065+.093*(1-view.settle),-.094-.39*(1-view.settle),0);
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
  const cavity=macro.state.pressure>.2?'bulge':'drum';
  let best=8,key;
  // Make narrow targets on the membrane and the ossicles easy to select.
  for(const [id,location] of Object.entries(macro.targets)){
    if((id==='drum'||id==='bulge') && id!==cavity) continue;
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
  return id==='drum'?cavity:id;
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
