import type { Mechanism } from './types.ts';
import * as T from 'three';
import { add, ball, cord, group, mat, patch, path, solid, type Tick } from './shared/g02.ts';
import { ease, Fibres, grain, grains, rand, step, v, type P } from './shared/g03.ts';

// Coronal dissection, +X towards the child's left. Only the glands use
// rescaled adult triangles. The paired cut surfaces share one local frame.
const {sin,cos,PI,sqrt,max,min}=Math;
const tau=PI*2;
const lerp=T.MathUtils.lerp;
const sample=(n:number,fn:(s:number)=>P)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const keys=[0,.25,.5,.75,1];
const eyeX=19.5,eyeY=7.5;
const front=(x:number,y:number)=>{
  const d=(x-eyeX)**2+(y-eyeY)**2;
  return sqrt(max(.5,9.45**2-d))+.99*max(0,1-d/25);
};
function skin(u:number,w:number,upper=false):P {
  const s=max(0,sin(PI*u)),c=cos(PI*u);
  const x=eyeX-(9.15+1.33*w)*c;
  const y=eyeY-.55*c+(upper?1:-1)*lerp((upper?4.62:3.39)*s**1.32,(upper?10.59:14)*s**.73,w);
  const a=front(x,y)+.46+.4*sin(PI*w),b=4.14+1.8*s-.7*w;
  const z=(a+b+sqrt((a-b)**2+.48))/2+.23*cos(14*w)*s*(1-w);
  return [x,y,z];
}
function eyelids(host:T.Group,left:boolean){
  const flesh=mat(0xdf9f7a,.64),rim=mat(0xd77a6c,.39),lash=new Fibres(),reds=new Fibres();
  add(host,'Sclera',new T.SphereGeometry(9.45,80,56),mat(0xf3ebe0,.3)).position.set(eyeX,eyeY,0);
  const iris=patch(host,'Iris · radial stroma and limbus',mat(0xffffff,.28),152,25,(u,w)=>{
    const x=eyeX+4.98*w*cos(tau*u),y=eyeY+4.98*w*sin(tau*u);
    return [x,y,front(x,y)+.034];
  }).o.geometry.attributes.color;
  const color=new T.Color();
  for(let i=0;i<iris.count;i++){
    const r=Math.floor(i/153)/25,a=i%153;
    color.setHex(r<.43?0x1a1315:0x83543b);
    if(r>=.43)color.multiplyScalar((.58+.71*rand(a)+.31*rand(i)+.17*sin(12*a+r*13))*(1-.84*ease(.81,.98,r)));
    iris.setXYZ(i,color.r,color.g,color.b);
  }
  for(const h of [0,1]){
    const x=eyeX+(left?-1:1)*(h?.91:1.55),y=eyeY+(h?1.87:1.32);
    ball(host,'Corneal reflection',mat(0xfff8e7,.12),[x,y,front(x,y)+.08],h?[.15,.16,.084]:[.48,.37,.13]);
  }
  for(const upper of [true,false]){
    patch(host,upper?'Upper lid':'Lower lid and cheek',flesh,104,36,(u,w)=>skin(u,w,upper));
    cord(host,'Palpebral margin',rim,sample(64,u=>skin(u,0,upper)),.195,false,84);
    // Continue the outer cut margin posteriorly into the orbital tissues.
    patch(host,'Periorbital tissue · cut edge',mat(0xd99972),66,15,(u,w)=>{
      const [x,y,z]=skin(u,1,upper);
      const k=.21*sin(PI*w)-.49*w*w;
      return [x-k*cos(PI*u),y+(upper?1:-1)*k*sin(PI*u),z-(z+2.84)*w];
    });
    patch(host,'Orbital fat',mat(0xe8bd85),66,18,(u,w)=>{
      const [x,y]=skin(u,1,upper);
      return [eyeX+(x-eyeX+.49*cos(PI*u))*w,eyeY+(y-eyeY+(upper?-.49:.49)*sin(PI*u))*w,-2.84-.77*sin(w*PI)];
    });
    const count=upper?41:23;
    for(let i=0;i<count;i++){
      const u=.2+.78*(i+.45*rand(i))/count;
      const [x,y,z]=skin(u,0,upper),f=(upper?1:.57)*(.74+.45*rand(i*5)),s=upper?1:-1;
      lash.add([v(x,y,z+.06),v(x+f*.18,y+s*.22*f,z+f*.56),v(x+.63*f,y+s*.79*f,z+.94*f)],.059,.008,6,5);
    }
  }
  lash.mesh(host,mat(0x704839)).name='Lashes';
  for(const side of [-1,1])for(let i=0;i<13;i++){
    const y0=(rand(46*i+side)-.47)*4;
    const p=(u:number,d=0)=>{
      const x=eyeX+side*(8.99-u*(1.25+2.35*rand(i+side)));
      const y=eyeY+y0+.25*sin(i+7*u)+.098*sin(i+19*u)+d;
      return v(x,y,front(x,y)+.018);
    };
    reds.add(Array.from({length:9},(_,j)=>p(j/8)),.052,.008,10,5)
      .add([p(.48),p(.63,.12),p(.88,.52)],.027,.006,5,5);
  }
  reds.mesh(host,mat(0xc98b82)).name='Conjunctival vessels';
  ball(host,'Caruncle',rim,[11.23,6.87,5.17],[.84,.52,.46]);
}

