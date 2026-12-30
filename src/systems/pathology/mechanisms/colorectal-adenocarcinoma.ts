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

const edge=3.24,back=2.09,pitch=.389,span=(u:number)=>edge*(2*u-1);
const front=(x:number)=>-.024*x*x+.024*sin(1.9*x);
const width=(x:number,d:number)=>x*(1-.037*d)+.044*sin(2.1*d);
const base=(x:number,d=0)=>.023*x*x+.032*sin(3*x+1.8*d)+.023*cos(5*x-d);
const boundary=(x:number,d=0)=>base(x,d)+.024*sin(5*x-2*d);
const deep=(x:number,d=0)=>base(x,d)-1.19+.047*sin(2.1*x+d);
const gut=dye(0xf1a891),fibres=dye(0xdfb190),pink=dye(0xe2988d),light=dye(0xfbe1ba);
const mm=dye(0x8e333d),muscleTint=dye(0xd48171),circular=dye(0xbd6760),longitudinal=dye(0x98434b),vein=dye(0x705372);
const lining=dye(0xeda387),mucus=dye(0xffefd1),space=dye(0x893e45),chromatin=dye(0x66344d);
const atypia=dye(0xb65776),cancer=dye(0x95304e),dense=dye(0x412346),lumen=dye(0x4e1e38);
const reactive=dye(0xf2ccac),red=dye(0x9e3045),cream=dye(0xf7d6ac);
const mouth=(j:number)=>j*pitch+.016*sin(j*4.1);
const footprint=(x:number,d:number)=>exp(-(((x/1.24)**2+((d-.18)/1.32)**2)**2));
const relief=(x:number,d:number)=>.995+.055*sin(3.8*x+1.36*d)+.038*sin(7.1*x-2*d);
function polyp(x:number,d:number){
  return footprint(x,d)*(1.019+.074*sin(12*x+3*d)+.095*cos(7*x-3*d)+.044*sin(18*x-8*d));
}
function opening(x:number,d:number){
  const row=Math.round(d/.351),adjust=(row%2)*.195,mid=mouth(Math.round((x-adjust)/pitch))+adjust;
  return ((x-mid)/.082)**2+((d-.351*row-.031*sin(11*mid+row))/.077)**2;
}

