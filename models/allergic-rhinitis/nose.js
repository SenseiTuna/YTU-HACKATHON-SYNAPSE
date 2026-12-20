import * as T from 'three';

// An anterior cut (+Z toward the viewer). The upper lateral contours are
// cropped at the medial orbital walls. Structures immediately behind the
// section recede in depth. No clinical length, airflow or fluid units.
// Coronal relationships: PMC7416352 and PMC9895468. Seasonal oedema: PMID 38470381.
const V=T.Vector3;
const {sin,cos,PI,abs}=Math;
const tau=2*PI,lerp=T.MathUtils.lerp,step=T.MathUtils.smoothstep;

// A porous cut surface for bone, a finer mottled vascular bed for the mucosa.
// One deterministic mipmapped field for both specimens, including offline use.
function pigment() {
  let seed=40189;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const n=128;
  const noise=Float32Array.from({length:n*n},rand);
  const value=(x,y,m)=>noise[((y+m)%m)*n+((x+m)%m)];
  function sample(x,y,m) {
    const i=Math.floor(x),j=Math.floor(y);
    return lerp(lerp(value(i,j,m),value(i+1,j,m),x-i),
      lerp(value(i,j+1,m),value(i+1,j+1,m),x-i),y-j);
  }
  const data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(y*n+x);
    const fine=sample(x/4,y/4,32);
    const islands=sample(x/6.4+sin(y*tau/16)*.17,y/6.4,20);
    const f=.38+.18*value(x,y,n)+.13*fine+.18*islands+.12*sample(x/16,y/16,8);
    data.fill(Math.round(f*255),i,i+3);
    data[i+3]=255;
  }
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}
const loop=(points,count=64)=>{
  const path=new T.CatmullRomCurve3(points.map(([x,y])=>new V(x,y,0)),true,'catmullrom',.45);
  return Array.from({length:count},(_,i)=>path.getPoint(i/count));
};
function section(outline,front,depth,{holes=[],expanded,round=.013}={}) {
  // Construct the cut face and rounded posterior wall rings separately. The
  // normal and swollen coordinates share vertices. Bony plates never deform.
  const xyz=[],target=[],uv=[],light=[],index=[];
  function point(a,b,z,c) {
    xyz.push(a.x,a.y,z);
    if(expanded)target.push(b.x,b.y,z);
    uv.push(a.x+.36*z,a.y+.29*z);
    light.push(c,c,c);
  }
  for(const contour of [outline,...holes]) {
    contour.forEach((p,i)=>point(p,expanded?.[i],front,1));
  }
  for(const tri of T.ShapeUtils.triangulateShape(outline,holes))index.push(...tri);
  for(const [k,contour] of [outline,...holes].entries()) {
    const start=xyz.length/3,n=contour.length;
    const dir=(T.ShapeUtils.isClockWise(contour)?1:-1)*(k?-1:1);
    const offset=(line,i,d)=>{
      const normal=line[(i+1)%n].clone().sub(line[(i+n-1)%n]).normalize();
      return line[i].clone().add(new V(-normal.y*d*dir,normal.x*d*dir,0));
    };
    const rows=[[0,0,.97],[round*.74,round*.29,1.13],[round,round,.91],[round,depth*.5,.43],[round*.77,depth,.13]];
    rows.forEach(([width,d,b],j)=>{
      for(let i=0;i<n;i++){
        point(offset(contour,i,width),expanded&&offset(expanded,i,width),front-d,b);
        if(j) {
          const a=start+(j-1)*n+i,c=start+(j-1)*n+(i+1)%n;
          if(dir>0)index.push(a,c,a+n,c,c+n,a+n);
          else index.push(a,a+n,c,c,a+n,c+n);
        }
      }
    });
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(light,3));
  if(expanded)g.morphAttributes.position=[new T.Float32BufferAttribute(target,3)];
  g.setIndex(index);g.computeVertexNormals();
  return g;
}