// Both canaliculi first run away from the lid fissure, then turn medially.
// The anterior sector of each wall has been lifted off to expose the lumen.
const branches=[
  path([[10.95,8.2,4.92],[10.82,8.96,5.1],[10.38,9.21,5.28],[9.62,8.65,5.56],[9.2,7.53,5.87],[8.66,6.81,6]]),
  path([[10.97,6.1,5.35],[10.86,5.3,5.38],[10.43,4.98,5.55],[9.64,5.28,5.68],[9.18,6.27,5.91],[8.66,6.81,6]]),
  path([[8.66,6.81,6],[8.22,6.72,6],[7.59,6.57,5.98]]),
];
const duct=path([[7.58,9.29,5.97],[7.57,8.45,6],[7.59,6.57,5.98],[7.72,4.1,5.62],
  [8.05,1.3,4.91],[8.49,-1.2,4.03],[8.51,-5.8,2.79],[8.22,-7.62,2.51],[7.25,-9.6,2.35]]);
const width=(u:number)=>sqrt(min(1,.004+u/.061))*(1.2+.59*(1-ease(.175,.445,u))+.12*ease(.85,1,u));
const ostium=duct.getPointAt(1);
function channel(host:T.Group,curve:T.CatmullRomCurve3,main:boolean,left:boolean){
  const n=main?88:24;
  const points=sample(n,u=>curve.getPointAt(u).toArray());
  const at=(u:number)=>points[Math.round(u*n)];
  function wall(u:number,a:number,r:number):P{
    const [x,y,z]=at(u);
    const p=at(max(0,u-1/n)),q=at(min(1,u+1/n));
    const theta=Math.atan2(q[0]-p[0],p[1]-q[1]);
    const b=(main?width(u):.47)*r;
    return [x+b*cos(a)*cos(theta),y+b*cos(a)*sin(theta),z+b*sin(a)];
  }
  const arc=(w:number)=>.39-(PI+.78)*w;
  patch(host,main?'Sac and duct · outer wall':'Canalicular wall',mat(0xc56856),n,21,(u,w)=>wall(u,arc(w),1));
  patch(host,'Mucosal lining',mat(0x994b40,.44),n,17,(u,w)=>wall(u,arc(w),.73));
  for(const a of [.39,-PI-.39]){
    patch(host,'Mucosa · cut edge',mat(0xf5ad8f),n,4,(u,w)=>wall(u,a+.038*sin(w*PI),.72+.29*w));
  }
  for(const t of [0,1])patch(host,'End of section',mat(0xd77964),4,20,(u,w)=>wall(t,arc(w),.72+.28*u));
  if(!main){
    cord(host,'Canalicular tears',mat(0x52a5ad,.21),points,.259,false,n);
    return;
  }
  // Posterior arc of the lacrimal canal hugs the duct. The front wall is
  // removed together with the front sector of the duct for this cutaway.
  for(const r of [1.006,1.35]){
    patch(host,'Bony canal',mat(0xead3b0,.62),38,22,(u,w)=>wall((34+38*u)/n,-.12-(PI-.24)*w,r));
  }
  for(const w of [.12,PI-.12]){
    patch(host,'Interosseous groove',mat(0xfae6c8),38,6,(u,s)=>wall((34+38*u)/n,-w,1+s*.358));
  }
  for(const u of [34/n,72/n]){
    patch(host,'Bony opening',mat(0xe6caa8),5,20,(s,w)=>wall(u,-.12-(PI-.24)*w,1+s*.358));
  }
  // A shallow convex meniscus moves up the open section without changing
  // the size of the sac or of the distal membrane.
  const pool=patch(host,left?'Retained tears':'Tears in transit',mat(0x519fae,.195),84,16,(u,w,k)=>{
    const h=1-u*(left?.02+.884*k:.893),p=duct.getPointAt(h);
    const size=left?.625:.28;
    const b=width(h)*size*sqrt(ease(0,.052,u)*ease(0,.037,1-u)),a=w*tau;
    return [p.x+cos(a)*b,p.y,p.z+.13+sin(a)*b*.8];
  },left?Array.from({length:10},(_,i)=>i/9):undefined);
  const outlet=group(host,'Inferior meatus · Hasner');
  outlet.position.copy(ostium);
  const lip=mat(0xd67e70,.44);
  cord(outlet,'Mucosal fold',lip,sample(40,u=>[1.1*cos(tau*u),.74*sin(tau*u),.32*sin(tau*u)+.44]).slice(0,-1),.21,true,48);
  patch(host,'Distal mucosal turn',mat(0xbe675c,.43),21,9,(u,w)=>{
    const q=wall(1,arc(u),1),a=-PI*u;
    return [lerp(q[0],ostium.x+1.1*cos(a),w),lerp(q[1],ostium.y+.74*sin(a),w),
      lerp(q[2],ostium.z+.44+.32*sin(a),w)];
  });
  if(left){
    patch(outlet,'Persistent distal membrane',mat(0xf7b994,.39),52,12,(u,w)=>[
      1.12*w*cos(tau*u),.75*w*sin(tau*u),.48+.34*w*sin(tau*u)+(.34+.152*w*cos(tau*5*u))*(1-w*w)]);
  }
  return pool;
}