function build(root:Group) {
  const wall=surface(root,'Sigmoid · stromal and muscle layers',.69);
  const cap=surface(root,'Luminal epithelium and mouths of crypts',.41);
  const acini=surface(root,'Colonic crypts and dysplastic glands',.55);
  const frontiers=surface(root,'Invasive front and cut mucosal muscle',.53);
  const scatter=cells(root,'Goblet cells, nuclei and stromal reaction',2700);
  let dysplasia=0,adenoma=0,extension=0,breach=0,reaction=0;
  const color=new Color();
  const top=(x:number,d:number)=>base(x,d)+relief(x,d)+adenoma*polyp(x,d);
  const nx=156,ny=48;
  const sites=Array.from({length:(nx+1)*(ny+1)},(_,i)=>{
    const x=span((i%(nx+1))/nx),d=back*Math.floor(i/(nx+1))/ny,r=opening(x,d);
    const rim=exp(-((r-1.28)**2)*1.3),hole=exp(-r*1.26);
    const folded=relief(x,d)+base(x,d)-.093*hole+.031*rim;
    const h=.014*cos(38*x+9*d)*sin(26*d-4*x);
    return {x:width(x,d),z:front(x)-d,rest:folded+h,h:polyp(x,d),area:footprint(x,d),rim,hole,shade:.95+.05*sin(38*x+15*d)};
  });
  cap.panel(nx,ny,(_u,_v,i)=>{
    const s=sites[i],q=s.area*dysplasia;
    color.copy(gut).lerp(atypia,.83*q).lerp(light,.39*s.rim).lerp(space,.87*s.hole);
    cap.put(i,s.x,s.rest+adenoma*s.h,s.z,color,s.shade*(1-.52*s.hole));
  });

  // The front is a longitudinal section, the other three sides expose
  // the same curved interfaces. The deep circular and longitudinal muscle
  // layers stay intact through all stages.
  const colors=[longitudinal,circular,fibres,mm,pink];
  function level(l:number,x:number,d:number) {
    if(l===0)return deep(x,d)-.714;
    if(l===1)return deep(x,d)-.43+.027*sin(3*x+2*d);
    if(l===2)return deep(x,d);
    if(l===3)return boundary(x,d)-.148;
    if(l===4)return boundary(x,d);
    return top(x,d)-.093*exp(-opening(x,d)*1.26)+.031*exp(-((opening(x,d)-1.28)**2)*1.3)
      +.014*cos(38*x+9*d)*sin(26*d-4*x);
  }
  for(let l=0;l<5;l++){
    function paint(x:number,d:number,v:number,i:number,face:boolean) {
      const y=mix(level(l,x,d),level(l+1,x,d),v);
      const s=sin(33*v+4*cos(5*x+v)+6*d),a=sin(84*v+13*x);
      color.copy(colors[l]);
      if(l===4)color.lerp(atypia,footprint(x,d)*.59*dysplasia);
      if(l===2)color.lerp(reactive,.92*reaction*exp(-2*x*x-2*(y+.64)**2));
      // The interrupted central band exposes stroma behind the glands.
      if(l===3&&face)color.copy(fibres);
      wall.put(i,width(x,d),y,front(x)-d+(face?.007*sin(PI*v)*s:0),color,.948+.051*s+.031*a);
    }
    const m=[7,8,13,3,12][l];
    wall.panel(nx,m,(u,v,i)=>paint(span(u),0,v,i,true),l<2||l===3);
    wall.panel(68,m,(u,v,i)=>paint(-span(u),back,v,i,false),l<4);
    for(const sign of [-1,1])wall.panel(ny,m,(u,v,i)=>paint(sign*edge,back*u,v,i,false),true);
  }
  wall.panel(74,18,(u,v,i)=>{
    const x=span(u),d=back*v;
    wall.put(i,width(x,d),level(0,x,d),front(x)-d,longitudinal,.86+.13*cos(35*d+5*x));
  },true);
  // Two genuine cut ends of the muscularis mucosae. They separate only
  // locally as the advancing epithelium reaches the band.
  for(const sign of [-1,1]){
    frontiers.panel(88,12,(u,v,i)=>{
      const x=sign*mix(breach*(.146+.022*sin(v*PI)),edge,u);
      const y=boundary(x)-.148*v;
      const ridge=.011*sin(PI*v)+.01*cos(6*PI*v+sin(x*13));
      const z=front(x)+.041+ridge-.022*breach*(1-ease(0,.017,u));
      frontiers.put(i,x,y,z,mm,.92+.14*sin(6*PI*v+2*sin(8*x)));
    });
  }
  function strand(lo:number,hi:number,h:(x:number,u:number)=>number,r:number,c:Color,z:number,n:number) {
    wall.panel(n,6,(u,v,i)=>{
      const x=mix(lo,hi,u),a=tau*v,rr=r*(.91+.09*sin(18*x))*min(1,.02+19*min(u,1-u));
      wall.put(i,x,h(x,u)+rr*cos(a),front(x)+z+rr*sin(a),c,.96+.15*sin(a));
    },true);
  }
  for(let j=0;j<6;j++){
    strand(-edge,edge,x=>deep(x)-.041-.069*j+.012*sin(7*x+j),.035,j%2?circular:muscleTint,.007,104);
  }
  for(const sign of [-1,1]){
    const a=sign*3.21,b=sign*.92;
    const vessel=(x:number)=>deep(x)+.431+.099*sin(4.3*x)+.067*cos(6.9*x);
    strand(a,b,x=>vessel(x),.046,vein,.016,54);
    strand(a,b,x=>vessel(x)-.113+.025*cos(12*x),.035,red,.016,54);
    for(const x0 of [sign*1.45,sign*2.38])strand(x0,x0+sign*.29,(x,u)=>mix(vessel(x0),boundary(x)-.172,u)+.023*sin(9*u),.017,vein,.02,21);
  }

  // Sweep an epithelium around a changing centre line on the cut face.
  // The cross section has paired convex walls, a recessed lumen and a
  // rounded, blind base. Basal nuclei follow each local normal.
  type Station={x:number;y:number;r:number;nx:number;ny:number};
  const traces:(()=>void)[]=[];
  const cytology:(()=>void)[]=[];
  function gland(seed:number,rows:number,axis:(p:Station,t:number)=>void,change:()=>number,kind:'crypt'|'bud'|'invasion') {
    const inside=kind==='invasion',normal=kind==='crypt',n=rows*2;
    const path=Array.from({length:n+1},()=>({x:0,y:0,r:0,nx:0,ny:0}));
    const z=normal?.028:inside?.136:.087;
    const skin=inside?frontiers:acini;
    traces.push(()=>{
      for(let k=0;k<=n;k++){
        const p=path[k],t=k/n;
        axis(p,t);
        p.r*=sqrt(max(0,1-ease(.85,1,t)**2));
      }
      for(let k=0;k<=n;k++){
        const a=path[max(0,k-1)],b=path[min(n,k+1)],s=max(.00001,hypot(a.x-b.x,a.y-b.y));
        path[k].nx=(a.y-b.y)/s;path[k].ny=(b.x-a.x)/s;
      }
    });
    skin.panel(16,n,(u,v,i)=>{
      const p=path[Math.round(v*n)],q=change(),t=2*u-1;
      const x=p.x+p.nx*p.r*t,y=p.y+p.ny*p.r*t;
      const recess=1-ease(.10,.42,abs(t));
      const lip=sin(PI*abs(t));
      const bulge=.007*cos(tau*rows*v+seed+t*.34);
      color.copy(lining).lerp(inside?cancer:atypia,q).lerp(mucus,.18*lip)
        .lerp(q>.5?lumen:space,.86*recess);
      const relief=(z+.045*lip+bulge)*min(1,p.r*14);
      skin.put(i,x,y,front(x)+relief,color,.9+.09*lip-.15*recess);
    });
    for(let k=0;k<rows;k++)for(const sign of [-1,1]){
      const p=path[k*2+1],rand=hash(k+seed*23+sign*37);
      const skew=hash(k+sign*12+seed*57)-.5;
      cytology.push(()=>{
        const q=change(),a=min(1,p.r/.117),rad=p.r*sign;
        const angle=Math.atan2(p.ny,p.nx)+skew*(.16+.75*q);
        const at=(f:number,w:number,h:number,col:Color,off:number,rot:number)=>{
          const x=p.x+rad*p.nx*f+p.ny*off,y=p.y+rad*p.ny*f-p.nx*off;
          scatter.place(x,y,front(x)+(z+.037)*min(1,p.r*14),w*a,h*a,.017*a,angle+rot,col);
        };
        at(.73+.19*q*skew,.032+.012*q,.014+.005*q,q>.5?dense:chromatin,0,.04);
        if(rand>.23)at(.398,.035*(1-q),.035*(1-q),mucus,-.003,0);
        if(rand<.87)at(.422+.084*skew,.029*q,.017*q,dense,.034*q,skew*.83);
      });
    }
  }

  for(let j=-7;j<=7;j++){
    const a=mouth(j),zone=1-ease(.72,1.44,abs(a)),change=()=>zone*dysplasia;
    gland(j+11,zone>.45?16:11,(p,t)=>{
      const q=change(),s=sin(PI*t);
      p.x=a+s*(.016*sin(8*t+j)+q*(.077*sin(7*t+.8*j)+.038*cos(12*t-j)));
      p.y=mix(top(a,0)-.082,boundary(a)+.063,t);
      p.r=(.148+.009*cos(13*t+j))*(1+q*(.084+.144*sin(12*t+j)));
    },change,'crypt');
    if(zone<.45)continue;
    const s=j%2===0?1:-1;
    for(const sign of [s,-s]){
      const b=sign===s?.61:.38;
      gland(31+2*j+sign,6,(p,t)=>{
        const sprout=zone*ease(.23,.56,adenoma);
        p.x=a+sign*sprout*(.215*sin(2.3*t)+.044*t);
        p.y=mix(boundary(a),top(a,0),b)-sprout*.245*t+.041*sprout*sin(5*t);
        p.r=.099*sprout*(1+.14*cos(t*8+j));
      },change,'bud');
    }
  }
  // A narrow invasive cord descends from the dysplastic field. Two
  // irregular gland-forming extensions then diverge IN the submucosa.
  const tip=()=>mix(.177,-.71,extension);
  gland(68,9,(p,t)=>{
    const a=ease(0,.17,extension);
    p.x=.019*sin(t*7)+.034*t;
    p.y=mix(.349,tip(),t);
    p.r=.139*a*(1+.12*sin(t*11+.62));
  },()=>1,'invasion');
  for(const sign of [-1,1]){
    const start=sign<0?-.288:-.406;
    gland(85+sign,8,(p,t)=>{
      const q=ease(sign<0?.51:.659,1,extension);
      p.x=.028+sign*q*(.525*t+.071*sin(6*t));
      p.y=start-q*((sign<0?.514:.552)*t+.067*sin(6.2*t+.1*sign));
      p.r=q*(.122+.026*sin(t*13+sign));
    },()=>1,'invasion');
  }

  function particles(){
    for(const paint of cytology)paint();
    // Cut ends of longitudinal fibres and loose submucosal collagen.
    for(let i=0;i<100;i++){
      const x=(i%50-24.5)*.128+.024*sin(i),y=deep(x)-.513-.124*Math.floor(i/50);
      scatter.place(x,y,front(x)+.014,.054,.048+.012*hash(i),.022,i,hash(i)>.5?circular:muscleTint);
      if(i%3)scatter.place(x,y,front(x)+.035,.016,.009,.008,i,chromatin);
    }
    for(let i=0;i<195;i++){
      const x=6.33*(hash(37+i)-.5),y=mix(deep(x)+.075,boundary(x)-.215,hash(88+i));
      scatter.place(x,y,front(x)+.013,.043+.064*hash(i*3),.009,.009,.45*sin(8*x+i),i%4?light:vein);
    }
    // Angular fibroblasts and pale fibrils accumulate around the invasive
    // front, without displacing or cutting the muscularis propria.
    for(let j=0;j<136;j++){
      const x=(hash(j+49)-.5)*1.71,y=-.221-.855*hash(j+603.32);
      const a=reaction*(1-ease(.48,1.07,hypot(x,y+.61)))*ease(tip()-.47,tip()+.06,y);
      const angle=.79*sin(7*x+j)+.82*x;
      scatter.place(x,y,front(x)+.068,.116*a,.018*a,.012*a,angle,cream);
      if(j%2)scatter.place(x,y,front(x)+.077,.039*a,.008*a,.007*a,angle,chromatin);
    }
    scatter.commit();
  }
  const draw=[wall.finish(),cap.finish(),acini.finish(),frontiers.finish()];
  function seek(t:number) {
    dysplasia=ease(.025,.356,t);
    adenoma=ease(.155,.556,t);
    extension=ease(.575,1,t);
    breach=ease(.127,.319,extension);
    reaction=ease(.35,.975,extension);
    for(const update of traces)update();
    for(const refresh of draw)refresh();
    particles();
  }
  seek(0);
  return seek;
}

