import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {makePelvis} from './pelvis.js';
import {makeAdnexa} from './adnexa.js';
import {makeFocus} from './peritoneal.js';

export function makeSpecimen(variant){
  const pelvis=makePelvis();
  const {group,targets,kit}=pelvis;
  const adnexa=makeAdnexa(pelvis);
  const lesion=makeFocus(pelvis,adnexa.ovary,variant);
  const stage=new T.Group(),scene=new T.Scene();
  stage.add(group);
  scene.add(stage);
  const anchor=new T.Vector3(),pivot=new T.Vector3();
  const macro={
    group:stage,targets:{selected:anchor},
    update({view}){
      pelvis.update(view);
      const constrained=variant?view.adhesion:0;
      adnexa.update(view.slide*(1-.91*constrained));
      lesion.update(view.flare,view.adhesion);
      // The pivot is shared and stationary relative to the peritoneum.
      // Never track the moving ovary with one camera alone.
      group.rotation.y=-.37*view.approachSite-.53*view.closeup;
      group.scale.setScalar(1+.19*view.cavity+view.approachSite*.70+view.closeup*1.60);
      pivot.set(-.29*view.cavity+.66*view.approachSite-.075*view.closeup,.26*view.cavity+.57*view.approachSite-.268*view.closeup,0);
      group.position.copy(pivot).multiplyScalar(-group.scale.x);
      group.updateMatrix();
      const key=!variant&&view.focus==='adhesion'?'ovary':view.focus;
      const match=!variant && ['flare','lesion'].includes(key);
      anchor.copy(targets[key]);
      if(match)anchor.x-=key==='flare'?.056:.103;
      anchor.applyMatrix4(group.matrix);
    }
  };
  return {scene,variant,macro,micro:{group:new T.Group()},kit,adnexa,lesion};
}

export function createViewer(canvas){
  const specimens=[0,1].map(makeSpecimen);
  const ray=new T.Raycaster();
  const paint=createPairViewer(canvas,{
    specimens,showRing:()=>false,showMarker:({labels})=>labels,
    pick(x,y,height,panels){
      for(const p of panels){
        const u=(x-p.x)/p.sw,v=(height-y-p.y)/p.sh;
        if(u<0||u>1||v<0||v>1)continue;
        ray.setFromCamera(new T.Vector2(u*2-1,v*2-1),p.camera);
        const hit=ray.intersectObjects(p.sample.kit.selectable.filter(o=>o.visible),false)[0];
        return hit?.object.userData.target;
      }
    }
  });
  return paint;
}