function nose(host:T.Group){
  const mucosa=mat(0xbb6256,.45),bone=mat(0xe8ceb1,.67);
  // Nasal cavity floor and lateral wall behind the lacrimal groove.
  solid(host,'Nasal lining',mat(0x763a37),[[.1,5],[5,7],[9.9,2.6],[12.4,-8],[11.3,-13.6],[.1,-14]],-1,3,.22);
  solid(host,'Floor of nose',mucosa,[[.18,-12.4],[5.6,-12.25],[10,-11.74],[11.12,-6.7],[12,-8.32],[11.51,-13],[.18,-14]],1.71,3.6,.22);
  solid(host,'Maxilla · cut lateral wall',bone,[[9.84,3.8],[13.9,.56],[13.33,-5.75],[12,-11.99],[9.14,-11.87],[9.78,-6.7]],2.85,4.6,.17);
  solid(host,'Medial bony wall of nasolacrimal canal',bone,[[6.21,2.98],[6.92,.4],[7.09,-4.95],[6.55,-6.88],[5.74,-5.6],[5.31,-1.2]],2.76,4,.12);
  const trabeculae=grains(host,100,0xb48a69,6);
  trabeculae.name='Cancellous bone';
  for(let j=0;j<100;j++){
    const outer=j<75;
    grain(trabeculae,j,v(outer?10.27+1.55*rand(j):5.85+.77*rand(j),outer?1.6-12*rand(j+30):.69-4.2*rand(j+30),outer?2.84:2.75),.05+.09*rand(8+j),.092+.18*rand(53+j),.073);
  }
  // Mucosal ridges between the nasal septum and the concha.
  patch(host,'Nasal mucosa',mat(0x9e5047,.51),46,60,(u,w)=>{
    const x=.32+8.26*u,y=-12.64+17.24*w;
    return [x,y,-1.04+.85*sin(PI*w)+.43*sin(u*4*PI)*sin(PI*w)+.04*sin(x*5+y)];
  });
  // The inferior concha curls medially, leaving the meatus open below its edge.
  const scroll=path([[9.25,-4.9,-.45],[7.27,-4.54,.85],[5,-5.02,1.28],[3.44,-6.54,1.61],[3.19,-8.61,1.85],[4.42,-9.24,2.09],[5.05,-8.31,2.19]]);
  function concha(u:number,w:number):P{
    const p=scroll.getPointAt(u),d=scroll.getTangentAt(u);
    const r=(.85+.54*sin(u*PI))*(1-.997*ease(.82,1,u));
    return [p.x-d.y*r*sin(w*tau),p.y+d.x*r*sin(w*tau),p.z+cos(w*tau)*r*1.68];
  }
  patch(host,'Inferior turbinate',mat(0xd87c67,.45),58,36,concha);
  const small=new Fibres();
  for(let j=0;j<14;j++){
    small.add(sample(12,u=>{
      const x=.90+j*.31+.37*sin(4*u+2*j)+1.05*u,y=-11.35+11.65*u;
      const w=(y+12.64)/17.24;
      return [x,y,-1.027+.85*sin(PI*w)+.43*sin((x-.32)/8.26*4*PI)*sin(PI*w)+.04*sin(x*5+y)];
    }).map(p=>v(...p)),.041,.007,26,5);
  }
  for(let j=0;j<9;j++){
    const s=.15+.48*rand(j);
    small.add(sample(15,t=>concha(s+.284*t,.058*sin(j*1.93)+.012*sin(13*t+j))).map(p=>v(...p)),.045,.007,18,5);
  }
  small.mesh(host,mat(0xb3544c)).name='Turbinate vessels';
}

