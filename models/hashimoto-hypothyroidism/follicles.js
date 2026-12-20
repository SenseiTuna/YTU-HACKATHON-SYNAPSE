import * as T from 'three';

// Cross section of a thyroid lobule. Coordinates and timing are illustrative.
// https://histology.leeds.ac.uk/home/glandular/thyroid/
// https://www.ncbi.nlm.nih.gov/books/NBK285557/?report=printable
const {PI, sin, cos, hypot, min, max, abs} = Math;
const TAU = 2*PI;
const V = T.Vector3;
const clamp = value => min(1, max(0,value));
const ease = (x,a,b) => { const u=clamp((x-a)/(b-a)); return u*u*(3-2*u); };

// Section centre, equatorial radii, wall thickness, remaining radius, onset.
// Two follicles are lost, others atrophy to varying degrees or remain intact.
const lobule = [
  [-.080,-.020,.957,.892,.177,.53,.09],
  [1.612,-.050,.596,.610,.158,0,0],
  [1.025,1.082,.610,.490,.154,.55,.25],
  [-.150,1.358,.450,.391,.150,1,0],
  [-1.248,1.012,.520,.485,.149,1,0],
  [-1.795,-.082,.565,.612,.157,.8,.16],
  [-1.129,-1.151,.636,.476,.164,0,.24],
  [.126,-1.371,.458,.397,.132,1,0],
  [1.207,-1.147,.539,.454,.142,.76,.18],
];

const THYROCYTE=0, NUCLEUS=1, COLLOID=2, CAPILLARY=3, STROMA=4, LYMPHOCYTE=5;
const LOSS=0, INFILTRATE=1, REPLACE=2;
const signedPow=(x,p)=>Math.sign(x)*abs(x)**p;

// Paired endpoints share indices and buffers. Each cell is assigned a clock
// so a transition can be scrubbed in either direction without reseeding it.
function builder() {
  const from=[], to=[], data=[], index=[];
  function surface(m,n,tag,point) {
    const first=from.length/3;
    for(let j=0;j<=n;j++)for(let i=0;i<m;i++){
      const a=point(TAU*i/m,j/n,0), b=point(TAU*i/m,j/n,1);
      from.push(a.x,a.y,a.z);
      to.push(b.x,b.y,b.z);
      data.push(...tag);
      if(j===n)continue;
      const l=first+j*m+i, r=first+j*m+(i+1)%m;
      index.push(l,r,r+m,l,r+m,l+m);
    }
  }
  function finish(){
    const geo=new T.BufferGeometry();
    geo.setIndex(index);
    geo.setAttribute('cell',new T.Float32BufferAttribute(data,4));
    geo.setAttribute('position',new T.Float32BufferAttribute(to,3));
    geo.computeVertexNormals();
    geo.setAttribute('destination',geo.attributes.position);
    geo.setAttribute('laterNormal',geo.attributes.normal);
    geo.deleteAttribute('normal');
    geo.setAttribute('position',new T.Float32BufferAttribute(from,3));
    geo.computeVertexNormals();
    geo.boundingSphere=new T.Sphere(new V(),3.25);
    return geo;
  }
  return {surface,finish};
}

function section(id,end) {
  const [x,y,rx,ry,wall,remaining]=lobule[id];
  const scale=end?remaining:1;
  const loss=1-scale;
  const lumen=1-min(.77,wall/(.5*(rx+ry)*max(.2,scale)));
  const height=.025*sin(1.63*id)+.045-loss*.076;
  function at(theta,r,z){
    const lobe=1 + .013*sin(3*theta+id) + .009*sin(5*theta-id)
      + loss*(.132*sin(3*theta+id)+.079*cos(5*theta+id)+.042*sin(7*theta));
    const q=scale*r*lobe;
    return new V(x+rx*q*cos(theta),y+ry*q*sin(theta),
      height+scale*.018*cos(2*theta-id)*r+z);
  }
  return {at,lumen,scale};
}

