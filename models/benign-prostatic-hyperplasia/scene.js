import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {makeGeometry,canal,bladderRing,slice,neck} from './anatomy.js';
import {smooth} from './narrative.js';
import {material} from './tissue.js';

const mix=T.MathUtils.lerp;
const v=(...a)=>new T.Vector3(...a);
export function physiology(view,variant){
  const g=variant?view.growth:0;
  const t=view.voiding;
  const delay=view.residual ? .47 : 0;
  const drained=variant?Math.pow(t,1.65)*(1-delay):1-Math.pow(1-t,1.68);
  const stream=view.stream*(variant ? 1-.27*g:1)*(1-smooth(drained,.84,.984));
  const travel=1.45*Math.min(.135,view.t)*18+view.transit*(variant ? .67 : 1.62);
  return {g,drained,stream,travel};
}

// Mirror the vertex shader only during clicks. Geometry is shared by the two
// panels, while the interpolation factor belongs to each individual mesh.
const grown=new T.Vector3();
class TissueMesh extends T.Mesh {
  getVertexPosition(index,point){
    const {position,grown:target}=this.geometry.attributes;
    return point.fromBufferAttribute(position,index).lerp(
      grown.fromBufferAttribute(target,index),this.material.uniforms.morph.value);
  }
}

export function makeSpecimen(geometry,variant){
  const group=new T.Group(), model=new T.Group(), targets={};
  group.add(model);
  const scene=new T.Scene();
  scene.add(group);
  const parts=geometry.map(part=>{
    const mesh=new TissueMesh(part.shape,material(part.kind));
    mesh.name=part.name;
    mesh.frustumCulled=false;
    mesh.renderOrder=({coat:0,mucosa:1,channel:1,muscle:2,section:2,pool:3,stream:4,glass:5,plane:6,edge:7})[part.kind];
    mesh.userData.site=part.site;
    mesh.userData.kind=part.kind;
    model.add(mesh);
    return {...part,mesh};
  });

  function update({view}){
    const {axial,section,glass,mono,close,focus,frameHeight,frameWidth}=view;
    const {g,drained,stream,travel}=physiology(view,variant);
    const cut=smooth(axial,.025,.38);
    for(const {mesh,kind,part,front} of parts){
      let alpha=1;
      if(part==='axial')alpha=cut;
      else if(part==='guide')alpha=section;
      else if(part==='flow')alpha=stream>0?1-cut:0;
      else if(part==='bladder'||part==='upper')alpha=1-cut;
      if(front)alpha*=cut;
      mesh.visible=alpha>0;
      const u=mesh.material.uniforms;
      u.morph.value=part==='bladder'?drained:g;
      u.growth.value=g;
      u.opacity.value=alpha;
      u.glass.value=glass;
      u.mono.value=mono;
      u.volume.value=1-smooth(drained,.86,.997);
      u.stream.value=stream;
      u.travel.value=travel;
    }
    // Shared camera choreography. Camera framing never follows the amount
    // of urine left in an individual bladder or the size of an individual gland.
    const outcome=smooth(view.t,.705,.88);
    const longScale=Math.min(frameHeight*.82/2.4,frameWidth*.81/1.78)*(1+.17*outcome);
    const nearScale=Math.min(frameHeight*.86/1.72,frameWidth*.85/1.85);
    const sectionScale=Math.min(frameHeight*.79/1.28,frameWidth*.86/1.62);
    const scale=mix(mix(longScale,nearScale,close),sectionScale,axial);
    const centre=mix(mix(.79,.13,close)-.47*outcome,slice,axial);
    model.rotation.x=axial*1.405;
    model.scale.setScalar(scale);
    model.position.copy(v(0,-centre,.09*axial)).applyQuaternion(model.quaternion).multiplyScalar(scale);

    const wall=bladderRing(35,Math.PI,drained);
    const points={
      bladder:wall[0].lerp(wall[1],.55),
      neck:bladderRing(3,0,drained)[0],
      prostate:v(.788,slice,canal(slice,g).z),
      transition:v(.32+.125*g,slice,.15),
      nodules:v(.32+.125*g,slice,.15),
      urethra:v(-canal(-.45,g).rx,-.45,canal(-.45,g).z),
      outcome:bladderRing(27,Math.PI,drained)[0].multiply(v(.65,1,1)),
    };
    targets[focus]=points[focus].applyQuaternion(model.quaternion).multiplyScalar(scale).add(model.position);
  }

  return {variant,macro:{group,targets,update},scene,micro:{group:new T.Group()}};
}

function pick(x,y,height,panels){
  const ray=new T.Raycaster();
  for(const p of panels){
    const sx=(x-p.x)/p.sw,sy=(height-y-p.y)/p.sh;
    if(sx<0||sx>1||sy<0||sy>1)continue;
    ray.setFromCamera(new T.Vector2(2*sx-1,2*sy-1),p.camera);
    const objects=p.sample.macro.group.children[0].children.filter(m=>
      m.visible&&m.userData.site&&m.userData.kind!=='glass'&&m.material.uniforms.opacity.value>.35);
    const hit=ray.intersectObjects(objects,false)[0];
    if(!hit)return;
    const pt=hit.object.worldToLocal(hit.point.clone());
    if(pt.y>neck-.1&&pt.y<neck+.22)return 'neck';
    if(hit.object.userData.kind==='section'&&pt.y>-.25){
      const g=hit.object.material.uniforms.growth.value;
      const zone=Math.hypot((Math.abs(pt.x)-.315-.184*g)/(.196+.384*g),
        (pt.y-.175)/(.332+.167*g),(pt.z-.124)/(.274+.275*g));
      if(zone<1.06)return g>.28?'nodules':'transition';
      return 'prostate';
    }
    return hit.object.userData.site;
  }
}

export function createViewer(canvas){
  const geometry=makeGeometry();
  const specimens=[0,1].map(i=>makeSpecimen(geometry,i));
  const paint=createPairViewer(canvas,{
    specimens,showRing:()=>false,showMarker:()=>true,point:()=>v(),pick,
  });
  function draw(view,panes){
    const pair=view.mode==='pair',vertical=pair&&matchMedia('(max-width:600px)').matches;
    const ratio=canvas.clientWidth/(pair&&!vertical?2:1)/(canvas.clientHeight/(vertical?2:1));
    const frameHeight=Math.max(2.3,3.04/ratio);
    paint({...view,frameHeight,frameWidth:ratio*frameHeight},panes);
  }
  draw.pick=paint.pick;
  return draw;
}