function lake(host:T.Group,left:boolean){
  // The lower meniscus follows the edge of the lid and stays in contact
  // with the globe. Only its medial end spills onto the cheek.
  const water=mat(0x71c3cc,.16,.84);
  const meniscus=patch(host,'Lower tear meniscus',water,70,14,(u,w,k)=>{
    const [x,y,z]=skin(.082+.85*u,0);
    const h=(.115+k*(.17+.68*(1-u)))*sin(PI*u)**.45;
    return [x,y+.056+h*(.59+sin(tau*w)),z+.16+h*(.38+.56*cos(tau*w))];
  },left?[0,1]:undefined);
  if(!left)return;
  const wet=(t:number)=>{
    const [x,y,z]=skin(.268+.041*t+.009*sin(9*t),.72*t);
    return v(x,y,z+.078);
  };
  const fall=patch(host,'Epiphora · wet cheek',mat(0x81c9d3,.16,.7),36,12,(u,w,k)=>{
    const p=wet(u*(.012+.988*k)),r=(.44+.095*cos(13*u))*min(1,u*8+.2);
    return [p.x+r*cos(tau*w),p.y,p.z+.32*r*sin(tau*w)];
  },keys);
  const drop=ball(host,'Overflowing tear',mat(0x68bbc9,.16,.9),[0,0,0],[1,1,1]);
  const glint=ball(host,'Tear highlight',mat(0xe0fbfc,.13),[0,0,0],[1,1,1]);
  const thread=patch(host,'Mucus along medial lid',mat(0xffe5aa,.34),52,16,(u,w,k)=>{
    const [x,y,z]=skin(.085+u*(.001+.26*k),0);
    const d=(.27+.17*cos(4*PI*u)+.055*sin(31*u))*sin(PI*u)**.39;
    return [x,y+.34+.19*sin(7*u)+d*sin(tau*w),z+.65+d*cos(tau*w)];
  },keys);
  const mucus=ball(host,'Mucus at inner canthus',mat(0xffe7b1,.38),[11.94,6.52,6.4],[1,1,1]);
  return (t:number)=>{
    const pool=ease(.3,.7,t),spill=ease(.54,.93,t),sticky=ease(.77,.998,t);
    meniscus.seek(pool);
    fall.seek(spill);fall.o.visible=spill>0;
    const p=wet(spill),r=.86*ease(.54,.69,t);
    drop.visible=glint.visible=r>0;
    p.z-=.081*(1-r/.86);
    drop.position.copy(p);drop.scale.set(.86*r,1.33*r,.7*r);
    glint.position.copy(p).add(v(-.29*r,.35*r,.61*r));glint.scale.set(.15*r,.24*r,.08*r);
    thread.seek(sticky);mucus.visible=thread.o.visible=sticky>0;
    mucus.scale.set(sticky*.82,sticky*.51,sticky*.45);
  };
}

