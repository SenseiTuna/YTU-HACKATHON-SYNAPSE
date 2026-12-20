import * as T from 'three';
import {cortex,surround,anchors} from './cortical-surface.js';

export function createBrain(canvas) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.setClearColor(0x080f17,0);
  const scene=new T.Scene(), root=new T.Group();scene.add(root);
  scene.add(new T.HemisphereLight(0xfff4eb,0x5b5366,1.22));
  const key=new T.DirectionalLight(0xffeee3,2.12);key.position.set(-2,4,3);scene.add(key);
  const rim=new T.DirectionalLight(0xd5e1f6,1.05);rim.position.set(4,1,-1);scene.add(rim);
  const common={vertexColors:true,side:T.DoubleSide,roughness:.83};
  // One depth pass keeps deep overlapping folds from accumulating opacity.
  const depth=new T.Mesh(surround,new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide}));
  depth.renderOrder=-1;
  root.add(depth);
  const shell=new T.MeshStandardMaterial({...common,transparent:true,forceSinglePass:true,depthWrite:false});
  const active=new T.MeshStandardMaterial(common);
  const front={value:78}, strength={value:0};
  active.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{front,strength});
    shader.vertexShader='attribute vec2 aura; varying vec2 calcarine;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncalcarine=aura;');
    shader.fragmentShader='uniform float front,strength; varying vec2 calcarine;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        float dist=calcarine.x-front;
        float effect=strength*calcarine.y;
        float suppressed=smoothstep(0.,2.,dist)*(1.-smoothstep(6.,14.,dist));
        float edge=1.-smoothstep(.65,2.45,abs(dist));
        vec3 muted=vec3(.27,.35,.55)*dot(outgoingLight,vec3(.4,.4,.2));
        outgoingLight=mix(outgoingLight,muted,suppressed*effect);
        outgoingLight=mix(outgoingLight,vec3(.78,.52,.17)+.55*outgoingLight,effect*edge);
        #include <opaque_fragment>`);
  };
  root.add(new T.Mesh(surround,shell),new T.Mesh(cortex,active));
  const cam=new T.OrthographicCamera(-2,2,2,-2,.1,40);
  cam.position.z=7;
  let lastWidth=0,lastHeight=0;
  const clamp=v=>Math.max(0,Math.min(1,v));
  const smooth=(a,b,v)=>{const q=clamp((v-a)/(b-a));return q*q*(3-2*q)};
  const center=new T.Vector3();
  return {draw(state){
    const {t,zoom,pan,yaw,glass,mode,structure}=state;
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1;
    if(w!==lastWidth||h!==lastHeight){renderer.setSize(w,h,false);lastWidth=w;lastHeight=h;}
    const approach=smooth(0,.22,t);
    const vertical=T.MathUtils.lerp(Math.max(1.56,1.95*h/w),Math.max(.78,.91*h/w),approach)/zoom;
    cam.left=-vertical*w/h;cam.right=-cam.left;cam.top=vertical;cam.bottom=-vertical;cam.updateProjectionMatrix();
    root.rotation.set(0,yaw,.17);
    center.set(-.07+1.04*approach,-.23*approach,-.04).applyQuaternion(root.quaternion);
    root.position.copy(center).negate();root.position.y-=pan*2*vertical/h;
    shell.opacity=.62+.38*glass;
    const progress=clamp((t-.22)/.56),amplitude=mode==='case'?smooth(.22,.30,t)*(1-smooth(.78,.96,t)):0;
    front.value=78-progress*30;
    strength.value=amplitude;
    canvas.dataset.band=String(amplitude);canvas.dataset.progress=String(progress);
    renderer.render(scene,cam);
    if(!Object.hasOwn(anchors,structure))return null;
    const v=anchors[structure].clone();root.localToWorld(v);v.project(cam);return{x:(v.x+1)*w/2,y:(1-v.y)*h/2};
  }};
}
