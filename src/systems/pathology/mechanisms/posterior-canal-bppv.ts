import type {Mechanism} from './types.ts';
import * as T from 'three';

type Point = Mechanism['center'];
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const {sin,cos,PI,exp,sqrt}=Math;
const ease=T.MathUtils.smoothstep;
const lerp=T.MathUtils.lerp;
const tau=2*PI;

// Coordinates of the left labyrinth. Same CT-derived orientation as the
// paired ear study. Reid axes are anterior, left, superior. Local z is the
// posterior duct normal facing anterolaterally. The whole ear, including
// the otolith bed and crista, turns as a single body in fixed world gravity.
const normal=(x:number,y:number,sign:number)=>V(x,y,sign*sqrt(1-x*x-y*y));
const Z=normal(-.69432,-.66693,-1).negate();
const Y=V(0,0,1).projectOnPlane(Z).normalize(), X=Y.clone().cross(Z);
const local=(n:T.Vector3)=>V(X.dot(n),Y.dot(n),Z.dot(n));
const up=local(V(0,0,1)), axis=V(0,0,1);
const A=local(normal(-.5893,.78839,-1)), H=local(normal(-.32269,-.03837,1));
const level=new T.Quaternion().setFromUnitVectors(up,V(0,1,0));
const pivot=V(.95,.73,.54);
const tilt=(t:number)=>.968*ease(t,.105,.39);
const rotation=(t:number)=>level.clone().multiply(new T.Quaternion().setFromAxisAngle(axis,-tilt(t)));
const world=(t:number,p:T.Vector3):Point=>p.clone().sub(pivot).applyQuaternion(rotation(t)).toArray();
const R=1.26, lumen=.192, neck=-.688;
const radial=(a:number)=>V(sin(a),-cos(a),0);
const tangent=(a:number)=>V(cos(a),sin(a),0);
const arc=(a:number)=>radial(a).multiplyScalar(R).add(V(1.4,.32,0));
const amp=arc(neck);
const grains=[
  [-.116,-.013,.051],[-.038,.051,.047],[.038,.056,.046],[.116,.008,.048],
  [.045,-.052,.051],[-.04,-.063,.048],[.005,.003,.041],
];

// Precompute a damped slide in the rotating duct. The component of gravity
// along the tangent is up.y * sin(tilt - theta). Use displacement to drive
// flow, and lag the pressure response. The brief inertial response to the
// head turn and the later settling of the cluster have separate time scales.
const N=2160;
function integrate(){
  const data=[];
  let theta=0,speed=0,drag=0,pressure=0,inertia=0,travel=0;
  for(let i=0;i<=N;i++){
    const t=i/N, head=tilt(t), dt=18/N;
    const drive=up.y*sin(head-theta);
    speed+=(.44*drive-speed)*dt/.6;
    const prev=theta;
    theta=lerp(Math.min(head,theta+speed*dt),head,ease(t,.69,.8)**3);
    drag+=(4.17*(theta-prev)/dt-drag)*dt/.35;
    pressure+=(drag-pressure)*dt/1.35;
    const omega=(head-tilt((i-1)/N))/dt;
    inertia+=(omega*.63-inertia)*dt/.42;
    const normal=(omega*.47-inertia*.23)*(1-ease(t,.49,.56));
    const flow=normal+drag*(1-ease(t,.8,.87));
    travel+=flow*dt;
    data.push({theta,flow,travel,bow:.23*(normal+pressure*(1-ease(t,.88,.98)))});
  }
  return data;
}
const samples=integrate();
function motion(t:number){
  const i=T.MathUtils.clamp(t,0,1)*N, a=samples[Math.floor(i)], b=samples[Math.ceil(i)], f=i%1;
  return {theta:lerp(a.theta,b.theta,f),flow:lerp(a.flow,b.flow,f),
    travel:lerp(a.travel,b.travel,f),bow:lerp(a.bow,b.bow,f)};
}
function grainPoint(theta:number,i:number){
  const [offset,z,size]=grains[i], a=theta+offset;
  const h=i===6?.011:sqrt((lumen-.014-size)**2-z*z);
  return arc(a).addScaledVector(radial(a),h*up.y+z*up.z).setZ(z*up.y-h*up.z);
}
const cluster=(t:number)=>world(t,grainPoint(motion(t).theta,6));
const domePoint=(t:number)=>world(t,amp.clone().addScaledVector(tangent(neck),motion(t).bow*.96)
  .addScaledVector(radial(neck),-.065));

