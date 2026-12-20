import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Oblique anterior view of a raised right arm. The forearm is pronated.
// Channels on the dorsal hand converge towards the medial elbow and axilla.
// https://pmc.ncbi.nlm.nih.gov/articles/PMC5891651/
// https://www.cancer.gov/about-cancer/treatment/side-effects/lymphedema/lymphedema-hp-pdq
const {sin,cos,PI,exp}=Math;
const axis=new T.Vector3(0,0,1);
const world=(x,y,z=0)=>new T.Vector3(x,y,z).applyAxisAngle(axis,.391);
const bell=(x,c,w)=>exp(-(((x-c)/w)**2));

// Rings follow the hand, styloids, flexor mass, epicondyles and deltoid.
// x, axis offset, half width, half depth, change in subcutaneous thickness.
const sections=[
  [-2.239,.044,.015,.008,.003],[-2.219,.042,.15,.047,.011],
  [-2.165,.033,.251,.073,.038],[-2.071,.029,.286,.092,.065],
  [-1.947,.014,.284,.102,.076],[-1.803,.002,.268,.119,.077],
  [-1.668,.003,.229,.126,.079],[-1.589,.013,.212,.14,.087],
  [-1.519,.015,.206,.141,.091],[-1.439,.018,.189,.14,.104],
  [-1.274,.029,.206,.153,.113],[-1.066,.042,.228,.181,.118],
  [-.782,.068,.265,.218,.122],[-.521,.093,.298,.263,.116],
  [-.307,.106,.308,.291,.101],[-.136,.107,.291,.271,.095],
  [-.011,.099,.266,.243,.085],[.086,.092,.26,.229,.077],
  [.179,.086,.264,.237,.073],[.291,.076,.242,.251,.066],
  [.493,.054,.261,.275,.059],[.716,.046,.295,.314,.054],
  [.997,.03,.325,.328,.05],[1.278,.049,.328,.327,.046],
  [1.461,.074,.332,.343,.038],[1.653,.101,.374,.38,.029],
  [1.846,.114,.427,.43,.02],[2.004,.122,.427,.439,.009],
  [2.16,.13,.358,.384,0],[2.281,.14,.203,.241,0],[2.322,.15,.002,.002,0],
];
const digits=[
  // knuckle, proximal interphalangeal joint, distal joint, fingertip
  [[-2.061,.234],[-2.266,.267],[-2.415,.291],[-2.539,.31]],
  [[-2.124,.101],[-2.39,.113],[-2.547,.125],[-2.682,.138]],
  [[-2.136,-.041],[-2.428,-.055],[-2.613,-.064],[-2.767,-.061]],
  [[-2.115,-.181],[-2.375,-.224],[-2.532,-.251],[-2.673,-.262]],
  [[-1.689,-.121],[-1.898,-.283],[-2.067,-.397],[-2.236,-.462]],
];

function mixSections(keys,i,t) {
  const a=keys[Math.max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[Math.min(i+2,keys.length-1)];
  return b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k]))));
}

