import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {studio} from './studio.js';
import {student} from './student.js';
import {diary} from './diary.js';
import {group,v} from './forms.js';

function specimen(affected,mono){
  const scene=new T.Scene(),root=group(scene),model=group(root),room=group(model,0,-1.86,0);
  const updateRoom=studio(room),pose=student(room,affected);
  const daily=diary(scene,affected,mono);
  const ambient=new T.HemisphereLight(0xf4ffff,0x83a1c1,1.79);
  const key=new T.DirectionalLight(0xffebcd,2.31);
  key.position.set(-4,7,4);
  const edge=new T.DirectionalLight(0x8cd7ff,1.73);
  edge.position.set(4,3,-3);
  const lamp=new T.PointLight(0xffbf6a,1.35,4.45,1.58);
  lamp.position.set(-.162,.125,-1.01);
  model.add(lamp);
  scene.add(ambient,key,edge);
  const seen=new Set();
  room.traverse(o=>{
    if(!o.isMesh||seen.has(o.material))return;
    seen.add(o.material);
    o.material.onBeforeCompile=shader=>{
      shader.uniforms.mono=mono;
      shader.fragmentShader='uniform bool mono;\n'+shader.fragmentShader.replace('#include <colorspace_fragment>',
        'if(mono)gl_FragColor.rgb=vec3(dot(gl_FragColor.rgb,vec3(.213,.715,.072)));\n#include <colorspace_fragment>');
    };
  });
  const macro={group:root,targets:{},daily,update({view}){
    macro.view=view;
    const {wide,ratio,focus,night,zoom,yaw}=view;
    const H=2*Math.max(2.3,3.04/ratio),W=H*ratio;
    const s=Math.min(H*(wide ? .851 : .634)/5.16,W*(wide ? .67 : .963)/7.05)*(.905+.095*view.settle-.058*night);
    model.scale.setScalar(s);
    model.rotation.set(.237+.259*night,-.099+.055*view.settle,0);
    model.position.set(wide?-.145*W:0,wide?-.01*H:.126*H,0);
    ambient.intensity=1.78-.923*night;
    key.intensity=2.16-1.773*night;
    edge.intensity=1.59+.6*night;
    lamp.intensity=1.32+night*2.01;
    updateRoom(view,affected);
    const head=pose(view);
    model.updateMatrix();
    head.add(room.position).applyMatrix4(model.matrix);
    macro.targets[focus]=head;
    const point=head.clone().applyAxisAngle(v(0,1,0),yaw);
    daily.update(view,{x:.5+point.x*zoom/W+view.panX,y:.5-point.y*zoom/H-view.pan});
  }};
  return {scene,macro,micro:{group:new T.Group()},affected};
}

export function createViewer(canvas,onPick=()=>{}){
  const mono={value:false};
  function pick(x,y,height,panels){
    for(const panel of panels){
      const {sw,sh,camera,sample}=panel;
      const sx=(x-panel.x)/sw,sy=1-(height-y-panel.y)/sh;
      if(sx<0||sx>1||sy<0||sy>1)continue;
      const {daily,group,view}=sample.macro;
      let record=daily.hit(sx,sy,view);
      if(!record){
        const ray=new T.Raycaster();
        ray.setFromCamera(new T.Vector2(2*sx-1,1-2*sy),camera);
        const hit=ray.intersectObject(group,true).find(({object})=>{
          for(let o=object;o;o=o.parent)if(!o.visible)return false;
          return object.userData.site;
        });
        if(!hit)return;
        const site=hit.object.userData.site;
        record={key:site==='mood'&&view.instant<.38?view.focus:site};
      }
      onPick({...record,sample:+sample.affected,mode:view.mode});
      return record.key;
    }
  }
  const paint=createPairViewer(canvas,{
    specimens:[specimen(false,mono),specimen(true,mono)],showRing:()=>false,showMarker:()=>false,pick,
  });
  function draw(view,panes){
    const stacked=view.mode==='pair'&&matchMedia('(max-width:600px)').matches;
    const ratio=canvas.clientWidth/canvas.clientHeight*(view.mode!=='pair'?1:stacked?2:.5);
    mono.value=view.mono;
    paint({...view,ratio,wide:ratio>=1.345},panes);
  }
  draw.pick=paint.pick;
  return draw;
}
