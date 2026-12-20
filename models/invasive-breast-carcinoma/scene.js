import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {v,palette} from './forms.js';
import {gland} from './gland.js';
import {sample,radial,cx} from './histology.js';
import {matrix} from './matrix.js';

function illuminate(scene) {
  scene.add(new T.HemisphereLight(0xffffff,0x777777,1.52));
  for(const [x,y,z,power] of [[-4,5,6,2.44],[3,2,-3,1.83],[3,-4,3,.68]]){
    const light=new T.DirectionalLight(0xffffff,power);
    light.position.set(x,y,z);scene.add(light);
  }
}

function macroScale(scene,aspect){
  const group=new T.Group(),section=new T.Group(),m=palette();
  const landmarks=gland(section,m),targets={};
  scene.add(group);group.add(section);
  function update({view}){
    const ratio=aspect(view);
    const scale=Math.max(2.3,3.04/ratio)/Math.max(2.167,2.486/ratio);
    section.scale.setScalar(scale);
    for(const [key,p] of Object.entries(landmarks))targets[key]=p.clone().multiplyScalar(scale);
    m.adjust(view);
  }
  return {group,targets,update};
}

function cellScale(scene,affected,aspect){
  const group=new T.Group(),model=new T.Group(),m=palette(),targets={};
  scene.add(group);group.add(model);
  function slide(pattern){
    const plate=new T.Group();
    const expose=matrix(plate,m);
    const section=sample(new T.Group(),m,pattern);
    plate.add(section.group);
    model.add(plate);
    return {plate,expose,section};
  }
  const first=slide(affected?'dcis':'healthy');
  const next=affected?slide('invasive'):null;
  const landmarks={
    duct:[cx,0,.162],epithelium:radial(2.21,1.075),myo:radial(1.24,1.327),
    membrane:radial(-.691,1.476),dcis:[cx+.183,-.048,.253],
    stroma:affected?[1.091,-.525,.289]:[1.259,-.549,.052],
    lymph:[1.774,.734,.108],invasion:affected?[1.467,-.828,.249]:radial(-.291,1.473),
  };
  function update(view){
    const ratio=aspect(view);
    const h=Math.max(1.988,2.465/ratio);
    const scale=Math.max(2.3,3.04/ratio)/h;
    // Two independent slides travel together while the healthy view stays
    // fixed. Pausing halfway still shows the edge of each tissue section.
    const travel=affected?view.exchange:0;
    const distance=Math.max(3.94,h+1.925);
    first.plate.visible=travel<1;
    first.plate.position.y=-travel*distance;
    if(next){
      next.plate.visible=travel>0;
      next.plate.position.y=(1-travel)*distance;
    }
    model.scale.setScalar(scale);
    const active=travel>=.5?next:first;
    for(const [key,p] of Object.entries(landmarks)){
      targets[key]??=new T.Vector3();
      targets[key].fromArray(p).add(active.plate.position).multiplyScalar(scale);
    }
    m.adjust(view);
    active.expose(view);
    if(first.plate.visible)first.section.update(view);
    if(next?.plate.visible)next.section.update(view);
  }
  return {group,targets,update};
}

export function specimen(affected,aspect) {
  const scene=new T.Scene(),cells=new T.Scene();
  illuminate(scene);illuminate(cells);
  return {scene,cells,macro:macroScale(scene,aspect),micro:cellScale(cells,affected,aspect)};
}

// Project the landmarks with the same orthographic frustum as the shared viewer.
// The pick radius also covers the fine basement membrane on touch screens.
function hit(x,y,canvas,view,samples){
  const duo=view.mode==='pair',stacked=duo&&matchMedia('(max-width:600px)').matches;
  const w=canvas.clientWidth/(duo&&!stacked?2:1),h=canvas.clientHeight/(stacked?2:1);
  const i=duo?Number(stacked?y>=h:x>=w):Number(view.mode==='case');
  const sx=x%w,sy=y%h;
  const layer=view.reveal>=.5?samples[i].micro:samples[i].macro;
  const hh=Math.max(2.3,3.04*h/w)/view.zoom;
  const camera=new T.OrthographicCamera(-hh*w/h,hh*w/h,hh,-hh,.1,40);
  camera.position.z=12;camera.updateMatrixWorld();
  let key,dist=11;
  for(const [id,p] of Object.entries(layer.targets)){
    if(id==='duct'&&layer===samples[i].micro)continue;
    const q=layer.group.localToWorld(p.clone()).project(camera);
    const d=Math.hypot((q.x+1)*w*.5-sx,(1-q.y)*h*.5-sy);
    if(d<dist){dist=d;key=id;}
  }
  if(key)return key;
  const ray=new T.Raycaster();
  ray.setFromCamera(new T.Vector2(2*sx/w-1,1-2*sy/h),camera);
  const hits=ray.intersectObject(layer.group,true);
  return hits.find(({object})=>{
    if(!object.userData.structure||object.material.transparent)return false;
    for(let o=object;o;o=o.parent)if(!o.visible)return false;
    return true;
  })?.object.userData.structure;
}

export function createViewer(canvas) {
  const aspect=view=>canvas.clientWidth/canvas.clientHeight*(view.mode!=='pair'?1:
    matchMedia('(max-width:600px)').matches?2:.5);
  const samples=[false,true].map(a=>specimen(a,aspect));
  const paint=createPairViewer(canvas,{
    specimens:samples,point:(view,s)=>s.micro.targets[view.focus],
    showRing:view=>view.focus==='duct',showMarker:view=>view.labels&&!(view.exchange>0&&view.exchange<1),
  });
  let last;
  const draw=(view,panes)=>{last=view;paint(view,panes);};
  draw.pick=(x,y)=>hit(x,y,canvas,last,samples);
  return draw;
}
