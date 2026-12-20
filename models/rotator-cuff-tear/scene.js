import * as THREE from 'three';

const TAU=Math.PI*2, mix=THREE.MathUtils.lerp, clamp=THREE.MathUtils.clamp;
const smooth=(x,a,b)=>THREE.MathUtils.smoothstep(x,a,b);
const V=p=>new THREE.Vector3(...p);
const palette={bone:'#a5b4ac',cortex:'#bbc6b8',cut:'#a6a18b',trabecula:'#777867',
  cartilage:'#9caeab',muscle:'#8b879e',fascicle:'#bba6ba',tendon:'#a1c9bd',
  strand:'#d3e4c9',bursa:'#8daac4',bursaEdge:'#b6c1d0',footprint:'#808e89',
  enthesis:'#a4a999',tension:'#e1efc9',joint:'#496260',guide:'#a8c6b8'};
function mat(color,extras={}){
  return new THREE.MeshStandardMaterial({color,roughness:.72,metalness:.025,side:THREE.DoubleSide,...extras});
}
function group(parent,name){const g=new THREE.Group();g.name=name;parent.add(g);return g;}
function mesh(parent,geometry,material){const m=new THREE.Mesh(geometry,material);parent.add(m);return m;}
function oval(parent,unit,m,position,scale){
  const g=mesh(parent,unit,m);g.position.set(...position);g.scale.set(...scale);return g;
}
function tube(parent,pts,r,m,segments=26){
  return mesh(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)),segments,r,8,false),m);
}
function surface(nx,ny,fn){
  const pos=[],ix=[];
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    pos.push(...fn(i/nx,j/ny));
    if(i<nx&&j<ny){const a=j*(nx+1)+i,b=a+nx+1;ix.push(a,a+1,b,a+1,b+1,b);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setIndex(ix);g.computeVertexNormals();return g;
}
function posed(parent,nx,ny,point,m,rig){
  const g=surface(nx,ny,(u,v)=>point(u,v,0)),p=g.attributes.position;
  const deltas=[[],[]];
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const k=j*(nx+1)+i,u=i/nx,v=j/ny;
    [.5,1].forEach((l,h)=>{
      const q=point(u,v,l);deltas[h].push(q[0]-p.getX(k),q[1]-p.getY(k),q[2]-p.getZ(k));
    });
  }
  g.morphTargetsRelative=true;g.morphAttributes.position=deltas.map(d=>new THREE.Float32BufferAttribute(d,3));
  const o=mesh(parent,g,m);o.frustumCulled=false;rig.push(o);return o;
}
function makeScapula(parent,m,unit,anchors){
  const g=group(parent,'Scapula');
  const contour=[[-1.30,.64],[-1.12,.70],[-.80,.66],[-.53,.72],[-.35,.68],[-.21,.53],
    [-.005,.45],[.198,.398],[.235,.21],[.184,.052],[.054,-.012],[-.093,-.16],
    [-.316,-.53],[-.62,-1.032],[-.775,-1.18],[-.89,-1.01],[-1.07,-.50],
    [-1.21,-.06],[-1.303,.32]];
  const rim=new THREE.CatmullRomCurve3(contour.map(([x,y])=>new THREE.Vector3(x,y,0)),true);
  function blade(u,v,side){
    const p=rim.getPointAt(u),x=mix(-.60,p.x,v),y=mix(-.08,p.y,v);
    return [x,y,-.17-.092*(1-v*v)+.065*Math.sin(2.5*x+1.05*y)+side*(.026+.016*v*v)];
  }
  for(const side of [-1,1])mesh(g,surface(82,21,(u,v)=>blade(u,v,side)),m.bone);
  mesh(g,surface(82,4,(u,v)=>blade(u,1,mix(-1,1,v))),m.cortex);
  const spine=tube(g,[[-1.28,.235,-.084],[-.98,.243,-.011],[-.61,.268,.087],
    [-.26,.312,.176],[-.043,.411,.251],[.111,.552,.293],[.240,.70,.284]],.066,m.bone,48);
  tube(g,[[-.42,.62,-.14],[-.22,.65,-.21],[-.095,.68,-.31],[.018,.62,-.36]],.067,m.bone,18);
  tube(g,[[.006,.19,-.10],[.143,.234,-.066],[.243,.273,-.053]],.144,m.bone,18);
  oval(g,unit,m.cartilage,[.254,.315,-.028],[.055,.234,.163]);
  anchors.set('scapula',{g,p:[-.60,-.23,-.141]});
  return g;
}
function makeAcromion(parent,m,anchors){
  const g=group(parent,'Acromion'),fixed=group(g,'Medial acromial root'),window=group(g,'Removable lateral acromial window');
  // The acromial process continues from the scapular spine before curving
  // laterally and anteriorly over the cuff. The selectable removal is planar.
  const dorsal=(u,v,h)=>{
    const x=.176+.83*u+.03*Math.sin(Math.PI*u);
    const cy=.674+.35*smooth(u,0,.46)-.059*smooth(u,.60,1);
    const centerZ=.270-.334*u;
    const w=.082+.090*Math.sin(Math.PI*u)+.048*u;
    const thickness=.091-.022*u;
    return [x,cy+.040*(1-v*v)+h*thickness,centerZ+v*w];
  };
  function slab(node,start,end){
    for(const h of [-.5,.5]) mesh(node,surface(46,16,(u,v)=>dorsal(mix(start,end,u),mix(-1,1,v),h)),m.bone);
    for(const v of [-1,1])mesh(node,surface(46,4,(u,h)=>dorsal(mix(start,end,u),v,mix(-.5,.5,h))),m.cortex);
    for(const u of [start,end])mesh(node,surface(18,4,(v,h)=>dorsal(u,mix(-1,1,v),mix(-.5,.5,h))),m.cut);
  }
  slab(fixed,0,.038);slab(window,.038,1);
  anchors.set('acromion',{g,p:dorsal(.03,.50,.50),intact:dorsal(.58,0,.50)});
  return {g,window};
}
const pivot=[.58,.322,-.023],armAngle=.63;
const armPoint=(p,load)=>{
  const a=armAngle*load,c=Math.cos(a),s=Math.sin(a);
  return [pivot[0]+p[0]*c-p[1]*s,pivot[1]+p[0]*s+p[1]*c,pivot[2]+p[2]];
};
const humeralProfile=[[-1.68,.061,.109,.094],[-1.46,.060,.120,.104],[-1.12,.055,.113,.103],
  [-.82,.054,.119,.113],[-.53,.048,.138,.120],[-.35,.046,.155,.141],[-.21,.042,.191,.165],
  [-.11,.017,.242,.210],[.04,-.036,.269,.246],[.17,-.057,.255,.231],[.257,-.069,.205,.190],
  [.315,-.078,.138,.128],[.350,-.078,.028,.029],[.354,-.078,.003,.003]];