const solid=(color:number,roughness=.55)=>new T.MeshStandardMaterial({color,roughness});
function membrane(color:number,opacity:number){
  const m=new T.MeshStandardMaterial({color,roughness:.33,transparent:true,opacity,
    side:T.DoubleSide,depthWrite:false});
  m.forceSinglePass=true;
  // Thin membranes stay readable edge-on, yet the dependent particles
  // are visible through their walls. Use the host's standard lighting.
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(1.0-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.0,1.0),2.0);
      diffuseColor.a=min(.91,diffuseColor.a*(.63+3.55*rim));
      #include <opaque_fragment>`);
  };
  return m;
}
function put(parent:T.Group, name:string, g:T.BufferGeometry, mat:T.Material) {
  const m=new T.Mesh(g,mat); m.name=name; parent.add(m); return m;
}
function batch(parent:T.Group,name:string,g:T.BufferGeometry,m:T.Material,count:number){
  const x=new T.InstancedMesh(g,m,count); x.name=name;parent.add(x);return x;
}
function oval(parent:T.Group,name:string,pos:T.Vector3,scale:Point,mat:T.Material){
  const m=put(parent,name,new T.SphereGeometry(1,36,22),mat);
  m.position.copy(pos); m.scale.set(...scale);return m;
}
function surface(pos:number[],idx:number[],colors?:number[]){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(idx);g.computeVertexNormals();
  return g;
}
function join(idx:number[],i:number,j:number,m:number){
  if(!i||!j)return;
  const k=i*(m+1)+j;
  idx.push(k-m-2,k-1,k,k-m-2,k,k-m-1);
}

type Curve = (t:number)=>T.Vector3;
function duct(parent:T.Group,name:string,at:Curve,size:(t:number)=>number,
              n:T.Vector3,tint:number,alpha:number,steps=142){
  const pts:number[]=[],colors:number[]=[],idx:number[]=[],m=36;
  for(let i=0;i<=steps;i++){
    const u=i/steps,c=at(u),t=at(Math.min(1,u+.0002)).sub(at(Math.max(0,u-.0002))).normalize();
    const side=t.clone().cross(n).normalize(), across=side.clone().cross(t);
    for(let j=0;j<=m;j++){
      const a=tau*j/m,r=size(u);
      const fibre=.037*cos(13*a+.7*sin(8*u))+.022*sin(9*a-16*u);
      const p=c.clone().addScaledVector(side,cos(a)*r).addScaledVector(across,sin(a)*r);
      pts.push(...p.toArray());
      const b=.91+.081*sin(2*a+u*7)+fibre+.047*cos(i*.67+a*4);
      colors.push(b,b+.03*sin(a*4),b+.052*cos(a*3));
      join(idx,i,j,m);
    }
  }
  const mat=membrane(tint,alpha);mat.vertexColors=true;
  const wall=put(parent,name,surface(pts,idx,colors),mat);wall.renderOrder=5;
}

