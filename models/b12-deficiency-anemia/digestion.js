import * as T from 'three';

// Anterior view, +Z toward the viewer, patient's right on the left. Original
// geometry. The small bowel is shortened, with representative jejunal and ileal
// loops. The cell windows magnify regions of the same preparation, not to scale.
// Anatomy NBK459366. Carrier exchange and uptake PMC4953733, PMC6297555.
const {PI,sin,cos,exp}=Math;
const V=T.Vector3;
const curve=points=>new T.CatmullRomCurve3(points.map(p=>new V(...p)));
const step=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const mix=T.MathUtils.lerp;
const tau=2*PI;

// Batch the fixed features of a dissected surface into one indexed geometry.
// u runs along an organ, v around a section.
function batch() {
  const xyz=[],rgb=[],tris=[];
  function grid(rows,cols,color,at) {
    const start=xyz.length/3, c=new T.Color(color);
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++) {
      const [p,shade=1]=at(i/rows,j/cols);
      xyz.push(p.x,p.y,p.z);
      rgb.push(c.r*shade,c.g*shade,c.b*shade);
      if(i&&j) {
        const k=start+i*(cols+1)+j;
        tris.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
      }
    }
  }
  function thread(points,r,color,rows=24,end=r) {
    const line=curve(points), frames=line.computeFrenetFrames(rows,false);
    const pts=line.getSpacedPoints(rows);
    grid(rows,7,color,(u,v)=>{
      const i=Math.round(rows*u),d=mix(r,end,u);
      return [pts[i].clone().addScaledVector(frames.normals[i],d*cos(tau*v))
        .addScaledVector(frames.binormals[i],d*sin(tau*v))];
    });
  }
  function oval(x,y,z,w,h,d,color,segments=12) {
    grid(segments,segments*2,color,(u,v)=>{
      const r=sin(PI*u);
      return [new V(x+w*r*cos(tau*v),y+h*cos(PI*u),z+d*r*sin(tau*v))];
    });
  }
  function geometry() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(tris);
    g.computeVertexNormals();
    return g;
  }
  return {grid,thread,oval,geometry};
}

// Paired profiles follow the gastric dome around the greater curvature to
// the pylorus. The rugae taper toward the outlet and merge into the antrum.
const lesser=curve([[.95,1.684],[.68,1.63],[.53,1.43],[.45,1.12],[.33,.89],[.19,.77],[.04,.8],[-.22,.91],[-.42,.883]]);
const greater=curve([[.95,1.684],[1.3,1.61],[1.54,1.31],[1.56,.97],[1.39,.64],[.96,.39],[.43,.34],[-.08,.48],[-.42,.617]]);
function stomach(u,v) {
  const a=lesser.getPoint(u), b=greater.getPoint(u), d=a.distanceTo(b);
  const r=sin(tau*v), fold=sin(v*tau*14+2.5*sin(8*u+v*19)+sin(18*u))
    +.24*sin(192*v+3*sin(16*u+7*v)+2*cos(13*u));
  const p=a.lerp(b,.5-.5*cos(tau*v));
  const depth=Math.min(.44,.46*d);
  p.z=.16+r*depth*(1-(v>.5?.13:.01)*fold);
  return [p,.93+(v>.5?.19:.04)*fold];
}

// For the bowel, each section is orthogonal to its local projected tangent.
// The cross-sectional radius tapers distally, as do the circular folds.
function tract(points,start,end,ridges) {
  const path=curve(points);
  path.arcLengthDivisions=800;
  function at(u,v) {
    const p=path.getPointAt(u),t=path.getTangentAt(u);
    const fold=sin(ridges*tau*u+.85*sin(tau*v+u*14)+sin(37*u))*Math.min(1,2*ridges*Math.min(u,1-u));
    const r=mix(start,end,u)*(1+(v>.5?.085:.022)*fold*(1-.45*u));
    const xy=cos(tau*v)*r/Math.hypot(t.x,t.y);
    p.x+=t.y*xy;
    p.y-=t.x*xy;
    p.z+=r*sin(tau*v);
    return [p,.92+.19*fold*(1-.4*u)];
  }
  return {path,at};
}

