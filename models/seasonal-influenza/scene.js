import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {materials} from './tissue.js';
import {airway,sample} from './airway.js';
import {epithelium} from './epithelium.js';
import {patient,symptoms} from './patient.js';
import {mix} from './mesh.js';

function assign(targets,key,point,model){
  targets[key]??=new T.Vector3();
  targets[key].fromArray(point).applyMatrix4(model.matrix);
}

export function specimen(affected,aspect){
  const scene=new T.Scene(),cells=new T.Scene(),group=new T.Group(),body=new T.Group(),head=new T.Group();
  const detail=new T.Group(),tissue=new T.Group(),icons=new T.Group();
  scene.add(group);group.add(body,icons);body.add(head);
  cells.add(detail);detail.add(tissue);
  const m=materials(),anatomy=airway(head,m,affected),person=patient(body,m);
  const microMats=materials(),signs=symptoms(icons,m,affected),closeup=epithelium(tissue,microMats,affected);
  const targets={},points={};
  const macro={group,targets,update({view}){
    m.update(view,affected);
    const ratio=aspect(view),height=Math.max(4.6,6.08/ratio);
    const fit=Math.min(height/4.6,height*ratio/4.68);
    const w=view.withdraw;
    const scale=fit*mix(.812*(.85+.15*view.settle),.178,w);
    person.visible=w>.002;
    body.scale.setScalar(scale);
    body.rotation.set(0,.045+.347*(1-view.settle)+.729*w,0);
    body.position.set(fit*mix(.056,-1.065,w),fit*mix(0,1.524,w),0);
    anatomy(view);signs(view,fit);
    body.updateMatrix();
    for(const [key,p] of Object.entries({nasopharynx:[.161,.564,.284],trachea:[-.134,-1.663,.306],
      mucosa:sample,response:[-.121,.497,.287]}))assign(targets,key,p,body);
    const keys=['fever','myalgia','fatigue'];
    for(const [i,key] of keys.entries()){
      targets[key]??=new T.Vector3();
      targets[key].set(.913*fit,[1.282,.026,-1.296][i]*fit,0);
    }
  }};
  const micro={group:detail,points,update(view){
    microMats.update(view,affected);
    const ratio=aspect(view),height=Math.max(4.6,6.08/ratio);
    tissue.scale.setScalar(Math.min(height*.882/3.73,height*ratio*.921/5.27));
    tissue.rotation.set(.109,-.064,0);
    tissue.position.y=.105*tissue.scale.x;
    tissue.updateMatrix();
    for(const [key,p] of Object.entries(closeup(view)))assign(points,key,p,tissue);
  }};
  return {macro,micro,scene,cells,affected};
}

function pick(x,y,h,panels){
  const p=panels.find(a=>x>=a.x&&x<a.x+a.sw&&h-y>=a.y&&h-y<a.y+a.sh);
  if(!p)return;
  const uv=new T.Vector2((x-p.x)*2/p.sw-1,(h-y-p.y)*2/p.sh-1);
  const ray=new T.Raycaster();
  ray.setFromCamera(uv,p.camera);
  const hit=ray.intersectObject(p.detail?p.sample.micro.group:p.sample.macro.group,true).find(({object})=>{
    for(let o=object;o;o=o.parent)if(!o.visible)return false;
    return object.userData.structure;
  });
  const key=hit?.object.userData.structure;
  if(p.detail && key==='cilia' && p.sample.affected && p.view.patch>.5 &&
    Math.abs(p.sample.micro.group.children[0].worldToLocal(hit.point.clone()).x)<1.47)return 'surface';
  return key;
}
export function createViewer(canvas){
  const aspect=view=>{
    const vertical=view.mode==='pair'&&matchMedia('(max-width:600px)').matches;
    return canvas.clientWidth/canvas.clientHeight*(view.mode!=='pair'?1:vertical?2:.5);
  };
  const specimens=[specimen(false,aspect),specimen(true,aspect)];
  const paint=createPairViewer(canvas,{
    specimens,
    showRing:view=>view.t>.153&&view.t<.784,showMarker:view=>view.labels&&(!view.reveal||view.reveal===1),
    point:(view,sample)=>sample.micro.points[view.focus]??sample.micro.points.mucosa,pick,
  });
  // The shared picker handles the macroscopic section. At full magnification
  // reconstruct its matching orthographic viewport for the cilia and mucosa.
  let current;
  const draw=(view,panes)=>{current=view;paint(view,panes);};
  draw.pick=(x,y)=>{
    const view=current;
    if(view.reveal!==1)return paint.pick(x,y);
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const pair=view.mode==='pair',vertical=pair&&matchMedia('(max-width:600px)').matches;
    const sw=pair&&!vertical?Math.floor(w/2):w,sh=vertical?Math.floor(h/2):h;
    const index=view.mode==='case'||(pair&&(vertical?y>=sh:x>=sw))?1:0;
    const left=pair&&!vertical&&index?sw:0,bottom=vertical&&!index?h-sh:0;
    const width=left?w-sw:sw,height=vertical&&index?h-sh:sh;
    const ratio=width/height,top=Math.max(2.3,3.04/ratio)/view.zoom;
    const camera=new T.OrthographicCamera(-top*ratio,top*ratio,top,-top,.1,40);
    camera.position.z=12;camera.updateMatrixWorld();
    return pick(x,y,h,[{x:left,y:bottom,sw:width,sh:height,sample:specimens[index],camera,detail:true,view}]);
  };
  return draw;
}