function labyrinth(ear:T.Group){
  const junction=V(.046,1.13,0);
  const crusAxis=axis.clone().cross(A).normalize();
  const arch=new T.CubicBezierCurve3(arc(2.88),V(1.225,1.691,0),V(.733,1.412,0),junction);
  const angle=(u:number)=>-1.165+u*4.045/.77;
  const posterior=(u:number)=>u<=.77?arc(angle(u)):arch.getPoint((u-.77)/.23);
  const qa=new T.Quaternion().setFromUnitVectors(V(1,0,0),A);
  const qh=new T.Quaternion().setFromUnitVectors(V(0,1,0),H);
  const ant=new T.CatmullRomCurve3([[.18,.4],[.43,.916],[.785,1.548],[1.344,2.044],
    [2.081,2.023],[2.538,1.53],[2.612,.953],[2.286,.373],[1.718,.253],[1.338,.168],[1.13,0]]
    .map(([y,z])=>V(0,y-junction.y,z).applyQuaternion(qa).add(junction)));
  const lat=new T.CatmullRomCurve3([[.203,.41],[.473,1.013],[.629,1.57],[.994,1.80],
    [1.427,1.588],[1.685,1.028],[1.485,.565],[1.048,.267],[.41,.16]]
    .map(([x,z])=>V(x,0,z).applyQuaternion(qh).add(V(0,.185,0))));
  duct(ear,'Posterior duct',posterior,u=>lumen+.173*exp(-(((angle(u)-neck)/.247)**2)),
    axis,0x8bcac3,.265,190);
  duct(ear,'Anterior duct',u=>ant.getPoint(u),u=>.149+.146*exp(-(((u-.105)/.063)**2))+.023*ease(u,.92,1),A,0x91b5c8,.19);
  duct(ear,'Lateral duct',u=>lat.getPoint(u),u=>.141+.134*exp(-(((u-.112)/.076)**2))+.016*ease(u,.76,1),H,0xb2afc6,.16);
  duct(ear,'Common crus',u=>junction.clone().addScaledVector(crusAxis,-.86*(1-u)),
    u=>.172+.052*(2*u-1)**2,axis,0x8bc5c6,.24,32);
  oval(ear,'Crus junction',junction,[.205,.215,.215],membrane(0x9cc9cb,.12));
  const ridge=solid(0xc8896a);
  for(const [c,u,n,r] of [[ant,.105,A,.293],[lat,.112,H,.273]] as const){
    const p=c.getPoint(u),t=c.getTangent(u),roof=n.clone().cross(t).normalize();
    const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(t,roof,n));
    oval(ear,'Cupula',p,[.042,r*.99,r*.99],membrane(0x96d1cb,.39)).quaternion.copy(q);
    oval(ear,'Crista',p.addScaledVector(roof,-r*.73),[.108,r*.26,r*.65],ridge).quaternion.copy(q);
  }
}

function calcite(){
  // A short hexagonal waist with facets converging toward each pole.
  const pts:number[]=[],idx:number[]=[];
  for(const [i,[x,r]] of [[-.94,.13],[-.54,.75],[.51,.72],[.96,.17]].entries()){
    for(let j=0;j<6;j++){
      const a=tau*j/6;pts.push(x,r*cos(a),r*sin(a));
      const p=i*6+j,q=i*6+(j+1)%6;
      if(i)idx.push(p-6,q-6,p,q-6,q,p);
    }
  }
  for(let j=1;j<5;j++)idx.push(0,j+1,j,18,18+j,19+j);
  const base=surface(pts,idx),g=base.toNonIndexed();
  g.computeVertexNormals();base.dispose();return g;
}

function macula(ear:T.Group,crystal:T.BufferGeometry){
  const utricle=oval(ear,'Utricle',V(.025,.04,.13),[.705,.482,.806],membrane(0xafd8c7,.203));
  utricle.rotation.y=-.39;utricle.renderOrder=4;
  oval(ear,'Saccule',V(-.18,-.433,.539),[.301,.296,.315],membrane(0x99b4bc,.22));
  const bed=new T.Group();bed.name='Utricular macula';ear.add(bed);
  bed.position.set(.035,-.051,.225);
  bed.quaternion.setFromUnitVectors(V(0,1,0),up);bed.rotateY(-.338);bed.rotateZ(-.107);
  oval(bed,'Sensory epithelium',V(0,-.14,0),[.493,.093,.452],solid(0xbf7860));
  oval(bed,'Otolithic membrane',V(0,-.033,0),[.48,.063,.455],membrane(0xffd79e,.47));
  const patch=batch(bed,'Attached otoconia',crystal,solid(0xf8db99,.38),78);
  const cells=batch(bed,'Hair cells',new T.SphereGeometry(1,8,6),solid(0xe5a264),78);
  const obj=new T.Object3D();
  for(let i=0;i<78;i++){
    const a=2.399963*i,r=sqrt((i+.5)/78),x=.448*r*cos(a),z=.416*r*sin(a);
    obj.rotation.set(0,0,.06*cos(i));
    obj.position.set(x,-.082-.04*r*r,z);obj.scale.set(.021,.061,.018);
    obj.updateMatrix();cells.setMatrixAt(i,obj.matrix);
    const k=.049+.009*cos(i*3.48);
    obj.position.set(x,.06-.043*r*r,z);obj.rotation.set(1.2*i,.9*sin(17*i),.47*cos(6.2*i));
    obj.scale.set(k,k*.87,k);obj.updateMatrix();patch.setMatrixAt(i,obj.matrix);
  }
}