// Folded mesenteric sheet behind the jejunal and ileal loops. Keep the
// vascular arcades in low relief so they do not read as luminal tracers.
function mesentery(batch,path) {
  const root=new V(.086,-.01,-.46);
  const edge=new T.CatmullRomCurve3([3,4,6,11,12,13,14,15,16,22,23,24,25,28,29,30,32]
    .map(i=>path.points[i].clone().setZ(-.282)));
  function pt(u,v) {
    const p=root.clone().lerp(edge.getPointAt(u),v);
    p.z+=.05*v*sin(u*96+2*v);
    return p;
  }
  batch.grid(120,6,0x49424b,(u,v)=>[pt(u,v),.47+.14*sin(u*126-v*2)]);
  for(let i=0;i<11;i++) {
    const a=i/11,b=(i+1)/11;
    function vessel(u,v){const p=pt(u,v);p.z+=.034;return p.toArray();}
    batch.thread([vessel(a,.03),vessel(a,.33),vessel(a,.59)],.017,0x663744,12,.011);
    batch.thread([vessel(a,.59),vessel((a+b)*.5,.73),vessel(b,.59)],.01,0x753344,12);
    for(let j=0;j<3;j++){
      const u=mix(a,b,.5*(j%2)+.25*Math.floor(j/2));
      batch.thread([vessel(u,j===1?.73:.59),vessel(u+.016,.85),vessel(u,1)],.008,0x823849,10,.004);
    }
  }
}

function anatomy() {
  const lining=batch(), envelope=batch();
  const esophagus=tract([[.39,1.83,.06],[.42,1.61,.06],[.57,1.29,.09]],.122,.12,3);
  const duodenum=tract([[-.42,.75,.16],[-.502,.75,.16],[-.73,.858,.07],[-.943,.789,0],[-1.04,.50,-.05],
    [-.959,.225,-.145],[-.64,.143,-.21],[-.04,.14,-.18],[.225,.24,-.16],[.38,.14,-.12],[.48,.12,-.105]],.133,.127,19);
  const bowel=tract([[.48,.12,-.105],[.58,.10,-.09],[.86,.061,-.07],[1.38,.24,.09],[1.72,.152,.26],
    [1.83,-.11,.31],[1.72,-.41,.33],[1.42,-.489,.28],[.98,-.256,.24],[.6,-.26,.14],[.477,-.535,.079],
    [.8,-.679,.06],[1.19,-.773,.05],[1.47,-1.02,.11],[1.32,-1.365,.26],[.93,-1.485,.27],[.66,-1.25,.24],
    [.229,-1.008,.12],[.132,-.654,.09],[.133,-.287,-.02],[-.22,-.21,-.11],[-.455,-.51,-.09],
    [-.269,-1.01,.05],[-.322,-1.44,.23],[-.56,-1.55,.33],[-.828,-1.328,.265],[-.746,-.868,.19],
    [-.812,-.493,.13],[-1.06,-.273,.064],[-1.403,-.367,0],[-1.48,-.637,-.01],[-1.177,-.824,.055],
    [-1.12,-1.063,.145],[-1.46,-1.235,.175],[-1.937,-1.17,.09]],.127,.111,92);
  const wall=(surface,rows,cols,tint)=>{
    lining.grid(rows,cols,tint,(u,v)=>surface(u,.5+.5*v));
    envelope.grid(rows,cols,0x80d6d8,(u,v)=>surface(u,.5*v));
    for(const edge of [0,.5]) {
      lining.grid(rows,3,0xe9b8a4,(u,v)=>{
        const p=surface(u,edge)[0];
        return [p.lerp(surface(u,.75)[0],.075*v)];
      });
    }
  };
  wall(esophagus.at,24,16,0xbd8586);
  wall(stomach,88,70,0xb36e69);
  wall(duodenum.at,112,14,0xbe8975);
  wall(bowel.at,520,12,0x986674);
  mesentery(lining,bowel.path);
  // Superficial submucosal branches along the greater curvature.
  for(let j=0;j<8;j++) {
    const branch=[];
    for(let i=0;i<=10;i++){
      const p=stomach(.145+.08*j+.007*i+.008*sin(i*2+j),.485-.011*i)[0];
      branch.push(p.toArray());
    }
    lining.thread(branch,.011,j%2?0xa44951:0x4b7085,15,.002);
  }
  // A short haustrated caecal pouch, appendix and beginning of ascending colon.
  lining.grid(54,32,0x846374,(u,v)=>{
    const r=.23*Math.min(1,Math.sqrt(u*4))*(1+.094*sin(u*22+cos(tau*v*3)));
    return [new V(-2.117-.06*cos(5*u)+r*cos(tau*v),-1.544+1.085*u,.01+r*sin(tau*v)),.8+.2*sin(u*22)];
  });
  lining.thread([[-2.08,-1.405,-.02],[-2,-1.64,.035],[-1.87,-1.717,.05],[-1.716,-1.688,.13]],.044,0xa47984,20,.029);
  const opening=Array.from({length:31},(_,i)=>[-2.135+.221*cos(i*tau/30),-.458,.01+.219*sin(i*tau/30)]);
  lining.thread(opening,.019,0xc4a198,32);
  return {mucosa:lining.geometry(),shell:envelope.geometry(),duodenum:duodenum.path,bowel:bowel.path};
}

