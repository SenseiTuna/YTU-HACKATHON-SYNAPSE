import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {v,mix,palette} from './forms.js';
import {placentalSection,umbilicus} from './placenta.js';
import {organs} from './sections.js';
import {traffic} from './traffic.js';
import {smooth} from './narrative.js';

// Keep the whole umbilical route in one scene during the pull-back from the villus.
function framing(view,aspect) {
  const {maternal,close,follow,fetalZoom,detail}=view;
  // Start with the branching villous trees. Then centre on one exchange
  // surface before following the umbilical vein at organ scale.
  const exchange=smooth(view.t,.302,.421)*(1-smooth(view.t,.479,.548));
  const bound=(wide,high)=>Math.max(wide/aspect,high);
  const phase=(a,b,c,d,e)=>mix(mix(mix(mix(a,b,maternal),c,close),d,follow),e,fetalZoom);
  return {
    x:phase(0,0,-.04-.075*exchange,.03,1.01+.123*detail),
    y:phase(0,1.745,.290+.081*exchange,-1.144,-1.579-.344*detail),
    h:phase(bound(2.543,2.801),bound(1.969,1.131),mix(bound(1.04,.876),bound(.739,.579),exchange),bound(2.243,1.763),
      mix(bound(1.186,1.162),bound(.815,.697),detail)),
  };
}

export function specimen(caseMode,aspect) {
  const scene=new T.Scene(),group=new T.Group(),model=new T.Group();
  scene.add(group);group.add(model);
  const m=palette(),plate=placentalSection(model,m),cord=umbilicus(model,m),body=organs(model,m);
  const updateFlow=traffic(model,m,caseMode,plate,cord,body);
  const landmarks={
    placenta:v([-.012,.461,.247]),mother:body.mother.islets[1],
    space:v([-.535,.57,.146]),villus:v([.176,.704,.18]),
    capillary:plate.cap.getPointAt(.683),umbilical:cord.venous.getPointAt(.429),fetal:body.fetal.islets[1],
  };
  const targets={};
  scene.add(new T.HemisphereLight(0xffffff,0x777777,1.55));
  for(const [x,y,z,n] of [[-4,6,5,2.244],[4,2,-4,2.17],[3,-2,3,.543]]) {
    const l=new T.DirectionalLight(0xffffff,n);
    l.position.set(x,y,z);scene.add(l);
  }
  function update({view}){
    const a=aspect(view),{x,y,h}=framing(view,a);
    const scale=Math.max(2.3,3.04/a)/h;
    model.scale.setScalar(scale);model.position.set(-x*scale,-y*scale,0);
    model.updateMatrix();
    for(const [key,p] of Object.entries(landmarks)){
      targets[key]??=new T.Vector3();
      targets[key].copy(p).applyMatrix4(model.matrix);
    }
    m.adjust(view);updateFlow(view);
  }
  return {scene,macro:{group,targets,update},micro:{group:new T.Group()}};
}

function pick(x,y,H,panels){
  const p=panels.find(a=>x>=a.x && x<a.x+a.sw && H-y>=a.y && H-y<a.y+a.sh);
  if(!p)return;
  const {camera,sw,sh,sample:{macro}}=p;
  const uv=new T.Vector2((x-p.x)*2/sw-1,(H-y-p.y)*2/sh-1);
  let distance=10,key;
  for(const [id,pos] of Object.entries(macro.targets)){
    const a=macro.group.localToWorld(pos.clone()).project(camera);
    const d=Math.hypot((a.x-uv.x)*sw*.5,(a.y-uv.y)*sh*.5);
    if(d<distance){distance=d;key=id;}
  }
  if(key)return key;
  const ray=new T.Raycaster();
  ray.setFromCamera(uv,camera);
  const hits=ray.intersectObject(macro.group,true);
  return hits.find(({object:o})=>o.userData.structure&&!o.material.transparent)?.object.userData.structure
    ??hits.find(({object:o})=>o.userData.structure)?.object.userData.structure;
}

export function createViewer(canvas){
  const aspect=view=>canvas.clientWidth/canvas.clientHeight*(view.mode!=='pair'?1:
    matchMedia('(max-width:600px)').matches?2:.5);
  return createPairViewer(canvas,{
    specimens:[false,true].map(variant=>specimen(variant,aspect)),
    showRing:()=>false,showMarker:view=>view.labels,pick,
  });
}