function receptor(ear:T.Group){
  const base=new T.Group();base.name='Posterior ampulla';ear.add(base);
  base.position.copy(amp);base.rotation.z=neck;
  oval(base,'Crista ampullaris',V(0,-.283,0),[.175,.103,.219],solid(0xba7158));
  oval(base,'Sensory crest',V(0,-.215,0),[.138,.055,.193],solid(0xf1b376));
  const bundles=batch(base,'Sensory bundles',new T.CylinderGeometry(.0048,.0105,.115,6),solid(0xffe6ac),35);
  const obj=new T.Object3D();
  // In the local tangent frame x is ampullofugal. The rim follows the
  // entire cross-section with a basal indentation accommodating the crest.
  const g=new T.SphereGeometry(1,48,40);
  const pos=g.getAttribute('position');
  const displaced=new Float32Array(3*pos.count);
  for(let i=0;i<pos.count;i++){
    const z=.364*pos.getZ(i),h=.364*pos.getY(i);
    const y=h<0?h*(1-.501*sqrt(Math.max(0,1-(z/.238)**2))):h;
    const x=.052*pos.getX(i);
    pos.setXYZ(i,x,y,z);
    const dome=Math.max(0,1-(y*y+z*z)/(.364**2))*ease(y,-.184,.064);
    displaced.set([x+.25*dome,y,z],3*i);
  }
  g.computeVertexNormals();
  const target=new T.BufferAttribute(displaced,3);
  const normal=g.getAttribute('normal');
  g.setAttribute('position',target);g.deleteAttribute('normal');g.computeVertexNormals();
  g.morphAttributes.normal=[g.getAttribute('normal') as T.BufferAttribute];
  g.morphAttributes.position=[target];
  g.setAttribute('position',pos);g.setAttribute('normal',normal);
  g.computeBoundingSphere();
  const gel=membrane(0x63b8b0,.61);gel.roughness=.26;
  const cupula=put(base,'Posterior cupula',g,gel);cupula.renderOrder=3;
  const trunk=solid(0xd49a60);
  // Vestibular sensory fibres end at the basal surface, outside the duct.
  const lines:number[]=[],faces:number[]=[];
  for(let k=-4;k<=4;k++){
    const root=amp.clone().addScaledVector(radial(neck),.332);
    root.z=k*.033;
    const path=new T.CatmullRomCurve3([root,V(.205,-1.025,-.08+k*.03),
      V(-.12,-.795,-.405+k*.022),V(-.36,-.46,-.68+k*.013),V(-.565,-.26+k*.01,-.884)]);
    const tube=new T.TubeGeometry(path,25,.0115,6,false),offset=lines.length/3;
    lines.push(...tube.getAttribute('position').array);
    for(const n of tube.index!.array)faces.push(n+offset);
    tube.dispose();
  }
  put(ear,'Posterior ampullary nerve',surface(lines,faces),trunk);
  return (bow:number)=>{
    cupula.morphTargetInfluences![0]=bow/.25;
    for(let i=0;i<35;i++){
      const z=(i%7-3)*.042,x=(Math.floor(i/7)-2)*.033;
      const turn=bow*2.05;
      obj.position.set(x+.047*sin(turn),-.189-.038*(z/.15)**2+.05*cos(turn),z);
      obj.rotation.z=-turn;obj.updateMatrix();bundles.setMatrixAt(i,obj.matrix);
    }
    bundles.instanceMatrix.needsUpdate=true;
  };
}

