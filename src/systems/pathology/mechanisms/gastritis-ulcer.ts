import type {Mechanism} from './types.ts';
import {
  BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh,
  Matrix4, Mesh, MeshStandardMaterial, SphereGeometry, type Group,
} from 'three';

const {abs,cos,exp,hypot,max,min,PI,sin,sqrt} = Math;
const tau = 2*PI;
const mix = (a:number,b:number,q:number) => a+(b-a)*q;
function ease(lo:number,hi:number,x:number) {
  const q=max(0,min(1,(x-lo)/(hi-lo)));
  return q*q*(3-2*q);
}
const hash = (n:number) => {const a=sin(43.73*n+6.4)*4357.873;return a-Math.floor(a);};
const dye = (rgb:number) => new Color(rgb);

// Sections sharing a finish use one indexed buffer. Topology is established
// once, then positions and colour are sampled from the current tissue state.
function surface(root:Group,name:string,roughness:number,film=false) {
  const geometry=new BufferGeometry();
  const mesh=new Mesh(geometry,new MeshStandardMaterial({
    vertexColors:true,side:DoubleSide,roughness,transparent:film,depthWrite:!film,
  }));
  mesh.name=name;
  mesh.frustumCulled=false;
  root.add(mesh);
  const faces:number[]=[],paint:(()=>void)[]=[];
  let count=0;
  const pos=()=>new Float32BufferAttribute(new Float32Array(3*count),3).setUsage(DynamicDrawUsage);
  let xyz:ReturnType<typeof pos>, rgba:Float32BufferAttribute;
  function panel(n:number,m:number,sample:(u:number,v:number,i:number)=>void,fixed=false) {
    const first=count;
    count+=(n+1)*(m+1);
    for(let j=0;j<m;j++)for(let k=0;k<n;k++){
      const a=first+j*(n+1)+k,b=a+n+1;
      faces.push(a,a+1,b,b,a+1,b+1);
    }
    let done=false;
    paint.push(()=>{
      if(fixed&&done)return;
      done=true;
      let i=first;
      for(let j=0;j<=m;j++)for(let k=0;k<=n;k++)sample(k/n,j/m,i++);
    });
  }
  function put(i:number,x:number,y:number,z:number,color:Color,value=1,alpha=1) {
    xyz.setXYZ(i,x,y,z);
    rgba.setXYZW(i,color.r*value,color.g*value,color.b*value,alpha);
  }
  function finish() {
    xyz=pos();
    rgba=new Float32BufferAttribute(new Float32Array(count*4),4).setUsage(DynamicDrawUsage);
    geometry.setAttribute('position',xyz);
    geometry.setAttribute('color',rgba);
    geometry.setIndex(faces);
    return ()=>{
      for(const update of paint)update();
      xyz.needsUpdate=rgba.needsUpdate=true;
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
    };
  }
  return {panel,put,finish};
}