function follicle(id,batch,anchors) {
  const [,,rx,ry,wall,remaining,onset]=lobule[id];
  const avg=(rx+ry)*.5;
  const sections=[section(id,0),section(id,1)];
  const cells=Math.round(TAU*(avg-.5*wall)/wall);
  const surviving=remaining?Math.round(cells*remaining):0;
  // The cut colloid surface fills the lumen up to the apical poles.
  // Its convexity and specular edge are for visibility, not a fluid level.
  batch.surface(44,11,[COLLOID,LOSS,onset,.95+.08*sin(id)],(theta,t,end)=>{
    const {at,scale,lumen}=sections[end];
    const u=1-t;
    return at(theta,u*(lumen+.008),scale*(.074*(1-u*u)-.04*u**13
      +(.009*sin(5*theta+id)+.007*cos(3*theta-id))*u**3));
  });
  // Curved posterior surface of the section, continuous with the cut rim.
  batch.surface(40,7,[THYROCYTE,LOSS,onset,.68],(theta,t,end)=>{
    const {at,scale}=sections[end];
    const v=(t-1)*PI/2;
    return at(theta,cos(v)*.994,scale*(avg*.86*sin(v)-.055));
  });
  for(let i=0;i<cells;i++) {
    // Compress dying sectors into their neighbours' common face. The cells
    // that remain still meet edge to edge on a smaller, irregular follicle.
    const a=Math.round(i*surviving/cells), b=Math.round((i+1)*surviving/cells);
    const position=(u,v,z,end)=>{
      const {at,scale,lumen}=sections[end];
      const span=end ? b-a : 1;
      const centre=end ? (a+b)*.5 : i+.5;
      const angle=TAU*(centre+.501*u*span)/(end?max(1,surviving):cells);
      const thickness=end ? min(scale*2,1) : 1;
      return at(angle,(1+lumen)*.5+v*(1-lumen)*.5*span,
        (z*wall*.50+.014*sin(4*i+id))*thickness*span);
    };
    const tint=.93+.12*cos(1.7*i+id);
    // A single layer of rounded, radially tapered cuboids with exposed nuclei.
    batch.surface(12,6,[THYROCYTE,LOSS,onset,tint],(angle,t,end)=>{
      const h=(t-.5)*PI;
      const width=signedPow(cos(h),.4);
      return position(width*signedPow(sin(angle),.39),width*signedPow(cos(angle),.39),
        signedPow(sin(h),.43)-.71,end);
    });
    const centre=.09*sin(i+id);
    batch.surface(8,5,[NUCLEUS,LOSS,onset,tint],(angle,t,end)=>{
      const h=(t-.5)*PI;
      return position(.54*sin(angle)*cos(h),.51*cos(angle)*cos(h)+centre,
        .24+.32*sin(h),end);
    });
    if(id===0 && i===10)anchors.epithelium=[position(0,centre,.56,0),position(0,centre,.56,1)];
  }
  if(id===0)anchors.colloid=sections.map(s=>s.at(0,0,s.scale*.074));
}

function scaffold(batch) {
  // A shallow bed of loose connective tissue with an irregular exposed edge.
  batch.surface(106,19,[STROMA,LOSS,0,1],(a,t)=>{
    const s=sin(PI*t)**.46*(1+.021*cos(7*a)+.007*sin(15*a)+.008*cos(25*a));
    const x=2.378*s*signedPow(cos(a),.704),y=1.858*s*signedPow(sin(a),.704);
    return new V(x,y,-.306-.247*cos(t*PI)+.024*sin(7*x)*cos(6*y)+.009*sin(18*x-9*y));
  });
  // Trace vessels through the interfollicular septa. Keep each branch
  // outside every basement membrane, with smaller tributaries tapering away.
  const paths=[
    [[-2.2,-.55],[-1.82,-.77],[-1.45,-.63],[-1.17,-.34],[-1.12,.03],[-1.24,.48],
      [-1.03,.51],[-.68,.79],[-.25,.96],[.28,.94],[.72,.59],[.929,.478],[1.56,.59],[1.86,.62],[2.18,.39]],
    [[-1.17,-.34],[-.96,-.5],[-.676,-.809],[-.4,-.98],[.01,-.94],[.51,-.79],
      [1.039,-.603],[1.522,-.69],[1.93,-.77],[2.07,-.65]],
    [[.929,.478],[.956,.21],[.919,-.06],[.933,-.318],[1.039,-.603]],
    [[-.68,.79],[-.66,1.144],[-.7,1.439],[-.581,1.642]],
    [[-1.24,.48],[-1.566,.58],[-1.774,.781],[-2.03,.644],[-2.241,.55]],
    [[1.86,.62],[1.718,.923],[1.66,1.168],[1.489,1.439]],
    [[.28,.94],[.32,1.2],[.365,1.426],[.611,1.607],[.96,1.673]],
    [[-.4,-.98],[-.369,-1.121],[-.44,-1.414],[-.811,-1.682]],
    [[.51,-.79],[.641,-1.014],[.651,-1.241],[.508,-1.654]],
    [[-1.82,-.77],[-1.89,-1.05],[-1.856,-1.196]],
  ];
  paths.forEach((path,i)=>{
    const curve=new T.CatmullRomCurve3(path.map(([x,y])=>new V(x,y,0)));
    const radius=i===0?.026:i<3?.022:.015;
    const length=curve.getLength();
    const count=Math.ceil(24*length);
    const points=curve.getPoints(count);
    for(let j=0;j<=count;j++){
      const p=points[j], k=j*.22;
      p.x+=.012*sin(k*1.5)+.023*sin(k);
      p.y+=.013*cos(k*2.9)+.021*sin(k*.74+i);
      for(let n=0;n<2;n++)for(const [x,y,rx,ry] of lobule){
        const dx=p.x-x,dy=p.y-y;
        const d=hypot(dx/(rx*1.023+radius),dy/(ry*1.023+radius));
        if(d<1) p.set(x+dx/d,y+dy/d,0);
      }
      p.z=.004+.023*sin(7*p.x+5*p.y)+.021*cos(4*p.y+2*p.x);
    }
    batch.surface(7,count,[CAPILLARY,LOSS,0,i<3?1:.84],(a,t)=>{
      const j=Math.round(t*count),p=points[j],d=points[min(j+1,count)].clone().sub(points[max(0,j-1)]).normalize();
      const k=radius*(1+.073*sin(13*length*t));
      return p.clone().add(new V(-d.y*k*cos(a),d.x*k*cos(a),k*sin(a)));
    });
  });
}