function sampleProfile(y){
  let i=0;while(i<humeralProfile.length-2&&humeralProfile[i+1][0]<y)i++;
  const a=humeralProfile[i],b=humeralProfile[i+1],f=(y-a[0])/(b[0]-a[0]);
  return [1,2,3].map(k=>mix(a[k],b[k],f));
}
function humeralSurface(y,a){
  const [cx,rx,rz]=sampleProfile(y),angle=Math.atan2(Math.sin(a-.082),Math.cos(a-.082));
  // A broad, smooth superior-lateral facet is continuous with the shaft.
  // No boolean intersection, separate sphere, or seam is used at its base.
  const rise=.155*Math.exp(-(((y-.143)/.176)**2)-((angle/.89)**4))*(1-smooth(y,.283,.345));
  return [cx+(rx+rise)*Math.cos(a),y,(rz+rise*.61)*Math.sin(a)];
}
function insertion(w,h=0){
  const y=.253-.024*w*w+h, a=.075+.77*w,p=humeralSurface(y,a);
  p[0]+=.003*Math.cos(a);p[2]+=.003*Math.sin(a);return p;
}
function footprint(w){return insertion(w);}
function makeArm(parent,m,unit,anchors) {
  const g=group(parent,'Humerus');g.position.set(...pivot);
  mesh(g,surface(105,112,(u,v)=>{
    const y=v<.32?mix(-1.68,-.25,v/.32):mix(-.25,.354,(v-.32)/.68);
    return humeralSurface(y,TAU*u);
  }),m.bone);
  mesh(g,surface(40,6,(u,v)=>[.061+.109*v*Math.cos(TAU*u),-1.68,.094*v*Math.sin(TAU*u)]),m.cut);
  oval(g,unit,m.bone,[.122,.091,-.169],[.085,.118,.105]);
  mesh(g,surface(22,38,(u,v)=>insertion(mix(-1.025,1.025,v),mix(-.021,.032,u))),m.footprint);
  for(let i=0;i<9;i++){
    const w=mix(-.94,.94,i/8);
    const points=Array.from({length:9},(_,j)=>{
      const p=insertion(w+.010*Math.sin(j*.39+i),mix(-.017,.028,j/8));p[0]+=.0018;return p;
    });
    tube(g,points,.0016,m.enthesis,8);
  }
  anchors.set('footprint',{g,p:footprint(.67)});return g;
}