// Nuclei, secretory vesicles and spindle-shaped cells share one draw.
function cells(root:Group,name:string,capacity:number) {
  const mesh=new InstancedMesh(new SphereGeometry(1,7,4),new MeshStandardMaterial({roughness:.55}),capacity);
  mesh.name=name;
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  root.add(mesh);
  const mat=new Matrix4();
  let n=0;
  function place(x:number,y:number,z:number,w:number,h:number,r:number,a:number,color:Color) {
    if(min(w,h,r)<.0003)return;
    mat.makeRotationZ(a);
    const m=mat.elements;
    m[0]*=w;m[1]*=w;m[4]*=h;m[5]*=h;m[10]=r;
    mat.setPosition(x,y,z);
    mesh.setMatrixAt(n,mat);
    mesh.setColorAt(n++,color);
  }
  function commit() {
    // Seeking from a denser pose must also reset inactive instance slots.
    mesh.instanceMatrix.array.fill(0,n*16);
    mesh.instanceColor?.array.fill(0,n*3);
    mesh.count=n;n=0;
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
  return {place,commit};
}

const edge=3.28, depth=2.46, pitch=.427;
const xx=(x:number,d:number)=>x*(1-.024*d)+.034*sin(3*d)+.018*sin(7*d);
const zz=(x:number,d=0)=>-d-.026*x*x+.018*sin(2.8*x+1.6*d);
const arc=(x:number,d=0)=>.021*x*x+.048*sin(2.56*x+.65*d)+.04*sin(2.8*d);
const inflammation=(x:number,d:number)=>exp(-((x+1.41)**2+.74*(d-.32)**2)/.83);
const radial=(x:number,d:number)=>hypot((x-1.13)/1.04,(d-.15)/1.42)*(1+.027*sin(10*x-4*d)+.018*cos(13*d+8*x));
const ridge=(x:number,d:number)=>1.09+.084*sin(5.3*x+1.6*sin(d*2))+.055*cos(9*x-1.8*d)+.037*cos(7*d+2*x);
const levels=[-1.83,-1.54,-1.18,-.24,-.074];
const muscle=dye(0xad4b48), outer=dye(0x913d43),stroma=dye(0xebb898),stripe=dye(0x992f3c),lamina=dye(0xdc8f7b);
const epithelial=dye(0xf1aa90),pit=dye(0x9b3d41),flush=dye(0xb42b31),margin=dye(0xad2934);
const blood=dye(0x932237),vein=dye(0x74505b),thread=dye(0xffdfb6),lime=dye(0xe6cd98);
const pulp=dye(0x923631),clear=dye(0xe8f0d9),nucleus=dye(0x673549),mucin=dye(0xffddb8);
const immune=dye(0x573152),halo=dye(0xe4a0a3),granules=dye(0xf8ddab);
const band=[outer,muscle,stroma,stripe,lamina];
const axis=(j:number)=>j*pitch+.022*sin(j*2.7);
function foveola(x:number,d:number) {
  const row=Math.round(d/.387);
  const offset=(row%2)*.203;
  const cx=axis(Math.round((x-offset)/pitch))+offset;
  const cz=row*.387+.033*sin(8*cx+row);
  return exp(-((x-cx)**2/.0059+(d-cz)**2/.0077));
}

function build(root:Group) {
  const wall=surface(root,'Antrum · cut wall and muscle bundles',.72);
  const lining=surface(root,'Antrum · luminal folds and ulcer bed',.39);
  const film=surface(root,'Protective mucus film',.19,true);
  const glands=surface(root,'Pyloric pits and branching glands',.53);
  const scatter=cells(root,'Mucous cells, inflammatory infiltrate and stromal detail',2300);
  const c=new Color();
  let gastritis=0,loss=0,erosion=0,deep=0;
  const swelling=(x:number,d:number)=>gastritis*inflammation(x,d);
  const injury=(r:number)=>erosion*(1-ease(.21,.77,r))*(1-deep)+deep*(1-ease(.35,1.045,r));
  function intact(x:number,d:number) {
    return ridge(x,d)+.256*swelling(x,d)+(.072*erosion+.144*deep)*exp(-(((radial(x,d)-.96)/.19)**2));
  }
  function roof(x:number,d:number,p=foveola(x,d)) {
    const a=injury(radial(x,d)),whole=intact(x,d);
    const floor=mix(.478,-.864,deep)+.021*sin(31*x+9*d)*cos(26*d-6*x)+.027*cos(14*x-7*d);
    return mix(whole-.117*p,floor,a);
  }
  // The epithelial surface, the cut and its side walls use the same height
  // field. Where the crater cuts below a stratum its exposed height vanishes.
  const span=(u:number)=>edge*(2*u-1);
  // Precompute the folds and pit relief. The wet film uses the very same
  // samples as the epithelium so there are no independent sliding surfaces.
  const nx=146,ny=54;
  const sites=Array.from({length:(nx+1)*(ny+1)},(_,i)=>{
    const x=span((i%(nx+1))/nx),d=depth*Math.floor(i/(nx+1))/ny,r=radial(x,d),p=foveola(x,d);
    const m=.5+.5*cos(27*x+12*d)*sin(41*d-8*x);
    return {
      X:xx(x,d),Z:zz(x,d),h:arc(x,d),p,r,red:inflammation(x,d),ridge:ridge(x,d)-.117*p,
      bump:exp(-(((r-.96)/.19)**2)),floor:.021*sin(31*x+9*d)*cos(26*d-6*x)+.027*cos(14*x-7*d),
      rim:exp(-(((r-.84)/.25)**2)),mot:.49+.44*m,
      tint:(1-.42*p)*(.944+.105*m+.043*sin(87*x+16*d)),
      thick:.069+.048*p+.009*sin(12*x+8*d),opacity:.36+.06*sin(9*x+2*d),height:0,seal:0,
    };
  });
  lining.panel(nx,ny,(_u,_v,i)=>{
    const s=sites[i],a=injury(s.r),b=gastritis*s.red;
    s.seal=1-loss*(1-ease(.64,1.09,s.r));
    s.height=s.h+mix(s.ridge+.256*b+(.072*erosion+.144*deep)*s.bump,mix(.478,-.864,deep)+s.floor,a);
    c.copy(epithelial).lerp(pit,.92*s.p).lerp(flush,.74*b).lerp(margin,s.rim*(.55*erosion+.42*deep))
      .lerp(pulp,min(1,a*1.95)).lerp(lime,ease(.68,.985,a)*s.mot);
    lining.put(i,s.X,s.height,s.Z,c,s.tint*(1-.18*a));
  });
  function coating(i:number,j:number,t:number) {
    const s=sites[j];
    film.put(i,s.X,s.height+t*s.thick*s.seal,s.Z+.002*(1-t),clear,1,s.seal*s.opacity);
  }
  film.panel(nx,ny,(_u,_v,i)=>coating(i,i,1));
  film.panel(nx,1,(_u,v,i)=>coating(i,i%(nx+1),v));

  for(let l=0;l<5;l++){
    const section=(x:number,d:number,v:number,i:number,front=false,j=0)=>{
      const roofY=front?sites[j].height-arc(x):roof(x,d),bottom=min(levels[l],roofY),top=l===4?roofY:min(levels[l+1],roofY);
      const y=mix(bottom,top,v);
      const wave=sin(17*x+8*d+3*v),haze=sin(71*v+9*x+1.6*wave);
      const r=radial(x,d),b=swelling(x,d);
      c.copy(band[l]);
      if(l===4)c.lerp(flush,b*.76);
      if(l>=2)c.lerp(pulp,injury(r)*ease(.27,0,roofY-y)*.74);
      const shine=l<2?.87+.085*haze+.06*cos(29*v+4*x):.944+.047*haze+.039*wave;
      wall.put(i,xx(x,d),arc(x,d)+y,zz(x,d)+(front?.009*sin(PI*v)*wave:0),c,shine);
    };
    const n=[6,7,14,4,12][l];
    wall.panel(nx,n,(u,v,i)=>section(span(u),0,v,i,true,Math.round(u*nx)),l<2);
    wall.panel(54,n,(u,v,i)=>section(-span(u),depth,v,i),l<4);
    for(const sign of [-1,1])wall.panel(22,n,(u,v,i)=>section(sign*edge,depth*u,v,i),l<4);
  }
  wall.panel(66,14,(u,v,i)=>{
    const x=span(u),d=depth*v;
    wall.put(i,xx(x,d),arc(x,d)+levels[0],zz(x,d),outer,.97+.074*cos(53*d+7*x));
  },true);

  // Fine smooth-muscle fascicles and vessels lie against the cut face.
  function strand(x1:number,x2:number,y:(x:number,t:number)=>number,r:number,color:Color,z:number,steps:number) {
    wall.panel(steps,7,(u,v,i)=>{
      const x=mix(x1,x2,u),a=v*tau,rr=r*(.91+.09*sin(28*x+3*z))*min(1,.04+17*min(u,1-u));
      const h=y(x,u)+rr*cos(a);
      // All fascicles and large vessels are outside the footprint.
      wall.put(i,x,arc(x)+h,zz(x)+z+rr*sin(a),color,.83+.14*sin(a));
    },true);
  }
  for(let j=0;j<9;j++){
    const y=-1.805+.067*j;
    strand(-edge,edge,x=>y+.015*sin(8*x+j)+.008*cos(x*16),.032,j<4?outer:muscle,.007,92);
  }
  for(let j=0;j<3;j++){
    for(const [a,b] of [[-edge,.13],[2.16,edge]])strand(a,b,x=>-.207+.047*j+.008*sin(10*x+j),.022,stripe,.016,50);
  }
  for(let j=0;j<15;j++){
    if(j>=8&&j<=12)continue;
    const x=-3.1+j*.407;
    strand(x,min(edge,x+.74),(_,u)=>-.94+.48*hash(j)+.098*sin(6*u+j)+.042*sin(12*u+j),.009,thread,.004,20);
  }
  strand(-3.26,.10,x=>-.792+.072*sin(5*x)+.041*sin(12*x),.049,blood,.021,65);
  strand(-3.26,.14,x=>-.923+.055*sin(5*x+.25)+.044*sin(11*x),.054,vein,.016,65);
  strand(2.03,3.26,x=>-.754+.087*sin(5*x),.042,blood,.029,40);
  for(let j=0;j<5;j++){
    const start=[-2.7,-2.1,-1.15,-.62,2.37][j],base=start>0?-.754+.087*sin(5*start):-.792+.072*sin(5*start)+.041*sin(12*start);
    strand(start,start+.29,(_,u)=>mix(base,-.263,u)+.024*sin(8*u),.021,blood,.022,22);
  }

  const dots:(()=>void)[]=[];
  // Each pit forks into two short, tortuous pyloric tubules. Keep every
  // cut tube and every nucleus beneath the moving mucosal boundary.
  for(let j=-7;j<=7;j++){
    const x0=axis(j);
    for(const branch of [0,-1,1]){
      const n=branch?9:13;
      const loc=(v:number)=>x0+(branch?branch*(.112*(1-v**3)+.025*sin(9*v+j)*sin(PI*v)):.017*sin(7*v+j)*sin(PI*v));
      const side=(v:number)=>branch?.072*(.88+.12*sin(8*v+j))*sqrt(1-(1-v)**8):.098+.046*v**4;
      const high=(v:number)=>intact(x0,0)*(branch?.037+.43*v:.467+.435*v);
      glands.panel(12,n,(u,v,i)=>{
        const t=2*u-1,x=loc(v)+t*side(v),y=high(v),surfaceY=roof(x,0);
        const viable=ease(-.006,.035,surfaceY-y)*(1-ease(.08,.59,injury(radial(x,0))));
        const lip=sin(PI*abs(t)),lumen=1-ease(.17,.56,abs(t));
        c.copy(mucin).lerp(epithelial,.55).lerp(pit,lumen*(branch?.58:.89)).lerp(flush,.39*swelling(x,0));
        glands.put(i,x,arc(x)+min(y,surfaceY-.008),zz(x)+mix(-.044,.022+.041*lip+.003*sin(41*v),viable),c,.91+.083*lip);
      });
      const rows=branch?5:8;
      for(let k=0;k<rows;k++)for(const sign of [-1,1]){
        const v=(k+.46)/rows,mid=loc(v),r=side(v);
        const x=mid+sign*r*.67;
        const h=hash(37*j+k*6+branch*11+sign);
        dots.push(()=>{
          const y=high(v),a=ease(.021,.092,roof(x,0)-y)*(1-ease(.08,.43,injury(radial(x,0))));
          if(!a)return;
          scatter.place(x,y+arc(x),zz(x)+.054,.014*a,.022*a,.013*a,.28*(h-.5),nucleus);
          const sx=x-.034*sign;
          scatter.place(sx,y+arc(sx)+.012,zz(sx)+.049,.022*a,.028*a,.015*a,-.23*sign,mucin);
        });
      }
    }
  }
  function particles() {
    for(const dot of dots)dot();
    for(let k=0;k<176;k++){
      const j=k%6-6,x=axis(j)+.215+.127*(hash(2*k)-.5);
      const y=.045+hash(k+502)*.91,red=swelling(x,0);
      const radius=(.022+.019*hash(k+.32))*ease(.065,.57,red-.23*hash(k+200));
      scatter.place(x,y+arc(x),zz(x)+.041,radius,radius*.91,radius*.68,k,halo);
      scatter.place(x+.003,y+arc(x),zz(x)+.056,radius*.72,radius*.71,radius*.57,k,immune);
    }
    // Wisps of inflammatory exudate follow the floor as the defect deepens.
    for(let k=0;k<128;k++){
      const x=.49+1.27*hash(k+112),d=.026+.904*hash(k+718);
      const a=ease(.62,.97,injury(radial(x,d)));
      const r=(.021+.041*hash(k+98.7))*a;
      scatter.place(xx(x,d),arc(x,d)+roof(x,d)+.002,zz(x,d),r*1.3,r*.48,r,k,k%3?lime:granules);
    }
    for(let k=0;k<165;k++){
      const x=(hash(43+k)-.5)*6.42,y=-1.12+.83*hash(k+133.1);
      if(y>roof(x,0)-.06)continue;
      scatter.place(x,arc(x)+y,zz(x)+.014,.035+.028*hash(k*.17),.009,.009,.74*sin(x*8+3*k),k%3?thread:nucleus);
    }
    scatter.commit();
  }
  const draw=[lining.finish(),wall.finish(),film.finish(),glands.finish()];
  function seek(t:number) {
    gastritis=ease(.025,.275,t);
    loss=ease(.29,.45,t);
    erosion=ease(.44,.63,t);
    deep=ease(.63,1,t);
    for(const refresh of draw)refresh();
    particles();
  }
  seek(0);
  return seek;
}

export const mechanism:Mechanism = {
  title:['Mide duvarında gastrit ve ülser','Gastritis and ulceration in the stomach wall'],
  kind:'change', eye:[.14,.46,1], center:[0,-.16,-1.08], size:[6.94,4.45],
  note:[
    'Antrum kesitinde iki ayrı odak karşılaştırılır. Her gastrit ülsere ilerlemez. Hücreler ve koruyucu tabaka görünürlük için büyütüldü.',
    'Two separate sites are compared in the gastric antrum. Gastritis does not always progress to ulceration. Cells and the protective layer are enlarged for clarity.',
  ],
  sources:[
    ['University of Leeds · Stomach','https://histology.leeds.ac.uk/home/digestive/stomach/'],
    ['NIDDK · Gastritis and gastropathy','https://www.niddk.nih.gov/health-information/digestive-diseases/gastritis-gastropathy/definition-facts'],
    ['MSD Manual · Peptic ulcer disease','https://www.msdmanuals.com/professional/gastrointestinal-disorders/gastritis-and-peptic-ulcer-disease/peptic-ulcer-disease'],
    ['University of Alabama at Birmingham · Chronic peptic ulcer','https://peir.path.uab.edu/index.php?title=IPLab:Lab_3:Chronic_Peptic_Ulcer'],
  ],
  steps:[
    {at:0,title:['Koruyucu yüzey','Protective lining'],point:[-.61,1.18,-.24],text:[
      'Yüzey ve çukurcuklardaki epitel hücreleri mukus salgılar. Bu örtü, bikarbonatla birlikte asit ve pepsine karşı koruma sağlar.',
      'Epithelial cells at the surface and in gastric pits secrete mucus. This layer and bicarbonate protect the mucosa against acid and pepsin.',
    ]},
    {at:.275,title:['Mukozada iltihap','Mucosal inflammation'],point:[-1.49,.59,-.012],text:[
      'Soldaki bezlerin arasına iltihap hücreleri toplanır ve mukoza şişer. Bu gastrit örneğinde yüzey bütünlüğü korunur.',
      'Inflammatory cells collect between the glands on the left and the mucosa swells. The surface remains intact in this example of gastritis.',
    ]},
    {at:.44,title:['Ayrı bir hasar odağı','A separate site of injury'],point:[1.13,1.08,-.18],text:[
      'Sağda koruyucu örtü yerel olarak zayıflar. Asit ve pepsin, savunması azalan epitele zarar verebilir.',
      'On the right, local protection weakens. Acid and pepsin can damage the more vulnerable epithelium.',
    ]},
    {at:.63,title:['Yüzeyel erozyon','Superficial erosion'],point:[1.13,.52,-.095],text:[
      'Doku kaybı mukozayla sınırlıdır. Bezlerin altındaki ince kas şeridi, muskularis mukoza, kesintisiz uzanır.',
      'Tissue loss stays within the mucosa. The muscularis mucosae, the thin muscle band beneath the glands, remains continuous.',
    ]},
    {at:1,title:['Submukozaya inen ülser','Ulcer reaching the submucosa'],point:[1.13,-.82,-.12],text:[
      'Ülser ince kas şeridini aşar. Çukurun tabanını iltihabi eksüda örter. Alttaki kalın kas tabakası bu örnekte sağlamdır.',
      'The ulcer crosses the muscularis mucosae. Inflammatory exudate covers its floor. The thick muscle layer beneath it remains intact in this example.',
    ]},
  ],
  build,
};