// One round microscope field at a time. An epithelial nucleus sits on the
// basal side of each enterocyte. Its apical brush border faces the lumen.
const lens=new V(-1.85,1.00,.53);
function windows() {
  const gland=batch(), villus=batch(), face=batch();
  face.oval(0,0,-.026,.748,.748,.025,0x142634,28);
  face.thread(Array.from({length:61},(_,i)=>[.748*cos(i*tau/60),.748*sin(i*tau/60),0]),.012,0x9acecc,64);
  gland.thread([[-.428,.459,.008],[-.512,.064,.008],[-.412,-.26,.008],[0,-.481,.008],
    [.412,-.26,.008],[.512,.064,.008],[.428,.459,.008]],.128,0x804d62,42);
  villus.grid(8,8,0xa35d5b,(u,v)=>[new V(-.528+1.056*u,.63*v-.32,.054)]);
  for(let i=-2;i<=2;i++) {
    const x=i*.212;
    villus.oval(x,-.028,.04,.111,.321,.086,0xc78870);
    villus.oval(x,-.164,.124,.075,.101,.045,0x755574);
    for(let j=-3;j<=3;j++){
      const a=x+j*.029,b=.287-.06*(j/3)**2;
      villus.thread([[a,b-.032,.087],[a,b,.088],[a+.004,b+.05,.08]],.011,0xf8d0a4,4);
    }
    const q=PI*.5+i*.51;
    const dx=cos(q),dy=-sin(q);
    gland.oval(dx*.49,dy*.49+.037,.074,i===0?.224:.155,i===0?.28:.186,.108,i===0?0xf09583:0x887590);
    gland.oval(dx*.525,dy*.525+.037,.174,.08,.09,.048,0x6a4063);
    if(!i)for(let k=0;k<8;k++){
      const a=tau*k/8;
      gland.oval(.157*cos(a),-.42+.137*sin(a),.167,.035,.026,.018,0xbed3c5,7);
    }
  }
  for(const sign of [-1,1]){
    gland.oval(sign*.494,.043,.081,.145,.161,.101,0x907594);
    gland.oval(sign*.547,.047,.162,.059,.076,.036,0x5b4063);
    for(let i=0;i<2;i++){
      const x=sign*(.5-.066*i),y=.257+.201*i;
      gland.oval(x,y,.056,.163,.117,.077,0xaa888d);
      gland.oval(x+.059*sign,y,.119,.053,.065,.031,0x665875);
    }
  }
  villus.thread([[-.46,-.426,.042],[-.262,-.473,.054],[.1,-.466,.037],[.459,-.409,.07]],.095,0x9c4157);
  for(const x of [-.35,-.176,.183,.366])
    villus.oval(x,-.47+.32*x*x,.135,.067,.043,.019,0xd66868);
  return {face:face.geometry(),gland:gland.geometry(),villus:villus.geometry()};
}

