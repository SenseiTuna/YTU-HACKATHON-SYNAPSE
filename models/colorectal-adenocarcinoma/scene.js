import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {toolkit,V} from './surface.js';
import {sigmoid} from './sigmoid.js';
import {wall,membrane,muscle,top} from './wall.js';
import {crypts,invasiveFront} from './glands.js';
import {smooth} from './narrative.js';

export function specimen(affected,aspect=()=>1){
  const scene=new T.Scene(),cells=new T.Scene(),kit=toolkit();
  const group=new T.Group(),body=new T.Group(),tissue=new T.Group(),field=new T.Group();
  scene.add(group);
  group.add(body);
  cells.add(tissue);
  tissue.add(field);
  const organ=sigmoid(body,kit,affected);
  const trim=wall(field,kit,affected);
  crypts(field,kit,affected);
  const advance=affected?invasiveFront(field,kit):null;
  const anchor=new V(),targets={},sites={};
  const macro={group,targets,update({view}){
    kit.update(view);
    organ.update(view.window);
    const ratio=aspect(view),h=Math.max(4.6,6.08/ratio);
    body.scale.setScalar(Math.min(h*.203,h*ratio*.18)*(1+1.02*view.close));
    body.rotation.set(.046+.19*view.close,-.074+.074*view.close,.034*(1-view.close));
    body.updateMatrix();
    anchor.copy(organ.focus).applyMatrix4(body.matrix);
    targets[view.depot]=anchor;
  }};
  const micro={group:tissue,update(view){
    kit.update(view);
    const tips=advance?.(view.t);
    const gaps=tips?tips.slice(0,2).map(p=>smooth(membrane(p.x)-p.tip,-.016,.158)):[0,0];
    trim(...gaps);
    const ratio=aspect(view),h=Math.max(4.6,6.08/ratio);
    const scale=Math.min(h*.189,h*ratio*.152)*(1+.19*view.magnify);
    field.scale.setScalar(scale);
    field.position.set(0,scale*(.035-.018*view.magnify),0);
    field.rotation.set(.252-.175*view.magnify,-.034+.034*view.magnify,0);
    field.updateMatrix();
    const points={
      sigmoid:[0,.41,0],polyp:[0,top(0,0,affected),0],crypt:[-1.578,.618,.053],
      mucosa:[-.91,.753,0],adenoma:[.037,top(0,0,affected)-.264,.029],
      muscularis:[-.437,membrane(-.437)-.067,.071],
      propria:[.016,muscle(.016)-.256,0],
      submucosa:affected?[tips[0].x,tips[0].y,.159]:[-.203,-.46,0],
      invasion:affected?[-.354,-.524,.133]:[-.108,membrane(-.108)-.082,.058]
    };
    for(const [id,p] of Object.entries(points)){
      sites[id]??=new V();
      sites[id].fromArray(p).applyMatrix4(field.matrix);
    }
    micro.state={tips,gaps,scale};
  }};
  return {scene,cells,macro,micro,organ,sites,affected};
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
    specimens,showRing:v=>!v.reveal&&v.window>.9,showMarker:v=>v.labels&&v.reveal===1,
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
