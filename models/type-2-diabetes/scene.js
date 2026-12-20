import * as THREE from 'three';

const TAU = Math.PI * 2;
const mix = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
const ramp = (v, a, b) => THREE.MathUtils.smoothstep(v, a, b);
const fract = x => x - Math.floor(x);
const vec = p => new THREE.Vector3(...p);
const palette = {
  gland: '#80aba6', glandDark: '#466d6d', duct: '#d3dfc9', duodenum: '#526b81',
  islet: '#80c8b7', beta: '#8ccaba', otherCell: '#a294ae', nucleus: '#386d71',
  vessel: '#637b9b', endothelium: '#a9b4cd', blood: '#be7d93',
  fiber: '#697b92', fiberCut: '#334559', sarcolemma: '#a6c6bd', stripe: '#65728b',
  insulin: '#c6a5ff', glucose: '#f2d9a0', transporter: '#6de4c1', receptor: '#96a5d7',
  liver: '#927f99', locator: '#b4efce',
};

function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({color, roughness:.69, metalness:.04, side:THREE.DoubleSide, ...options});
}
function mesh(parent, geometry, mat, position = [0,0,0]) {
  const m = new THREE.Mesh(geometry, mat);
  m.position.set(...position);
  parent.add(m);
  return m;
}
function group(parent, name) {
  const g = new THREE.Group();
  g.name = name;
  parent.add(g);
  return g;
}
function surface(columns, rows, sample, tint) {
  const positions = [], indices = [], colors = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const u = i/columns, v = j/rows;
      positions.push(...sample(u,v));
      if (tint) colors.push(...tint(u,v).toArray());
      if (i < columns && j < rows) {
        const a = j*(columns+1)+i, b = a+columns+1;
        indices.push(a, a+1, b, a+1, b+1, b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  if (tint) g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
function tube(parent, points, radius, mat, segments=32) {
  const c = new THREE.CatmullRomCurve3(points.map(vec));
  return mesh(parent,new THREE.TubeGeometry(c,segments,radius,7,false),mat);
}
function sphere(parent, geometry, mat, p, scale) {
  const m = mesh(parent,geometry,mat,p);
  m.scale.set(...scale);
  return m;
}
function ring(parent, center, rx, ry, mat, thickness=.012) {
  const points = Array.from({length:49},(_,i)=>{
    const a = i*TAU/48;
    return [center[0]+rx*Math.cos(a),center[1]+ry*Math.sin(a),center[2]];
  });
  return tube(parent,points,thickness,mat,48);
}
function makeBloodCell() {
  return surface(32,18,(u,v)=>{
    const a=u*TAU,b=v*Math.PI, r=Math.sin(b);
    return [r*Math.cos(a),r*Math.sin(a),Math.cos(b)*(.21+.35*r*r)];
  });
}
function glandPoint(u,a,outer=1) {
  const head = Math.exp(-((u-.20)**2)/.027);
  const taper = Math.max(.008,Math.sin(Math.PI*u))**.40;
  const y = -.10+.60*u-.36*head+.12*Math.sin(2.4*Math.PI*u);
  const ry = (.39+.50*head-.14*u)*taper, rz=(.32+.33*head-.12*u)*taper;
  const small = .053*Math.sin(27*u+3*Math.sin(2*a))+.031*Math.cos(49*u+5*a)+.011*Math.cos(91*u-7*a);
  return [-2.00+4.35*u, y+outer*ry*(1+small)*Math.sin(a), outer*rz*(1+small)*Math.cos(a)];
}

function makeOrgan(parent, shared, anchors) {
  const g = group(parent,'Pancreas and descending duodenum');
  const low = new THREE.Color(palette.glandDark), high = new THREE.Color(palette.gland);
  const capsule = mesh(g,surface(136,60,(u,v)=>glandPoint(u,v*TAU), (u,v)=>{
    const a=v*TAU;
    const relief=.5+.5*Math.sin(36*u+2*Math.sin(a*3)) * Math.cos(a*5+9*u);
    return low.clone().lerp(high,.47+.44*relief);
  }),material('#ffffff',{vertexColors:true}));
  const lobules = material('#81a69c');
  // Lobules follow the gland's taper rather than projecting beyond its envelope.
  for (let row=0;row<3;row++) {
    for(let i=0;i<19;i++) {
      const u=.058+i*.048+row*.006, a=(row-1)*.55+.20*Math.sin(i*2.45+row);
      const p=glandPoint(u,a,.98);
      const size=(.10+.044*(1+Math.sin(i*1.45+row)))*(1-.34*u);
      const l=sphere(g,shared.bead,lobules,p,[size*1.16,size*.77,size*.40]);
      l.rotation.z=.37*Math.sin(i+row);
    }
  }
  const d=material(palette.duodenum);
  // The descending limb embraces the head. Use that same curve for the meal markers.
  const duodenum=tube(g,[[-2.44,1.27,-.18],[-2.09,.94,-.20],[-2.13,.61,-.15],[-2.17,.28,-.08],[-2.12,-.23,-.05],[-2.07,-.78,-.02],[-1.70,-1.15,-.04],[-.94,-1.14,-.12],[-.55,-.92,-.22]],.217,d,59);
  const duodenalAxis=duodenum.geometry.parameters.path;
  const duct=material(palette.duct,{transparent:true,opacity:.66});
  const main=Array.from({length:19},(_,i)=>{const u=.075+i*.047;const p=glandPoint(u,.00,1.017);p[1]-=.085;return p;});
  // Continue the projected main duct to the medial wall of D2, independently of islet secretion.
  const papilla=duodenalAxis.getPoint(.5);
  papilla.x+=.19;
  tube(g,[papilla.toArray(),[-1.89,-.25,.167],[-1.80,-.29,.284],...main],.027,duct,54);
  for(let i=2;i<17;i+=2) {
    const p=main[i],u=.075+i*.047,a=i%4===0?.70:-.66;
    tube(g,[p,glandPoint(u+.015,a*.45,1.019),glandPoint(u+.008,a,1.012)],.013,duct,10);
  }
  const focusPoint=glandPoint(.56,.5,1.06);
  const locator=material(palette.locator,{emissive:palette.locator,emissiveIntensity:.22});
  ring(g,focusPoint,.165,.151,locator,.012);
  sphere(g,shared.bead,shared.beta,focusPoint,[.057,.053,.048]);
  anchors.set('pancreas',{g,pos:vec(glandPoint(.30,.43,1.035))});
  anchors.set('organ-islet',{g,pos:vec(focusPoint)});
  return {g,capsule,focusPoint,duodenalAxis};
}

const bloodY = x => .31+.045*Math.sin(1.4*x)-.025*x;
const membraneY = x => -.42+.055*Math.sin(x*.84+.18);
const channelXs=[-.96,-.20,.58,1.38,2.18];

function makeVessel(g, shared) {
  const wallR=.275, length=6.7;
  function point(u,v) {
    const x=(u-.5)*length,a=mix(.70,TAU-.70,v);
    return [x,bloodY(x)+wallR*Math.sin(a),-.03+wallR*Math.cos(a)];
  }
  const inner = mesh(g,surface(67,35,point),material(palette.vessel,{transparent:true,opacity:.34,depthWrite:false}));
  const edge=material(palette.endothelium,{transparent:true,opacity:.78});
  [0,1].forEach(v=>tube(g,Array.from({length:41},(_,i)=>point(i/40,v)),.020,edge,40));
  [-1,1].forEach(side=>{
    const u=side===1?1:0;
    tube(g,Array.from({length:38},(_,i)=>point(u,i/37)),.021,edge,37);
  });
  // Elongated endothelial nuclei remain in the far capillary wall.
  for(let i=0;i<9;i++) {
    const x=-3.11+i*.77;
    sphere(g,shared.bead,shared.endothelial,[x,bloodY(x)+(i%2?.22:-.22),-.045],[.126,.027,.056]);
  }
  return inner;
}
function makeFiber(g, shared, anchors) {
  const xmin=-3.22,xmax=3.22;
  const myofibril=material('#536682'), zdisc=material('#8792a7',{transparent:true,opacity:.63});
  const slab=mesh(g,surface(73,40,(u,v)=>{
    const x=mix(xmin,xmax,u), a=mix(.03,TAU-.03,v);
    return [x,membraneY(x)-.59+.59*Math.cos(a),-.28+.50*Math.sin(a)];
  }),material(palette.fiberCut));
  const rim=material(palette.sarcolemma);
  const membrane=mesh(g,surface(70,8,(u,v)=>{
    const x=mix(xmin,xmax,u);
    return [x,membraneY(x)-v*.084,-.16+.53*v];
  }),material(palette.sarcolemma));
  const boundary=Array.from({length:48},(_,i)=>{
    const x=mix(xmin,xmax,i/47);return [x,membraneY(x)-.087,.375];
  });
  tube(g,boundary,.015,rim,48);
  for (let j=0;j<5;j++) {
    const y=-.83-j*.146,z=.29-j*.009;
    const points=Array.from({length:39},(_,i)=>{
      const x=mix(xmin+.015,xmax-.015,i/38);return [x,y+.049*Math.sin(x*.85+.18)+.009*Math.sin(6*x+j*.45),z];
    });
    tube(g,points,.051,myofibril,45);
    // Repeating paired bands mark the long axis of the myofibrils.
    for(let i=0;i<21;i++) {
      const x=-3.09+i*.302;
      sphere(g,shared.bead,zdisc,[x,y+.049*Math.sin(x*.85+.18)+.009*Math.sin(6*x+j*.45),z+.025],[.016,.052,.032]);
    }
  }
  const perinuclear=material('#8a839f');
  for (const x of [-2.47,2.63]) sphere(g,shared.bead,perinuclear,[x,membraneY(x)-.19,.22],[.25,.076,.062]);
  anchors.set('muscle',{g,pos:vec([1.53,-1.14,.34])});
  anchors.set('membrane',{g,pos:vec([2.53,membraneY(2.53),.30])});
  return {slab,membrane};
}
function makeIslet(g,shared,anchors) {
  const center=[-1.95,1.22,-.06];
  const island=group(g,'Insula pancreatica');
  island.position.set(...center);
  const boundary=mesh(island,shared.bead,material('#7faa9d',{transparent:true,opacity:.10,depthWrite:false}),[0,-.015,-.08]);
  boundary.scale.set(.96,.67,.47);
  const cells=[], granules=[];
  const cellCenters=[[.00,.17,.18],[-.35,.14,.10],[.35,.10,.12],[-.59,-.15,.05],[-.17,-.16,.21],[.23,-.20,.19],[.61,-.08,.01],[-.32,.43,-.12],[.15,.43,-.08],[.58,.23,-.15],[-.68,.15,-.13],[-.50,-.37,-.11],[.04,-.40,-.14],[.44,-.36,-.11]];
  for(let i=0;i<cellCenters.length;i++) {
    const [x,y,z]=cellCenters[i],beta=i%4!==3,r=.245+.023*Math.sin(3.7*i);
    const cell=sphere(island,shared.bead,beta?shared.beta:shared.otherCell,[x,y,z],[r*1.05,r,r*.74]);
    cells.push(cell);
    sphere(island,shared.bead,shared.nucleus,[x+.018,y+.017,z+.128],[r*.39,r*.36,r*.22]);
    if(beta) for(let k=0;k<3;k++) {
      const a=k*TAU/3+i,rho=r*.65;
      granules.push(sphere(island,shared.bead,shared.granule,[x+rho*Math.cos(a),y+rho*Math.sin(a),z+.118],[.033,.033,.027]));
    }
  }
  const vessel=material('#768caa');
  tube(island,[[-.70,-.77,-.04],[-.77,-.39,.02],[-.55,-.17,.23],[-.35,.03,.28],[-.20,.34,.13],[-.05,.50,-.04]],.063,vessel);
  tube(island,[[.55,-.79,-.02],[.60,-.55,.04],[.50,-.31,.17],[.29,-.12,.36],[.16,.055,.37]],.066,vessel);
  anchors.set('islet',{g:island,pos:vec([-.55,.18,.17])});
  anchors.set('beta',{g:island,pos:vec([.23,-.20,.35])});
  return {boundary,cells,granules,island};
}

function buildSymbols(shared) {
  const insulinShape = new THREE.Group();
  for(const [x,y,size] of [[-.042,.014,.056],[.037,.027,.048],[.027,-.032,.036]]) {
    sphere(insulinShape,shared.bead,shared.insulin,[x,y,0],[size,size*.88,size*.82]);
  }
  const bridge=material(palette.insulin,{emissive:palette.insulin,emissiveIntensity:.11});
  tube(insulinShape,[[-.043,.014,.002],[.003,-.004,.013],[.039,.027,0]],.024,bridge,6);
  const glucoseShape = new THREE.Group();
  const bead=mesh(glucoseShape,new THREE.CylinderGeometry(.067,.067,.059,6),shared.glucose);
  bead.rotation.x=Math.PI*.43;
  bead.rotation.z=.14;
  return {insulinShape,glucoseShape};
}
function makeReceptors(g,shared,anchors) {
  const xs=[-.57,.93,2.63];
  const receptorMaterial=material(palette.receptor);
  xs.forEach(x=>{
    const y=membraneY(x),z=.28;
    for(const side of [-1,1]){
      tube(g,[[x+side*.042,y-.09,z],[x+side*.042,y+.045,z],
        [x+side*.113,y+.152,z],[x+side*.093,y+.190,z]],.024,receptorMaterial,15);
    }
  });
  anchors.set('receptor',{g,pos:vec([.93,membraneY(.93)+.13,.29])});
  const slots=channelXs.map((x,i)=>{
    const carrier=group(g,'GLUT4 storage vesicle and transporter');
    const body=group(carrier,'GLUT4');
    for(const s of [-1,1]) {
      const m=sphere(body,shared.bead,shared.transporter,[s*.078,.002,0],[.045,.107,.065]);
      m.rotation.z=s*.12;
    }
    const envelope=mesh(carrier,shared.bead,shared.vesicle,[0,-.006,-.046]);
    envelope.scale.set(.139,.137,.099);
    ring(carrier,[0,-.006,.00],.129,.118,shared.vesicleRim,.012);
    const storage=[x+.10*Math.sin(i*2),membraneY(x)-.52-.045*(i%2),.47];
    return {x,carrier,envelope,ring:carrier.children[2],storage};
  });
  anchors.set('glut4',{g:slots[2].carrier,pos:vec([.075,.016,.025])});
  return slots;
}
function makeLiver(shared,symbols) {
  const scene = new THREE.Scene();
  const g=group(scene,'Hepatic glucose output');
  const shape=new THREE.Shape();
  shape.moveTo(-.98,-.32);shape.bezierCurveTo(-1.04,.28,-.80,.58,-.45,.57);
  shape.bezierCurveTo(-.05,.60,.26,.36,.96,.32);
  shape.bezierCurveTo(.71,.08,.34,-.17,.02,-.23);
  shape.bezierCurveTo(-.27,-.37,-.52,-.57,-.73,-.67);
  shape.bezierCurveTo(-.84,-.59,-.92,-.46,-.98,-.32);
  const organ=mesh(g,new THREE.ExtrudeGeometry(shape,{depth:.11,bevelThickness:.065,bevelSize:.06,bevelSegments:4,steps:1}),
    material(palette.liver));
  organ.position.set(-.025,-.10,-.17);
  tube(g,[[-.25,.39,.075],[-.16,.14,.095],[-.13,-.11,.10],[-.23,-.39,.08]],.016,shared.liverRim);
  // A magnified anterior cut exposes a small hepatic vein and its superior
  // caval outlet. Both the cut wall and the moving marker use the same path.
  const route=new THREE.CatmullRomCurve3([
    [-.73,-.38,.19],[-.61,-.31,.20],[-.44,-.23,.22],
    [-.18,-.125,.23],[.025,.05,.23],[.19,.22,.22],
    [.246,.42,.22],[.253,.64,.22],[.255,.90,.22],
  ].map(vec));
  const vesselStart=.24;
  const veinWall=material('#7197aa',{transparent:true,opacity:.36,depthWrite:false});
  const veinEdge=material('#abcdce');
  function lumenRim(t,angle) {
    const p=route.getPointAt(t),d=route.getTangentAt(t);
    const across=new THREE.Vector3(d.y,-d.x,0).normalize();
    const radius=mix(.055,.126,ramp(t,vesselStart,.7));
    p.addScaledVector(across,radius*Math.cos(angle));
    p.z+=radius*Math.sin(angle);
    return p.toArray();
  }
  mesh(g,surface(44,18,(u,v)=>lumenRim(mix(vesselStart,1,u),mix(.08,-Math.PI-.08,v))),veinWall);
  [.08,-Math.PI-.08].forEach(a=>tube(g,Array.from({length:35},(_,i)=>lumenRim(mix(vesselStart,1,i/34),a)),.013,veinEdge,34));
  tube(g,Array.from({length:25},(_,i)=>lumenRim(1,mix(.08,-Math.PI-.08,i/24))),.012,veinEdge,24);
  for(const points of [
    [[-.72,-.16,.14],[-.51,-.19,.16],[-.36,-.21,.17]],
    [[-.46,.14,.13],[-.26,.05,.15],[-.08,-.04,.18]],
    [[.53,-.11,.13],[.33,.04,.16],[.16,.18,.19]],
  ]) tube(g,points,.023,shared.liverRim,16);
  const sugar=Array.from({length:4},()=>{
    const m=symbols.glucoseShape.clone();m.scale.setScalar(1.06);g.add(m);return m;
  });
  scene.add(new THREE.HemisphereLight('#eaf6fc','#6d6380',1.8));
  const light=new THREE.DirectionalLight('#ffffff',2.0);
  light.position.set(-3,4,6); scene.add(light);
  return {scene,sugar,route};
}
export function createScene(canvas) {
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));
  renderer.setClearColor(0x07151d,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.02;
  const scene=new THREE.Scene(), root=group(scene,'anatomy');
  const camera=new THREE.OrthographicCamera(-4,4,2.2,-2.2,.1,60);
  camera.position.set(0,0,12);
  const hem=new THREE.HemisphereLight('#e0f3f5','#686079',1.75);
  scene.add(hem);
  const key=new THREE.DirectionalLight('#ebf4ff',2.05);
  key.position.set(-3,5,6);scene.add(key);
  const rim=new THREE.DirectionalLight('#94cdcc',1.05);
  rim.position.set(4,2,-2);scene.add(rim);

  const shared={bead:new THREE.SphereGeometry(1,18,12),rbc:makeBloodCell(),
    beta:material(palette.beta),otherCell:material(palette.otherCell),nucleus:material(palette.nucleus),
    granule:material('#dfcff3'),endothelial:material(palette.endothelium),rbcMat:material(palette.blood),
    insulin:material(palette.insulin,{emissive:palette.insulin,emissiveIntensity:.12}),
    glucose:material(palette.glucose,{emissive:palette.glucose,emissiveIntensity:.14}),
    transporter:material(palette.transporter,{emissive:palette.transporter,emissiveIntensity:.11}),
    vesicle:material('#7fada9',{transparent:true,opacity:.25,depthWrite:false}),
    vesicleRim:material('#8ba8b8'),liverRim:material('#c0adc4')};
  const symbols=buildSymbols(shared),anchorMap=new Map();
  const macro=makeOrgan(root,shared,anchorMap);
  const micro=group(root,'Islet, capillary and adjacent skeletal muscle section');
  const vessel=makeVessel(micro,shared);
  makeFiber(micro,shared,anchorMap);
  const islet=makeIslet(micro,shared,anchorMap),slots=makeReceptors(micro,shared,anchorMap);
  anchorMap.set('capillary',{g:micro,pos:vec([1.65,bloodY(1.65)+.20,.10])});

  const rbcs=Array.from({length:5},(_,i)=>{
    const r=mesh(micro,shared.rbc,shared.rbcMat);
    r.scale.set(.14,.093,.122);
    r.rotation.set(.28+(i%2)*.55,.30*Math.sin(i),-.24+.31*i);
    return r;
  });
  const packets=(n,prototype,parent)=>Array.from({length:n},()=>{
    const g=prototype.clone(true);parent.add(g);return g;
  });
  const circulating=packets(13,symbols.insulinShape,micro);
  const bound=packets(3,symbols.insulinShape,micro);
  const secreted=packets(8,symbols.insulinShape,micro);
  const glucose=packets(15,symbols.glucoseShape,micro);
  const meal=packets(5,symbols.glucoseShape,macro.g);
  anchorMap.set('insulin',{g:bound[1],pos:new THREE.Vector3()});
  anchorMap.set('glucose',{g:glucose[6],pos:new THREE.Vector3()});
  const liver=makeLiver(shared,symbols);
  const liverCamera=new THREE.OrthographicCamera(-1.14,1.14,1.01,-.84,.1,20);
  liverCamera.position.z=5;
  const baseColors=new Map();
  function catalogMaterials(node) {
    node.traverse(o=>{
      if(!o.material || baseColors.has(o.material)) return;
      const m=o.material;
      baseColors.set(m,{color:m.color.clone(),emissive:m.emissive?.clone()});
    });
  }
  catalogMaterials(root);catalogMaterials(liver.scene);
  const vertexColors=new Map();
  macro.g.traverse(o=>{
    const c=o.geometry?.getAttribute('color');
    if(c) vertexColors.set(c,c.array.slice());
  });
  const size=new THREE.Vector2();
  let width=1,height=1,lastMono;
  let state={t:0,healthy:false,mono:false,opacity:.55,zoom:1,pan:0,yaw:0,focus:'auto',liver:false};
  function resize() {
    const r=canvas.getBoundingClientRect();
    width=Math.max(1,Math.round(r.width));height=Math.max(1,Math.round(r.height));
    renderer.setSize(width,height,false);
    update({});
  }
  function monochrome(on) {
    if(on===lastMono)return;
    baseColors.forEach(({color,emissive},m)=>{
      const gray=color.r*.2126+color.g*.7152+color.b*.0722;
      if(on)m.color.setRGB(gray,gray,gray);else m.color.copy(color);
      if(emissive){
        const e=emissive.r*.2126+emissive.g*.7152+emissive.b*.0722;
        if(on)m.emissive.setRGB(e,e,e);else m.emissive.copy(emissive);
      }
    });
    vertexColors.forEach((orig,c)=>{
      for(let i=0;i<c.count;i++){
        const j=3*i, gray=orig[j]*.2126+orig[j+1]*.7152+orig[j+2]*.0722;
        if(on)c.setXYZ(i,gray,gray,gray);else c.setXYZ(i,orig[j],orig[j+1],orig[j+2]);
      }
      c.needsUpdate=true;
    });
    hem.color.set(on?'#f0f0f0':'#e0f3f5');
    hem.groundColor.set(on?'#737373':'#686079');
    key.color.set(on?'#ffffff':'#ebf4ff');
    rim.color.set(on?'#cccccc':'#94cdcc');
    lastMono=on;
  }
  function moveParticles(t,healthy) {
    const recruit=ramp(t,.412,.508);
    slots.forEach(({x,carrier,envelope,ring,storage},i)=>{
      const active=healthy||i===2;
      const f=active?recruit:0;
      carrier.position.set(mix(storage[0],x,f),mix(storage[1],membraneY(x)-.034,f),mix(storage[2],.34,f));
      envelope.visible=f<.98;ring.visible=f<.98;
      envelope.scale.set(.139,.137*(1-f*.79),.099);
      ring.scale.y=1-f*.79;
    });
    const comp=ramp(t,.606,.69), late=ramp(t,.813,.936);
    const signal=healthy?5:Math.round(5+comp*6-late*9);
    circulating.forEach((g,i)=>{
      const p=fract(t*2.19+i*.38196);
      g.visible=t>.13 && i<signal;
      const x=mix(-2.33,3.20,p);
      g.position.set(x,bloodY(x)+.079*Math.sin(i*1.78+6*p),.22);
      g.rotation.z=.20*Math.sin(6*p+i);
    });
    secreted.forEach((g,i)=>{
      const activity=healthy?4:Math.round(4+comp*4-late*7);
      g.visible=i<activity;
      const p=fract(t*(healthy?2.6:2.6+comp*.65)+i*.38);
      const lane=i%2;
      const x=lane?mix(-2.32,-2.69,p):mix(-1.64,-1.41,p);
      const y=lane?mix(1.35,.38,p):mix(1.21,.38,p);
      g.position.set(x+.038*Math.sin(p*Math.PI),y,.44);
      g.scale.setScalar(.64+.20*p);
    });
    islet.granules.forEach((b,i)=>{
      b.visible=healthy||i%4===0||late<.75;
    });
    bound.forEach((g,i)=>{
      const x=[-.57,.93,2.63][i], p=ramp(t,.272+.012*i,.393+.004*i);
      g.visible=t>.254 && (healthy||late<.72||i===1);
      g.position.set(x+.34*(1-p),mix(bloodY(x)-.015,membraneY(x)+.169,p),.31);
    });
    rbcs.forEach((g,i)=>{
      const p=fract(.05+i*.20+t*.49),x=mix(-3.09,3.09,p);
      g.position.set(x,bloodY(x)+.074*Math.sin(i*1.84),.015);
    });
    glucose.forEach((g,i)=>{
      const slotIndex=i%5, lane=Math.floor(i/5), target=channelXs[slotIndex];
      const active=healthy||slotIndex===2;
      const passage=active?ramp(t,.493+lane*.014,.560+lane*.015):0;
      const x0=mix(-3.00,2.98,fract(i*.382+.045*Math.sin(t*4+i)+.084));
      const y0=bloodY(x0)+.117*Math.sin(3.83*i+.60);
      let x,y;
      if(passage<.38) {
        const v=ramp(passage,0,.38);
        x=mix(x0,target,v);y=mix(y0,membraneY(target)+.12,v);
      } else if(passage<.70) {
        x=target;y=mix(membraneY(target)+.12,membraneY(target)-.11,ramp(passage,.38,.70));
      } else {
        const v=ramp(passage,.70,1);
        x=target+(.18*lane-.19+.08*Math.sin(i))*v;
        y=membraneY(target)-.11-v*(.40+.19*lane+.034*Math.cos(i));
      }
      g.position.set(x,y,.56);
      g.rotation.z=.27+.11*Math.sin(i);
    });
    meal.forEach((g,i)=>{
      const p=fract(t*3.4+i*.17);
      macro.duodenalAxis.getPoint(mix(.047,.30,p),g.position);
      g.position.z+=.231;
      g.scale.setScalar(.72);
    });
    // Four staggered examples traverse the outlet. The lead marker completes
    // a full parenchyma-to-vein passage even when only the final stage plays.
    const hepaticTime=t<.8?fract(t*4.4):clamp((t-.8)/.2,0,1);
    liver.sugar.forEach((g,i)=>{
      const start=i*.16, progress=clamp((hepaticTime-start)/.82,0,1);
      g.visible=hepaticTime>=start && (i===0 || progress<1) && (!healthy || i===0);
      const p=liver.route.getPointAt(progress);
      g.position.set(p.x,p.y,p.z+.095);
    });
  }
  function project(id) {
    const key=id==='islet'&&macro.g.visible?'organ-islet':id;
    const anchor=anchorMap.get(key);
    if(!anchor)return null;
    let node=anchor.g;
    while(node){if(!node.visible)return null;node=node.parent;}
    const p=anchor.g.localToWorld(anchor.pos.clone()).project(camera);
    if(Math.abs(p.x)>1||Math.abs(p.y)>1)return null;
    return {id,x:(p.x+1)*.5,y:(1-p.y)*.5};
  }
  function update(next={}) {
    state={...state,...next};
    const t=clamp(state.t,0,1), healthy=Boolean(state.healthy);
    monochrome(Boolean(state.mono));
    const opacity=clamp(state.opacity,0,1);
    macro.capsule.material.transparent=true;
    macro.capsule.material.opacity=.38+.62*opacity;
    vessel.material.opacity=.10+.42*opacity;
    islet.boundary.material.opacity=.045+.17*opacity;
    // The same marked islet grows into the cutaway. The hard scale change
    // occurs while the camera fills the field with its capsule.
    const muscleFocus=state.focus==='muscle', pancreasFocus=state.focus==='pancreas';
    const microView=muscleFocus||t>=.158;
    macro.g.visible=!microView;micro.visible=microView;
    let cx=0,cy=.02,w=7.2,h=4.05;
    if(!microView){
      const approach=ramp(t,.077,.158);
      cx=mix(0,macro.focusPoint[0],approach);cy=mix(.03,macro.focusPoint[1],approach);
      w=mix(6.05,1.22,approach);h=mix(3.72,.86,approach);
    }else{
      const reveal=muscleFocus||pancreasFocus?1:ramp(t,.158,.244);
      cx=mix(-1.95,0,reveal);cy=mix(1.22,.13,reveal);
      w=mix(1.50,7.18,reveal);h=mix(1.10,3.95,reveal);
      if(pancreasFocus){cx=-1.85;cy=1.02;w=3.0;h=2.30;}
      if(muscleFocus){cx=.25;cy=-.38;w=5.88;h=2.78;}
    }
    const zoom=clamp(state.zoom||1,.45,5),aspect=width/height;
    const half=Math.max(h/2,w/(2*aspect))/zoom;
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
    camera.position.set(cx,cy+(Number(state.pan)||0),12);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    root.rotation.y=Number(state.yaw)||0;
    moveParticles(t,healthy);
    scene.updateMatrixWorld(true);
    renderer.autoClear=true;
    renderer.setViewport(0,0,width,height);renderer.setScissorTest(false);
    renderer.setClearColor(0x07151d,0);renderer.render(scene,camera);
    if(state.liver){
      const side=Math.min(width*(width<520?.45:.31),height*.44,272),ih=side*.81,pad=8;
      renderer.setScissorTest(true);
      renderer.setViewport(width-side-pad,height-ih-pad,side,ih);
      renderer.setScissor(width-side-pad,height-ih-pad,side,ih);
      renderer.setClearColor(0x142531,1);
      renderer.render(liver.scene,liverCamera);
      renderer.setScissorTest(false);renderer.setViewport(0,0,width,height);
    }
  }
  function dispose() {
    const geometries=new Set(),materials=new Set();
    [scene,liver.scene].forEach(s=>s.traverse(o=>{
      if(o.geometry)geometries.add(o.geometry);
      if(o.material)materials.add(o.material);
    }));
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();
  }
  resize();
  return {update,resize,dispose,project,anchors:()=>['pancreas','islet','beta','capillary','muscle','membrane','glut4','receptor'].map(project).filter(Boolean)};
}