// Both surfaces have the same topology. Only the tissue envelope expands.
// The arterial, venous and nodal landmarks remain in their original frames.
function envelope() {
  const tris=[], rest=[], swollen=[];
  function loft(n,m,point) {
    const start=rest.length/3;
    for(let i=0;i<=n;i++){
      for(let j=0;j<m;j++){
        const p=i/n, theta=j*2*PI/m;
        rest.push(...point(p,theta,0).toArray());
        swollen.push(...point(p,theta,1).toArray());
        if(i<n) {
          const k=start+i*m+j,next=start+i*m+(j+1)%m;
          tris.push(k,next,k+m,next,next+m,k+m);
        }
      }
    }
  }
  loft((sections.length-1)*4,48,(p,theta,sw)=>{
    const t=p*(sections.length-1), k=Math.min(sections.length-2,Math.floor(t));
    const [x,y,w,d,thickness]=mixSections(sections,k,t-k);
    const cy=cos(theta),sz=sin(theta);
    // Dorsal tendons and extensor ridges fade under swollen skin.
    const shape=(.024*cos(theta*5+.32+1.6*x)*bell(x,-.62,.69)
      +.044*cos(theta*4+.4*x)*bell(x,1.06,.73)
      +.043*cos(theta*9)*bell(x,-2.012,.235))*(1-.79*sw);
    const fat=sw*thickness;
    return world(x,y+cy*(w*(1+shape)+fat),sz*(d*(1+shape)+fat)+fat*.16);
  });
  digits.forEach((points,i)=>{
    const [base,prox,dist,tip]=points;
    const thumb=i===4;
    const radius=[.057,.063,.066,.065,.084][i];
    const joint=(a,b,f,r,z)=>[T.MathUtils.lerp(a[0],b[0],f),T.MathUtils.lerp(a[1],b[1],f),r,z];
    const rings=[
      joint(base,prox,0,thumb?1.18:1.06,0),joint(base,prox,.23,thumb?1.12:1.04,.014),
      joint(base,prox,.74,.93,.005),joint(base,prox,.97,.995,.004),
      joint(prox,dist,.48,.8,-.002),joint(prox,dist,.96,.835,-.016),
      joint(dist,tip,.49,.736,-.032),joint(dist,tip,.76,.635,-.038),
      joint(dist,tip,.94,.38,-.038),joint(dist,tip,1,0,-.036),
    ];
    loft(27,16,(u,a,sw)=>{
      const t=u*9,k=Math.min(8,Math.floor(t));
      const [x,y,r,z]=mixSections(rings,k,t-k);
      const slope=(rings[k+1][1]-rings[k][1])/(rings[k+1][0]-rings[k][0]);
      const angle=Math.atan(slope);
      const breadth=radius*r*(1+.18*sw),offset=sw*y*(thumb?.108:.218);
      return world(x+sin(angle)*cos(a)*breadth,y-cos(angle)*cos(a)*breadth+offset,
        z+.94*breadth*sin(a)+.01*sw);
    });
  });
  // A cropped chest wall and anterior axillary fold frame the proximal vessels.
  loft(36,32,(p,a)=>{
    const y=-1.22+1.67*p;
    const width=.277+.123*p+.168*bell(p,.694,.148);
    const x=2.62-.44*(1-p);
    return world(x-width*(.48+.52*cos(a)),y,-.061+sin(a)*(.201+.154*p));
  });
  const geom=new T.BufferGeometry();
  geom.setIndex(tris);
  geom.setAttribute('position',new T.Float32BufferAttribute(swollen,3));
  geom.computeVertexNormals();
  geom.setAttribute('expandedNormal',geom.getAttribute('normal').clone());
  geom.morphAttributes.position=[geom.getAttribute('position')];
  geom.setAttribute('position',new T.Float32BufferAttribute(rest,3));
  geom.computeVertexNormals();
  return geom;
}

