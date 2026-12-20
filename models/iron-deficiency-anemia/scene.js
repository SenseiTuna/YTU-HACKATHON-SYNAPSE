import * as THREE from 'three';

// All geometry is schematic: the paired preparations share one camera and scale.
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 4, -4, .1, 100);
  camera.position.set(0, 0, 18);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xccefff, 0x102028, 2));
  const key = new THREE.DirectionalLight(0xe2ffff, 2.4); key.position.set(-4, 7, 10); scene.add(key);
  const fill = new THREE.DirectionalLight(0x7860d6, 1.1); fill.position.set(5, -2, 6); scene.add(fill);
  const root = new THREE.Group(); scene.add(root);
  const materials = [];
  function mat(color, options = {}) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: .42, metalness: .14, ...options });
    m.userData.original = new THREE.Color(color); materials.push(m); return m;
  }
  const bone = mat(0x8ac6c4, { transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false });
  const rim = mat(0x8ce4d2, { transparent: true, opacity: .68 });
  const niche = mat(0x244950, { transparent: true, opacity: .62 });
  const cell = mat(0x64a9a5, { transparent: true, opacity: .88 });
  const nucleus = mat(0x675f9d);
  const iron = mat(0xeacb7d, { emissive: 0x584413, emissiveIntensity: .25 });
  const hb = mat(0x85e2ce, { emissive: 0x12372f, emissiveIntensity: .45 });
  function cellMaterial(color) { const m=new THREE.MeshBasicMaterial({color,vertexColors:true}); m.userData.original=new THREE.Color(color); materials.push(m); return m; }
  const healthyRbc = cellMaterial(0xb0e9df);
  const lowRbc = cellMaterial(0xd4e2de);
  const field = mat(0x29464b, { transparent: true, opacity: .38, side: THREE.DoubleSide });
  const sphere = new THREE.SphereGeometry(1, 24, 16);
  const sphereSmall = new THREE.SphereGeometry(1, 12, 8);
  function ball(parent, x, y, z, radius, material, geom = sphere) {
    const mesh = new THREE.Mesh(geom, material); mesh.position.set(x,y,z); mesh.scale.setScalar(radius); parent.add(mesh); return mesh;
  }
  function ring(parent, x, y, z, radius, material, tube = .025) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 72), material);
    m.position.set(x,y,z); parent.add(m); return m;
  }
  function line(parent, points, material, radius = .025) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, radius, 6, false), material); parent.add(m); return m;
  }
  // Biconcave surface; no cell changes size during the circulating phase.
  function discGeometry(deficient) {
    const positions = [], colors = [], indices = [], N = 48, R = 20;
    for (let side = 0; side < 2; side++) for (let j = 0; j <= R; j++) {
      const r = j / R;
      const z = (side ? -1 : 1) * (.08 + .09 * Math.pow(Math.sin(Math.PI * r), 1.4));
      const pallor = deficient ? .58 : .30;
      const center = 1 - THREE.MathUtils.smoothstep(r, pallor*.75, pallor*1.25);
      const shade = .39 + .61*center - .10*THREE.MathUtils.smoothstep(r,.82,1);
      for (let i = 0; i <= N; i++) { const a = 2*Math.PI*i/N; positions.push(r*Math.cos(a), r*Math.sin(a), z); colors.push(shade,shade,shade); }
    }
    const stride = N + 1, block = (R + 1) * stride;
    for (let s=0; s<2; s++) for (let j=0; j<R; j++) for (let i=0; i<N; i++) {
      const a=s*block+j*stride+i,b=a+1,c=a+stride,d=c+1;
      if(s===0) indices.push(a,c,b,b,c,d); else indices.push(a,b,c,b,d,c);
    }
    for(let i=0;i<N;i++){const a=R*stride+i,b=a+1,c=block+R*stride+i,d=c+1;indices.push(a,b,c,b,d,c);}
    const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3)); g.setIndex(indices); g.computeVertexNormals(); return g;
  }
  const discs = [discGeometry(false),discGeometry(true)];
  function rbc(parent,x,y,z,r, deficient, tilt=0) {
    const g = new THREE.Group(); g.position.set(x,y,z); g.rotation.z=tilt; g.rotation.x=.12; parent.add(g);
    const body = new THREE.Mesh(discs[deficient ? 1 : 0], deficient ? lowRbc : healthyRbc); body.scale.setScalar(r); g.add(body);
    return g;
  }
  // Gross cutaway: a long bone around the same marrow focus approached below.
  const macro = new THREE.Group(); root.add(macro);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.72,.83,5.6,40,1,true,0,Math.PI*1.7),bone);
  shaft.rotation.z=-.42; macro.add(shaft);
  for (const y of [-2.8,2.8]) { const end=ball(macro, y<0 ? -1.14:1.14,y,0,1.05,bone); end.scale.set(1.05,.75,.8); }
  const marrowCore = ball(macro,.97,2.16,0,.69,niche); marrowCore.scale.set(.95,.72,.55);
  for(let i=0;i<8;i++) {const a=i*Math.PI/4; line(macro,[[.97+Math.cos(a)*.53,2.16+Math.sin(a)*.38,.18],[.97+Math.cos(a+.8)*.18,2.16+Math.sin(a+.8)*.15,.24],[.97+Math.cos(a+1.7)*.5,2.16+Math.sin(a+1.7)*.35,.18]],rim,.014);}
  ring(macro, .97, 2.16, .65, .57, rim, .035);
  line(macro, [[1.38,2.55,.4],[1.8,2.85,.4],[2.35,3.04,.4]],rim,.018);
  // Marrow island with a vascular sinus and an iron store.
  const micro = new THREE.Group(); root.add(micro);
  const island = new THREE.Mesh(new THREE.SphereGeometry(1,40,24), niche); island.scale.set(3.35,1.42,.45); island.position.set(0,1.65,-.6); micro.add(island);
  for (let i=0;i<14;i++) { const a=i*2.399, r=.5+(i%4)*.58; ball(micro, Math.cos(a)*r,1.65+Math.sin(a)*r*.42,-.55,.2+(i%3)*.045,cell,sphereSmall); }
  line(micro,[[-3.7,.35,-.25],[-2,.42,-.25],[0,.31,-.25],[2,.4,-.25],[3.7,.34,-.25]],rim,.065);
  const storeShell=ball(micro,-2.3,2,.0,.60,bone); storeShell.scale.set(1,.85,.6);
  const storeDots=[];
  for(let i=0;i<15;i++){const a=i*2.4, r=.10+.10*Math.sqrt(i); storeDots.push(ball(micro,-2.3+Math.cos(a)*r,2+Math.sin(a)*r*.72,.4,.075,iron,sphereSmall));}
  const progenitor = ball(micro,-.35,1.58,.1,.85,cell); progenitor.scale.z=.55;
  const core=ball(micro,-.52,1.62,.58,.35,nucleus); core.scale.z=.55;
  const hbDots=[];
  for(let i=0;i<13;i++){const a=i*2.4,r=.35+.15*(i%3);hbDots.push(ball(micro,-.25+Math.cos(a)*r,1.58+Math.sin(a)*r,.62,.068,hb,sphereSmall));}
  const emergingHealthy=rbc(micro,1.7,1.54,.28,.37,false,1.24);
  const emergingCase=rbc(micro,1.7,1.54,.28,.27,true,1.24);
  line(micro,[[.55,1.55,.1],[.95,1.55,.1],[1.3,1.55,.1]],rim,.025);
  // Two identical field boundaries and cell placements, directly comparable.
  const smear = new THREE.Group(); root.add(smear);
  const groups=[];
  for (let side=0;side<2;side++) {
    const x=side===0?-2.0:2.0;
    const plate = new THREE.Mesh(new THREE.CircleGeometry(1.7,80),field); plate.position.set(x,-1.6,-.8); smear.add(plate);
    ring(smear,x,-1.6,-.6,1.7,rim,.024);
    const normal = new THREE.Group(), deficient = new THREE.Group(); smear.add(normal,deficient);
    const positions=[[-.88,.72],[0,.86],[.85,.63],[-1.03,-.12],[-.12,.05],[.80,-.24],[-.7,-.88],[.22,-.88],[1.02,-.84]];
    let representativeNormal, representativeLow;
    positions.forEach(([dx,dy],i)=> {const n=rbc(normal,x+dx,-1.6+dy,.15,.37,false,i*.31),d=rbc(deficient,x+dx,-1.6+dy,.15,.27,true,i*.31); if(i===4){representativeNormal=n;representativeLow=d;}});
    groups.push({normal, deficient, representativeNormal, representativeLow});
    // Paired beads denote oxygen; their end positions form a readable tissue deposit.
    const tissue = new THREE.Mesh(new THREE.BoxGeometry(2.8,.23,.12),niche); tissue.position.set(x,-3.57,-.25); smear.add(tissue);
    const oxyNormal = new THREE.Group(), oxyLow = new THREE.Group(); smear.add(oxyNormal,oxyLow);
    function oxygen(group,count){for(let i=0;i<count;i++){const p=new THREE.Group();group.add(p);ball(p,-.068,0,0,.063,hb,sphereSmall);ball(p,.068,0,0,.063,hb,sphereSmall);}}
    oxygen(oxyNormal,6); oxygen(oxyLow,3);
    groups[side].oxyNormal=oxyNormal; groups[side].oxyLow=oxyLow;
  }
  const anchors = [new THREE.Vector3(0,1.65,0),new THREE.Vector3(-2.3,2,.5),new THREE.Vector3(-.35,1.58,.7),new THREE.Vector3(.12,1.4,.7),new THREE.Vector3(2,-1.6,.2)];
  function smooth(a,b,t){t=THREE.MathUtils.clamp((t-a)/(b-a),0,1);return t*t*(3-2*t);}
  function render({ phase=0, healthy=false, zoom=1, pan=0, gray=false, structure=0, yaw=0, opacity=.45 }={}) {
    phase=THREE.MathUtils.clamp(phase,0,1);
    const w=Math.max(1,canvas.clientWidth), h=Math.max(1,canvas.clientHeight);
    const ratio = renderer.getPixelRatio();
    if (canvas.width !== Math.floor(w*ratio) || canvas.height !== Math.floor(h*ratio)) renderer.setSize(w,h,false);
    const aspect=w/h, halfH=Math.max(4.5, 5.3/aspect)/Math.max(.5,zoom);
    camera.left=-halfH*aspect; camera.right=halfH*aspect; camera.top=halfH; camera.bottom=-halfH;
    camera.position.y=pan*3; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    root.rotation.y=THREE.MathUtils.clamp(yaw,-.45,.45);
    bone.opacity=THREE.MathUtils.clamp(opacity, .08, .85);
    const approach=smooth(.04,.22,phase), reveal=smooth(.66,.82,phase);
    macro.visible=approach<.98; macro.scale.setScalar(1+approach*1.4); macro.position.set(-.97*approach*1.4,-2.16*approach*1.4,0);
    micro.visible=approach>.01; micro.scale.setScalar(.82+.18*approach);
    smear.visible=reveal>.03; smear.scale.setScalar(.88+.12*reveal);
    const depletion=healthy?0:smooth(.24,.48,phase);
    storeDots.forEach((dot,i)=>dot.visible=i<Math.round(15-12*depletion));
    const acc=smooth(.45,.7,phase); const hbCount=Math.round(acc*(healthy?13:5));
    hbDots.forEach((dot,i)=>dot.visible=i<hbCount);
    const travel=smooth(.69,.80,phase), carry=smooth(.80,.88,phase);
    emergingHealthy.visible=phase>.66&&phase<.80&&healthy; emergingCase.visible=phase>.66&&phase<.80&&!healthy;
    for(const emerging of [emergingHealthy,emergingCase]) emerging.position.set(1.7+.18*travel+.12*carry*travel,1.54-3.09*travel,.28-.13*travel);
    groups[0].normal.visible=true; groups[0].deficient.visible=false; groups[0].oxyNormal.visible=true; groups[0].oxyLow.visible=false;
    groups[1].normal.visible=healthy; groups[1].deficient.visible=!healthy; groups[1].oxyNormal.visible=healthy; groups[1].oxyLow.visible=!healthy;
    groups[1].representativeNormal.visible=phase>=.80; groups[1].representativeLow.visible=phase>=.80;
    // Markers approach, ride with the same cell, then descend into tissue.
    const load=smooth(.70,.80,phase), release=smooth(.88,1,phase);
    groups.forEach((group,side)=>{
      const x=side===0?-2:2, cx=x-.12+.12*carry, cy=-1.55;
      group.representativeNormal.position.x=x-.12+.12*carry;
      group.representativeLow.position.x=x-.12+.12*carry;
      for(const oxygen of [group.oxyNormal,group.oxyLow]) {
        oxygen.visible=oxygen.visible && phase>=.7;
        const count=oxygen.children.length;
        oxygen.children.forEach((pair,i)=>{
          const angle=2*Math.PI*i/count, radius=oxygen===group.oxyNormal?.32:.23;
          const sx=cx+Math.cos(angle)*radius, sy=cy+Math.sin(angle)*radius;
          const tx=x+(i-(count-1)/2)*.38;
          pair.position.set(THREE.MathUtils.lerp(sx,tx,release),THREE.MathUtils.lerp(sy+.65*(1-load),-3.57,release),.4);
        });
      }
    });
    for(const m of materials){ if(gray){const c=m.userData.original; const v=.2126*c.r+.7152*c.g+.0722*c.b; m.color.setRGB(v,v,v);}else m.color.copy(m.userData.original); }
    renderer.render(scene,camera);
    const p=anchors[THREE.MathUtils.clamp(Math.round(structure),0,4)].clone();
    if(structure===0 && approach<.5) p.set(.97*(1+approach*1.4)-.97*approach*1.4,2.16*(1+approach*1.4)-2.16*approach*1.4,.65);
    if(structure===3 && hbCount) p.copy(hbDots[0].position);
    if(structure===4) p.copy((healthy ? groups[1].representativeNormal : groups[1].representativeLow).position);
    p.applyMatrix4(root.matrixWorld);
    p.project(camera);
    return {x:THREE.MathUtils.clamp((p.x+1)/2,0,1),y:THREE.MathUtils.clamp((1-p.y)/2,0,1)};
  }
  function dispose(){ scene.traverse(o=>{if(o.geometry)o.geometry.dispose();}); materials.forEach(m=>m.dispose()); renderer.dispose(); }
  return {render,dispose};
}