function build(root:T.Group){
  const rig=new T.Group(), ear=new T.Group();
  rig.name='Left labyrinth';ear.name='Vestibular end organs';
  root.add(rig);rig.add(ear);ear.position.copy(pivot).negate();
  const crystal=calcite();
  labyrinth(ear);macula(ear,crystal);
  const bend=receptor(ear);
  const loose=solid(0xffc75a,.35);loose.emissive.setHex(0x532606);
  const calc=batch(ear,'Free otoconia',crystal,loose,grains.length);
  const fluid=solid(0xddfbf7,.25);fluid.transparent=true;fluid.depthWrite=false;
  const trails=batch(ear,'Endolymph',new T.SphereGeometry(1,10,6),fluid,29);
  // Their local bounding spheres are different at each pose. Do not cull
  // either small instance batch using the first slider position.
  calc.frustumCulled=false;trails.frustumCulled=false;
  trails.renderOrder=2;
  const obj=new T.Object3D();
  const update=(t:number)=>{
    const {theta,bow,flow,travel}=motion(t);
    rig.quaternion.copy(rotation(t));
    bend(bow);
    for(let i=0;i<grains.length;i++){
      obj.position.copy(grainPoint(theta,i));
      obj.rotation.set(i*5.41+theta,cos(i*7)*.44,theta+i*.56);
      obj.scale.setScalar(grains[i][2]);obj.updateMatrix();calc.setMatrixAt(i,obj.matrix);
    }
    calc.instanceMatrix.needsUpdate=true;
    fluid.opacity=Math.min(.97,1.8*Math.abs(flow));
    trails.visible=fluid.opacity>.012;
    for(let i=0;i<trails.count;i++){
      const u=(travel*.233+i*.38197)%1,a=-.461+3.19*u;
      obj.position.copy(arc(a)).addScaledVector(radial(a),-.046+.061*sin(i*4.4));
      obj.position.z=.078*cos(28*i);
      obj.rotation.set(0,0,a);
      obj.scale.set((.039+.074*Math.abs(flow))*ease(u,0,.06)*ease(1-u,0,.06),.013,.015);
      obj.updateMatrix();trails.setMatrixAt(i,obj.matrix);
    }
    trails.instanceMatrix.needsUpdate=true;
  };
  update(0);
  return update;
}

export const mechanism:Mechanism = {
  title:['Sol arka kanalda serbest otokoniler','Free otoconia in the left posterior canal'],
  kind:'change',eye:[.58,0,.815],center:[.054,.071,-.039],size:[3.62,4.47],
  note:[
    'Kanalların yönleri insan BT ölçümlerine dayanır. Kristaller ve kupula hareketi büyütüldü. Başın dönüşü bir tedavi manevrası tarif etmez.',
    'Canal orientations follow human CT measurements. Crystals and cupular motion are enlarged. The head turn does not illustrate a treatment manoeuvre.',
  ],
  sources:[
    ['Argaet et al. · Benign positional vertigo','https://pmc.ncbi.nlm.nih.gov/articles/PMC6542326/'],
    ['Della Santina et al. · Human semicircular canal orientation','https://pmc.ncbi.nlm.nih.gov/articles/PMC2504595/'],
    ['Rabbitt · Semicircular canal biomechanics','https://pmc.ncbi.nlm.nih.gov/articles/PMC6520623/'],
  ],
  steps:[
    {at:0,title:['Utrikül makulası','Utricular macula'],
      text:['Açık renkli otokoniler utrikülün duyu yüzeyindeki zara tutunur. Bu örnekte birkaç kristal daha önce ayrılmıştır.',
        'Pale otoconia sit in the membrane over the sensory surface of the utricle. Some crystals have already detached in this example.'],
      point:world(0,V(.035,.012,.22))},
    {at:.19,title:['Arka kanaldaki kristaller','Crystals in the posterior duct'],
      text:['Baş dönmeye başladığında kristaller arka kanalın alt bölümünde serbesttir. Ampulladaki kupulaya yapışık değildir.',
        'As the head begins to turn, loose crystals lie in the lower part of the posterior duct. They are not attached to the cupula inside the ampulla.'],
      point:cluster(.19)},
    {at:.39,title:['Baş yön değiştirir','The head turns'],
      text:['Başla birlikte kanal da döner. Yerçekiminin yönü sabit kalır. Kristaller yeni alçak noktaya doğru kayar.',
        'The duct turns with the head. Gravity keeps its direction and the crystals slide towards the new low point.'],
      point:cluster(.39)},
    {at:.483,title:['Kupula sapar','Cupular deflection'],
      text:['Baş durduktan sonra da kristaller endolenfi sürükler. Basınç farkı kupulayı büker. Bu geçici denge sinyali dönme hissi yaratabilir.',
        'After the head stops, the moving crystals still drag endolymph. A pressure difference bends the cupula. The transient signal can produce a spinning sensation.'],
      point:domePoint(.483)},
    {at:1,title:['Akım yatışır','Flow subsides'],
      text:['Kristaller kanalın yeni alt noktasında durur. Akım söner ve kupula eski konumuna döner. Kristaller hâlâ kanaldadır.',
        'The crystals settle at the new low point. Flow subsides and the cupula returns to rest. The crystals remain in the duct.'],
      point:cluster(1)},
  ],
  build,
};