function glassMaterial() {
  return new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{alpha:{value:.7},mono:{value:false},swelling:{value:0},late:{value:0}},
    vertexShader:`
      #include <morphtarget_pars_vertex>
      uniform float swelling;
      attribute vec3 expandedNormal;
      varying vec3 n,p;
      void main(){
        #include <begin_vertex>
        #include <morphtarget_vertex>
        p=transformed;
        n=normalMatrix*mix(normal,expandedNormal,swelling);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 n,p;
      uniform bool mono;
      uniform float alpha,late,swelling;
      void main(){
        vec3 normal=normalize(n);
        float f=1.-abs(normal.z);
        float rim=pow(f,1.5);
        float h=pow(max(dot(normal,normalize(vec3(-.3,.57,.87))),0.),19.);
        float d=dot(normal,normalize(vec3(-.4,.64,.85)))*.5+.5;
        float distal=1.-smoothstep(.28,1.88,p.x);
        vec3 tint=mix(vec3(.036,.176,.243),vec3(.182,.108,.283),swelling*distal);
        vec3 c=tint*(.43+.67*d)+vec3(.42,.83,.92)*rim+vec3(.38,.58,.62)*h;
        float opacity=.23+.2*d+.57*rim+.22*h+distal*(.057*swelling+.07*late);
        if(mono)c=vec3(dot(c,vec3(.213,.715,.072)));
        gl_FragColor=vec4(c,opacity*alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// Thin networks and individual nodes are enlarged for legibility.
// Directly connected branches share their coordinates at each junction.
function build() {
  const paths=[];
  const bundles={};
  function tube(layer,r,points,flow) {
    const curve=new T.CatmullRomCurve3(points.map(p=>world(...p)));
    const segments=Math.max(12,Math.ceil(curve.getLength()*28));
    const part=new T.TubeGeometry(curve,segments,r,8,false);
    (bundles[layer]??=[]).push(part);
    if(flow) paths.push({curve,flow,count:Math.ceil(curve.getLength()/.48)});
  }
  const radial=[-1.551,-.109,-.041],ulnar=[-1.551,.118,-.029];
  const arch=[-2.019,.063,-.035],fork=[-.064,.093,-.063];
  const trunk=[2.486,.111,-.032];
  tube('artery',.028,[trunk,[2.271,.069,-.02],[2.026,.027,-.022],[1.432,.026,-.087],
    [1.174,.012,-.082],[.791,.016,-.053],[.392,.049,-.069],[.16,.063,-.056],fork],-1);
  tube('artery',.018,[fork,[-.361,.026,-.064],[-.879,-.055,-.047],[-1.32,-.072,-.037],radial]);
  tube('artery',.017,[fork,[-.311,.155,-.101],[-.897,.141,-.105],ulnar]);
  tube('artery',.012,[radial,[-1.816,-.166,-.067],[-1.998,-.109,-.041],arch,
    [-1.913,.153,-.052],ulnar]);

  const venousEnd=[2.508,.007,.065];
  const wrist=[-1.576,-.012,.014];
  const venousArch=[-2.029,.012,.021];
  const axillary=[2.237,-.069,.038];
  tube('vein',.035,[wrist,[-1.336,-.016,-.032],[-.853,.015,.012],[-.429,-.032,.042],
    [-.101,-.015,.031],[.232,-.054,.047],[.754,-.098,.076],[1.09,-.117,.016],
    [1.405,-.102,.002],[1.796,-.101,.017],[1.973,-.085,.028],axillary,venousEnd],1);
  tube('vein',.019,[venousArch,[-1.882,.059,.054],wrist]);
  tube('vein',.012,[wrist,[-1.83,-.083,.034],venousArch]);
  for(let i=0;i<4;i++){
    const [x,y]=digits[i][0];
    tube('vein',.008,[[x-.083,y,.04],[x+.003,y*.83,.041],venousArch]);
    tube('artery',.007,[[x-.061,y,-.031],[x+.045,y*.83,-.055],arch]);
  }

  const a=[-1.873,.128,.083],b=[-1.906,-.116,.078];
  const c=[.333,-.109,.172],d=[1.636,-.218,.147];
  const e=[1.644,-.062,.261];
  const n1=[1.837,-.267,.166],n2=[1.991,-.375,.154],n3=[2.081,-.213,.147];
  const central=[2.208,-.315,.156],apical=[2.371,-.162,.123];
  for(let i=0;i<5;i++){
    const [knuckle,p1,p2,tip]=digits[i];
    const end=i<2?a:b;
    const [x,y]=knuckle;
    const joint=i===4?[-1.893,-.205,.054]:[x+.061,y*.86,.067];
    tube('lymph',.009,[[tip[0]+.067,tip[1],-.01],[p2[0],p2[1],.018],
      [p1[0],p1[1],.041],joint,end]);
    if(i<4) tube('lymph',.006,[[p1[0]-.036,p1[1]+.035,.009],
      [x-.024,y+.031,.035],joint]);
  }
  // A superficial collector remains patent in the treated example.
  tube('lymph',.017,[a,[-1.538,.123,.096],[-1.282,.138,.106],[-.866,.203,.133],
    [-.487,.25,.184],[-.246,.234,.209],[.12,.165,.192],[.317,.103,.201],
    [.577,.061,.254],[.893,.018,.293],[1.236,-.029,.288],[1.484,-.058,.276],e,
    [1.878,-.076,.314],[2.121,-.088,.249],apical],2);
  tube('lymph',.016,[b,[-1.567,-.091,.087],[-1.241,-.095,.104],[-.987,-.114,.114],
    [-.721,-.114,.146],[-.436,-.111,.184],[-.137,-.101,.178],[.16,-.092,.154],c,
    [.493,-.166,.112],[.826,-.181,.141],[1.103,-.232,.129],[1.336,-.205,.095],d],3);
  tube('lymph',.011,[[-2.18,.034,.06],[-1.788,.012,.105],[-1.482,.064,.098],
    [-1.097,.094,.15],[-.79,.111,.198],[-.339,.123,.231],[-.078,.074,.197],
    [.169,-.017,.197],c]);
  // The terminal branches and a small selection of humeral/central nodes
  // are removed in the case. The axillary vein never changes its calibre.
  tube('excised',.018,[d,n1,n2,central,apical],4);
  tube('excised',.014,[d,n1,n3,central]);
  tube('excised',.011,[n2,n3]);
  tube('lymph',.017,[apical,[2.484,-.097,.126],[2.523,-.055,.118]]);
  function node(layer,coord,size,tilt) {
    const g=new T.SphereGeometry(1,18,13);
    const a=g.getAttribute('position');
    for(let n=0;n<a.count;n++){
      const y=a.getY(n);
      a.setX(n,a.getX(n)+.36*y*y);
    }
    g.computeVertexNormals();
    g.scale(size*.74,size,size*.69);
    g.rotateZ(tilt);
    g.translate(...world(...coord).toArray());
    (bundles[layer]??=[]).push(g);
  }
  node('nodes',c,.046,-.97);
  node('nodes',apical,.079,-.83);
  node('removed',n1,.088,-.49);
  node('removed',n2,.081,.58);
  node('removed',n3,.092,-.56);
  node('removed',central,.089,.55);
  const geometry={};
  for(const [key,parts] of Object.entries(bundles)) {
    geometry[key]=mergeGeometries(parts);
    for(const g of parts)g.dispose();
  }
  return {
    skin:envelope(),geometry,paths,
    targets:{hand:world(...a),nodes:world(...n3),vein:world(...axillary),forearm:world(-.741,.071,.23)},
    marker:new T.SphereGeometry(1,12,8),
  };
}

// Integral of the smoothstep .18 – .34. The particles slow without ever
// turning around. The phase is computed from time even after a seek.
function delayedTime(t) {
  const u=T.MathUtils.clamp((t-.18)/.16,0,1);
  return t-.77*(.16*(u*u*u-.5*u**4)+Math.max(0,t-.34));
}

let shared;
export function makeArm(variant=0) {
  shared??=build();
  const group=new T.Group();
  group.name='Right upper limb';
  const targets=Object.fromEntries(Object.entries(shared.targets).map(([k,v])=>[k,v.clone()]));
  const shell=glassMaterial();
  const skin=new T.Mesh(shared.skin,shell);
  skin.name='Skin and subcutaneous tissue';
  skin.renderOrder=5;
  group.add(skin);
  const pigments=[];
  function paint(material,colour,grey) {
    pigments.push({material,colour,grey});
    return material;
  }
  const layers={};
  const style={
    vein:['Axillary vein',0x4796fc,0x8f8f8f],
    artery:['Axillary artery',0xe87786,0x787878],
    lymph:['Lymphatic collectors',0x52edb0,0xdcdcdc],
    excised:['Interrupted collectors',0x52edb0,0xdcdcdc],
    nodes:['Preserved lymph nodes',0x91f3ae,0xececec],
    removed:['Dissected axillary lymph nodes',0x91f3ae,0xececec],
  };
  for(const [key,[name,colour,grey]] of Object.entries(style)){
    const fade=key==='removed'||key==='excised';
    const material=paint(new T.MeshPhongMaterial({shininess:24,specular:0x2d343b,
      transparent:fade,depthWrite:!fade}),colour,grey);
    const mesh=new T.Mesh(shared.geometry[key],material);
    mesh.name=name;
    if(fade)mesh.renderOrder=key==='removed'?2:1;
    layers[key]=mesh;
    group.add(mesh);
  }
  const count=shared.paths.reduce((n,line)=>n+line.count,0);
  const markers=new T.InstancedMesh(shared.marker,new T.MeshBasicMaterial({color:0xf3ffff}),count);
  markers.name='Directional tracers';
  markers.frustumCulled=false;
  markers.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(markers);
  const matrix=new T.Matrix4(),rot=new T.Quaternion(),forward=new T.Vector3(1,0,0);
  const sample=new T.Vector3(),dir=new T.Vector3(),size=new T.Vector3();
  let greyMode;
  function update({t=0,drainage=0,edema=0,fibrosis=0,glass=.7,mono=false}={}) {
    if(greyMode!==mono){
      for(const p of pigments)p.material.color.setHex(mono?p.grey:p.colour);
      greyMode=mono;
    }
    const swell=variant*edema,reduction=variant*drainage;
    skin.morphTargetInfluences[0]=swell;
    targets.forearm.z=.23+.132*swell;
    shell.uniforms.alpha.value=glass;
    shell.uniforms.mono.value=mono;
    shell.uniforms.swelling.value=swell;
    shell.uniforms.late.value=variant*fibrosis;
    for(const layer of [layers.excised,layers.removed]){
      layer.material.opacity=1-reduction;
      layer.visible=reduction<1;
    }
    let i=0;
    for(const {curve,flow,count} of shared.paths){
      const blood=flow<2, slow=variant&& !blood;
      const distance=(slow?delayedTime(t):t)*(blood?24:13);
      const strength=flow===4?1-reduction:flow===3?1-.88*reduction:1;
      const r=flow===1?.041:flow===-1?.034:.038;
      for(let j=0;j<count;j++){
        const f=(j/count+distance/curve.getLength())%1;
        // Paths already follow flow: the artery starts at the axilla,
        // whereas the vein and superficial collectors start distally.
        curve.getPointAt(f,sample);
        curve.getTangentAt(f,dir);
        rot.setFromUnitVectors(forward,dir);
        const radius=r*strength*Math.min(1,f*23,(1-f)*23);
        size.set(radius*(blood?1.99:1),radius,radius);
        matrix.compose(sample,rot,size);
        markers.setMatrixAt(i++,matrix);
      }
    }
    markers.instanceMatrix.needsUpdate=true;
  }
  update();
  return {group,targets,update};
}
