import * as T from 'three';
import { createElbow } from './elbow.js';
import { createTissue, waterLanes, barrierX } from './tissue.js';

// Shared clock and camera for the flexural site, the cut surface and water transport.
export function createScene(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setClearColor(0x0a121c,0);
  const scene=new T.Scene(), root=new T.Group(), sample=new T.Group();
  scene.add(root);root.add(sample);
  const camera=new T.OrthographicCamera(-3,3,2,-2,.1,50);
  camera.position.set(2.15,1.53,6.7);camera.lookAt(0,.16,0);
  scene.add(new T.HemisphereLight(0xf5eee4,0x27354b,1.28));
  const key=new T.DirectionalLight(0xffefdc,2.25);key.position.set(-3,4,5);scene.add(key);
  const rim=new T.DirectionalLight(0x94c9dd,1.48);rim.position.set(3,2,-4);scene.add(rim);
  const arm=createElbow(T,root);
  const tissue=createTissue(T,sample);
  // This leader stays attached to the sampled crease throughout the change of scale.
  const leaderMat=new T.LineBasicMaterial({color:0x88b0ab,transparent:true,opacity:.65});
  const connector=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),leaderMat);
  connector.frustumCulled=false;root.add(connector);
  const central=new T.MeshStandardMaterial({color:0x8ddbe6,emissive:0x326b7b,emissiveIntensity:.16,roughness:.24});
  const satellites=new T.MeshBasicMaterial({color:0xe2fff7});
  const sphere=new T.SphereGeometry(1,12,10), molecules=[];
  const tailMat=new T.LineBasicMaterial({color:0xb4e3dc,transparent:true,opacity:.72});
  const streams=waterLanes;
  function waterPath(lane,u,escapes){
    const startX=streams[lane], seed=lane*1.71;
    const y=escapes?.14+1.39*u:.14+.19*Math.sin(Math.PI*u);
    const layer=Math.max(0,Math.min(7,(y-.343)/.038));
    const row=Math.floor(layer), alpha=layer-row;
    const route=T.MathUtils.lerp(barrierX(lane,row),barrierX(lane,row+1),alpha);
    const drift=startX+.065*Math.sin(19*u+seed)+.038*Math.sin(36*u+seed)+Math.max(0,y-.65)*.13;
    const pressure=T.MathUtils.smoothstep(y,.27,.345)*(1-T.MathUtils.smoothstep(y,.59,.72));
    const x=T.MathUtils.lerp(drift,route,pressure);
    // Track an illustrated intercellular route on the exposed cut, then into the air.
    return new T.Vector3(x,y,1.014+.012*Math.sin(12*u+seed)-Math.max(0,y-.65)*.33);
  }
  for(let lane=0;lane<streams.length;lane++)for(let k=0;k<3;k++){
    const g=new T.Group();sample.add(g);
    const o=new T.Mesh(sphere,central);o.scale.setScalar(.052);g.add(o);
    for(const sign of [-1,1]){
      const h=new T.Mesh(sphere,satellites);h.scale.setScalar(.030);h.position.set(sign*.046,.038,.009);g.add(h);
    }
    const coords=new T.BufferAttribute(new Float32Array(21),3);
    const geom=new T.BufferGeometry();geom.setAttribute('position',coords);
    const trail=new T.Line(geom,tailMat);trail.frustumCulled=false;sample.add(trail);
    molecules.push({g,trail,coords,lane,offset:(k+lane*.16)/3});
  }
  const clamp=v=>Math.max(0,Math.min(1,v));
  const smooth=(a,b,t)=>{const f=clamp((t-a)/(b-a));return f*f*(3-2*f)};
  let lastW=0,lastH=0;
  function draw(state){
    const {t,mode,zoom,pan,yaw,structure}=state;
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1;
    if(w!==lastW||h!==lastH){renderer.setSize(w,h,false);lastW=w;lastH=h}
    const aspect=w/h,transition=smooth(.11,.34,t), intro=smooth(0,.12,t);
    const half=Math.max(1.88,3.03/aspect)*(1.06-.06*intro)/zoom;
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
    root.rotation.y=yaw;root.position.y=-pan*2*half/h;
    arm.update(state);
    arm.group.scale.setScalar(1.03-.80*transition);
    arm.group.position.set(-1.80*transition,1.28*transition,.10-.45*transition);
    sample.visible=transition>.005;
    sample.scale.setScalar(Math.max(.002,transition));
    sample.position.set(-.04*(1-transition),-.22+.14*transition,.355*(1-transition));
    sample.updateMatrix();arm.group.updateMatrix();
    const source=arm.site.clone().applyMatrix4(arm.group.matrix), corner=new T.Vector3(-1.72,.65,.38).applyMatrix4(sample.matrix);
    connector.visible=transition>.04;
    const attr=connector.geometry.attributes.position;attr.setXYZ(0,source.x,source.y,source.z);attr.setXYZ(1,corner.x,corner.y,corner.z);attr.needsUpdate=true;
    tissue.update(state);
    const started=t>=.48, elapsed=Math.max(0,t-.48)*2.40, threshold=(.68-.14)/1.39;
    let waterOutside=0,crossings=0;
    for(const m of molecules){
      const escapes=mode==='case'||m.lane===2;
      // Emit from below. No marker is placed outside the barrier on the first flow frame.
      const cycle=elapsed-m.offset*.65, u=cycle-Math.floor(cycle);
      const visible=started && cycle>=0;
      m.g.visible=m.trail.visible=visible;if(!visible)continue;
      const v=waterPath(m.lane,u,escapes);
      m.g.position.copy(v);m.g.rotation.z=.34*Math.sin(m.lane+u*4);
      m.g.scale.setScalar(.63+.35*smooth(.33,.65,u));
      for(let j=0;j<7;j++){const p=waterPath(m.lane,Math.max(0,u-.13*(1-j/6)),escapes);m.coords.setXYZ(j,p.x,p.y,p.z);}
      m.coords.needsUpdate=true;
      if(escapes){
        if(v.y>.68)waterOutside++;
        if(cycle>=threshold)crossings+=Math.floor(cycle-threshold)+1;
      }
    }
    canvas.dataset.waterOutside=String(waterOutside);canvas.dataset.crossings=String(crossings);
    canvas.dataset.layer=state.layer;canvas.dataset.tone=state.tone;
    renderer.render(scene,camera);
    if(!structure)return null;
    const v=transition<.6?arm.group.localToWorld(arm.site.clone()):tissue.anchor(structure);
    v.project(camera);return{x:(v.x+1)*w/2,y:(1-v.y)*h/2,site:transition<.6};
  }
  return {draw};
};
