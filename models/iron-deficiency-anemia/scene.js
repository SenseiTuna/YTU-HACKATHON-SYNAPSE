import * as THREE from 'three';

import femur from './femur.json';

// The paired preparations share one camera and scale.
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 4, -4, .1, 100);
  camera.position.set(0, 0, 18);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xfff5ef, 0x6e4950, 1.66));
  const key = new THREE.DirectionalLight(0xfff3ec, 2.1); key.position.set(-4, 7, 10); scene.add(key);
  const fill = new THREE.DirectionalLight(0xc2dbef, .78); fill.position.set(5, -2, 6); scene.add(fill);
  const root = new THREE.Group(); scene.add(root);
  const materials = [];
  function mat(color, options = {}) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: .62, metalness: .015, ...options });
    m.userData.original = new THREE.Color(color); materials.push(m); return m;
  }
  const bone = mat(0xd6c5ae, { transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false });
  const rim = mat(0xd1bda9, { transparent: true, opacity: .68 });
  const niche = mat(0x6f3547, { transparent: true, opacity: .62 });
  const cell = mat(0xb685a5, { transparent: true, opacity: .96 });
  const nucleus = mat(0x563464);
  const iron = mat(0xeacb7d, { emissive: 0x584413, emissiveIntensity: .25 });
  const hb = mat(0xffb5a5, { emissive: 0x56241c, emissiveIntensity: .45 });
  const erythrocyte = mat(0xffffff,{vertexColors:true,roughness:.50});
  const marrowCell = mat(0xb66e82), phagocyte = mat(0x9b715d);
  const cytoplasm = mat(0xa08ebf), pyknotic = mat(0x472440);
  const capillary = mat(0x8f4855,{transparent:true,opacity:.55,depthWrite:false});
  const oxygenMarker = mat(0x9dd5df);
  const field = mat(0x572f3b, { transparent: true, opacity: .38, side: THREE.DoubleSide });
  // Low-amplitude stain relief stays attached to each cell during rotation.
  for(const paint of [nucleus,pyknotic,cytoplasm,marrowCell,phagocyte,cell,niche]){
    paint.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 localCell;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nlocalCell=position;');
      shader.fragmentShader='varying vec3 localCell;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 q=localCell*23.0;
        vec3 grain=sin(q+1.67*sin(q.yzx*.81))+sin(q.zxy*2.47+sin(q)*3.62);
        diffuseColor.rgb*=.93+.092*dot(grain,vec3(.75,.74,.75))+.05*sin(q.x*6.2+grain.y*5.);
      `);
    };
  }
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
  // Closed biconcave surface. Thickness and the optical clearing vary together.
  // The small set of profiles gives the deficient field a broader size distribution.
  const pigments = [];
  function discGeometry(clear, oval, skew) {
    const xyz=[], rgba=[], gray=[], indices=[], N=52, R=30;
    const rimColor=new THREE.Color(0xc94248), centreColor=new THREE.Color(0xffe2cd);
    const col=new THREE.Color();
    for(let j=0;j<=R;j++){
      const theta=Math.PI*j/R, r=Math.sin(theta), r2=r*r;
      const centre=1-THREE.MathUtils.smoothstep(r,clear*.58,clear*1.31);
      const z=Math.cos(theta)*(.106+1.19*r2-.68*r2*r2)*(1-.52*centre*clear);
      for(let i=0;i<N;i++){
        const a=2*Math.PI*i/N, wave=1+skew*(.7*Math.sin(3*a+.34)+.3*Math.sin(5*a));
        xyz.push(oval*r*wave*Math.cos(a),r*wave*Math.sin(a)/oval,z);
        col.copy(rimColor).lerp(centreColor,.04+.88*centre+.075*clear)
          .multiplyScalar(1-.25*r2**9+.019*Math.sin(i*2.7+j*3.51));
        rgba.push(col.r,col.g,col.b);
        const y=.2126*col.r+.7152*col.g+.0722*col.b;
        gray.push(y,y,y);
        if(j<R){
          const a=j*N+i,b=j*N+(i+1)%N;
          indices.push(a,a+N,b,b,a+N,b+N);
        }
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    const rgb=new THREE.Float32BufferAttribute(rgba,3);
    geo.setAttribute('color',rgb);geo.setIndex(indices);geo.computeVertexNormals();
    pigments.push([geo,rgb,new THREE.Float32BufferAttribute(gray,3)]);
    return geo;
  }
  const discs=[
    discGeometry(.31,1.01,.009),discGeometry(.34,1.04,.013),
    discGeometry(.61,1.04,.025),discGeometry(.67,1.09,.03),
    discGeometry(.51,1.02,.017),discGeometry(.58,1.32,.034),
  ];
  function rbc(parent,x,y,z,r, deficient, tilt=0, index=0) {
    const g = new THREE.Group();g.position.set(x,y,z);parent.add(g);
    const profile=deficient?[2,3,4,5,2,3,2,4,3][index]:index%2;
    const ratio=deficient?[.94,.82,1.18,.93,1,.88,1.07,1.18,.9][index]:1+.038*Math.sin(3.67*index);
    const body = new THREE.Mesh(discs[profile],erythrocyte);
    body.scale.setScalar(r*ratio);
    body.rotation.set(.105+.18*Math.sin(index*5),.087*Math.cos(index*3),tilt);
    g.add(body);
    return g;
  }
  // HRAF0911 in the body frame, +X medial in this right femur.
  // Preserve the original surface. The cutaway and trabeculae are illustrative.
  const macro = new THREE.Group(); root.add(macro);
  function unpackSurface(part) {
    const { vertexCount, indexCount, data, bounds } = part;
    const packed = new DataView(Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer);
    const positions = new Float32Array(3 * vertexCount);
    const triangles = new Uint16Array(indexCount);
    const focus = [-.146, .763, -.083]; // proximal metaphysis, below the neck
    for (let i = 0; i < positions.length; i++) {
      const axis = i % 3;
      const value = packed.getUint16(2 * i, true) / 65535;
      positions[i] = (THREE.MathUtils.lerp(bounds[axis], bounds[axis+3], value) - focus[axis]) * 17.65;
    }
    for (let i = 0, index = 0; i < indexCount; i++) {
      index = (index + packed.getUint16(6 * vertexCount + 2 * i, true)) & 65535;
      triangles[i] = index;
    }
    const surface = new THREE.BufferGeometry();
    surface.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    surface.setIndex(new THREE.BufferAttribute(triangles, 1));
    surface.computeVertexNormals();
    return surface;
  }
  bone.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 localBone;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nlocalBone=position;');
    shader.fragmentShader = 'varying vec3 localBone;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      if (localBone.z > 0.0 && length(localBone.xy) < .285) discard;`);
  };
  const proximal = new THREE.Group();
  proximal.position.set(.97, 2.16, 0);
  proximal.rotation.z = -.42;
  macro.add(proximal);
  const cartilage = mat(0xbac6c8, {transparent:true, opacity:.32, side:THREE.DoubleSide, depthWrite:false});
  for (const part of femur.meshes) {
    proximal.add(new THREE.Mesh(unpackSurface(part), part.id==='HRAF0914' ? cartilage : bone));
  }
  ball(proximal, 0, 0, -.04, 1, niche).scale.set(.31, .36, .22);
  // A connected lattice across the small anterior viewing window.
  const node = (x, y) => {
    const phase = 23*x + 11*y;
    const u = .091*x + .023*Math.sin(phase);
    const v = .096*y + .021*Math.cos(phase*1.7);
    return [u, v, .2 - .67*(u*u+v*v) + .013*Math.cos(phase)];
  };
  for (let y=-3; y<=3; y++) for (let x=-3; x<=3; x++) {
    if (x*x+y*y > 10) continue;
    const a = node(x, y);
    for (const [i,j] of [[x+1,y],[x+(x*y%3===1 ? 1 : 0),y+1]]) {
      if (i*i+j*j > 10 || (x*7+y*3)%5 === 2) continue;
      const b = node(i,j);
      line(proximal,[a,[(a[0]+b[0])/2+.009,(a[1]+b[1])/2,a[2]+.009],b],rim,.009);
    }
  }
  ring(proximal, 0, 0, .37, .29, rim, .019);
  // Marrow island with a vascular sinus and an iron store.
  const micro = new THREE.Group(); root.add(micro);
  const island = new THREE.Mesh(new THREE.SphereGeometry(1,40,24), niche); island.scale.set(3.35,1.42,.45); island.position.set(0,1.65,-.6); micro.add(island);
  // Erythroblastic island: erythroblasts touch a single irregular central
  // macrophage. Later precursors have less cytoplasm and denser, smaller nuclei.
  const storeShell=ball(micro,-1.88,1.73,-.04,.81,phagocyte);
  storeShell.scale.set(.84,.71,.35);
  for(let i=0;i<11;i++){
    const a=2*Math.PI*i/11+.1, x=-1.88+1.07*Math.cos(a), y=1.73+.935*Math.sin(a);
    const size=.251+.071*(1+Math.sin(2.93*i));
    line(micro,[[-1.88,1.73,-.02],[x-.34*Math.cos(a+.31),y-.41*Math.sin(a+.31),-.035],[x,y,-.04]],phagocyte,.114);
    if(i===0||i===10)continue;
    ball(micro,x,y,.07,size,i%3===0?marrowCell:cell).scale.z=.79;
    ball(micro,x-.03,y+.018,.238,size*(.39+.27*(size-.25)/.145),nucleus).scale.z=.69;
  }
  for(let i=0;i<19;i++){
    const a=i*2.4, x=1.48+1.25*Math.cos(a), y=1.69+.96*Math.sin(a);
    if(x<.46||Math.abs(y-1.54)<.55)continue;
    ball(micro,x,y,-.4,.218,i%2?marrowCell:cell).scale.z=.64;
    ball(micro,x+.035,y,-.242,.111,nucleus,sphereSmall);
  }
  ball(micro,-2.19,1.5,.36,.23,nucleus).scale.set(.246,.165,.105);
  const sinus=[[-3.51,.31,-.25],[-2,.4,-.25],[0,.26,-.25],[2,.39,-.25],[3.53,.28,-.25]];
  line(micro,sinus,capillary,.171);
  for(const side of [-1,1])line(micro,sinus.map(([x,y,z])=>[x,y+.155*side,z+.099]),rim,.014);
  const transitCells=Array.from({length:6},(_,i)=>rbc(micro,0,0,-.212,.117,false,i*.23));
  const storeDots=[];
  for(let i=0;i<15;i++){
    const a=i*2.4,r=.099+.10*Math.sqrt(i);
    storeDots.push(ball(micro,-1.75+Math.cos(a)*r,1.88+Math.sin(a)*r*.76,.45,.073,iron,sphereSmall));
  }
  const progenitor=ball(micro,-.35,1.58,.1,.85,cytoplasm);
  const core=ball(micro,-.52,1.62,.58,.35,pyknotic);
  const later = new THREE.Group();micro.add(later);
  for(let j=0;j<3;j++){
    const x=1.72+.46*j,y=1.69-.2*j;
    ball(later,x,y,.03,.305-.034*j,j?marrowCell:cell).scale.z=.19;
    ball(later,x-.041*j,y,.187,.168-.04*j,nucleus).scale.z=.096;
  }
  const hbDots=[];
  for(let i=0;i<13;i++)hbDots.push(ball(micro,0,0,0,.068,hb,sphereSmall));
  const emergingHealthy=rbc(micro,1.7,1.54,.28,.37,false,1.24);
  const emergingCase=rbc(micro,1.7,1.54,.28,.27,true,1.24);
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
    positions.forEach(([dx,dy],i)=> {const n=rbc(normal,x+dx,-1.6+dy,.15,.37,false,i*.31,i),d=rbc(deficient,x+dx,-1.6+dy,.15,.27,true,i*.31,i); if(i===4){representativeNormal=n;representativeLow=d;}});
    groups.push({normal, deficient, representativeNormal, representativeLow});
    // Paired beads denote oxygen; their end positions form a readable tissue deposit.
    const tissue = new THREE.Mesh(new THREE.BoxGeometry(2.8,.23,.12),niche); tissue.position.set(x,-3.57,-.25); smear.add(tissue);
    const oxyNormal = new THREE.Group(), oxyLow = new THREE.Group(); smear.add(oxyNormal,oxyLow);
    function oxygen(group,count){for(let i=0;i<count;i++){const p=new THREE.Group();group.add(p);ball(p,-.068,0,0,.058,oxygenMarker,sphereSmall);ball(p,.068,0,0,.058,oxygenMarker,sphereSmall);}}
    oxygen(oxyNormal,6); oxygen(oxyLow,3);
    groups[side].oxyNormal=oxyNormal; groups[side].oxyLow=oxyLow;
  }
  const anchors = [new THREE.Vector3(0,1.65,0),new THREE.Vector3(-1.75,1.88,.5),new THREE.Vector3(-.35,1.58,.7),new THREE.Vector3(.12,1.4,.7),new THREE.Vector3(2,-1.6,.2)];
  function smooth(a,b,t){t=THREE.MathUtils.clamp((t-a)/(b-a),0,1);return t*t*(3-2*t);}
  function render({ phase=0, healthy=false, zoom=1, pan=0, gray=false, structure=0, yaw=0, opacity=.45 }={}) {
    phase=THREE.MathUtils.clamp(phase,0,1);
    const w=Math.max(1,canvas.clientWidth), h=Math.max(1,canvas.clientHeight);
    const ratio = renderer.getPixelRatio();
    if (canvas.width !== Math.floor(w*ratio) || canvas.height !== Math.floor(h*ratio)) renderer.setSize(w,h,false);
    const aspect=w/h, halfH=Math.max(4.12-1.54*smooth(.2,.29,phase)*(1-smooth(.59,.72,phase)), 4.22/aspect)/Math.max(.5,zoom);
    camera.left=-halfH*aspect; camera.right=halfH*aspect; camera.top=halfH; camera.bottom=-halfH;
    camera.position.y=pan*3+1.47*smooth(.2,.29,phase)*(1-smooth(.59,.72,phase)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    root.rotation.y=THREE.MathUtils.clamp(yaw,-.45,.45);
    bone.opacity=THREE.MathUtils.clamp(opacity, .08, .85);
    const approach=smooth(.04,.22,phase), reveal=smooth(.66,.82,phase);
    macro.visible=approach<.54;
    macro.scale.setScalar(1+approach*1.4);
    macro.position.set(-.97*approach*1.4,-2.16*approach*1.4,0);
    const magnification=smooth(.53,1,approach);
    micro.visible=approach>=.54;
    micro.scale.setScalar(.17+.83*magnification);
    micro.position.set(.97*(1-magnification), 1.885*(1-magnification), 0);
    smear.visible=reveal>.03; smear.scale.setScalar(.88+.12*reveal);
    transitCells.forEach((body,i)=>{const x=-3.25+6.5*((phase*.85+i/6)%1);body.position.set(x,.33-.066*Math.cos(1.54*x),-.055);body.rotation.x=.51;});
    const depletion=healthy?0:smooth(.24,.48,phase);
    storeDots.forEach((dot,i)=>dot.visible=i<Math.round(15-12*depletion));
    const acc=smooth(.45,.7,phase); const hbCount=Math.round(acc*(healthy?13:5));
    const mature=smooth(.41,.696,phase), extrude=smooth(.585,.688,phase);
    later.scale.setScalar(.38+.62*smooth(.13,.36,phase));
    later.position.x=2.12*(1-later.scale.x);
    later.position.y=1.47*(1-later.scale.x);
    const cx=-.35+1.19*mature, cy=1.58+.041*Math.sin(Math.PI*mature);
    const r=.82-mature*(healthy?.355:.458);
    progenitor.position.set(cx,cy,.1);
    progenitor.scale.set(r,r*.95,r*.57);
    cytoplasm.userData.original.setHex(0x9b84bd).lerp(new THREE.Color(0xe18b88),mature*(healthy?1:.52));
    const nr=.459-.286*mature;
    core.position.set(cx-.127-.57*extrude,cy+.035,.465-.114*mature);
    core.scale.set(nr,nr*.98,nr*.63);
    hbDots.forEach((dot,i)=>{
      const a=i*2.4,d=.66+.112*Math.cos(i*3);
      dot.visible=i<hbCount&&phase<.698;
      dot.position.set(cx+Math.cos(a)*r*d,cy+Math.sin(a)*r*d,.193+.45*r);
      dot.scale.setScalar(.037+.032*(1-mature));
    });
    // The expelled nucleus stays in the marrow. Only the enucleated cell leaves.
    const engulf=smooth(.696,.80,phase);
    core.position.x-=1.88*engulf;
    core.position.z-=.29*engulf;
    core.scale.multiplyScalar(1-engulf);
    progenitor.visible=phase<.699;
    anchors[2].copy(progenitor.position);anchors[3].copy(progenitor.position);
    const travel=smooth(.699,.80,phase), carry=smooth(.80,.88,phase);
    emergingHealthy.visible=phase>=.699&&phase<.80&&healthy; emergingCase.visible=phase>=.699&&phase<.80&&!healthy;
    for(const emerging of [emergingHealthy,emergingCase]){
      emerging.position.set(.84+1.04*travel,1.58-3.13*travel,.28-.13*travel);
      emerging.rotation.x=.75*Math.sin(Math.PI*travel);
    }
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
    for(const [geo,rgb,mono] of pigments)geo.setAttribute('color',gray?mono:rgb);
    for(const m of materials){ if(gray){const c=m.userData.original; const v=.2126*c.r+.7152*c.g+.0722*c.b; m.color.setRGB(v,v,v);}else m.color.copy(m.userData.original); }
    renderer.render(scene,camera);
    const p=anchors[THREE.MathUtils.clamp(Math.round(structure),0,4)].clone();
    if(structure===0 && macro.visible) p.set(.97, 2.16, .37*macro.scale.z);
    else if(structure===0) p.applyMatrix4(micro.matrix);
    if(structure===3 && hbCount && phase<.698)p.copy(hbDots[0].position);
    if((structure===2||structure===3)&&phase>=.699)p.copy((healthy?emergingHealthy:emergingCase).position);
    if(structure===4) p.copy((healthy ? groups[1].representativeNormal : groups[1].representativeLow).position);
    p.applyMatrix4(root.matrixWorld);
    p.project(camera);
    return {x:THREE.MathUtils.clamp((p.x+1)/2,0,1),y:THREE.MathUtils.clamp((1-p.y)/2,0,1)};
  }
  function dispose(){ scene.traverse(o=>{if(o.geometry)o.geometry.dispose();}); materials.forEach(m=>m.dispose()); renderer.dispose(); }
  return {render,dispose};
}