const stomachSite=new V(1.233,1.279,.355), outlet=new V(-.42,.75,.16);
const factorRoute=curve([stomachSite.toArray(),[.891,1.012,.28],[.604,.77,.221],[.29,.558,.19],
  [.04,.593,.185],[-.221,.726,.161],outlet.toArray(),[-.72,.858,.07],[-.93,.795,.01]]);
const vitaminRoute=curve([[.426,1.68,.12],[.582,1.249,.204],[.786,.833,.209],[.521,.59,.17],
  [.122,.558,.16],[-.18,.701,.159],outlet.toArray(),[-.71,.854,.07],[-.96,.756,0],[-1.02,.435,-.049]]);
let shared;
function makeShared() {
  const anatomyData=anatomy();
  const targets={stomach:stomachSite,duodenum:anatomyData.duodenum.getPointAt(.35),ileum:anatomyData.bowel.getPointAt(.965)};
  const lines=[targets.stomach,targets.ileum].map((p,i)=>{
    const line=batch();
    const anchor=i?[-1.76,.26,.53]:[-1.184,1.339,.53];
    const elbow=i?[-1.693,-.957,.44]:[-.45,1.46,.53];
    const contact=new V(...elbow).sub(p).setZ(0).setLength(.188).add(p);
    line.thread([anchor,elbow,[contact.x,contact.y,p.z+.226]],.009,0xb8d9dc,28);
    line.thread(Array.from({length:33},(_,k)=>[p.x+.188*cos(k*tau/32),p.y+.188*sin(k*tau/32),p.z+.23]),.009,0xd9ede6,36);
    return line.geometry();
  });
  return {...anatomyData,...windows(),targets,lines};
}

