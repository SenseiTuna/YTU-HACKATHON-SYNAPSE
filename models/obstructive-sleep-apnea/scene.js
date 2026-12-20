import * as THREE from 'three';

const tau = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const mix = THREE.MathUtils.lerp;
const ease = (x,a,b) => THREE.MathUtils.smoothstep(x,a,b);
const vec = xyz => new THREE.Vector3(...xyz);
const palette = {
  skin:'#67888c', skinEdge:'#8ca8a9', skull:'#a5ada6', brain:'#687f87',
  mucosa:'#89a6ac', canal:'#203640', margin:'#bed2c7', muscle:'#958da8',
  palate:'#bea6ba', tendon:'#c6d5cb', diaphragm:'#79c3ae', lung:'#607b91',
  bone:'#9faeb1', marrow:'#6b8188', cartilage:'#93aba6', air:'#b9f8df',
};
function mat(color, options={}) {
  return new THREE.MeshStandardMaterial({color,roughness:.72,metalness:.025,side:THREE.DoubleSide,...options});
}
function object(parent, geo, material) {
  const m=new THREE.Mesh(geo,material);parent.add(m);return m;
}
function group(parent,name) {
  const g=new THREE.Group();g.name=name;parent.add(g);return g;
}
function tube(parent,points,radius,material,segments=32) {
  const path=new THREE.CatmullRomCurve3(points.map(vec),false,'centripetal');
  return object(parent,new THREE.TubeGeometry(path,segments,radius,8,false),material);
}
function curve2(points,closed=true) {
  return new THREE.CatmullRomCurve3(points.map(([x,y])=>new THREE.Vector3(x,y,0)),closed,'centripetal');
}
function solid(parent,points,depth,z,material,bevel=.014) {
  const outline=curve2(points).getPoints(Math.max(64,points.length*6));
  const section=new THREE.Shape(outline.map(p=>new THREE.Vector2(p.x,p.y)));
  const geo=new THREE.ExtrudeGeometry(section,{depth,curveSegments:9,bevelEnabled:bevel>0,
    bevelThickness:bevel,bevelSize:bevel,bevelSegments:3});
  const m=object(parent,geo,material);m.position.z=z;return m;
}
function line(parent,xy,z,r,m) {return tube(parent,xy.map(([x,y])=>[x,y,z]),r,m);}
function oval(parent,geo,m,xyz,scale) {
  const s=object(parent,geo,m);s.position.set(...xyz);s.scale.set(...scale);return s;
}
function surface(columns,rows,sample) {
  const positions=[],indices=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    positions.push(...sample(i/columns,j/rows));
    if(i<columns && j<rows){
      const a=j*(columns+1)+i,b=a+columns+1;
      indices.push(a,a+1,b,a+1,b+1,b);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
function morph(mesh,fn) {
  const g=mesh.geometry,p=g.getAttribute('position'),delta=[];
  for(let i=0;i<p.count;i++){
    delta.push(...fn(p.getX(i),p.getY(i),p.getZ(i)));
  }
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[new THREE.Float32BufferAttribute(delta,3)];
  mesh.updateMorphTargets();
  return mesh;
}
const headOutline=[
  [-1.00,2.49],[-.98,2.75],[-.75,3.03],[-.37,3.18],[.15,3.20],[.57,3.05],[.87,2.72],
  [.995,2.29],[.92,1.91],[.74,1.59],[.70,1.28],[.76,.81],[.86,.37],
  [.63,.22],[.08,.26],[-.16,.46],[-.26,.77],[-.55,.85],[-.95,.92],[-1.12,1.08],
  [-1.12,1.27],[-1.22,1.36],[-1.20,1.43],[-1.30,1.48],[-1.26,1.56],[-1.19,1.62],
  [-1.21,1.75],[-1.40,1.76],[-1.51,1.84],[-1.49,1.90],[-1.30,2.04],[-1.15,2.25],
  [-1.09,2.36],
];
const posteriorWall=[
  [.39,2.03],[.48,1.92],[.51,1.76],[.505,1.57],[.49,1.39],[.475,1.20],
  [.46,1.04],[.415,.91],[.32,.76],[.245,.62],[.225,.43],[.220,.20],[.19,-.18],
];
const airContour=[
  [-1.46,1.82],[-1.35,1.88],[-1.25,2.00],[-1.03,2.13],[-.78,2.20],[-.40,2.22],
  [-.05,2.17],[.23,2.10],...posteriorWall,[.15,-.54],[-.035,-.54],[-.025,-.19],[-.015,.19],
  [-.035,.43],[-.11,.62],[-.24,.84],[-.53,1.11],[-.70,1.33],[-.48,1.57],
  [-.13,1.69],[-.22,1.79],[-.49,1.81],[-.91,1.80],[-1.17,1.78],[-1.31,1.77],
];
const tongueOutline=[
  [-1.12,1.49],[-.88,1.53],[-.60,1.62],[-.34,1.65],[-.13,1.60],[.015,1.49],
  [.105,1.34],[.115,1.24],[.095,1.13],[.03,1.01],[-.08,.91],[-.25,.90],
  [-.45,.99],[-.69,1.12],[-.95,1.28],
];
const palateOutline=[
  [-.45,1.815],[-.24,1.812],[-.06,1.775],[.087,1.68],[.168,1.56],
  [.165,1.47],[.122,1.448],[.082,1.51],[-.008,1.61],[-.16,1.68],[-.39,1.71],
];
// The hard palate, mandible and cervical spine do not translate with the soft tissue.
// Retropalatal narrowing can precede contact at the tongue base.
function tongueShift(x,y,z) {
  const rear=ease(x,-.48,.085)*ease(y,.835,1.063),root=ease(y,.864,1.19)*(1-ease(y,1.36,1.68));
  return [rear*(.084+.210*root),-.082*rear*ease(y,1.19,1.59),.032*rear*root*(z-.16)];
}
function palateShift(x,y,z) {
  const free=ease(x,-.257,.142);
  return [.279*free,-.047*free+.019*ease(x,-.35,.01),.025*free*(z-.12)];
}
function wallShift(x,y) {
  const soft=ease(y,.855,1.22)*(1-ease(y,1.59,1.898))*ease(x,.34,.455);
  return [-.065*soft*(1-ease(x,.53,.666)),.009*soft,0];
}
// Rounded cross sections around a curved long axis, closed at the free tip.
function tissue(parent,outer,inner,middle,depth,material){
  const a=curve2(outer,false),b=curve2(inner,false);
  return object(parent,surface(60,36,(u,v)=>{
    const p=a.getPointAt(u),q=b.getPointAt(u);
    const theta=tau*v;
    const h=depth*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.24);
    const t=.5-.5*Math.cos(theta);
    return [mix(p.x,q.x,t),mix(p.y,q.y,t),middle+h*Math.sin(theta)];
  }),material);
}

function makeHead(parent,materials,unit,anchors) {
  const head=group(parent,'mid-sagittal head and neck');
  const shell=solid(head,headOutline,.28,-.39,materials.skin,.026);
  const edge=line(head,[...headOutline.slice(0,12)],-.063,.020,materials.skinEdge);
  const cranium=[[-1.00,2.41],[-.94,2.73],[-.72,2.97],[-.34,3.11],[.13,3.12],
    [.50,2.99],[.77,2.72],[.86,2.37],[.78,2.12],[.60,1.99],[.39,2.06],[.16,2.20],
    [-.13,2.28],[-.39,2.31],[-.70,2.29],[-.90,2.32]];
  solid(head,cranium,.055,-.065,materials.skull,.014);
  const brain=cranium.map(([x,y])=>[x*.93,2.55+(y-2.55)*.83]);
  solid(head,brain,.045,-.002,materials.brain,.013);
  const sulci=[
    [[-.74,2.57],[-.57,2.61],[-.48,2.77],[-.29,2.86]],
    [[-.58,2.39],[-.40,2.49],[-.19,2.48],[-.035,2.58],[.02,2.78]],
    [[-.18,2.97],[-.07,2.90],[.00,2.75],[.15,2.70],[.26,2.55]],
    [[.27,2.97],[.37,2.83],[.34,2.68],[.48,2.56],[.65,2.52]],
    [[.04,2.38],[.27,2.40],[.43,2.32],[.56,2.40]],
  ];
  sulci.forEach(p=>line(head,p,.053,.012,materials.brainGroove));
  const mobile={wall:[],tongue:[],palate:[]};
  const bind=(key,mesh)=>mobile[key].push(morph(mesh,{tongue:tongueShift,palate:palateShift,wall:wallShift}[key]));
  bind('wall',solid(head,airContour,.048,.004,materials.canal,.004));
  const lining=curve2(posteriorWall.slice(0,10),false);
  bind('wall',object(head,surface(58,14,(u,v)=>{
    const {x,y}=lining.getPointAt(u);
    return [x+.139*v,y+.014*Math.sin(Math.PI*v),.077+.052*Math.sin(Math.PI*v)];
  }),materials.constrictor));
  bind('wall',line(head,posteriorWall,.093,.022,materials.margin));
  for(let j=0;j<14;j++){
    const {x,y}=lining.getPointAt(.12+.056*j);
    bind('wall',line(head,[[x+.026,y],[x+.067,y+.019],[x+.119,y+.023]],.131,.006,materials.fascia));
  }
  line(head,[[-1.46,1.81],[-1.35,1.80],[-1.19,1.81],[-.89,1.84],[-.58,1.845],[-.38,1.836]],.092,.023,materials.skull);
  line(head,[[-1.23,2.02],[-1.01,2.15],[-.76,2.21],[-.45,2.235],[-.11,2.19],[.18,2.13],[.37,2.04]],.084,.021,materials.mucosa);
  // Lateral wall of the far nasal half remains visible through the median cut.
  for(const row of [[-.99,2.06,-.165],[-.85,2.14,-.065]]){
    const [x,y,end]=row;
    solid(head,[[x,y],[(x+end)/2,y+.025],[end,y-.015],[end-.02,y-.048],
      [(x+end)/2,y-.027],[x+.025,y-.016]],.027,.074,materials.mucosa,.009);
  }
  const jaw=[[-1.18,1.43],[-1.04,1.37],[-.90,1.23],[-.62,1.06],[-.37,.99],[-.24,1.05],
    [-.18,1.01],[-.25,.88],[-.54,.85],[-.87,.94],[-1.05,1.04],[-1.14,1.20]];
  solid(head,jaw,.052,.083,materials.skull,.012);
  const dorsum=tongueOutline.slice(0,8);
  const floor=[tongueOutline[0],...tongueOutline.slice(7).reverse()];
  bind('tongue',tissue(head,dorsum,floor,.122,.145,materials.muscle));
  // Intrinsic fibres under the dorsal mucosa and the genioglossus fan
  // converge on the mandibular attachment instead of sliding as one block.
  const fan=[[-.60,1.568],[-.478,1.607],[-.346,1.61],[-.225,1.588],[-.115,1.545],
    [-.031,1.47],[.025,1.381],[.056,1.271],[.049,1.16],[.011,1.069],[-.091,.983]];
  for(const [j,[x,y]] of fan.entries()){
    const f=j/(fan.length-1);
    bind('tongue',tube(head,[[-.922+.056*f,1.226-.031*f,.182],[-.787+.06*f,1.282-.013*f,.233],
      [-.62+.09*f,1.365-.105*f,.263],[mix(-.58,x,.59),mix(1.312,y,.55)+.055,.269],
      [x,y,.225+.02*Math.sin(Math.PI*f)]],.008,materials.muscleFiber));
  }
  line(head,[[-.941,1.195],[-.881,1.212],[-.794,1.255]],.196,.018,materials.tendon);
  const back=[...dorsum,...tongueOutline.slice(8,12)];
  bind('tongue',line(head,back,.143,.017,materials.tongueMargin));
  bind('tongue',line(head,[[-.847,1.49],[-.577,1.576],[-.339,1.605],[-.137,1.55],[.004,1.44],[.067,1.29],[.051,1.147]],.221,.011,materials.fascia));
  const upper=palateOutline.slice(0,7);
  const oral=[upper[0],...palateOutline.slice(6).reverse()];
  bind('palate',tissue(head,upper,oral,.149,.108,materials.palate));
  bind('palate',line(head,upper,.156,.014,materials.palateMargin));
  bind('palate',line(head,[[-.345,1.767],[-.138,1.737],[.034,1.654],[.109,1.539]],.247,.010,materials.fascia));
  // Uvular tip in continuity with the free palatal edge.
  bind('palate',tissue(head,[[.10,1.523],[.147,1.462],[.150,1.415],[.130,1.399]],
    [[.10,1.523],[.096,1.468],[.104,1.422],[.130,1.399]],.145,.031,materials.palate));
  // Epiglottis, hyoid and anterior tracheal cartilage orient the lower passage.
  bind('tongue',solid(head,[[-.08,.84],[-.046,.99],[-.016,1.03],[.015,.994],[.018,.90],[-.017,.77],[-.025,.69],[-.080,.70]],.052,.073,materials.cartilage,.009));
  line(head,[[-.149,.822],[-.085,.804],[-.050,.807]],.114,.012,materials.tendon);
  solid(head,[[-.119,.737],[-.049,.719],[-.026,.645],[-.037,.498],[-.081,.48],[-.135,.635]],.032,.082,materials.cartilage,.011);
  line(head,[[-.37,.83],[-.24,.80],[-.13,.826]],.115,.028,materials.skull);
  for(let i=0;i<7;i++){
    const y=.40-i*.126,x=-.042+.018*Math.sin(i*.68);
    line(head,[[x-.061,y+.025],[x-.032,y+.014],[x+.031,y-.012]],.094,.016,materials.cartilage);
  }
  const backEye=solid(head,[[-1.106,2.31],[-1.043,2.345],[-.954,2.33],[-.902,2.305],[-1.005,2.292]],.015,.006,materials.brainGroove,.006);
  anchors.set('nose',{node:head,p:[-.84,1.976,.12]});
  anchors.set('pharynx',{node:head,p:[.488,1.39,.12],motion:'wall',offset:wallShift});
  anchors.set('palate',{node:head,p:[.153,1.525,.225],motion:'palate',offset:palateShift});
  anchors.set('tongue',{node:head,p:[.096,1.245,.188],motion:'tongue',offset:tongueShift});
  return {head,shell,edge,mobile};
}

function makeChest(parent,m,unit,anchors) {
  const chest=group(parent,'thorax in continuity with neck');
  const outline=[[-.20,.63],[-.25,.35],[-.49,.16],[-.80,-.075],[-1.11,-.47],
    [-1.30,-1.05],[-1.33,-1.60],[-1.27,-2.17],[-1.11,-2.39],[-.73,-2.45],
    [.44,-2.47],[.91,-2.39],[1.12,-2.09],[1.16,-1.40],[1.14,-.62],[1.03,.02],
    [.86,.43],[.75,.69],[.60,.66],[.32,.53],[.06,.46]];
  const shell=solid(chest,outline,.30,-.48,m.skin,.029);
  morph(shell,(x,y)=>[-.169*(1-ease(x,-1.16,-.24))*ease(-y,.12,.7)*(1-ease(-y,1.52,2.42)),0,0]);
  const spine=group(chest,'cervical and thoracic vertebrae');
  for(let i=0;i<16;i++){
    const y=1.43-i*.245,x=.687+.132*Math.sin(.33*i-.67);
    const b=oval(spine,unit,m.bone,[x,y,-.075],[.137,.104,.117]);
    b.rotation.z=.08*Math.sin(i*.35);
    oval(spine,unit,m.marrow,[x-.006,y,.032],[.090,.064,.018]);
    line(spine,[[x+.09,y+.022],[x+.17,y-.003],[x+.235,y-.069]],-.060,.030,m.bone);
    if(i<15) oval(spine,unit,m.intervertebral,[x,y-.122,-.034],[.115,.023,.090]);
  }
  const lungOutline=[[-.32,.11],[-.50,.045],[-.81,-.28],[-1.006,-.73],[-1.12,-1.23],
    [-1.11,-1.74],[-1.04,-2.09],[-.86,-1.94],[-.59,-1.73],[-.32,-1.63],
    [-.02,-1.59],[.28,-1.63],[.53,-1.75],[.69,-1.97],[.776,-2.16],
    [.78,-1.82],[.71,-1.30],[.59,-.83],[.41,-.48],[.28,-.24],[.18,-.05],[-.02,.095]];
  const lung=solid(chest,lungOutline,.145,-.228,m.lung,.025);
  const lungShift=(x,y)=>[-.13*(1-ease(x,-1.19,.71))*ease(-y,.19,1.08),
    -.24*ease(-y,.4,1.70)*(1-.37*ease(Math.abs(x),.54,1.03)),0];
  const ventilation=[morph(lung,lungShift)];
  const fissure=line(chest,[[.288,-.27],[.17,-.57],[-.01,-.84],[-.34,-1.16],[-.74,-1.48],[-1.045,-1.70]],-.042,.016,m.fissure);
  ventilation.push(morph(fissure,lungShift));
  // The main bronchial branches remain patent in both conditions.
  tube(chest,[[.062,.06,.018],[.057,-.30,.018],[.046,-.52,.01],[-.12,-.69,-.007],[-.36,-.85,-.008],[-.40,-1.07,-.014]],.086,m.bronchus);
  tube(chest,[[.050,-.50,.003],[.21,-.67,-.062],[.35,-.92,-.125]],.064,m.bronchus);
  tube(chest,[[-.20,-.75,-.024],[-.41,-.72,-.036],[-.58,-.76,-.035]],.045,m.bronchus);
  const ribMotion=(x,y,z)=>{
    const front=1-ease(x,-1.13,.83);
    return [-.192*front,.123*front,.047*front*ease(z,0,.42)];
  };
  const cage=[shell];
  for(let i=0;i<10;i++){
    const y=.053-i*.201;
    const posterior=.78+.05*Math.sin(i*.36);
    const anterior=-.64-.45*Math.sin(Math.min(1,i/6)*Math.PI/2)+Math.max(0,i-6)*.078;
    const descend=.137+.023*i;
    const points=[
      [posterior,y,-.045],[posterior+.124,y-.030,.06],[posterior+.087,y-.066,.22],
      [posterior-.118,y-.117,.396],[mix(posterior,anterior,.51),y-descend-.043,.475],
      [mix(posterior,anterior,.76),y-descend-.084,.436],[mix(posterior,anterior,.88),y-descend-.073,.336],
    ];
    const shaft=tube(chest,points,.035+i*.0012,m.bone);
    cage.push(morph(shaft,ribMotion));
    const end=points.at(-1),tip=[anterior,y-descend+(i<6?.035:.055*(i-6)),.065];
    const cartilage=tube(chest,[end,[mix(end[0],tip[0],.58),mix(end[1],tip[1],.32),.235],tip],.027,m.cartilage);
    cage.push(morph(cartilage,ribMotion));
  }
  const sternum=tube(chest,[[-.67,-.02,.044],[-.81,-.31,.063],[-.99,-.71,.077],[-1.10,-1.07,.084],[-1.07,-1.36,.06]],.047,m.bone);
  cage.push(morph(sternum,ribMotion));
  const diaphragm=group(chest,'diaphragma');
  function dome(u,v) {
    const a=tau*u,r=.001+.999*v;
    const x=-.10+1.12*r*Math.cos(a);
    const z=.015+.57*r*Math.sin(a);
    const attach=-2.245+.045*Math.cos(a)-.07*Math.sin(a)**2;
    const crown=1-r**1.75;
    return [x,attach+.679*crown+.045*Math.cos(a)*r*(1-r),z];
  }
  const diaphragmMotion=(x,y,z)=>{
    const r=Math.min(1,Math.hypot((x+.1)/1.12,(z-.015)/.57));
    return [-.08*ease(-x,.4,1.2)*r,-.393*(1-r**2),0];
  };
  const muscle=object(diaphragm,surface(80,26,dome),m.diaphragm);
  const movingDome=[morph(muscle,diaphragmMotion)];
  const tendon=object(diaphragm,surface(72,9,(u,v)=>{
    const p=dome(u,.34*v);p[1]+=.004;return p;
  }),m.tendon);
  movingDome.push(morph(tendon,diaphragmMotion));
  for(let i=0;i<25;i++){
    const p=Array.from({length:15},(_,j)=>{const q=dome((i+.3*j/14)/25,.32+.67*j/14);q[1]+=.004;return q;});
    const fiber=tube(diaphragm,p,.008,m.diaphragmFiber,18);
    movingDome.push(morph(fiber,diaphragmMotion));
  }
  anchors.set('diaphragm',{node:diaphragm,p:[-.10,-1.574,.045],effortY:-.393});
  anchors.set('chest',{node:chest,p:[-.66,-.91,.47],effortX:-.12,effortY:.08});
  return {chest,shell,cage,movingDome,ventilation};
}

const airwayPoints=[
  [-1.53,1.80,.120],[-1.39,1.815,.133],[-1.26,1.874,.14],[-1.09,1.955,.142],
  [-.75,1.957,.142],[-.34,1.941,.15],[.03,1.922,.153],[.275,1.847,.157],
  [.343,1.63,.17],[.333,1.41,.18],[.306,1.19,.183],[.27,1.014,.172],
  [.215,.855,.165],[.135,.697,.135],[.097,.522,.118],[.087,.260,.118],
  [.071,-.047,.113],[.058,-.331,.112],[.04,-.509,.109],[-.126,-.682,.104],[-.337,-.844,.108],
];
function makeAir(g,m) {
  const arrow=new THREE.Group();
  const material=m.air;
  const shaft=object(arrow,new THREE.CylinderGeometry(.014,.017,.081,9),material);
  shaft.position.y=-.019;
  const tip=object(arrow,new THREE.ConeGeometry(.038,.070,12),material);
  tip.position.y=.047;
  const paths=Array.from({length:12},()=>{
    const obj=arrow.clone();g.add(obj);return obj;
  });
  const curve=new THREE.CatmullRomCurve3(airwayPoints.map(vec));
  return {paths,curve};
}
// A single obstructive event and its recovery are shown schematically.
// The respiratory drive continues independently of upper-airway patency.
const breaths=[[0,.055],[.095,.26],[.20,.06],[.34,.88],[.39,.12],
  [.454,.91],[.482,.10],[.548,.99],[.601,.12],[.666,.87],[.707,.32],
  [.748,.76],[.80,.05],[.888,.99],[1,.05]];
function effortAt(t) {
  for(let i=1;i<breaths.length;i++){
    const [end,b]=breaths[i];
    if(t<=end){const [start,a]=breaths[i-1];return mix(a,b,ease(t,start,end));}
  }
  return breaths.at(-1)[1];
}
export function createScene(canvas) {
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));
  renderer.setClearColor(0x08151d,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
  const scene=new THREE.Scene(),root=group(scene,'sagittal airway and respiratory pump');
  const camera=new THREE.OrthographicCamera(-2,2,3,-3,.1,50);
  camera.position.z=12;
  const sky=new THREE.HemisphereLight('#e1eff4','#6a6479',1.6);scene.add(sky);
  const key=new THREE.DirectionalLight('#f2f4ff',2.1);key.position.set(-3,4,6);scene.add(key);
  const contour=new THREE.DirectionalLight('#9bd3ca',.9);contour.position.set(3,2,-2);scene.add(contour);
  const materials={};
  for(const [id,c] of Object.entries(palette))materials[id]=mat(c);
  materials.skin.transparent=true;materials.skin.opacity=.26;materials.skin.depthWrite=false;
  materials.lung.transparent=true;materials.lung.opacity=.65;materials.lung.depthWrite=false;
  materials.canal=mat(palette.canal,{roughness:.98,metalness:0});
  materials.fissure=mat('#485c6b');materials.bronchus=mat('#638789');
  materials.intervertebral=mat('#596e79');
  materials.brainGroove=mat('#526771');materials.muscleFiber=mat('#866679');
  materials.muscle=mat('#b7838b');materials.tongueMargin=mat('#dab5ac');
  materials.palate=mat('#be939b');materials.constrictor=mat('#956f79');materials.fascia=mat('#d4ada0');
  materials.palateMargin=mat('#d1c3c6');materials.diaphragmFiber=mat('#adcbb8');
  materials.air=mat(palette.air,{emissive:'#a9e5c9',emissiveIntensity:.62});
  const unit=new THREE.SphereGeometry(1,18,12),anchorsMap=new Map();
  const head=makeHead(root,materials,unit,anchorsMap),chest=makeChest(root,materials,unit,anchorsMap);
  const air=makeAir(root,materials);
  const originals=new Map(Object.values(materials).map(m=>[m,[m.color.clone(),m.emissive.clone()]]));
  const up=new THREE.Vector3(0,1,0);
  let width=1,height=1,mono=null,effort=0;
  const excursion={palate:0,tongue:0,wall:0};
  let state={t:0,healthy:false,mono:false,opacity:.55,zoom:1,pan:0,yaw:0,focus:'auto'};
  function changePalette(on) {
    if(mono===on)return;
    const gray=c=>.2126*c.r+.7152*c.g+.0722*c.b;
    originals.forEach(([c,e],m)=>{
      if(on){m.color.setScalar(gray(c));m.emissive.setScalar(gray(e));}
      else{m.color.copy(c);m.emissive.copy(e);}
    });
    sky.color.set(on?'#efefef':'#e1eff4');sky.groundColor.set(on?'#707070':'#6a6479');
    key.color.set(on?'#fbfbfb':'#f2f4ff');contour.color.set(on?'#cccccc':'#9bd3ca');mono=on;
  }
  function update(next={}) {
    state={...state,...next};
    const t=clamp(Number(state.t)||0,0,1);
    effort=effortAt(t);
    const narrowing=(a,b,c,d)=>state.healthy?0:ease(t,a,b)*(1-ease(t,c,d));
    const velum=narrowing(.242,.373,.616,.702);
    const rootLoad=narrowing(.277,.393,.61,.685);
    const load=narrowing(.263,.378,.614,.696);
    excursion.palate=velum*(.985+.015*effort);
    excursion.tongue=rootLoad*(.943+.057*effort);
    excursion.wall=load*(.86+.14*effort);
    const collapse=Math.max(excursion.palate,excursion.tongue);
    const transparent=clamp(state.opacity,0,1);
    materials.skin.opacity=.115+.60*transparent;materials.lung.opacity=.32+.45*transparent;
    changePalette(Boolean(state.mono));
    for(const [part,meshes] of Object.entries(head.mobile)){
      for(const mesh of meshes)mesh.morphTargetInfluences[0]=excursion[part];
    }
    // Inspiratory work persists against closure. Chest deformation does not
    // imply increased tidal volume while the upper airway is occluded.
    const sealed=ease(collapse,.65,.93);
    const diaphragmEffort=effort*(1+.104*sealed);
    chest.cage.forEach(o=>o.morphTargetInfluences[0]=effort*(1-.43*sealed));
    chest.movingDome.forEach(o=>o.morphTargetInfluences[0]=diaphragmEffort);
    chest.ventilation.forEach(o=>o.morphTargetInfluences[0]=mix(effort,.13,sealed));
    const forward=effortAt(Math.min(1,t+.0001))>=effortAt(Math.max(0,t-.0001));
    const visibility=1-ease(collapse,.47,.88);
    air.paths.forEach((arrow,i)=>{
      const f=(i/air.paths.length+.86*effort+.024)%1;
      const p=air.curve.getPointAt(f),direction=air.curve.getTangentAt(f);
      arrow.visible=visibility>.02;
      if(!arrow.visible)return;
      if(p.y<1.86 && p.y>.92 && p.x>.20){
        const local=mix(excursion.tongue,excursion.palate,ease(p.y,1.30,1.50));
        p.x+=.095*local*ease(p.y,.92,1.19)*(1-ease(p.y,1.62,1.86));
      }
      arrow.position.copy(p);
      arrow.quaternion.setFromUnitVectors(up,forward?direction:direction.negate());
      arrow.scale.setScalar(visibility);
    });
    const focus=state.focus,aspect=width/height;
    let cx=-.137,cy=.38,w=3.21,h=6.10;
    if(focus==='throat'){cx=-.15;cy=1.55;w=2.48;h=2.42;}
    else if(focus==='chest'){cx=-.08;cy=-.94;w=3.12;h=3.40;}
    else{
      const approach=ease(t,0,.152);
      w=mix(3.58,w,approach);h=mix(6.65,h,approach);
    }
    const half=Math.max(h*.5,w*.5/aspect)/clamp(state.zoom||1,.4,5);
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
    camera.position.set(cx,cy+(Number(state.pan)||0),12);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    root.rotation.y=Number(state.yaw)||0;
    scene.updateMatrixWorld(true);renderer.render(scene,camera);
  }
  function resize(){
    const r=canvas.getBoundingClientRect();width=Math.max(1,Math.round(r.width));height=Math.max(1,Math.round(r.height));
    renderer.setSize(width,height,false);update();
  }
  function project(id){
    const a=anchorsMap.get(id);if(!a)return null;
    const p=vec(a.p);
    if(a.motion)p.addScaledVector(vec(a.offset(...a.p)),excursion[a.motion]);
    const sealed=ease(Math.max(excursion.palate,excursion.tongue),.65,.93);
    const excursionScale=id==='diaphragm'?1+.104*sealed:1-.43*sealed;
    p.x+=(a.effortX||0)*effort*excursionScale;p.y+=(a.effortY||0)*effort*excursionScale;
    a.node.localToWorld(p).project(camera);
    if(Math.abs(p.x)>1||Math.abs(p.y)>1)return null;
    return {id,x:(p.x+1)*.5,y:(1-p.y)*.5};
  }
  function dispose(){
    const geometries=new Set(),mats=new Set();
    scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)mats.add(o.material);});
    geometries.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());renderer.dispose();
  }
  resize();
  return {update,resize,project,anchors:()=>['pharynx','palate','tongue','diaphragm','nose','chest'].map(project).filter(Boolean),dispose};
}
