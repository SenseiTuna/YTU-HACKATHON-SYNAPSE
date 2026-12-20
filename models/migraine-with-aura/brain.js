import * as T from 'three';
import { atlasCorticalSurface as source } from './cortical-surface.js';

// Posterior oblique view from the patient's right. Atlas model coordinates
// increase towards posterior along x, superior along y, and anatomical left along z.
export function createBrain(canvas) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.setClearColor(0x080f17,0);
  const scene=new T.Scene(), root=new T.Group();scene.add(root);
  scene.add(new T.HemisphereLight(0xe3fff4,0x383553,1.65));
  const key=new T.DirectionalLight(0xe0f4e8,2.4);key.position.set(1,4,-3);scene.add(key);
  const rim=new T.DirectionalLight(0x9fb9ef,1.7);rim.position.set(-3,1,2);scene.add(rim);
  const cortex=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72,color:0xbed5d4});
  source.hemispheres.forEach(g=>root.add(new T.Mesh(g,cortex)));
  root.add(new T.Mesh(source.cerebellum,cortex));
  const stem=new T.Mesh(new T.CapsuleGeometry(.16,.53,8,24),new T.MeshStandardMaterial({color:0x789098}));
  stem.position.set(.32,-.86,0);stem.rotation.z=.16;root.add(stem);
  // An adjustable cranial envelope establishes orientation before the close view.
  const shellMat=new T.MeshPhysicalMaterial({color:0x9cd6d1,roughness:.3,transparent:true,depthWrite:false,side:T.BackSide});
  const shell=new T.Mesh(new T.SphereGeometry(1,64,40),shellMat);shell.scale.set(1.85,1.20,1.18);shell.position.y=.03;root.add(shell);
  const cam=new T.OrthographicCamera(-2,2,2,-2,.1,40);
  cam.position.set(3.7,1.75,-6.0);cam.lookAt(.09,-.08,0);
  const steps=44, columns=5, verts=new Float32Array((steps+1)*columns*3);
  const colors=new Float32Array(verts.length), indices=[];
  const stripe=[0x668c99,0xb49cca,0xfff5dd,0xf1ffe8,0x739c91].map(c=>new T.Color(c));
  for(let j=0;j<=steps;j++)for(let k=0;k<columns;k++){
    const i=j*columns+k;stripe[k].toArray(colors,i*3);
    if(j<steps&&k<columns-1)indices.push(i,i+1,i+columns,i+1,i+columns+1,i+columns);
  }
  const geometry=new T.BufferGeometry(),
        positions=new T.BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',positions);geometry.setAttribute('color',new T.BufferAttribute(colors,3));geometry.setIndex(indices);
  const signal=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false});
  const band=new T.Mesh(geometry,signal);band.frustumCulled=false;root.add(band);
  let lastWidth=0,lastHeight=0,lastProgress=-1;
  const clamp=v=>Math.max(0,Math.min(1,v));
  const smooth=(a,b,v)=>{const q=clamp((v-a)/(b-a));return q*q*(3-2*q)};
  function updateFront(progress){
    // Narrow contiguous front sampled on the very same folded surface as the brain.
    for(let j=0;j<=steps;j++){
      const u=j/steps, taper=.25+.75*Math.sin(Math.PI*u)**.5;
      const y=-.29+.77*u;
      const mid=1.49-.67*progress-.13*(2*u-1)**2+.035*Math.sin(5*u+progress);
      for(let k=0;k<columns;k++){
        const x=mid+(k-2)*.023*taper;
        const v=source.sample(x,y,.019+Math.sin(k*Math.PI/4)*.016,-1).point;
        positions.setXYZ(j*columns+k,v[0],v[1],v[2]);
      }
    }
    positions.needsUpdate=true;
  }
  return {draw(state){
    const {t,zoom,pan,yaw,glass,mode,structure}=state;
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1;
    if(w!==lastWidth||h!==lastHeight){renderer.setSize(w,h,false);lastWidth=w;lastHeight=h;}
    const approach=smooth(0,.20,t), vertical=Math.max(1.32,1.78*h/w)*(1.16-.16*approach)/zoom;
    cam.left=-vertical*w/h;cam.right=-cam.left;cam.top=vertical;cam.bottom=-vertical;cam.updateProjectionMatrix();
    root.rotation.y=yaw;root.position.y=-pan*2*vertical/h;
    shellMat.opacity=glass*(.19-.095*approach);
    const progress=clamp((t-.22)/.56),amplitude=mode==='case'?smooth(.22,.30,t)*(1-smooth(.78,.96,t)):0;
    band.visible=amplitude>0;signal.opacity=amplitude;
    if(band.visible && progress!==lastProgress){updateFront(progress);lastProgress=progress;}
    canvas.dataset.band=String(amplitude);canvas.dataset.progress=String(progress);
    renderer.render(scene,cam);
    if(!['cortex','occipital'].includes(structure))return null;
    const coords=structure==='cortex'?source.sample(1.23,.18,.025,-1).point:source.sample(1.36,.41,.025,-1).point;
    const v=new T.Vector3(...coords);root.localToWorld(v);v.project(cam);return{x:(v.x+1)*w/2,y:(1-v.y)*h/2};
  }};
};