function transit(host:T.Group,left:boolean,pool:ReturnType<typeof patch>){
  const drops=grains(host,17,0xc9f3f2,10);
  drops.name=left?'Fluid retained above membrane':'Flow to inferior meatus';
  drops.material.roughness=.18;
  const curves=[...branches,duct];
  return (t:number)=>{
    const flow=left?t-.5*t*t:t;
    const filling=.39*ease(.006,.25,t)+.61*ease(.25,.534,t);
    pool.seek(filling);
    let j=0;
    for(const [i,c] of curves.entries()){
      const count=[3,3,1,10][i],main=i===3;
      for(let k=0;k<count;k++){
        const u=((k+.36)/count+flow*(main?.94:3.2))%1;
        const q=main?.144+(left?max(0,.807-.88*filling):.978)*u:u;
        const p=c.getPointAt(min(1,q)),d=c.getTangentAt(min(1,q));
        if(q>1){p.x-=4.6*(q-1);p.y-=19*(q-1);d.set(-.23,-1,0).normalize();}
        const a=main?.208:.136;
        const r=a*min(1,20*u,18*(1-u))*(left?1-.99*ease(.08,.49,t):1);
        p.z+=main?(left?.135:.45):.262;
        grain(drops,j++,p,r,r*(main?2.28:1.36),r,d);
      }
    }
    drops.instanceMatrix.needsUpdate=true;
    drops.visible=!left||t<.51;
  };
}

