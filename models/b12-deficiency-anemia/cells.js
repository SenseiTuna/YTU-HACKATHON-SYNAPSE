import * as T from 'three';

// Two independent fields at different magnifications. The marrow sequence
// ends before enucleation. The blood film contains no nucleated red cells.
// https://imagebank.hematology.org/image/60292/erythroid-precursors
// https://imagebank.hematology.org/image/60400/
// https://histology.leeds.ac.uk/home/blood/blood_rbc/
const {PI, sin, cos} = Math;
const V = T.Vector3;
const phase = t => T.MathUtils.smoothstep(t,0,1);
const CYTOPLASM=0, CHROMATIN=1, GRANULOCYTE=2, LOBE=3, DISC=4, MEMBRANE=5;

// A small, repeatable stain shared by all cells. Tileable octaves preserve
// chromatin detail under magnification without downloading a texture.
function stainTexture() {
  const n=256;
  let seed=7831;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const noise=Float32Array.from({length:n*n},rand);
  function sample(x,y,size) {
    const col=Math.floor(x), row=Math.floor(y);
    const u=phase(x-col), v=phase(y-row);
    const a=col%size, b=(col+1)%size, c=(row%size)*n, d=((row+1)%size)*n;
    return (noise[c+a]*(1-u)+noise[c+b]*u)*(1-v)+(noise[d+a]*(1-u)+noise[d+b]*u)*v;
  }
  const data=new Uint8Array(4*n*n);
  for(let i=0;i<n*n;i++) {
    const x=(i%n)/n,y=Math.floor(i/n)/n;
    const u=x+.027*sample(x*6,y*6,6), v=y+.025*sample(y*8,x*8,8);
    const net=sample(u*18,v*18,18)*.53+sample(u*47,v*47,47)*.32+sample(u*92,v*92,92)*.15;
    data[4*i]=255*net;
    data[4*i+1]=255*sample(u*7,v*7,7);
    data[4*i+2]=255*noise[i];
    data[4*i+3]=255*sample(u*48,v*48,48);
  }
  const texture=new T.DataTexture(data,n,n);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

// Object-space stains stay fixed to rotating specimens. The cytoplasmic
// transition and the nuclear condensation each have their own clock.
const vertexShader=/* glsl */`
  varying vec3 p;
  varying vec3 n;
  void main() {
    n=normalMatrix*normal;
    p=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`;
const fragmentShader=/* glsl */`
  varying vec3 p;
  varying vec3 n;
  uniform sampler2D stain;
  uniform int kind;
  uniform float glass, maturation, condensation, intensity;
  uniform vec3 shadow;
  uniform bool mono;
  void main(){
    vec3 N=normalize(n);
    float facing=clamp(N.z,0.,1.);
    float edge=1.-facing;
    float light=max(0.,dot(N,vec3(-.43,.55,.715)));
    float sheen=max(0.,dot(N,vec3(-.28,.335,.9)));
    float gloss=pow(sheen,31.)*.55+pow(sheen,158.)*.45;
    vec2 uv=p.xy*.61+p.z*vec2(.127,-.1);
    vec4 dye=texture2D(stain,uv);
    float grain=dye.b-.5;
    vec3 color;
    float alpha=1.;
    if(kind==${CYTOPLASM} || kind==${GRANULOCYTE}) {
      float r=length(p.xy);
      float rim=smoothstep(.78,1.,r);
      if(kind==${GRANULOCYTE}) {
        vec4 fine=texture2D(stain,uv.yx*1.9);
        float granules=smoothstep(.64,.9,dye.a)+smoothstep(.6,.88,fine.a)*.72;
        color=mix(vec3(.73,.62,.69),vec3(.18,.029,.139),min(1.,granules));
        color+=vec3(.065,.15,.15)*fine.g;
      } else {
        color=mix(vec3(.088,.227,.41),vec3(.84,.38,.39),maturation);
        color+=mix(vec3(.045,.11,.22),vec3(.11,.15,.16),maturation)*dye.g;
      }
      vec3 curved=normalize(vec3(N.xy*2.8,N.z));
      float diffuse=max(0.,dot(curved,vec3(-.53,.62,.575)));
      color*=.28+.89*diffuse+.18*grain+.34*(dye.r-.5);
      color*=1.-.58*rim;
      if(shadow.z>0.) {
        float d=length(p.xy-shadow.xy-vec2(.031,-.055));
        color*=mix(.38,1.,smoothstep(shadow.z*.89,shadow.z*1.165,d));
      }
      color+=vec3(.36,.41,.49)*edge*.49;
    } else if(kind==${CHROMATIN} || kind==${LOBE}) {
      vec4 fine=texture2D(stain,uv.yx*2.2+.18);
      float clumps=.48*dye.r+.18*dye.g+.34*fine.r;
      float lace=1.-smoothstep(.015,.082,abs(clumps-.5));
      float density=kind==${LOBE}?.71:condensation;
      vec3 open=mix(vec3(.075,.021,.164),vec3(.59,.30,.738),
        smoothstep(.28,.71,clumps))*(1.-.47*lace);
      vec3 dense=mix(vec3(.006,.002,.021),vec3(.045,.016,.082),
        smoothstep(.27,.74,clumps));
      color=mix(open,dense,density);
      color*=.23+.95*light+.38*grain+.18*fine.b;
      color+=vec3(.16,.095,.33)*(edge*.34+gloss*.46)*(1.-.78*density);
    } else if(kind==${DISC}) {
      float r=length(p.xy);
      float pallor=1.-smoothstep(.12,.51,r);
      color=mix(vec3(.73,.078,.073),vec3(.99,.49,.37),pallor*.72);
      color*=.21+.94*light+.106*grain+.102*(dye.g-.5);
      color+=vec3(.57,.21,.16)*pow(edge,1.7)+vec3(.59,.34,.26)*gloss*.65;
    } else {
      color=vec3(.53,.95,.94)*(.47+.45*light)+vec3(.44,.54,.59)*gloss;
      alpha=(.21+.79*glass)*(.021+1.1*pow(edge,1.51)+.59*gloss+.017*grain);
    }
    color*=intensity;
    if(mono)color=vec3(dot(color,vec3(.213,.715,.072)));
    gl_FragColor=vec4(color,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function surface(deform,columns=48,rows=32) {
  const g=new T.SphereGeometry(1,columns,rows).rotateX(PI/2);
  const a=g.attributes.position;
  for(let i=0;i<a.count;i++)a.setXYZ(i,...deform(a.getX(i),a.getY(i),a.getZ(i)));
  g.computeVertexNormals();
  return g;
}

function buildShared() {
  // A smooth closed biconcave profile with a finite thickness at both poles.
  const disc=surface((x,y,z)=>{
    const s=x*x+y*y;
    return [x,y,.5*z*(.208+2.002*s-1.122*s*s)];
  },40,24);
  function membrane(x,y,z) {
    const f=1+.014*sin(5*x+3*y)*cos(4*y-3*z)+.006*sin(12*x+8*y+4*z);
    return [x*f,y*f,z*f];
  }
  const body=surface(membrane);
  const background=surface(membrane,28,16);
  const lobule=surface((x,y,z)=>{
    const r=1+.041*sin(5*x-3*y)*cos(4*x+4*y+3*z)+.017*sin(7*y-6*z);
    return [x*r+.215*y*y,y*r,z*r];
  },28,18);
  return {disc,body,background,lobule,stain:stainTexture()};
}

// Centre, axes, and in-plane angle of each lobe of ONE neutrophil nucleus.
// A continuous chromatin filament crosses the gaps between adjacent lobes.
const normal=[
  [-.458,-.115,.245,.348,.11],
  [-.03,.44,.215,.345,1.27],
  [.315,-.227,.29,.396,-.81],
];
const hypersegmented=[
  [.02,.053,.135,.207,.34],
  [-.409,.344,.214,.165,.8],
  [-.519,-.119,.155,.207,.45],
  [-.131,-.49,.229,.153,-.27],
  [.375,-.277,.155,.224,.95],
  [.409,.324,.194,.256,.82],
];
// In-plane positions match between films. Normal cells remain among the
// variable-sized oval macrocytes, which are never rendered with a nucleus.
const field=[
  [-1.126,.061,.455,.658,.464,.51],
  [-2.209,-.137,.397,.397,.397,-.53],
  [-2.012,1.101,.429,.574,.424,.68],
  [-.823,1.205,.423,.604,.414,-.34],
  [.283,1.384,.407,.407,.407,.19],
  [1.573,1.147,.437,.607,.434,.65],
  [2.051,.071,.426,.548,.443,-.27],
  [1.838,-1.05,.429,.58,.442,.38],
  [.723,-1.364,.411,.411,.411,-.3],
  [-.521,-1.182,.439,.62,.447,.14],
  [-1.765,-1.111,.422,.515,.382,.67],
];

let shared;
export function makeCells(variant=0) {
  shared??=buildShared();
  const {disc,body,background,lobule,stain}=shared;
  const marrow=new T.Group(), smear=new T.Group();
  const targets={erythroblast:new V(),nucleus:new V(),rbc:new V(),neutrophil:new V()};
  const uniforms={
    stain:{value:stain},glass:{value:.55},mono:{value:false},
    maturation:{value:0},condensation:{value:0},
  };
  function pigment(kind,intensity=1) {
    const shell=kind===MEMBRANE;
    return new T.ShaderMaterial({
      vertexShader,fragmentShader,transparent:shell,depthWrite:!shell,
      uniforms:{...uniforms,kind:{value:kind},intensity:{value:intensity},shadow:{value:new V()}},
    });
  }
  function add(parent,name,geometry,material,x,y,z,a=1,b=a,c=a) {
    const m=new T.Mesh(geometry,material);
    m.name=name;
    m.scale.set(a,b,c);
    m.position.set(x,y,z);
    parent.add(m);
    return m;
  }
  const shell=pigment(MEMBRANE);
  const precursor=add(marrow,'Erythroblast',body,pigment(CYTOPLASM),0,0,0);
  const envelope=add(marrow,'Erythroblast membrane',body,shell,0,0,0);
  const nucleus=add(marrow,'Erythroblast nucleus',body,pigment(CHROMATIN),0,0,0);
  // Partially flattened, out-of-focus neighbouring precursors in the aspirate.
  // They provide a fixed size reference while the central precursor matures.
  const neighbour=pigment(CYTOPLASM,.34), core=pigment(CHROMATIN,.43);
  neighbour.uniforms.maturation={value:.34};
  core.uniforms.condensation={value:.38};
  for(const [x,y,r] of [[-1.57,1.094,.6],[-1.935,-.17,.667],[-1.342,-1.258,.51],
    [1.456,1.195,.589],[1.966,.119,.636],[1.625,-1.109,.586]]) {
    add(marrow,'Marrow cell',background,neighbour,x,y,-.603,r,r,r*.29).rotation.z=x;
    const nr=r*(.563+.125*sin(x*3+y));
    add(marrow,'Marrow nucleus',background,core,x+.12*sin(x+y),y+.115*cos(y),-.438,nr,nr*.97,r*.23).rotation.z=y;
  }

  const film=new T.Group();
  smear.add(film);
  const red=pigment(DISC);
  const discs=field.map(([x,y,r,a,b,angle],i)=>{
    const large=variant===1 && a>r;
    const m=add(film,large?'Macro-ovalocyte':'Erythrocyte',disc,red,
      x,y,.059*sin(i*2),large?a:r,large?b:r,large?b:r);
    m.rotation.set(.208*cos(i*2.81),.143*sin(i*4),angle,'ZXY');
    return m;
  });
  const white=new T.Group();
  white.name='Neutrophil';
  white.position.set(.473,.008,0);
  film.add(white);
  add(white,'Granular cytoplasm',body,pigment(GRANULOCYTE),0,0,-.196,.897,.881,.255);
  add(white,'Neutrophil membrane',body,shell,0,0,.007,.921,.902,.549);
  const lobes=variant===1?hypersegmented:normal;
  // Keep the focus ring above the lobes so they can be counted on a phone.
  const pole=variant===1?new V(.043,.779,.264):new V(.539,.504,.333);
  const chromatin=pigment(LOBE);
  const strand=new T.CatmullRomCurve3(lobes.map(([x,y])=>new V(x,y,.145)));
  add(white,'Chromatin bridges',new T.TubeGeometry(strand,60,.029,8,false),chromatin,0,0,0);
  for(const [x,y,a,b,angle] of lobes) {
    add(white,'Nuclear lobe',lobule,chromatin,x,y,.145,a,b,.163).rotation.z=angle;
  }
  function update({maturation=0,flow=0,mono=false,glass=.55}={}) {
    const t=phase(maturation);
    const nuclear=variant===1?.13*t:t;
    uniforms.maturation.value=t;
    uniforms.condensation.value=nuclear;
    uniforms.mono.value=mono;
    uniforms.glass.value=T.MathUtils.clamp(glass,0,1);
    const radius=1.349-(variant===1?.083:.503)*t;
    const nr=.951-.645*nuclear;
    precursor.scale.set(radius,radius*.987,.37*radius);
    precursor.position.z=-.293*radius;
    envelope.scale.set(radius*1.018,radius*1.005,.67*radius);
    nucleus.position.set(-.071-.212*nuclear,.046+.092*nuclear,.109*radius);
    nucleus.scale.set(nr,nr*.97,nr*.524);
    precursor.material.uniforms.shadow.value.set(nucleus.position.x/radius,nucleus.position.y/radius,nr/radius);
    targets.erythroblast.set(.79*radius,-.266*radius,-.088*radius);
    targets.nucleus.copy(nucleus.position);
    targets.nucleus.z+=nucleus.scale.z;
    // The slide settles in the field of view. No lobe or red cell changes
    // morphology in the circulation. Both samples share this camera motion.
    const approach=1-phase(flow);
    film.rotation.set(.161*approach,-.211*approach,.109*approach);
    targets.rbc.set(0,0,.104*discs[0].scale.z).applyQuaternion(discs[0].quaternion)
      .add(discs[0].position).applyQuaternion(film.quaternion);
    targets.neutrophil.copy(pole)
      .add(white.position).applyQuaternion(film.quaternion);
  }
  update();
  return {marrow,smear,targets,update};
}