function musclePoint(u,a,l){
  const bulge=Math.sin(Math.PI*u)**.76;
  const x=mix(-1.27,.136,u), y=.434+.144*u+.023*Math.sin(2.5*u);
  const z=-.078+.168*u;
  const wide=.046+.158*bulge+.078*u,thick=.027+.109*bulge*(1+.11*l);
  return [x,y+thick*Math.cos(a),z+wide*Math.sin(a)];
}
function makeMuscle(g,m,rig,anchors){
  const body=group(g,'Musculus supraspinatus');
  posed(body,77,32,(u,v,l)=>musclePoint(u,TAU*v,l),m.muscle,rig);
  for(let i=0;i<18;i++){
    const a=TAU*i/18;
    posed(body,40,2,(u,v,l)=>{
      const drift=.32*Math.sin(Math.PI*u)*(i%2===0?1:.8);
      const p=musclePoint(.014+.974*u,a+drift+.025*v,l);
      p[1]+=.004*Math.cos(a+drift);p[2]+=.004*Math.sin(a+drift);return p;
    },m.fascicle,rig);
  }
  anchors.set('muscle',{g:body,p:musclePoint(.47,Math.PI*.28,.5)});
}
function cubic(a,b,c,d,t){const s=1-t;return s*s*s*a+3*s*s*t*b+3*s*t*t*c+t*t*t*d;}
const injuryZone=w=>1-smooth(Math.abs(w-.02),.25,.72);
function survivingLength(w,injured,load){
  const gap=injured?injuryZone(w):0;
  return 1-gap*(.555+.106*load+.017*Math.sin(13*w)+.011*Math.cos(25*w));
}
function cuffPoint(u,w,h,l,injured){
  const end=armPoint(footprint(w),l);
  const y0=.601-.018*w*w,z0=.093+.119*w;
  const open=injured?injuryZone(w):0;
  const free=Math.max(0,(u-.15)/Math.max(.04,survivingLength(w,injured,l)-.15));
  const curl=open*smooth(free,.24,1);
  const undulation=.005*(1-l)*Math.sin(18*u+1.8*w) + curl*(.043*Math.sin(13*u+3*w)+.026);
  const x=cubic(.036,.270,.611,end[0],u)-.017*curl;
  const y=cubic(y0,.673+.035*l,.844+.025*l,end[1]+.007,u)+undulation;
  const z=cubic(z0,.097+.181*w,.025+.188*w,end[2],u)+.020*curl*Math.sin(8*w+.45);
  const thickness=(.024+.010*Math.sin(Math.PI*u))*(1-.62*smooth(u,.83,1));
  // Conform both faces of the attached fibres to the moving insertion.
  // Shortened, detached lanes stop before this transition.
  if(u>.92){
    const anchor=armPoint(insertion(w,h*.009),l);
    const blend=smooth(u,.92,1);
    return [mix(x,anchor[0],blend),mix(y+h*thickness,anchor[1],blend),mix(z,anchor[2],blend)];
  }
  return [x,y+h*thickness,z];
}
function makeCuff(g,m,injured){
  const sheet=group(g,injured?'Supraspinatus tendon · focal full-thickness defect':'Continuous supraspinatus tendon'),rig=[];
  const wAt=v=>mix(-1,1,v);
  for(const h of [-1,1]){
    posed(sheet,62,70,(u,v,l)=>{const w=wAt(v);return cuffPoint(u*survivingLength(w,injured,l),w,h,l,injured);},m.tendon,rig);
  }
  // Every surviving transverse row has a solid cut end. No upper or lower
  // sheet, sidewall or strand bridges the detached central rows to bone.
  for(const s of [0,1])posed(sheet,72,5,(v,h,l)=>{
    const w=wAt(v);return cuffPoint(s*survivingLength(w,injured,l),w,mix(-1,1,h),l,injured);
  },injured&&s===1?m.frayed:m.tendon,rig);
  for(const w of [-1,1])posed(sheet,60,5,(u,h,l)=>cuffPoint(u,w,mix(-1,1,h),l,injured),m.tendon,rig);
  for(let i=0;i<25;i++){
    const lane=mix(-.985,.985,i/24);
    posed(sheet,53,2,(u,v,l)=>{
      const w=lane+.008*(v-.5)+.007*Math.sin(14*u+i*.72)*(1-l);
      const stop=survivingLength(w,injured,l);
      return cuffPoint(u*stop,w,1.056,l,injured);
    },i%3===1?m.fiberShade:m.strand,rig);
  }
  return {sheet,rig};
}
function bursaPoint(u,w,layer,l){
  const edge=Math.sqrt(Math.max(.032,1-(2*u-1)**2));
  const longitudinal=mix(.074,.982,u),ww=w*edge;
  const p=cuffPoint(longitudinal,ww,1,l,false);
  p[1]+=.023+.009*Math.sin(Math.PI*u)+layer*(.003+.0025*edge);
  return p;
}
function makeBursa(parent,m,rig,anchors){
  const g=group(parent,'Bursa subacromialis'),remnant=group(g,'Anterior bursal wall'),cover=group(g,'Posterior bursal window');
  function piece(node,lo,hi){
    for(const h of [-1,1])posed(node,48,12,(u,v,l)=>bursaPoint(u,mix(lo,hi,v),h,l),m.bursa,rig);
    for(const w of [lo,hi])posed(node,50,2,(u,v,l)=>bursaPoint(u,w,mix(-1,1,v),l),m.bursaEdge,rig);
  }
  piece(remnant,-1,-.66);piece(cover,-.66,1);
  anchors.set('bursa',{g,p:bursaPoint(.57,-.84,1,.5)});
  return {g,cover};
}

