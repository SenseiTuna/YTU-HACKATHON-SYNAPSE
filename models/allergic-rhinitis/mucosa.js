import * as T from 'three';

// A tissue section and a molecular diagram share this field. Symbols for
// soluble pollen allergens, specific IgE, mediators and plasma flux are
// deliberately enlarged. The pollen grain itself stays above the cilia.
// PMID 35463011, PMCID PMC9445768, PMCID PMC1570750.
const {PI,cos,sin,sqrt}=Math;
const V=T.Vector3, tau=2*PI;
const ease=T.MathUtils.smoothstep;
const mast=new V(-1.19,-.67,0), vein=new V(1.26,-.66,0);
const rng=i=>T.MathUtils.euclideanModulo(sin(i*41.7+2.68)*33921.384,1);

// Object-space dye follows each rotating surface. A separate transparent
// envelope keeps the granules visible even when the viewer changes opacity.
const vertexShader=`
  varying vec3 p, n, dye;
  uniform vec3 pigment;
  void main(){
    vec4 point=vec4(position,1.);
    vec3 orientation=normal;
    p=position;
    dye=pigment;
    #ifdef USE_COLOR
      dye*=color;
    #endif
    #ifdef USE_INSTANCING
      point=instanceMatrix*point;
      mat3 m=mat3(instanceMatrix);
      orientation=m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
    #endif
    #ifdef USE_INSTANCING_COLOR
      dye*=instanceColor;
    #endif
    n=normalMatrix*orientation;
    gl_Position=projectionMatrix*modelViewMatrix*point;
  }
`;
const fragmentShader=`
  varying vec3 p,n,dye;
  uniform sampler2D speckle;
  uniform float grain, glass, brightness;
  uniform bool shell, mono, pool;
  void main(){
    vec3 N=normalize(n);
    float rim=pow(1.-clamp(N.z,0.,1.),2.);
    float light=max(0.,dot(N,vec3(-.37,.51,.77)));
    float gloss=pow(max(0.,dot(N,vec3(-.25,.385,.89))),28.);
    vec2 uv=p.xy*1.16+p.z*vec2(.13,.65);
    float noise=texture2D(speckle,uv).r*.36+texture2D(speckle,uv*.28).r*.39+texture2D(speckle,uv*.09).r*.25;
    vec3 c=dye*(.41+.79*light+(noise-.5)*grain);
    c+=.116*dye*rim+vec3(.1,.137,.172)*gloss;
    float alpha=1.;
    if(shell){
      c=dye*(.9+.22*light)+.25*gloss;
      alpha=(.10+.89*glass)*(.054+rim*1.22+gloss*.47);
    }
    if(pool){
      c=dye*(.69+.53*light+.37*rim+.83*(noise-.5))+.34*gloss;
      alpha=(.27+.34*glass)*smoothstep(.02,.37,N.z);
    }
    c*=brightness;
    if(mono)c=vec3(dot(c,vec3(.213,.715,.072)));
    gl_FragColor=vec4(c,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function deform(cols,rows,surface) {
  const geometry=new T.SphereGeometry(1,cols,rows).rotateX(PI/2);
  const a=geometry.attributes.position;
  for(let i=0;i<a.count;i++)a.setXYZ(i,...surface(a.getX(i),a.getY(i),a.getZ(i)));
  geometry.computeVertexNormals();
  return geometry;
}

// Fixed anatomical details are assembled once into indexed surfaces. Both
// preparations share the exact same sections, including the cilia and goblet cells.
function batch() {
  const xyz=[],normals=[],colors=[],triangles=[];
  function bake(g,hex,x=0,y=0,z=0,w=1,h=w,d=w,rotation=0) {
    const color=new T.Color(hex);
    const offset=xyz.length/3;
    g.scale(w,h,d).rotateZ(rotation).translate(x,y,z);
    xyz.push(...g.attributes.position.array);
    normals.push(...g.attributes.normal.array);
    for(let k=0;k<g.attributes.position.count;k++)colors.push(color.r,color.g,color.b);
    for(const idx of g.index.array)triangles.push(offset+idx);
    g.dispose();
  }
  function oval(...args) {bake(new T.SphereGeometry(1,10,7),...args);}
  function fibre(path,r,hex,steps=6){
    bake(new T.TubeGeometry(new T.CatmullRomCurve3(path),steps,r,5),hex);
  }
  function geometry(){
    const g=new T.BufferGeometry();
    for(const [key,arr] of [['position',xyz],['normal',normals],['color',colors]]){
      g.setAttribute(key,new T.Float32BufferAttribute(arr,3));
    }
    g.setIndex(triangles);
    return g;
  }
  return {bake,oval,fibre,geometry};
}

function epithelium(){
  const {bake,oval,fibre,geometry}=batch();
  const base=x=>.445+.026*sin(3*x)+.027*cos(1.82*x);
  const path=(dy,dz)=>Array.from({length:32},(_,i)=>{
    const x=-2.565+i*5.13/31;
    return new V(x,base(x)+dy,dz);
  });
  fibre(path(0,-.14),.045,0x8d98c6,48);
  fibre(path(.731,-.12),.035,0x71cac1,48);
  // A deeper row closes the section behind the alternating cell contours.
  const backing=deform(18,14,(x,y,z)=>[x*(1.46-.46*x*x),y*(1.46-.46*y*y),z]);
  for(let i=0;i<8;i++){
    const x=(i-3.5)*.63;
    bake(backing.clone(),0x265962,x,base(x)+.36,-.245,.36,.344,.098);
  }
  backing.dispose();
  const count=18,step=5.12/count;
  for(let i=0;i<count;i++){
    const x=(i-(count-1)/2)*step, y=base(x);
    const goblet=i===2||i===10||i===15;
    const tissue=deform(14,10,(u,v,w)=>{
      const width=goblet?.92+.61*v:1.01+.23*v*v-.031*sin(v*4+i);
      return [u*width,v*(1.48-.48*v*v),w*.94];
    });
    bake(tissue,goblet?0x90bbae:[0x407783,0x58959c,0x4a838a][i%3],
      x,y+.365,-.122,.148,.375,.22,.023*sin(i));
    const ny=goblet?.195:.227+.184*rng(48+i);
    oval(0x43395d,x,y+ny,.064,.084,.131,.056,.12*sin(i));
    if(goblet) {
      for(let k=0;k<7;k++){
        oval(0xadddd1,x+.091*cos(k*2.36),y+.416+.047*k,.08,.057,.055,.048);
      }
    }else{
      for(let k=0;k<8;k++){
        const xx=x+step*(k-3.5)/8;
        const tip=.888+.031*cos(xx*17);
        const z=.029*sin(k*7+i);
        fibre([new V(xx,y+.696,z),new V(xx+.009,y+.776,z+.012),
          new V(xx+.058,y+tip,z+.029)],.009,0x8bded4,3);
      }
    }
    if(i%3===0)oval(0x515179,x+.129,y+.119,.025,.067,.091,.05,-.3);
  }
  return geometry();
}

function stroma(){
  const {fibre,geometry}=batch();
  // Irregular collagen fibres in the lamina propria, behind the active plane.
  // These stay in place during extravasation.
  for(let i=0;i<29;i++){
    const x=-2.42+4.08*rng(i+41),y=.31-1.73*rng(i+68);
    const a=2.70*rng(i+147)-1.35;
    const points=[];
    for(let j=0;j<9;j++){
      const u=j/8;
      const xx=x+u*.997*cos(a);
      const yy=y+u*.866*sin(a)+.054*sin(i+tau*u);
      if(xx<2.46&&yy<.39&&yy>-1.61)points.push(new V(xx,yy,-.35+.061*sin(j+i)));
    }
    if(points.length>2)fibre(points,.006+.013*rng(i+53),i%2?0x151f2c:0x142834,11);
  }
  return geometry();
}

function pollen(){
  const {bake,oval,geometry}=batch();
  bake(deform(26,18,(x,y,z)=>{
    const d=1+.05*sin(x*16+z*10)*cos(y*12);
    return [x*d,y*d,z*d];
  }),0xffbd49,0,0,0,.172);
  for(let i=0;i<57;i++) {
    const z=(2*i+1)/57-1,r=sqrt(1-z*z);
    oval(0xffe186,.169*r*cos(i*2.4),.169*r*sin(i*2.4),.169*z,.028);
  }
  return geometry();
}

const radial=(a,r,z=.123)=>new V(mast.x+sin(a)*r,mast.y+cos(a)*r,z);
function antibodies(){
  const {fibre,oval,geometry}=batch();
  for(const angle of [-.169,.169,-.786,.786,-1.523,-2.15,-2.86,2.565]){
    const start=radial(angle,.692), fork=radial(angle,.876);
    const xy=new V(cos(angle),-sin(angle),0);
    oval(0x8677d4,start.x,start.y,start.z,.062,.05,.045,-angle);
    fibre([start,fork],.031,0xa1f1d8,2);
    for(const side of [-1,1]){
      const tip=radial(angle,1.021).addScaledVector(xy,.096*side);
      fibre([fork,tip],.031,0xb3ffdf,2);
      oval(0x67e8c8,tip.x,tip.y,tip.z,.036,.036,.036);
    }
  }
  return geometry();
}

// A venule in transverse section. Each of the eight endothelium segments
// shortens at its edges to open narrow paracellular routes for fluid.
const rx=.551,ry=.617;
function wall(theta,r,z=.062){
  return new V(vein.x+rx*cos(theta)*r,vein.y+ry*sin(theta)*r,z);
}
function makeWall(){
  const {bake,oval,geometry}=batch();
  for(let i=0;i<8;i++) {
    const a=tau*(i+.5)/8;
    const endothelial=deform(14,10,(x,y,z)=>{
      const p=wall(a+.3923*x*(1.45-.45*x*x),1+y*.146,z*.133);
      return p.toArray();
    });
    // The (tangent,radial) parameterisation reverses surface winding.
    const idx=endothelial.index.array;
    for(let j=0;j<idx.length;j+=3)[idx[j],idx[j+2]]=[idx[j+2],idx[j]];
    endothelial.computeVertexNormals();
    bake(endothelial,i%2?0xc7929e:0xd7a9aa);
    const p=wall(a,1,.122);
    oval(0x74496b,p.x,p.y,p.z,.097,.04,.037,a+PI/2);
  }
  const g=geometry();
  const gap=g.attributes.position.clone();
  for(let j=0;j<gap.count;j++){
    const x=(gap.getX(j)-vein.x)/rx,y=(gap.getY(j)-vein.y)/ry;
    const theta=Math.atan2(y,x),center=(Math.floor(theta*8/tau)+.5)*tau/8;
    const p=wall(center+.85*(theta-center),Math.hypot(x,y),gap.getZ(j));
    gap.setXYZ(j,p.x,p.y,p.z);
  }
  g.setAttribute('gap',gap);
  return g;
}

let shared;
function prepare(){
  const n=128;
  const speckle=new T.DataTexture(Uint8Array.from({length:n*n},(_,k)=>rng(k)*255),n,n,T.RedFormat);
  speckle.wrapS=speckle.wrapT=T.RepeatWrapping;
  speckle.minFilter=T.LinearMipmapLinearFilter;
  speckle.magFilter=T.LinearFilter;
  speckle.generateMipmaps=speckle.needsUpdate=true;
  const bridge=batch();
  bridge.oval(0xffcc40,0,0,0,.114,.039,.04);
  for(const x of [-.077,.077])bridge.oval(0xffcf5b,x,0,0,.051);
  const disc=deform(18,14,(x,y,z)=>{
    const r=x*x+y*y;
    return [x,y,.5*z*(.205+1.98*r-1.10*r*r)];
  });
  const cell=deform(38,24,(x,y,z)=>{
    const d=1+.021*cos(9*x+5*y)*cos(9*y+8*z)+.011*sin(16*x-8*y+13*z);
    return [x*d,y*d,z*d];
  });
  const edema=deform(68,36,(x,y,z)=>{
    const lobe=1+.095*cos(x*6+sin(y*7))*cos(y*5+sin(x*6))+.039*sin(y*12+x*7);
    return [x*lobe,y*lobe,z];
  });
  return {speckle,disc,cell,edema,stroma:stroma(),ball:new T.SphereGeometry(1,9,6),bridge:bridge.geometry(),
    lining:epithelium(),pollen:pollen(),igE:antibodies(),endothelium:makeWall()};
}

export function makeMucosa(variant=0){
  shared??=prepare();
  const group=new T.Group();
  const targets={
    mast:new V(-1.67,-.888,.295), ige:radial(-.169,.788),
    release:radial(1.95,.729), vessel:wall(-1.966,1,.151),
  };
  const mono={value:false}, glass={value:.78},opening={value:0};
  function surface(hex=0xffffff,grain=.65,brightness=1,shell=false,wall=false){
    return new T.ShaderMaterial({
      vertexShader:wall?'attribute vec3 gap; uniform float opening;\n'+vertexShader
        .replace('vec4(position,1.)','vec4(mix(position,gap,opening),1.)'):vertexShader,
      fragmentShader, vertexColors:hex===null, transparent:shell,depthWrite:!shell,
      uniforms:{mono,glass,opening,shell:{value:shell},pool:{value:false},speckle:{value:shared.speckle},
        pigment:{value:new T.Color(hex??0xffffff)},grain:{value:grain},brightness:{value:brightness}},
    });
  }
  function add(name,g,mat,p=new V(),w=1,h=w,d=w){
    const mesh=new T.Mesh(g,mat);
    mesh.name=name;
    mesh.position.copy(p);
    mesh.scale.set(w,h,d);
    group.add(mesh);
    return mesh;
  }
  const dummy=new T.Object3D();
  function cluster(name,geometry,count,mat){
    const mesh=new T.InstancedMesh(geometry,mat,count);
    mesh.name=name;
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(mesh);
    return (i,x,y,z,w,h=w,d=w,a=0,b=0)=>{
      dummy.position.set(x,y,z);
      dummy.rotation.set(0,b,a,'ZXY');
      dummy.scale.set(w,h,d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
      if(i===count-1)mesh.instanceMatrix.needsUpdate=true;
    };
  }
  const lining=surface(null,1.1,.93);
  add('Lamina propria',shared.stroma,surface(null,.75,.83));
  add('Ciliated epithelium',shared.lining,lining);
  add('Pollen',shared.pollen,surface(null,1,1.21),new V(mast.x,1.535,.095));

  add('Mast cell',shared.cell,surface(0x634882,1.23),new V(mast.x,mast.y,-.165),.714,.704,.259);
  add('Mast cell membrane',shared.cell,surface(0xb6afff,0,1,true),mast,.732,.728,.485);
  const core=add('Mast cell nucleus',shared.cell,surface(0x453575,2.55),new V(mast.x-.136,mast.y+.035,.131),.317,.29,.17);
  core.rotation.z=.29;
  const igE=add('Pollen-specific IgE',shared.igE,surface(null,.3,1.06));
  igE.visible=Boolean(variant);
  const allergen=add('Soluble pollen allergen',shared.bridge,surface(null,.3,1.14));

  const granules=[];
  for(let k=0;k<70;k++){
    const a=k*2.39996;
    const r=sqrt((k+.65)/70)*.65;
    const x=r*cos(a),y=r*sin(a);
    if(Math.hypot(x+.136,y-.035)<.315)continue;
    granules.push({x,y,z:.124+.114*(1-r)+.021*sin(k),radius:.046+.036*rng(k+2)});
  }
  const grain=cluster('Mast cell granules',shared.ball,granules.length,surface(0xc77bde,.62));
  const signals=cluster('Released mediators',shared.ball,36,surface(0xff92bc,.34,1.22));

  // Lamina propria side of the cut. Erythrocytes remain inside the lumen.
  add('Venular lumen',shared.cell,surface(0x713544,.84),new V(vein.x,vein.y,-.187),rx,ry,.179);
  add('Postcapillary venule',shared.endothelium,surface(null,.71,1,false,true));
  add('Vessel envelope',shared.cell,surface(0xf8a7ba,0,1,true),vein,rx+.074,ry+.074,.38);
  const red=surface(0xf3594e,.41);
  for(const [x,y,a,b] of [[-.185,.204,-.47,.49],[.174,.09,.32,-.67],[-.053,-.21,.72,.27]]){
    const rbc=add('Erythrocyte',shared.disc,red,new V(vein.x+x,vein.y+y,.065),.194);
    rbc.rotation.set(.234,b,a,'ZXY');
  }
  const seep=cluster('Plasma flux',shared.ball,24,surface(0x6ceadd,.31,1.14));
  const pool=surface(0x42cacf,.53,1,true);
  pool.uniforms.pool.value=true;
  const edema=add('Interstitial fluid',shared.edema,pool,new V(vein.x,vein.y,-.194));
  edema.renderOrder=-1;

  function update({contact=0,release=0,leak=0,mono:grey=false,glass:opacity=.78}={}){
    mono.value=grey;
    glass.value=opacity;
    const active=variant?release:0;
    const fluid=variant?leak:0;
    opening.value=ease(fluid,0,.37);
    const u=ease(contact,.015,.95);
    // Only the soluble allergen travels into the tissue. The same exposure
    // reaches the reference, where there is no pollen-specific cross-link.
    allergen.visible=contact>0;
    const drift=variant?0:ease(contact,.77,1);
    const size=Math.max(.0001,ease(contact,0,.15)*(1-.98*drift));
    allergen.scale.setScalar(size);
    allergen.position.set(mast.x+.13*sin(PI*u)+.379*drift,1.496-1.165*u,.125+.202*sin(PI*u));
    allergen.rotation.z=.51*sin(tau*u);
    for(const [i,g] of granules.entries()){
      const phase=ease(active,.08+.24*rng(i),.51+.31*rng(i+4));
      const moving=g.x>.019;
      const p=moving?phase:0;
      grain(i,mast.x+g.x+(.681-g.x)*p,mast.y+g.y*(1-.38*p),g.z,g.radius*(1-.98*p*p));
    }
    // Granules fuse with the membrane. Smaller symbols represent the
    // mediators from those granules spreading toward the nearby venule.
    for(let i=0;i<36;i++){
      const phase=ease(active,.018+.38*rng(71+i),.88+.12*rng(92+i));
      const y=.628*(rng(117+i)-.5);
      const site=wall(PI+y*1.8,1.09);
      const x0=mast.x+sqrt(.70*.70-y*y);
      const r=(.033+.032*rng(i+3))*ease(phase,0,.105)*(1-.97*ease(phase,.87,1));
      signals(i,T.MathUtils.lerp(x0,site.x,phase),
        T.MathUtils.lerp(mast.y+y,site.y,phase)+.297*sin(phase*PI)*cos(i*5),
        .122+.113*sin(i),Math.max(.0001,r));
    }
    const spread=ease(fluid,.185,1);
    edema.visible=spread>0;
    edema.scale.set(.453+.567*spread,.471+.466*spread,.104);
    for(let k=0;k<8;k++){
      const a=k*tau/8;
      for(let i=0;i<3;i++){
        const j=k*3+i;
        const q=ease(fluid,.068+.165*rng(j)+i*.269,.506+.178*rng(j+99)+i*.309);
        const radius=.0001+.042*ease(q,0,.15)*(1-.97*ease(q,.82,1));
        const path=wall(a+.226*sin(j)*q,.91+.738*q,.137);
        seep(j,path.x,path.y,path.z,radius*1.74,radius*.73,radius*.84,a);
      }
    }
  }
  update();
  return {group,targets,update};
}
