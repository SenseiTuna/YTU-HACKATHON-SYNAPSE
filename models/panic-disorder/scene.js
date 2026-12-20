import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {v,group,mesh,glow,oval} from './forms.js';
import {thorax} from './thorax.js';
import {activity,journey} from './journey.js';
import {timeline} from './timeline.js';

function specimen(affected,mono){
  const scene=new T.Scene(),root=group(scene);
  const chest=group(root),street=group(root),porthole=group(scene),mini=group(porthole);
  const body=thorax(chest),bus=journey(street,affected);
  const daily=activity(mini,affected),report=timeline(scene,affected,mono);
  oval(porthole,glow(0x153141),0,0,-.466,1,1,.015);
  mesh(porthole,new T.TorusGeometry(1,.015,8,88),glow(0x66979f),0,0,-.403);
  mini.scale.setScalar(.73);
  mini.position.set(0,affected?-.68:-.587,.121);
  mini.rotation.x=.094;
  const hemi=new T.HemisphereLight(0xe1fcff,0x6e83bc,1.488);
  const key=new T.DirectionalLight(0xffead4,2.515),rim=new T.DirectionalLight(0x96dfff,2.426);
  key.position.set(-3.7,5.29,4);rim.position.set(3.812,3.31,-3.105);
  scene.add(hemi,key,rim);
  const seen=new Set();
  for(const container of [root,porthole])container.traverse(o=>{
    if(!o.isMesh||seen.has(o.material))return;
    seen.add(o.material);
    o.material.onBeforeCompile=shader=>{
      shader.uniforms.mono=mono;
      shader.vertexShader='varying vec3 localP;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nlocalP=position;');
      shader.fragmentShader='varying vec3 localP;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        #include <opaque_fragment>
        #if defined(PULMONARY) || defined(OUTER) || defined(MYOCARDIUM) || defined(FASCIA)
          float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
          vec3 p=localP;
          float fine=sin(97.*p.x+67.*p.z+3.*cos(32.*p.y));
          float fleck=sin(123.*p.y+8.*sin(34.*p.x)+23.*p.z)*fine;
          #ifdef PULMONARY
            gl_FragColor.rgb*=.96+.092*fleck+.059*abs(fine)+.11*sin(11.*p.x+sin(13.*p.y+6.*p.z));
            gl_FragColor.rgb+=edge*vec3(.15,.42,.38);
            gl_FragColor.a*=.925+.27*edge;
          #endif
          #ifdef OUTER
            gl_FragColor.a*=.53+5.*edge;
            gl_FragColor.rgb+=edge*vec3(.08,.35,.42);
          #endif
          #ifdef MYOCARDIUM
            gl_FragColor.rgb*=1.+.086*fleck+.073*sin(102.*p.y-56.*p.x+26.*p.z+2.*fine);
            gl_FragColor.rgb+=edge*vec3(.31,.069,.043);
          #endif
          #ifdef FASCIA
            gl_FragColor.rgb*=1.+.107*sin(192.*atan(p.z,p.x)+fine);
          #endif
        #endif
      `);
      shader.fragmentShader='uniform bool mono;\n'+shader.fragmentShader.replace('#include <colorspace_fragment>',
        'if(mono)gl_FragColor.rgb=vec3(dot(gl_FragColor.rgb,vec3(.213,.715,.072)));\n#include <colorspace_fragment>');
    };
  });
  const macro={group:root,targets:{},report,update({view}){
    macro.view=view;
    const {ratio,zoom,settle,focus,panX,pan,yaw,transition:u}=view;
    const H=2*Math.max(2.3,3.04/ratio),W=H*ratio;
    const lift=H*.112;
    macro.targets[focus]??=v();
    chest.visible=porthole.visible=u<1;
    street.visible=u>0;
    const at=v();
    if(chest.visible){
      const s=Math.min(H*.695/4.608,W*.67/5.246)*(.875+.125*settle);
      chest.rotation.set(.014,-.098+.098*settle,0);
      chest.scale.setScalar(s);
      chest.position.set(-.135*W-u*W/zoom,lift-.147*s,0);
      body(view);
      porthole.scale.setScalar(Math.min(W*.131,H*.152)/zoom);
      porthole.position.set((.324-u)*W/zoom,.25*H/zoom,5);
      daily(view);
    }
    if(street.visible){
      const s=Math.min(H*.689/3.875,W*.927/7.609);
      street.position.set((1-u)*W/zoom,lift-1.397*s,0);
      street.rotation.set(.135,-.085,0);
      street.scale.setScalar(s);
      const head=bus(view);
      root.worldToLocal(head);
      at.copy(head).applyAxisAngle(v(0,1,0),yaw);
    }
    report.draw(view,{x:.5+at.x*zoom/W+panX,y:.5-at.y*zoom/H-pan});
  }};
  return {scene,macro,micro:{group:new T.Group()}};
}
function pick(x,y,h,panels){
  for(const {x:left,y:bottom,sw,sh,sample,camera} of panels){
    const sx=(x-left)/sw,sy=1-(h-y-bottom)/sh;
    if(sx<0||sx>1||sy<0||sy>1)continue;
    const {view,report,group}=sample.macro;
    const ui=report.hit(sx,sy,view);
    if(ui)return ui;
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(2*sx-1,1-2*sy),camera);
    const hits=ray.intersectObject(group,true).filter(({object})=>{
      for(let o=object;o;o=o.parent)if(!o.visible)return false;
      return object.userData.site;
    });
    if(view.nerve>.25&&hits.some(h=>h.object.userData.site==='autonomic'))return 'autonomic';
    return hits[0]?.object.userData.site;
  }
}
export function createViewer(canvas){
  const mono={value:false};
  const paint=createPairViewer(canvas,{
    specimens:[specimen(false,mono),specimen(true,mono)],showMarker:()=>false,showRing:()=>false,pick,
  });
  function draw(view,panes){
    const stacked=view.mode==='pair'&&matchMedia('(max-width:600px)').matches;
    const ratio=canvas.clientWidth/canvas.clientHeight*(view.mode!=='pair'?1:stacked?2:.5);
    mono.value=view.mono;
    paint({...view,ratio},panes);
  }
  draw.pick=paint.pick;
  return draw;
}
