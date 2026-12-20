import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {toolkit,V} from './surface.js';
import {organ} from './liver.js';
import {section} from './section.js';
import {transport} from './transport.js';

export function specimen(affected,aspect=()=>1){
  const scene=new T.Scene(),cells=new T.Scene(),kit=toolkit();
  const group=new T.Group(),body=new T.Group(),tissue=new T.Group(),field=new T.Group();
  scene.add(group);
  group.add(body);
  cells.add(tissue);
  tissue.add(field);
  const origin=organ(body,kit);
  section(field,kit);
  const motion=transport(field,kit,affected);
  const anchor=new V(),targets={},sites={};
  const macro={group,targets,update({view}){
    kit.update(view);
    const ratio=aspect(view);
    const h=Math.max(4.6,6.08/ratio);
    body.scale.setScalar(Math.min(h*.253,h*ratio*.19));
    body.rotation.set(.065,-.18*(1-view.approach),-.021);
    body.updateMatrix();
    anchor.copy(origin).applyMatrix4(body.matrix);
    targets[view.depot]=anchor;
  }};
  const micro={group:tissue,update(view){
    kit.update(view);
    motion.update(view);
    const ratio=aspect(view),height=Math.max(4.6,6.08/ratio);
    const scale=Math.min(height*.204,height*ratio*.16)*(.94+.06*view.settle)*view.magnify;
    field.scale.setScalar(scale);
    field.position.set(-view.centerX*scale,-view.centerY*scale-.039,0);
    field.rotation.set(-.057,.06*(1-view.settle),0);
    field.updateMatrix();
    const points={
      liver:[-.93,-.22,.12],erythrocyte:motion.swallowed.position.toArray(),
      heme:motion.heme.position.toArray(),sinusoid:[-.623,1.682,0],
      albumin:motion.albumin.position.toArray(),bilirubin:motion.pigment.position.toArray(),
      hepatocyte:[-.934,-.241,.21],enzyme:motion.pigment.position.toArray(),
      canal:motion.pigment.position.toArray()
    };
    for(const [id,p] of Object.entries(points)){
      sites[id]??=new V();
      sites[id].fromArray(p).applyMatrix4(field.matrix);
    }
  }};
  return {scene,cells,macro,micro,motion,sites,affected};
}

export function createViewer(canvas){
  const aspect=view=>{
    const stacked=view.mode==='pair'&&matchMedia('(max-width:600px)').matches;
    return canvas.clientWidth/canvas.clientHeight*(view.mode!=='pair'?1:stacked?2:.5);
  };
  const specimens=[specimen(false,aspect),specimen(true,aspect)];
  // Keep adjacent blood and bile spaces visually separate in an unlabelled
  // side-by-side canvas capture, even when both fields fill the viewport.
  const seam=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{ink:{value:new T.Color(getComputedStyle(canvas).getPropertyValue('--bg').trim())}},
    depthTest:false,depthWrite:false,transparent:true,
    vertexShader:'void main(){ gl_Position=vec4(.994+.006*position.x,position.y,0.,1.); }',
    fragmentShader:`uniform vec3 ink;
      void main(){
        gl_FragColor=vec4(ink,1.);
        #include <colorspace_fragment>
      }`
  }));
  seam.renderOrder=10;
  seam.frustumCulled=false;
  specimens[0].cells.add(seam);
  const render=createPairViewer(canvas,{
    specimens,showRing:v=>!v.reveal,showMarker:v=>v.labels&&v.reveal===1,
    point:(view,sample)=>sample.sites[view.focus]
  });
  const camera=new T.OrthographicCamera(-3,3,2,-2,.1,40),ray=new T.Raycaster();
  camera.position.z=12;
  camera.updateMatrixWorld();
  let view;
  function draw(frame,panes){
    view=frame;
    seam.visible=frame.mode==='pair'&&!matchMedia('(max-width:600px)').matches&&frame.reveal===1;
    render(frame,panes);
  }
  // The shared picker runs on the organ only. Project the same orthographic
  // field also after the microscope aperture has fully opened.
  draw.pick=(x,y)=>{
    if(!view)return;
    const pair=view.mode==='pair',stacked=pair&&matchMedia('(max-width:600px)').matches;
    const w=canvas.clientWidth/(pair&&!stacked?2:1),h=canvas.clientHeight/(stacked?2:1);
    const side=pair?+(stacked?y>=h:x>=w):+(view.mode==='case');
    const s=specimens[side],micro=view.reveal>=.5;
    const root=micro?s.micro.group:s.macro.group;
    const height=Math.max(2.3,3.04*h/w)/view.zoom,width=height*w/h;
    Object.assign(camera,{left:-width,right:width,top:height,bottom:-height});
    camera.updateProjectionMatrix();
    const cursor=new T.Vector2(2*(x%w)/w-1,1-2*(y%h)/h);
    if(micro){
      const at=root.localToWorld(s.sites[view.focus].clone()).project(camera);
      if(Math.hypot((cursor.x-at.x)*w/2,(cursor.y-at.y)*h/2)<9)return view.focus;
    }
    ray.setFromCamera(cursor,camera);
    const hit=ray.intersectObject(root,true).find(({object})=>{
      for(let n=object;n;n=n.parent)if(!n.visible)return false;
      return object.userData.target;
    });
    return hit?.object.userData.target;
  };
  return draw;
}
