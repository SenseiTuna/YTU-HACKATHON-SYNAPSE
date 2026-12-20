// Orthostatic hypotension: schematic anatomy and directional flow, built with Three.js.
// Positions and flow are illustrative, not physiological measurements.
import * as T from 'three';
import { createVascularLoupes } from './loupes.js';

export function createScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-5, 5, 5, -5, .1, 100);
  camera.position.set(0, 0, 20); camera.lookAt(0, 0, 0);
  scene.add(new T.AmbientLight(0xa6e1e5, 1.2));
  const light = new T.DirectionalLight(0xffffff, 2); light.position.set(-3, 6, 10); scene.add(light);
  const back = new T.PointLight(0x5399ff, 25, 30); back.position.set(2, 1, -4); scene.add(back);
  const pivot = new T.Group(); scene.add(pivot);
  const body = new T.Group(); pivot.add(body); body.scale.x=-1;
  const glassMat = new T.MeshPhysicalMaterial({color:0x70cfc7, transparent:true, opacity:.16, roughness:.3, metalness:.12, depthWrite:false, side:T.DoubleSide});
  const rimMat = new T.LineBasicMaterial({color:0x91e9d9, transparent:true, opacity:.32});
  const veinMat = new T.MeshStandardMaterial({color:0x6789e8, roughness:.28, metalness:.25});
  const arteryMat = new T.MeshStandardMaterial({color:0xf08e9b, roughness:.35, metalness:.2});
  const heartMat = new T.MeshStandardMaterial({color:0xe9a8b5, roughness:.32, metalness:.12});
  const brainMat = new T.MeshStandardMaterial({color:0xb8dfd7, transparent:true, opacity:.8, roughness:.65});
  const brainFlowMat = new T.MeshStandardMaterial({color:0xffddd2, emissive:0xe16f70, emissiveIntensity:.5, roughness:.35});
  const flowMat = new T.MeshBasicMaterial({color:0xf4787f, depthTest:false, depthWrite:false});
  const flowArteryMat = new T.MeshBasicMaterial({color:0xffa0a0, depthTest:false, depthWrite:false});
  const poolMat = new T.MeshStandardMaterial({color:0x92a7ff, transparent:true, opacity:.35, roughness:.22});
  const outlineMeshes = [];
  function ellipsoid(parent, x,y,z, sx,sy,sz, material, outline) {
    const m = new T.Mesh(new T.SphereGeometry(1,24,16),material); m.position.set(x,y,z); m.scale.set(sx,sy,sz); parent.add(m);
    if (outline) { const edges = new T.LineSegments(new T.WireframeGeometry(new T.SphereGeometry(1,12,8)), rimMat); edges.scale.set(sx,sy,sz); edges.position.copy(m.position); parent.add(edges); outlineMeshes.push(edges); }
    return m;
  }
  function capsule(a,b,r1,r2,material,parent=body) {
    const start=new T.Vector3(...a), end=new T.Vector3(...b), d=end.clone().sub(start);
    const mesh=new T.Mesh(new T.CylinderGeometry(r2,r1,d.length(),20,1),material);
    mesh.position.copy(start).add(end).multiplyScalar(.5); mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()); parent.add(mesh);
    ellipsoid(parent,...a,r1,r1,r1,material); ellipsoid(parent,...b,r2,r2,r2,material); return mesh;
  }
  // A side-profile silhouette, facing left: head, neck, chest, pelvis, limbs and feet.
  ellipsoid(body,0,1.45,0,.61,1.13,.38,glassMat,true);
  ellipsoid(body,.06,.38,0,.55,.53,.39,glassMat,true);
  capsule([0,2.18,0],[-.03,2.72,0],.22,.19,glassMat);
  ellipsoid(body,-.04,3.18,0,.42,.52,.34,glassMat,true);
  ellipsoid(body,-.39,3.16,.03,.16,.12,.12,glassMat);
  ellipsoid(body,-.28,2.91,0,.20,.19,.27,glassMat);
  // Forehead, nose, lips and chin form a continuous side-facing profile.
  ellipsoid(body,-.34,3.34,.01,.10,.18,.20,glassMat);
  ellipsoid(body,-.42,3.12,.03,.10,.08,.12,glassMat);
  ellipsoid(body,-.34,2.98,.03,.12,.09,.17,glassMat);
  ellipsoid(body,.16,3.14,.32,.065,.10,.035,heartMat);
  for (const z of [-.18,.18]) {
    const dx=z<0?-.11:.11;
    capsule([.03+dx,.25,z],[.10+dx,-1.02,z],.25,.19,glassMat);
    capsule([.10+dx,-1.02,z],[.06+dx,-2.26,z],.18,.12,glassMat);
    ellipsoid(body,-.14+dx,-2.33,z,.38,.13,.15,glassMat);
    capsule([.16,2.04,z],[.32,1.25,z],.16,.12,glassMat);
    capsule([.32,1.25,z],[.22,.54,z],.12,.09,glassMat);
    ellipsoid(body,.20,.47,z,.11,.16,.1,glassMat);
  }
  // The viewer-facing anatomy is slightly forward of the glass.
  const z=.43, paths=[], swollen=[], collectors=[], arterioles=[];
  function curve(points,r,mat=veinMat, parent=body) {
    const c=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const mesh=new T.Mesh(new T.TubeGeometry(c,64,r,8,false),mat); parent.add(mesh); return {curve:c, mesh};
  }
  function adjustable(item, collection, radius) {
    const a=item.mesh.geometry.attributes.position, n=item.mesh.geometry.attributes.normal;
    collection.push({a, n, base:Float32Array.from(a.array), radius});
    return item;
  }
  function setRadius(collection, factor) {
    collection.forEach(({a,n,base,radius})=>{for(let i=0;i<a.count;i++) {const j=i*3; a.array[j]=base[j]+n.array[j]*radius*(factor-1);a.array[j+1]=base[j+1]+n.array[j+1]*radius*(factor-1);a.array[j+2]=base[j+2]+n.array[j+2]*radius*(factor-1);}a.needsUpdate=true;});
  }
  // Lower-limb collecting veins meet pelvic veins and then the inferior vena cava.
  // Both common iliac veins and the IVC share this point in body coordinates.
  const confluence = new T.Vector3(.06,.43,z);
  for (const side of [-1,1]) {
    const g=new T.Group(); g.position.set(side*.16,0,0); body.add(g);
    const iliacEnd=confluence.clone().sub(g.position).toArray();
    const main=curve([[0,-2.23,z],[.04,-1.75,z],[.03,-1.08,z],[.02,-.5,z],[0,.13,z],
      [-side*.040,.27,z],iliacEnd],.055,veinMat,g);
    adjustable(main,collectors,.055);
    paths.push({curve:main.curve,parent:g,kind:'venous',offset:side===1?.27:0});
    for(let i=0;i<4;i++) {
      const y=-1.95+i*.46;
      adjustable(curve([[.03,y-.20,z],[side*.12,y-.18,z+.01],[side*.17,y-.07,z],[side*.11,y+.03,z],[.03,y+.13,z]],.025,veinMat,g),swollen,.025);
      curve([[-side*.14,y-.14,z-.01],[-side*.1,y+.04,z+.01],[.02,y+.14,z]],.016,veinMat,g);
    }
  }
  const abdomen=new T.Group(); body.add(abdomen);
  const cava=curve([confluence.toArray(),[.13,.73,z],[.15,1.1,z],[.13,1.45,z],[.05,1.7,z]],.085,veinMat,abdomen);
  paths.push({curve:cava.curve,parent:abdomen,kind:'venous',offset:.13});
  for(let i=0;i<3;i++) {let y=.64+i*.24; for(const side of [-1,1]) adjustable(curve([[.14,y+.09,z],[side*.16,y+.12,z],[side*.38,y+.02,z],[side*.35,y-.10,z],[side*.16,y-.13,z],[.14,y-.08,z]],.028,veinMat,abdomen),swollen,.028);}
  // The right atrium is a visible receiving chamber alongside the vena cava.
  const heartRight=ellipsoid(body,.02,1.79,.48,.19,.22,.15,heartMat); heartRight.rotation.z=-.25;
  const heartLeft=ellipsoid(body,-.18,1.80,.45,.20,.22,.17,heartMat); heartLeft.rotation.z=.25;
  const heartTip=ellipsoid(body,-.10,1.61,.46,.20,.23,.16,heartMat); heartTip.rotation.z=-.35;
  // The sinus is on the proximal internal carotid, just beyond the fork.
  const fork=[-.2,2.54,z+.04], brainEntry=[-.15,3.06,.49];
  const arterial=curve([[-.16,1.82,z+.04],[-.23,2.05,z+.04],[-.20,2.40,z+.04],fork,[-.16,2.68,z+.04],brainEntry],.045,arteryMat);
  curve([fork,[-.26,2.67,z+.04],[-.31,2.87,z+.04],[-.34,2.98,z+.04]],.024,arteryMat);
  paths.push({curve:arterial.curve,parent:body,kind:'arterial',offset:0});
  ellipsoid(body,-.16,2.68,z+.04,.064,.103,.061,arteryMat);
  // Branches in the cerebral hemisphere and a loop to suggest intracranial perfusion.
  ellipsoid(body,-.08,3.22,.13,.31,.32,.22,brainMat);
  const foldMat=new T.MeshStandardMaterial({color:0x90c3ba,transparent:true,opacity:.75,roughness:.6});
  for (const [x,y,sx,sy] of [[-.24,3.24,.09,.14],[-.16,3.36,.10,.13],[-.04,3.40,.10,.13],[.08,3.36,.10,.13],[.15,3.23,.08,.12]]) ellipsoid(body,x,y,.35,sx,sy,.045,foldMat);
  const brainVessels=[];
  const b1=curve([brainEntry,[-.26,3.20,.49],[-.24,3.38,.49],[-.06,3.48,.49],[.15,3.40,.49]],.022,brainFlowMat);
  brainVessels.push(b1); paths.push({curve:b1.curve,parent:body,kind:'brain',offset:.1});
  for(const u of [.22,.46,.68,.92]) {
    const root=b1.curve.getPointAt(u);
    const branch=curve([root.toArray(),[root.x+.05,root.y-.09,.51],[root.x+.04,root.y-.20,.50]],.021,brainFlowMat.clone());
    brainVessels.push(branch);
  }
  // Small peripheral resistance vessels and a schematic neural signal from the sinus.
  for(const side of [-1,1]) {
    const a=curve([[-.18,1.7,z+.06],[-.32,1.15,z+.06],[side*.26,.5,z+.06],[side*.27,-.18,z+.06],[side*.25,-.70,z+.06]],.032,arteryMat);
    adjustable(a,arterioles,.032);
    for(let j=0;j<3;j++) adjustable(curve([[side*.26,-.25-j*.14,z+.06],[side*.38,-.32-j*.14,z+.06],[side*.43,-.40-j*.14,z+.06]],.021,arteryMat),arterioles,.021);
  }
  const signalMat=new T.MeshBasicMaterial({color:0xf5e6b1,transparent:true,opacity:.6});
  // The afferent limb reaches the medulla. Only the compensatory autonomic
  // response travels back towards the heart, not a direct sinus-to-heart nerve.
  const medulla=[.08,2.96,z+.09];
  ellipsoid(body,.08,2.97,.22,.074,.14,.085,brainMat);
  const afferentMat=signalMat.clone();
  const afferent=curve([[-.16,2.68,z+.10],[-.04,2.77,z+.12],medulla],.012,afferentMat);
  const sensoryDot=ellipsoid(body,0,0,0,.028,.028,.028,afferentMat);
  const signal=curve([medulla,[.17,2.67,z+.12],[.22,2.28,z+.12],[.15,1.94,z+.12],[.06,1.85,z+.12]],.012,signalMat);
  const signalDots=[];
  for(let i=0;i<3;i++) signalDots.push(ellipsoid(body,0,0,0,.035,.035,.035,signalMat));
  // Moving beads with short comet tails make direction visible without labels or color.
  const flows=[];
  for(const path of paths) for(let i=0;i<(path.kind==='venous'?5:4);i++) {
    const group=new T.Group(); path.parent.add(group);
    const head=ellipsoid(group,0,0,0,.055,.055,.018,path.kind==='venous'?flowMat:flowArteryMat);
    const center=ellipsoid(group,0,0,.019,.020,.020,.006,new T.MeshBasicMaterial({color:0xab4b58,depthTest:false,depthWrite:false}));
    const tail=new T.Mesh(new T.CylinderGeometry(.006,.012,.065,8),path.kind==='venous'?flowMat:flowArteryMat); tail.position.y=-.062; group.add(tail); head.renderOrder=100; center.renderOrder=101; tail.renderOrder=100;
    flows.push({path,group,index:i,count:path.kind==='venous'?5:4});
  }
  const anchors={calf:new T.Vector3(.15,-1.43,.53),brain:new T.Vector3(-.08,3.27,.53),atrium:new T.Vector3(.02,1.78,.55), cava:new T.Vector3(.14,1.03,.53), sinus:new T.Vector3(-.16,2.68,.53), veins:new T.Vector3(.13,-1.25,.53)};
  let lastW=0,lastH=0;
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const smooth=(a,b,x)=>{let u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)};
  function response(at,mode) {
    const early=smooth(.22,.48,at), recovery=smooth(.72,1,at);
    return 1-early*(mode==='healthy' ? .64*(1-.85*recovery) : .75*(1-.42*recovery));
  }
  // Integral of speed: advancing time cannot send a flow marker backwards.
  const integrals={};
  for(const mode of ['healthy','case']) {const values=[0];for(let i=1;i<=1000;i++) values.push(values[i-1]+(response((i-1)/1000,mode)+response(i/1000,mode))/2000);integrals[mode]=values;}
  function travelled(t,mode){const x=clamp(t,0,1)*1000, i=Math.floor(x), a=integrals[mode]||integrals.healthy;return a[i]+((a[Math.min(i+1,1000)]-a[i])*(x-i));}
  const drawInsets = createVascularLoupes(T, renderer);
  let viewW=1,viewH=1;
  function project(name) { if(!anchors[name]) return null; body.updateWorldMatrix(true,false); const point=anchors[name].clone().applyMatrix4(body.matrixWorld).project(camera); return {x:(point.x*.5+.5)*viewW,y:(-.5*point.y+.5)*viewH}; }
  function draw(state={}) {
    const {t=0,mode='healthy',pan=0,yaw=0,zoom=1,glass=0.35,color=true,structure}=state;
    const w=canvas.clientWidth || canvas.width || 390, h=canvas.clientHeight || canvas.height || 500;
    viewW=w;viewH=h;
    if(w!==lastW||h!==lastH){renderer.setSize(w,h,false);lastW=w;lastH=h;}
    const standing=smooth(.22,.45,t), early=smooth(.22,.48,t), recovery=smooth(.72,1,t);
    const angle=(1-standing)*Math.PI/2;
    // The same fit for both cases, interpolated to follow the rotated whole body.
    const aspect=w/h, vertical=3.45*Math.abs(Math.cos(angle))+.95*Math.abs(Math.sin(angle));
    const horizontal=3.45*Math.abs(Math.sin(angle))+.95*Math.abs(Math.cos(angle));
    const approach=1.12-.12*smooth(0,.12,t);
    const scale=Math.max(vertical+.35,(horizontal+.35)/aspect)*approach/clamp(Number(zoom)||1,.55,3);
    camera.left=-scale*aspect; camera.right=scale*aspect; camera.top=scale; camera.bottom=-scale; camera.updateProjectionMatrix();
    const pooling=early*(mode==='healthy' ? (1-.82*recovery) : (1-.30*recovery));
    body.rotation.z=angle;
    pivot.rotation.y=.18+(Number(yaw)||0);
    pivot.position.x=.45*Math.sin(angle); pivot.position.y=-.45*Math.cos(angle)-(typeof pan==='number'?pan:((pan&&pan.y)||0))*2*scale/h;
    glassMat.opacity=.08+.22*clamp(Number(glass)||0,0,1); rimMat.opacity=.12+.24*clamp(Number(glass)||0,0,1);
    const gray=!color;
    veinMat.color.setHex(gray?0x9faeb3:0x6789e8); arteryMat.color.setHex(gray?0xe0e7e5:0xf08e9b); heartMat.color.setHex(gray?0xc1c7c6:0xe9a8b5); poolMat.color.setHex(gray?0xaeb8be:0x92a7ff);
    setRadius(swollen,1+pooling*2.2);
    setRadius(collectors,1+pooling*.9);
    setRadius(arterioles,1-(mode==='healthy'?.52:.12)*early*recovery);
    // Reduced stretch lowers afferent firing while reflex drive increases.
    afferentMat.opacity=.20+.42*response(t,mode);
    sensoryDot.position.copy(afferent.curve.getPointAt((travelled(t,mode)*5)%1));
    signalMat.opacity=.05+.8*early*(mode==='healthy'?(1-.56*recovery):.25);
    signalDots.forEach((dot,i)=>dot.position.copy(signal.curve.getPointAt((t*2+i/3)%1)));
    const returnFactor=response(t,mode);
    brainMat.opacity=.4+.45*returnFactor;
    brainFlowMat.color.setHex(gray?0xffffff:0xffddd2); brainFlowMat.emissiveIntensity=.08+1.2*returnFactor*returnFactor;
    brainVessels.forEach((branch,i)=>{ if(i===0)return; const distal=Math.min(1,Math.max(0,(returnFactor-.48)*2.4)); branch.mesh.material.color.setHex(gray?0x596360:0x754f58).lerp(new T.Color(gray?0xffffff:0xffddd2),distal); branch.mesh.material.emissiveIntensity=.05+1.1*distal; });
    for(const f of flows){
      const speed=f.path.kind==='venous'?returnFactor:(f.path.kind==='brain'?returnFactor: .65+.35*returnFactor);
      const distance=travelled(t,mode);
      const u=((f.path.kind==='venous'?3.3:4.3)*(f.path.kind==='arterial'?.65*t+.35*distance:distance)+f.index/f.count+f.path.offset)%1;
      const p=f.path.curve.getPointAt(u), tangent=f.path.curve.getTangentAt(u).normalize();
      f.group.position.copy(p); f.group.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),tangent);
      f.group.scale.setScalar(.7+.6*speed); f.group.visible= !((f.path.kind==='brain' || f.path.kind==='venous') && speed<.7 && f.index%2===0);
    }
    renderer.render(scene,camera);
    drawInsets({t, mode, w, h, project, flow:returnFactor, distance:travelled(t,mode), pooling});
    return project(structure);
  }
  return {draw,project};
}