export const mechanism:Mechanism = {
  title:['Sigmoid kolonda adenom ve invazyon','Adenoma and invasion in the sigmoid colon'],
  kind:'change', eye:[-.154,.295,1],center:[0,.055,-.99],size:[6.92,4.95],
  note:[
    'Bu, olası gelişim yollarından biridir. Her adenom kansere dönüşmez. Kesit, yerel invazyon derinliğini gösterir. Hücreler büyütüldü ve zaman sıkıştırıldı.',
    'This is one possible pathway. Not every adenoma becomes cancer. The section shows local invasion depth. Cells are enlarged and time is compressed.',
  ],
  sources:[
    ['University of Leeds · Large intestine','https://histology.leeds.ac.uk/home/digestive/large_intestine/'],
    ['National Cancer Institute · Colorectal adenoma','https://www.cancer.gov/publications/dictionaries/cancer-terms/def/colorectal-adenoma'],
    ['NHS England · Bowel cancer screening pathology','https://www.gov.uk/government/publications/bowel-cancer-screening-reporting-lesions/bowel-cancer-screening-guidance-on-reporting-lesions'],
    ['National Cancer Institute · Colon cancer treatment, PDQ','https://www.cancer.gov/types/colorectal/hp/colon-treatment-pdq'],
  ],
  steps:[
    {at:0,title:['Düzenli kriptler','Orderly crypts'],point:[-1.56,.56,-.018],text:[
      'Kolonun tübüler bezleri, yani kriptler, yüzeyden ince mukoza kasına doğru uzanır. Açık renkli kadeh hücreleri mukus salgılar.',
      'Tubular glands called crypts extend from the surface toward the thin muscularis mucosae. Pale goblet cells secrete mucus.',
    ]},
    {at:.292,title:['Epitelde displazi','Epithelial dysplasia'],point:[-.34,.62,.092],text:[
      'Ortadaki bezlerde hücre çekirdekleri uzar ve farklı düzeylerde kümelenir. Kriptlerin düzeni bozulmaya başlar.',
      'Nuclei in the central glands elongate and crowd at different heights. The orderly crypt pattern begins to change.',
    ]},
    {at:.556,title:['Adenom','Adenoma'],point:[.05,1.47,.113],text:[
      'Sıklaşan ve dallanan bezler lümene doğru kabaran bir polip oluşturur. Alttaki ince kas şeridi hâlâ kesintisizdir.',
      'Crowded, branching glands form a polyp that protrudes into the lumen. The thin muscle band beneath it is still continuous.',
    ]},
    {at:.79,title:['Kas sınırının aşılması','Crossing the muscle boundary'],point:[.014,-.175,.174],text:[
      'İnvaziv bezler muskularis mukozayı aşarak bağ dokusundan zengin submukozaya ulaşır. Bu geçiş, adenom ile invaziv kanseri ayırır.',
      'Invasive glands cross the muscularis mucosae into the connective tissue of the submucosa. This distinguishes invasive cancer from an adenoma.',
    ]},
    {at:1,title:['Submukozada invazyon','Submucosal invasion'],point:[.455,-.839,.165],text:[
      'Düzensiz tümör bezlerinin çevresinde lifli doku yanıtı gelişir. Daha derindeki muskularis propria sağlamdır. Bu invazyon derinliği T1 ile uyumludur.',
      'A fibrous tissue response develops around irregular tumor glands. The deeper muscularis propria is intact. This depth of invasion corresponds to T1.',
    ]},
  ],
  build,
};