// Choose initially free interstitial sites first. New sites occupied by
// the cellular infiltrate become available only after follicular regression.
function infiltrate(batch,anchors) {
  let seed=86420;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const placed=[];
  function free(x,y,r,loss){
    for (const [cx,cy,rx,ry,,remaining,onset] of lobule) {
      const q=ease(loss,onset,1)*(1-remaining), base=1-q;
      const envelope=base*1.023+q*remaining*.24;
      if((hypot((x-cx)/rx,(y-cy)/ry)-envelope)*min(rx,ry)<r+.016)return false;
    }
    return true;
  }
  function place(x,y,r) {
    if((x/2.028)**2+(y/1.584)**2>1)return;
    if(placed.some(p=>(p.x-x)**2+(p.y-y)**2<(p.r+r+.002)**2))return;
    if(!free(x,y,r,.885))return;
    let mode=INFILTRATE,ready=placed.length ? .77*random() : 0;
    if(!free(x,y,r,0)){
      mode=REPLACE;
      let a=0,b=.885;
      for(let i=0;i<8;i++){
        const u=.5*(a+b);
        if(free(x,y,r,u))b=u; else a=u;
      }
      ready=b;
    }
    const z=.065+.046*random(), shade=.73+.64*random();
    placed.push({x,y,r});
    if(placed.length===1)anchors.lymphocytes=new V(x,y,z+r);
    // Small lymphocytes have a large, dark nucleus and a thin peripheral
    // rim of cytoplasm. They rise into the plane, never out of the lumen.
    batch.surface(8,5,[LYMPHOCYTE,mode,ready,shade],(s,t,end)=>{
      const a=PI*(t-.5), radius=end?r:0;
      return new V(x+radius*cos(a)*cos(s),y+radius*cos(a)*sin(s),
        end ? z+radius*sin(a) : -.142);
    });
  }
  place(.926,.436,.077);
  for(let i=0;i<5100 && placed.length<221;i++){
    const j=random(), a=random()*TAU;
    const d=Math.sqrt(random());
    if(j<.42)place(.85+1.2*d*cos(a),.28+.99*d*sin(a),.052+.024*random());
    else if(j<.66)place(-1+.84*d*cos(a),-.81+.74*d*sin(a),.05+.022*random());
    else place(2.15*d*cos(a),1.63*d*sin(a),.05+.023*random());
  }
}

const vertexShader=/* glsl */`
  attribute vec4 cell;
  attribute vec3 destination;
  attribute vec3 laterNormal;
  uniform float infiltration;
  uniform float loss;
  varying vec3 n;
  varying vec3 p;
  varying vec2 pigment;
  void main(){
    float time = cell.y==1. ? infiltration : loss;
    float finish = cell.y==0. ? 1. : min(1.,cell.z+.205);
    float f = smoothstep(cell.z,finish,time);
    vec3 norm = mix(normal,laterNormal,f);
    n = normalMatrix * norm;
    p = mix(position,destination,f);
    pigment=cell.xw;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`;

