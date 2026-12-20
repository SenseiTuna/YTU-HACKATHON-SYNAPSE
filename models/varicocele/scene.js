import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {mix,palette,vector} from './geometry.js';
import {abdomen,gonad,covering} from './anatomy.js';
import {network} from './plexus.js';
import {flow,postureKey} from './signals.js';

export function specimen(variant) {
  const group=new T.Group(), body=new T.Group(), scene=new T.Scene();
  const m=palette();
  const top=new T.Group();
  const upper=abdomen(top,m);
  body.add(top);
  gonad(body,m);
  const lower=network(body,m);
  const margins=covering(body,m);
  const dynamic=[],selectable=[];
  body.traverse(obj=>{
    if(obj.morphTargetInfluences)dynamic.push(obj);
    if(obj.isMesh && obj.userData.structure && obj.material!==m.window)selectable.push(obj);
  });
  const arrows=flow(body,variant,upper,lower);
  group.add(body);
  scene.add(group);
  scene.add(new T.HemisphereLight(0xffffff,0x777777,1.3));
  for(const [x,y,z,power] of [[-5,7,6,2.25],[4,3,-3,2.54],[.8,-3,2,.42]]) {
    const key=new T.DirectionalLight(0xffffff,power);
    key.position.set(x,y,z);
    scene.add(key);
  }
  const targets={};
  function update({glass,mono,view}) {
    const {close,focus,filling}=view;
    const f=variant ? .095+.905*filling : 0;
    for(const o of dynamic)o.morphTargetInfluences[0]=f;
    m.mono(mono);
    m.membrane.opacity=glass*.74;
    m.sleeve.opacity=glass*.85;
    m.window.opacity=glass*(1-close);
    m.window.visible=close<1;
    const scale=mix(.294,1,close);
    body.scale.setScalar(scale);
    body.position.set(mix(.84,.02,close)*scale,-mix(5.01,.021,close)*scale,0);
    arrows({...view,distension:f});
    const at={
      renal:upper.renal.at(.39),vein:upper.vein.at(.73),
      cord:margins[0].at(.45,f),testis:vector([-.31,-1.058,.817]),
      artery:lower.artery.at(.4),plexus:lower.veins[0].at(.48,f),
    };
    targets[focus]=at[focus].multiplyScalar(scale).add(body.position);
  }
  return {variant,selectable,scene,macro:{group,targets,update},micro:{group:new T.Group()},cells:new T.Scene()};
}

function pick(x,y,height,panels) {
  const ray=new T.Raycaster();
  for(const p of panels) {
    const bar=Math.round(Math.min(p.sw*.21,p.sh*.32));
    const u=(x-p.x)/(p.sw-bar), v=(height-y-p.y)/p.sh;
    if(u<0||v<0||u>1||v>1)continue;
    ray.setFromCamera(new T.Vector2(u*2-1,v*2-1),p.camera);
    const hits=ray.intersectObjects(p.sample.selectable,false);
    return hits[0]?.object.userData.structure;
  }
}

export function createViewer(canvas) {
  const paint=createPairViewer(canvas,{
    specimens:[0,1].map(specimen),inset:postureKey(),
    showRing:()=>false,showMarker:view=>view.labels,
    pick,
  });
  function draw(view,panes) {
    const pair=view.mode==='pair';
    const stacked=pair&&matchMedia('(max-width:600px)').matches;
    const w=canvas.clientWidth/(pair&&!stacked?2:1);
    const h=canvas.clientHeight/(stacked?2:1);
    if(!w||!h)return;
    const ratio=(w-Math.round(Math.min(w*.21,h*.32)))/h;
    const zoom=view.zoom*Math.max(2.3,3.04/ratio)/Math.max(2.23,mix(1.95,1.38,view.close)/ratio);
    paint({...view,zoom},panes);
  }
  draw.pick=paint.pick;
  return draw;
}