function glassMaterial() {
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{opacity:{value:.5},grey:{value:0}},
    vertexShader:`
      varying vec3 n;
      void main(){
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 n;
      uniform float opacity,grey;
      void main(){
        vec3 normal=normalize(n);
        float edge=pow(1.-abs(normal.z),2.);
        float gleam=pow(abs(dot(normal,normalize(vec3(-.4,.7,.62)))),16.);
        vec3 c=vec3(.014,.093,.14)+vec3(.265,.617,.636)*(edge+.42*gleam);
        c=mix(c,vec3(dot(c,vec3(.213,.715,.072))),grey);
        gl_FragColor=vec4(c,opacity*(.46+.49*edge+.29*gleam));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export function makeDigestion(variant) {
  shared??=makeShared();
  const group=new T.Group();
  group.name='Vitamin B12 absorption';
  const targets=Object.fromEntries(Object.entries(shared.targets).map(([k,v])=>[k,v.clone()]));
  const skin=glassMaterial();
  const tissue=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:21,specular:0x2e2933});
  const line=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  function add(name,geometry,material=tissue) {
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;
    group.add(mesh);
    return mesh;
  }
  add('Mucosa',shared.mucosa);
  add('Serosa',shared.shell,skin);
  const [face,gland,villus]=['face','gland','villus'].map(key=>add(key,shared[key]));
  for(const m of [face,gland,villus])m.position.copy(lens);
  const [gastricLink,ilealLink]=shared.lines.map((g,i)=>add(i?'ileal site':'gastric site',g,line));

  // Geometric tokens stand for carriers. Two violet halves split at the
  // duodenum. A single C clasp follows B12 only in the IF-dependent pathway.
  const ball=new T.SphereGeometry(.082,20,14);
  const clasp=new T.TorusGeometry(.128,.036,10,32,1.51*PI);
  const vitaminColor=new T.MeshPhongMaterial({color:0xffbf49,emissive:0xc36707,shininess:44});
  const factorColor=new T.MeshPhongMaterial({color:0x5afad3,emissive:0x0e715f});
  const binder=new T.MeshPhongMaterial({color:0xb4a1f7,emissive:0x46346e});
  const b12=add('B12',ball,vitaminColor);
  const factor=add('Intrinsic factor',clasp,factorColor);
  const zoomB12=add('B12 uptake',ball,vitaminColor);
  const zoomIF=add('Magnified intrinsic factor',clasp,factorColor);
  const lobes=[-1,1].map(()=>add('Haptocorrin',new T.TorusGeometry(.122,.028,8,21,PI*.79),binder));
  const nativeMeshes=[group.children[0],face,gland,villus,gastricLink,ilealLink].map(mesh=>[mesh,mesh.geometry]);
  const pigment=[vitaminColor,factorColor,binder].map(mat=>[mat,mat.color.clone(),mat.emissive.clone()]);
  const grey=c=>new T.Color().setScalar(.213*c.r+.715*c.g+.072*c.b);
  let neutral=false;
  function monochrome(mono){
    if(neutral===mono)return;
    neutral=mono;
    skin.uniforms.grey.value=mono?1:0;
    for(const [mesh,geometry] of nativeMeshes) {
      if(!mono){mesh.geometry=geometry; continue;}
      if(!geometry.userData.mono){
        const g=new T.BufferGeometry();
        const col=geometry.attributes.color.clone();
        const c=new T.Color();
        for(let i=0;i<col.count;i++) {
          const f=grey(c.fromBufferAttribute(col,i)).r;
          col.setXYZ(i,f,f,f);
        }
        g.setAttribute('position',geometry.attributes.position);
        g.setAttribute('normal',geometry.attributes.normal);
        g.setAttribute('color',col);
        g.setIndex(geometry.index);
        geometry.userData.mono=g;
      }
      mesh.geometry=geometry.userData.mono;
    }
    for(const [material,c,e] of pigment){
      material.color.copy(mono?grey(c):c);
      material.emissive.copy(mono?grey(e):e);
    }
  }

  function update({gastric=0,binding=0,transit=0,uptake=0,mono=false,glass=.5}={}) {
    monochrome(mono);
    skin.uniforms.opacity.value=glass;
    const absorbed=!variant?uptake:0;
    const expose=step(binding,0,.42);
    const bind=step(binding,.42,1);
    const intoIleum=transit>=.84;
    gland.visible=gastricLink.visible=!intoIleum;
    villus.visible=ilealLink.visible=intoIleum;

    const cup=step(transit,.84,1);
    const p=b12.position;
    if(transit>0) {
      // Slow slightly at the duodenal sweep before entering the longer loops.
      if(transit<.19)shared.duodenum.getPointAt(mix(.35,1,transit/.19),p);
      else shared.bowel.getPointAt(.965*(transit-.19)/.81,p);
    }else vitaminRoute.getPointAt(gastric,p).lerp(targets.duodenum,expose);
    b12.scale.setScalar(1-step(absorbed,.25,.62));
    lobes.forEach((lobe,i)=>{
      lobe.visible=expose<1;
      lobe.scale.setScalar(1-expose);
      lobe.rotation.z=PI*(i+.105);
      lobe.position.copy(p);
      lobe.position.y+=(1-2*i)*.25*expose;
    });
    factor.visible=!variant;
    factor.scale.setScalar(step(gastric,.16,.29)*(1-step(absorbed,.26,.53)));
    factorRoute.getPointAt(Math.max(0,(gastric-.17)/.83),factor.position).lerp(p,bind);
    factor.rotation.z=.748*PI-bind*PI/2;
    // The enterocyte internalizes the complex. IF is degraded inside the cell
    // before the vitamin exits from the basal side toward the blood.
    zoomB12.visible=intoIleum;
    zoomB12.scale.setScalar(1.19*cup);
    zoomB12.position.copy(lens);
    zoomB12.position.z+=.217;
    zoomB12.position.y+=.527-.986*absorbed;
    zoomIF.visible=!variant;
    zoomIF.rotation.z=.748*PI;
    if(intoIleum){
      zoomIF.position.copy(zoomB12.position);
      zoomIF.rotation.z=.248*PI;
      zoomIF.scale.setScalar(1.12*cup*(1-step(absorbed,.4,.64)));
    }else{
      zoomIF.position.copy(lens);
      zoomIF.position.z+=.211;
      zoomIF.position.y+=-.112+.606*step(gastric,0,.35);
      zoomIF.scale.setScalar(1.24*step(gastric,0,.1));
    }
  }
  update();
  return {group,targets,update};
}