function tensions(parent,m){
  return [-.84,.03,.84].map(w=>{
    const g=group(parent,'Schematic tension marker');
    const geo=surface(14,3,()=>[0,0,0]),p=geo.attributes.position.setUsage(THREE.DynamicDrawUsage);
    const ribbon=mesh(g,geo,m.tension);ribbon.frustumCulled=false;
    return {w,g,p,geo};
  });
}
const lightGrey=c=>c.r*.2126+c.g*.7152+c.b*.0722;
function rigAt(rig,l){
  const half=l<=.5;
  for(const o of rig){o.morphTargetInfluences[0]=half?2*l:2*(1-l);o.morphTargetInfluences[1]=half?0:2*l-1;}
}
export function createScene(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.55));renderer.setClearColor(0x08151d,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.025;
  const scene=new THREE.Scene(),main=new THREE.OrthographicCamera(-2,2,2,-2,.05,40);
  const overview=new THREE.OrthographicCamera(-1.65,1.65,1.65,-1.65,.05,40);
  main.position.z=9;overview.position.z=9;
  const sky=new THREE.HemisphereLight('#deecf0','#655d70',1.63);scene.add(sky);
  const key=new THREE.DirectionalLight('#f4f4ff',2.14);key.position.set(-2,5,6);scene.add(key);
  const rim=new THREE.DirectionalLight('#9acaba',.90);rim.position.set(3,3,-3);scene.add(rim);
  const m=Object.fromEntries(Object.entries(palette).map(([key,color])=>[key,mat(color)]));
  m.frayed=mat('#839889');m.fiberShade=mat('#829c94');m.bursa.transparent=true;m.bursa.depthWrite=false;
  m.bursaEdge.transparent=true;m.bursaEdge.opacity=.75;m.bursaEdge.depthWrite=false;
  m.tension=mat(palette.tension,{emissive:palette.tension,emissiveIntensity:.28});
  const anchorsMap=new Map(),root=group(scene,'Posterior-superior view of right shoulder'),frame=group(root,'Scapulohumeral articulation');
  const unit=new THREE.SphereGeometry(1,30,21),rig=[];
  makeScapula(frame,m,unit,anchorsMap);const acromion=makeAcromion(frame,m,anchorsMap);
  const humerus=makeArm(frame,m,unit,anchorsMap);makeMuscle(frame,m,rig,anchorsMap);
  const intact=makeCuff(frame,m,false),torn=makeCuff(frame,m,true);
  const bursa=makeBursa(frame,m,rig,anchorsMap),markers=tensions(frame,m);
  const colors=new Map(Object.values(m).map(o=>[o,[o.color.clone(),o.emissive.clone()]]));
  let width=1,height=1,mono=null,load=0,injured=false,cached='',locator=null;
  let state={t:0,healthy:false,mono:false,opacity:.55,zoom:1,pan:0,yaw:0,focus:'auto',cut:true};
  function paletteMode(on){
    if(mono===on)return;
    colors.forEach(([c,e],o)=>{
      if(on){o.color.setScalar(lightGrey(c));o.emissive.setScalar(lightGrey(e));}
      else{o.color.copy(c);o.emissive.copy(e);}
    });
    sky.color.set(on?'#ededed':'#deecf0');sky.groundColor.set(on?'#686868':'#655d70');
    key.color.set(on?'#fafafa':'#f4f4ff');rim.color.set(on?'#c1c1c1':'#9acaba');mono=on;
  }
  function aim(camera,cx,cy,w,h,aspect,zoom,pan){
    const half=Math.max(h*.5,w*.5/aspect)/zoom;
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
    camera.position.set(cx,cy+pan,9);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  }
  function update(next={}){
    state={...state,...next};
    const t=clamp(+state.t||0,0,1),mode=state.focus||'auto';
    injured=!state.healthy;
    load=smooth(t,.379,.559)*(1-smooth(t,.798,.982));
    const reveal=smooth(t,.153,.396)*(1-.67*smooth(t,.834,1));
    paletteMode(Boolean(state.mono));
    const isCut=Boolean(state.cut);
    intact.sheet.visible=!injured;torn.sheet.visible=injured;acromion.window.visible=!isCut;
    bursa.cover.visible=!isCut||mode==='bursa';
    m.bursa.opacity=.12+.27*clamp(state.opacity,0,1);
    m.bone.transparent=true;m.bone.opacity=.72+.28*clamp(state.opacity,0,1);
    m.bone.depthWrite=true;
    const poseKey=load.toFixed(5)+'/'+injured;
    if(poseKey!==cached){
      rigAt(rig,load);rigAt(injured?torn.rig:intact.rig,load);cached=poseKey;
    }
    humerus.rotation.z=armAngle*load;frame.rotation.z=.13*load;
    const zoom=clamp(state.zoom||1,.4,5),pan=+state.pan||0,yaw=+state.yaw||0;
    const close=mode==='auto'?reveal:1;
    root.rotation.set(mix(.29,.85,close),-.17+yaw,.005,'YXZ');
    const center=new THREE.Vector3(.46,.63,.045);
    if(mode==='muscle')center.set(-.56,.57,.02);
    if(mode==='footprint')center.fromArray(armPoint(footprint(.03),load));
    if(mode==='acromion')center.set(.43,.91,.13);
    if(mode==='bursa')center.fromArray(bursaPoint(.55,-.25,1,load));
    const pos=frame.localToWorld(center);
    const h=mix(3.24,mode==='auto'?1.26:1.07,close);
    const w=mix(3.10,mode==='muscle'?1.89:mode==='auto'?2.05:1.49,close);
    const cx=mix(.00,pos.x,close),cy=mix(-.18,pos.y,close);
    aim(main,cx,cy,w,h,width/height,zoom,pan);
    // Short transversal bands trace the line of pull. On an avulsed lane
    // each band terminates on the folded free end. It never crosses air.
    const drive=smooth(t,.39,.43)*(1-smooth(t,.76,.79));
    const tick=(t-.38)*5.75;
    for(const mark of markers){
      mark.g.visible=drive>.01;if(!mark.g.visible)continue;
      const q=tick-Math.floor(tick),stop=survivingLength(mark.w,injured,load);
      const reach=Math.min(stop-.006,q*1.11);
      for(let j=0;j<=3;j++)for(let i=0;i<=14;i++){
        const ww=mark.w+(i/14-.5)*.178;
        const u=Math.max(0,Math.min(reach+(j/3-.5)*.022,survivingLength(ww,injured,load)-.002));
        const p=cuffPoint(u,ww,1.13,load,injured);mark.p.setXYZ(j*15+i,...p);
      }
      mark.p.needsUpdate=true;mark.geo.computeVertexNormals();
    }
    scene.updateMatrixWorld(true);
    renderer.setScissorTest(false);renderer.setViewport(0,0,width,height);
    renderer.setClearColor(0x08151d,0);renderer.render(scene,main);
    locator=null;
    if(close>.62 && mode==='auto'){
      const box=Math.min(width*.24,height*.28,152),insetH=box*1.01,pad=6;
      const prior=root.rotation.x;root.rotation.x=.24;root.updateMatrixWorld(true);
      renderer.setScissorTest(true);renderer.setScissor(pad,height-insetH-pad,box,insetH);
      renderer.setViewport(pad,height-insetH-pad,box,insetH);renderer.setClearColor(0x11212a,1);
      aim(overview,.00,-.16,3.15,3.00,box/insetH,1,0);renderer.render(scene,overview);
      renderer.setScissorTest(false);renderer.setViewport(0,0,width,height);
      root.rotation.x=prior;root.updateMatrixWorld(true);
      locator={w:(box+pad)/width,h:(insetH+pad)/height};
    }
  }
  function project(id){
    let p,g;if(id==='tendon'){g=frame;p=V(cuffPoint(.31,.57,1,load,injured));}
    else{const a=anchorsMap.get(id);if(!a)return null;p=V(a.intact&&!state.cut?a.intact:a.p);g=a.g;}
    if(id==='bursa')p=V(bursaPoint(.57,-.84,1,load));
    g.localToWorld(p).project(main);if(Math.abs(p.x)>1||Math.abs(p.y)>1)return null;
    const x=(p.x+1)/2,y=(1-p.y)/2;
    if(locator&&x<locator.w&&y<locator.h)return null;
    return {id,x,y};
  }
  function resize(){
    const rect=canvas.getBoundingClientRect();width=Math.max(1,Math.round(rect.width));height=Math.max(1,Math.round(rect.height));
    renderer.setSize(width,height,false);update();
  }
  function dispose(){
    const geos=new Set(),mats=new Set();scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material);});
    geos.forEach(g=>g.dispose());mats.forEach(o=>o.dispose());renderer.dispose();
  }
  resize();
  return {update,resize,dispose,project,anchors:()=>['muscle','tendon','footprint','acromion','bursa'].map(project).filter(Boolean)};
}