// Fixed maxilla, roof, vomer and floor. The paired openings are real holes.
// The small lateral chambers above the maxillary recesses are ethmoid cells.
const cavity=loop([[.103,1.26],[.15,1.425],[.32,1.43],[.47,1.28],[.625,.88],[.833,.589],
  [.963,.334],[1.092,-.12],[1.255,-.56],[1.247,-1.029],[1.115,-1.181],[.795,-1.21],
  [.286,-1.206],[.106,-1.08],[.095,-.51],[.112,.091],[.09,.695]],104);
const sinus=loop([[1.19,.186],[1.24,.402],[1.478,.408],[1.869,.366],[2.27,.149],
  [2.424,-.207],[2.37,-.496],[2.055,-.72],[1.913,-1.122],[1.657,-1.309],
  [1.478,-1.243],[1.423,-.782],[1.402,-.492],[1.302,-.122]],78);
const cells=[
  loop([[.605,1.399],[.768,1.478],[.983,1.393],[.926,1.072],[.781,.992]],28),
  loop([[1.096,1.315],[1.218,1.366],[1.347,1.154],[1.314,.913],[1.137,.916],[1.022,1.046]],28),
  loop([[.898,.898],[1.043,.887],[1.157,.682],[1.091,.539],[.967,.605]],26),
  loop([[1.284,.82],[1.491,.79],[1.593,.587],[1.291,.557],[1.196,.672]],26),
];
const edge=[[0,1.629],[.374,1.688],[.651,1.605],[1.01,1.61],[1.342,1.539],
  [1.447,1.287],[1.515,.999],[1.765,.697],[2.177,.493],[2.483,.399],[2.61,.102],
  [2.617,-.542],[2.419,-.864],[2.234,-1.359],[2.066,-1.622],[1.791,-1.707],
  [1.441,-1.634],[.93,-1.533],[.243,-1.489],[0,-1.492]];
const reflect=pts=>pts.map(p=>new V(-p.x,p.y,p.z));
const maxilla=loop([...edge,...edge.slice(1,-1).reverse().map(([x,y])=>[-x,y])],176);
const septum=loop([[.006,1.54],[.036,1.15],[.037,.785],[.063,.082],[.041,-.56],[.049,-1.187],
  [.102,-1.291],[-.088,-1.284],[-.045,-1.12],[-.047,-.56],[-.02,.107],[-.038,.786],[-.026,1.21]],86);

// Each turbinate has a rigid scroll and a separate vascular mantle. These are
// sections of the same three levels as the common-cold model, with a wider
// field for adjacent sinuses. Attachment points embedded in bone do not move.
const conchae=[
  {name:'Inferior',front:.156,root:[[1.19,-.208],[.952,-.224],[.777,-.312],[.622,-.467],[.547,-.63],[.579,-.742],[.733,-.758]],
   bone:.041,base:[[1.18,-.127],[.955,-.097],[.72,-.151],[.513,-.288],[.385,-.518],[.371,-.711],
    [.454,-.843],[.662,-.931],[.868,-.876],[.94,-.739],[.873,-.626],[.75,-.601],[.774,-.49],[.953,-.367],[1.215,-.351]],
   full:[[1.18,-.104],[.974,-.031],[.725,-.017],[.411,-.064],[.221,-.28],[.201,-.601],
    [.252,-.894],[.48,-1.026],[.841,-1.021],[1.036,-.864],[1.084,-.746],[1.032,-.631],[.992,-.538],[1.051,-.448],[1.215,-.389]]},
  {name:'Middle',front:.135,root:[[.702,.868],[.569,.776],[.487,.585],[.474,.331],[.53,.211],[.683,.211]],
   bone:.033,base:[[.733,.885],[.565,.911],[.431,.767],[.363,.521],[.362,.296],[.398,.16],
    [.534,.06],[.726,.061],[.799,.174],[.747,.301],[.621,.336],[.631,.588],[.752,.768]],
   full:[[.733,.891],[.561,.924],[.388,.803],[.288,.582],[.267,.315],[.308,.132],
    [.408,.04],[.66,.047],[.831,.182],[.782,.333],[.696,.411],[.685,.568],[.76,.755]]},
  {name:'Superior',front:.094,root:[[.568,1.208],[.436,1.155],[.351,1.039],[.395,.982]],
   bone:.025,base:[[.57,1.271],[.39,1.195],[.302,1.074],[.305,.943],[.412,.92],[.473,1.016],[.549,1.117]],
   full:[[.57,1.271],[.373,1.216],[.273,1.068],[.277,.933],[.4,.907],[.49,1.005],[.549,1.117]]},
];
function bonyScroll(spec) {
  const path=new T.CatmullRomCurve3(spec.root.map(([x,y])=>new V(x,y)));
  const half=[],other=[];
  for(let i=0;i<=38;i++){
    const t=i/38,p=path.getPointAt(t),tan=path.getTangentAt(t);
    const n=new V(-tan.y,tan.x,0);
    const d=spec.bone*(.94+.146*cos(6*PI*t)-.22*t);
    half.push(p.clone().addScaledVector(n,d));
    other.unshift(p.clone().addScaledVector(n,-d));
  }
  return section([...half,...other],spec.front+.018,spec.front+.066,{round:.006});
}