const fragmentShader=/* glsl */`
  uniform bool mono;
  uniform float glass;
  varying vec3 n;
  varying vec3 p;
  varying vec2 pigment;
  void main(){
    vec3 N=normalize(n);
    float face=clamp(N.z,0.,1.);
    float edge=1.-face;
    float light=max(0.,dot(N,vec3(-.41,.55,.717)));
    float gleam=max(0.,dot(N,vec3(-.21,.29,.933)));
    float gloss=pow(gleam,33.)*.52+pow(gleam,140.)*.28;
    float grain=fract(sin(dot(floor(p*191.), vec3(24.22,45.18,34.02)))*6252.44);
    float variation=sin(8.*p.x+5.*p.y+sin(p.z*11.));
    float type=pigment.x;
    vec3 rgb;
    if(type<.5) {
      rgb=mix(vec3(.03,.16,.17),vec3(.52,.86,.82),light*.67+gloss*.23);
      rgb=rgb*(.57+.43*face)+vec3(.1,.26,.34)*edge*glass;
    } else if(type<1.5) {
      rgb=vec3(.011,.031,.066)+vec3(.013,.07,.121)*(light*light+.42*grain);
      rgb+=vec3(.07,.19,.24)*gloss*glass;
    } else if(type<2.5) {
      // Golden colloid with a soft translucent edge and a thin reflective meniscus.
      float ripple=sin(9.*p.y+5.*p.x+.5*variation);
      float sheen=pow(max(0.,dot(N,vec3(-.16,.19,.968))),176.);
      rgb=vec3(1.,.354,.049)*(.039+.85*light*light+.023*variation+.015*ripple);
      rgb+=vec3(.69,.28,.077)*pow(edge,.53);
      rgb+=glass*vec3(.94,.65,.27)*(.75*sheen+.32*gloss);
    } else if(type<3.5) {
      rgb=vec3(.59,.041,.067)*(.28+.67*light)+vec3(.46,.12,.13)*gloss;
    } else if(type<4.5) {
      float weave=sin(132.*p.x+22.*sin(8.*p.y+6.*p.x)+27.*sin(9.*p.z+6.*p.y));
      float streak=sin(88.*p.y+11.*sin(12.*p.x)+16.*weave);
      vec2 plane=p.xy+vec2(.087*sin(p.y*5.1),.058*cos(p.x*4.));
      float cell=sin(17.*plane.x+2.*sin(11.*plane.y))*sin(12.*plane.y-3.*cos(8.*plane.x));
      float crease=pow(abs(cell),2.)*(.18+.16*weave+.19*grain);
      rgb=vec3(.093,.038,.062)*(.51+.37*light+.145*weave+.108*streak+.25*variation+.34*grain);
      rgb+=vec3(.27,.15,.21)*crease;
    } else {
      float rim=1.-smoothstep(.33,.615,face);
      rgb=mix(vec3(.114,.017,.288),vec3(.477,.286,.846),rim);
      rgb*=.45+.65*light+.39*grain;
      rgb+=vec3(.24,.12,.5)*gloss;
    }
    rgb*=pigment.y*(.947+.106*grain);
    if(mono)rgb=vec3(dot(rgb,vec3(.213,.715,.072)));
    gl_FragColor=vec4(rgb,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function build() {
  const batch=builder(),anchors={};
  scaffold(batch);
  for(let id=0;id<lobule.length;id++)follicle(id,batch,anchors);
  infiltrate(batch,anchors);
  return {geometry:batch.finish(),anchors};
}

let specimen;
export function makeFollicles(variant=0) {
  specimen??=build();
  const {geometry,anchors}=specimen;
  const group=new T.Group();
  const targets={
    colloid:new V(),epithelium:new V(),lymphocytes:anchors.lymphocytes.clone(),
    // The right-hand follicle is lost. Keep the marker on its original site.
    loss:new V(lobule[1][0],lobule[1][1],.119),
  };
  const uniforms={infiltration:{value:0},loss:{value:0},glass:{value:.55},mono:{value:false}};
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader});
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Folliculi thyroidei';
  group.add(mesh);

  function update({infiltration=0,loss=0,glass=.55,mono=false}={}) {
    const damage=variant===1?clamp(loss):0;
    uniforms.loss.value=damage;
    uniforms.infiltration.value=variant===1?clamp(infiltration):0;
    uniforms.mono.value=mono;
    uniforms.glass.value=clamp(glass);
    const f=ease(damage,lobule[0][6],1);
    for(const key of ['colloid','epithelium']) {
      const [p,q]=anchors[key];
      targets[key].lerpVectors(p,q,f);
    }
  }
  update();
  return {group,targets,update};
}