export const mechanism:Mechanism={
  title:['Doğuştan gözyaşı kanalı tıkanıklığı','Congenital nasolacrimal duct obstruction'],
  kind:'function',atlas:true,eye:[0,0,1],center:[0,1.5,0],size:[61,35],
  note:[
    'Bebeğin sağ tarafı açık örnektir. Soldaki zar doğumdan beri vardır. Kesitte ince yollar ve sıvı büyütüldü. Bezlerin biçimi erişkin BodyParts3D atlasından uyarlandı. Aşamalar bir zaman çizelgesi değildir.',
    'The infant’s right side is patent for comparison. The left membrane has persisted since birth. Fine passages and fluid are enlarged. Gland shapes were adapted from adult BodyParts3D. The steps are not a timeline.',
  ],
  sources:[
    ['AAPOS · Nasolacrimal Duct Obstruction','https://www.aapos.org/glossary/nasolacrimal-duct-obstruction'],
    ['Cochrane · Congenital nasolacrimal duct obstruction','https://pmc.ncbi.nlm.nih.gov/articles/PMC5580992/'],
    ['Texas Tech University Health Sciences Center El Paso · Eye anatomy','https://anatomy.ttuhscep.edu/nervous_system/eye_ans.html'],
  ],
  steps:[
    step(0,[-8.5,-2.57,4.03555368],'Sağda açık gözyaşı yolu','Patent right drainage system',
      'Gözyaşı iç köşedeki iki punktumdan kanaliküllere ve keseye geçer. Sağda kemik içindeki kanal, alt konkanın altına açılır.',
      'Tears enter two puncta at the inner corner and pass through the canaliculi into the sac. On the right the duct runs through bone and drains beneath the inferior turbinate.'),
    step(.25,[7.25,-9.55,3.19077779],'Solda doğuştan kapalı çıkış','Persistent membrane on the left',
      'Sol kanalın çıkışındaki ince zar doğumda açılmamıştır. Hasner kapağı düzeyinde duran gözyaşı buruna geçemez.',
      'A thin membrane at the valve of Hasner failed to open at birth. It prevents tears from entering the nose on the left.'),
    step(.5,[7.65,5.51,6.85168482],'Kesede birikim','Tears retained in the sac',
      'Sol kanal ve kesede sıvı birikir. Göz yüzeyinden gelen gözyaşının boşalması yavaşlar.',
      'Fluid collects in the left duct and sac. Tears drain more slowly from the eye.'),
    step(.75,[13.42,.97,6.1018738],'Gözyaşı taşması','Tear overflow',
      'Alt kapak kenarında gözyaşı birikir. Fazla gözyaşı kapak kenarını aşarak yanağa akabilir.',
      'The tear meniscus rises along the lower lid. Excess tears can spill over the lid and down the cheek.'),
    step(1,[12,6.52,6.84629004],'İç köşede olası mukus','Possible mucus at the inner corner',
      'Göz sulanmasına yapışkan mukus eşlik edebilir. Her bebekte görülmez ve tek başına enfeksiyonu göstermez.',
      'Sticky mucus may accompany tearing. It does not occur in every infant and alone does not establish infection.'),
  ],
  build(root,parts){
    const ticks:Tick[]=[];
    // One continuous bridge behind both sacs joins the upper cut edges.
    solid(root,'Nasal bridge',mat(0xd08e6b),[[-12.1,8],[-11.7,13.2],[-8,12.4],[-4,11.71],
      [0,11.56],[4,11.71],[8,12.4],[11.7,13.2],[12.1,8],[9,5.6],[4,4.58],[0,4.1],[-4,4.58],[-9,5.6]],3.6,7.1,.37);
    patch(root,'Skin over nasal bridge',mat(0xdf9f7a,.59),76,32,(u,w)=>{
      const x=22.6*u-11.3,a=x/11.3;
      return [x,4.09+2.7*a*a+w*(7.82-a*a),3.54+(.24+1.54*(1-a*a)**2)*sin(w*PI)**.83];
    });
    ball(root,'Septal base',mat(0xb85f54),[0,-13.14,.1],[5.1,1.01,1.69]);
    ball(root,'Nasal septum',mat(0xd3826c),[0,-3.2,.65],[1.11,11.04,2.1]);
    for(const left of [true,false]){
      const sign=left?1:-1;
      const host=group(root,left?'Left · congenital obstruction':'Right · patent');
      host.scale.x=sign;
      const gland=parts.get(left?'FJ1299':'FJ1350')!;
      const bounds=new T.Box3().setFromBufferAttribute(gland.geometry.attributes.position as T.BufferAttribute);
      gland.scale.set(8.76,7.58,6.42).divide(bounds.getSize(v()));
      gland.position.set(sign*24.12,12.92,1.16).sub(bounds.getCenter(v()).multiply(gland.scale));
      (gland.material as T.MeshStandardMaterial).color.setHex(0xca775f);
      root.add(gland);
      nose(host);eyelids(host,left);
      const pool=channel(host,duct,true,left)!;
      for(const b of branches)channel(host,b,false,left);
      for(const [i,b] of branches.slice(0,2).entries()){
        const p=b.getPoint(0);
        const cap=group(host,i?'Inferior punctum':'Superior punctum');
        cap.position.copy(p);cap.rotation.x=i?-.44:.44;
        ball(cap,'Punctal papilla',mat(0xe58f81),[0,0,0],[.54,.39,.42]);
        ball(cap,'Punctal opening',mat(0x572930),[0,0,.35],[.291,.213,.141]);
      }
      const spill=lake(host,left);
      if(spill)ticks.push(spill);
      ticks.push(transit(host,left,pool));
    }
    return t=>{for(const tick of ticks)tick(t);};
  },
};