function droplet() {
  // The wider drop hangs below a narrow neck on the wet epithelial margin.
  const shape=[[.001,-1],[.62,-.9],[.95,-.69],[1,-.44],[.88,-.23],
    [.48,.12],[.31,.44],[.4,.71],[.68,.85],[.94,.94],[.01,1]];
  return new T.LatheGeometry(shape.map(([x,y])=>new T.Vector2(x,y)),18);
}
// Recessed paranasal cavities have a back wall. Their darker interiors
// distinguish them from the open, ventilated cross section of the nose.
function recesses() {
  const vertices=[],colour=[],faces=[];
  for(const [i,ring] of [sinus,...cells].entries()){
    const center=ring.reduce((c,p)=>c.add(p),new V()).multiplyScalar(1/ring.length);
    const start=vertices.length/3;
    for(let k=0;k<=8;k++){
      const t=k/8,scale=.994*cos(t*PI/2);
      for(const [j,p] of ring.entries()){
        const x=lerp(center.x,p.x,scale),y=lerp(center.y,p.y,scale);
        const d=.036+(i?.35:.89)*sin(t*PI/2);
        const v=.19+.68*(1-t)**3+.036*cos(x*9+y*8);
        vertices.push(x,y,-d);
        colour.push(v,v,v);
        if(k>0){
          const a=start+(k-1)*ring.length+j,b=start+(k-1)*ring.length+(j+1)%ring.length;
          faces.push(a,a+ring.length,b,b,a+ring.length,b+ring.length);
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colour,3));
  g.setIndex(faces);g.computeVertexNormals();
  return g;
}

function anatomy() {
  const mirrored=[cavity,sinus,...cells];
  const walls=section(maxilla,-.015,.79,{holes:[...mirrored,...mirrored.map(reflect)],round:.017});
  const septal=section(septum,.036,.081);
  const lining=new T.TubeGeometry(new T.CatmullRomCurve3(cavity,true),120,.047,10,true);
  const antrum=new T.TubeGeometry(new T.CatmullRomCurve3(sinus,true),80,.034,8,true);
  const ridge=section(loop([[.073,-1.276],[.639,-1.286],[1.014,-1.284],[1.286,-1.215],[1.382,-1.287],
    [1.231,-1.375],[.666,-1.371],[.089,-1.37]],50),.029,.077);
  const mantle=conchae.map(c=>section(loop(c.base,84),c.front,.87,{expanded:loop(c.full,84),round:.019}));
  const scroll=conchae.map(bonyScroll);
  const rim=conchae.map(c=>{
    const from=loop(c.base,84),to=loop(c.full,84);
    const shape=points=>new T.TubeGeometry(new T.CatmullRomCurve3(points,true),88,.012,6,true);
    const tube=shape(from);
    tube.morphAttributes.position=[shape(to).attributes.position];
    return tube;
  });
  const globe=new T.IcosahedronGeometry(.066,3);
  const p=globe.attributes.position,grain=[];
  for(let i=0;i<p.count;i++){
    const v=new V().fromBufferAttribute(p,i).normalize();
    const spikes=Math.pow(abs(sin(v.x*9.1)*cos(v.y*9.4)*sin(v.z*9.3)),3);
    v.multiplyScalar(.064+.031*spikes);
    grain.push(1,.81+.65*spikes,.53+.42*spikes);
    p.setXYZ(i,v.x,v.y,v.z);
  }
  globe.setAttribute('color',new T.Float32BufferAttribute(grain,3));
  globe.computeVertexNormals();
  return {walls,septal,lining,antrum,recess:recesses(),ridge,globe,mantle,scroll,rim,map:pigment(),
    drop:droplet(),lumen:new T.SphereGeometry(1,12,8),
    sphere:new T.SphereGeometry(1,22,13),arrow:new T.ConeGeometry(.036,.112,8),tail:new T.CylinderGeometry(.009,.009,.126,7)};
}

let shared;
export function makeNose(variant=0) {
  shared??=anatomy();
  const group=new T.Group();
  group.name='Cavitas nasi';
  const colours=[];
  function material(hex,options={},pale=hex) {
    const m=new T.MeshPhongMaterial({shininess:19,specular:0x252525,side:T.DoubleSide,forceSinglePass:true,...options});
    colours.push([m,new T.Color(hex),new T.Color(pale)]);
    return m;
  }
  const cut={map:shared.map,vertexColors:true,bumpMap:shared.map,bumpScale:.008};
  const wall=material(0x82796f,cut),bone=material(0xffedc6,cut);
  const recess=material(0x486276,{vertexColors:true,specular:0x020202});
  const membrane=material(0xbc6d77),sinus=material(0xab8584);
  const layer=material(0xef8286,cut,0xd0b4d7);
  const edge=material(0xffc6bc,{transparent:true,depthWrite:false},0xffdeed);
  const pore=material(0x8b3444,{},0x946799);
  const air=material(0x72deda);
  const serous=material(0x7ed9e3,{shininess:92,specular:0xe8ffff,transparent:true,opacity:.8,depthWrite:false});
  const pollen=material(0xffcc60,{shininess:24,vertexColors:true});
  const veil=material(0x9be1e6,{transparent:true,depthWrite:false,shininess:62,
    specular:0xddefff,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3});
  const deformed=[],vessels=[],flow=[],drops=[],grains=[];
  const targets={
    cavity:new V(-.221,.021,.13),turbinate:new V(-.56,-.63,.174),
    mucosa:new V(.416,-.579,.17),secretion:new V(.65,-1.127,.212),
  };
  function add(parent,name,geometry,mat) {
    const m=new T.Mesh(geometry,mat);
    m.name=name;
    parent.add(m);
    return m;
  }
  add(group,'Paranasal section',shared.walls,wall);
  add(group,'Septum nasi',shared.septal,bone);
  for(const side of [-1,1]) {
    const hemi=new T.Group();
    hemi.name=side===1?'Left':'Right';
    hemi.scale.x=side;
    group.add(hemi);
    add(hemi,'Nasal lining',shared.lining,membrane);
    add(hemi,'Maxillary sinus',shared.antrum,sinus);
    add(hemi,'Paranasal recesses',shared.recess,recess);
    add(hemi,'Hard palate',shared.ridge,bone);
    conchae.forEach(({name,front},i)=>{
      const coat=add(hemi,name+' mucosa',shared.mantle[i],layer);
      const shell=add(hemi,name+' film',shared.mantle[i],veil);
      shell.position.z=.0001;
      const margin=add(hemi,name+' surface',shared.rim[i],edge);
      margin.position.z=front+.009;
      deformed.push(coat,margin,shell);
      add(hemi,name+' concha',shared.scroll[i],bone);
    });
    // Transverse lumina in the submucosal venous plexus, off the bony scroll.
    const veins=[
      [.516,-.41,.321,-.322],[.724,-.232,.722,-.145],[.461,-.681,.3,-.63],
      [.63,-.838,.526,-.942],[.819,-.745,.87,-.824],[.92,-.297,.957,-.357],
      [.459,.641,.414,.631],[.542,.298,.57,.29],[.683,.134,.67,.14],
    ];
    veins.forEach(([x,y,a,b],i)=>{
      const m=add(hemi,'Vascular lumen',shared.lumen,pore);
      m.rotation.z=sin(i*9.1)*1.22;
      vessels.push({m,x,y,a,b,i});
    });
    for(let i=0;i<3;i++) {
      const marker=new T.Group();
      hemi.add(marker);
      marker.name='Airflow';
      add(marker,'Airflow direction',shared.arrow,air).position.y=.06;
      add(marker,'Airflow trace',shared.tail,air).position.y=-.057;
      flow.push({marker,side,i});
    }
    for(let i=0;i<2;i++) {
      const m=add(hemi,'Pollen',shared.globe,pollen);
      grains.push({m,side,i});
    }
    for(let i=0;i<4;i++){
      const m=add(hemi,'Serous secretion',i?shared.drop:shared.sphere,serous);
      drops.push({m,i,side});
    }
  }
  const up=new V(0,1,0),direction=new V();
  let prior='';
  function update(input={}) {
    const {t=0,exposure=0,swelling=0,wetness=0,mono=false,glass=.68}=input.view??input;
    const s=variant?swelling:0,w=variant?wetness:0;
    const key=mono+':'+s;
    if(key!==prior){
      prior=key;
      if(pollen.vertexColors===mono){pollen.vertexColors=!mono;pollen.needsUpdate=true;}
      for(const [mat,base,pale] of colours){
        const c=mat.color.copy(base).lerp(pale,s);
        if(mono)c.setScalar(.213*c.r+.715*c.g+.072*c.b);
      }
    }
    veil.opacity=.27*glass;
    edge.opacity=.35+.61*glass;
    serous.opacity=.67+.28*glass;
    for(const m of deformed)m.morphTargetInfluences[0]=s;
    for(const {m,x,y,a,b,i} of vessels) {
      const radius=(.024+.006*sin(4*i))*(1+s*.55);
      m.position.set(lerp(x,a,s),lerp(y,b,s),i<6?.166:.145);
      m.scale.set(radius*1.25,radius*.68,.008);
    }
    for(const {marker,side,i} of flow) {
      const u=(t*5+.34*i+.04)%1;
      const f=i===0?.97:i===1?.67:.91;
      const k=step(u,0,.17)*(1-step(u,.76,1))*(1-s*(i===1?.47:.81));
      marker.position.set((i===0?.238-s*.056:i===1?.223-s*.022:1.055+s*.042)+.024*cos(u*PI),
        (i===0?-.997:i===1?-.031:-1.11)+f*u*.49,1.24-1.98*u);
      marker.quaternion.setFromUnitVectors(up,direction.set(-.11*sin(PI*u),.57,-.88).normalize());
      marker.scale.setScalar(k);
    }
    for(const {m,side,i} of grains) {
      const u=step(exposure,(i===0?.05:.25)+(side===1?0:.05),i===0?.76:1);
      m.position.set(lerp(.29,i===0?.37:.41,u)+sin(4*PI*u)*.067-.192*s,
        lerp(i===0?-1.032:-.305,i===0?-.58:.4,u),1.31-1.086*u);
      m.scale.setScalar((i===0?1:.68)*step(u,0,.14)*(1-step(t,.26,.33)));
      m.visible=m.scale.x>0;
      m.rotation.set(1.5*u,2*PI*u,side*.4);
    }
    for(const {m,i,side} of drops) {
      const q=step(w,i*.092,1);
      const k=side===1?1:.84;
      m.visible=q>0;
      if(i===0) {
        m.position.set(.647,-1.161+.037*q,.151);
        m.scale.set(.48*q,.063*q,.126*q);
      }else{
        const y=i===1?-.933:i===2?-.965:-.932;
        const d=(i===1?.111:i===2?.068:.079)*q*k;
        m.position.set([0,.428,.709,.871][i],y-d,.186+.009*i);
        m.scale.set(.054*q*k,d,.054*q*k);
        m.rotation.z=.06*cos(i+side);
      }
    }
    targets.mucosa.set(.414-.155*s,-.579,.169);
  }
  update();
  return {group,targets,update};
}
