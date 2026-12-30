import * as T from 'three';
import type {Mechanism} from './types.ts';
import {
  type P,type Host,type Tick,patch,stage,mat,tint,play,cells,seq,rise,rand,mix,sin,cos,PI,tau,bell,
} from './shared/g02.ts';

// One segmental bronchus and two daughters, opened from the front. The
// distal cut faces turn toward the observer so their lumina can be compared
// with the outside diameters of the corresponding pulmonary arterial branches.
const fork=-1.54,origin=-4.52,y0=-.13;
const keys=[0,.125,.25,.375,.5,.625,.75,1];
// Instance positions use the same interpolation as the morph surfaces.
function phase(t:number,a:number,b:number){
  const u=Math.floor(8*t)/8;
  return mix(rise(u,a,b),rise(u+.125,a,b),8*(t-u));
}
const injury=(t:number)=>phase(t,.015,.25);
const inflammation=(t:number)=>phase(t,.215,.5);
const remodel=(t:number)=>phase(t,.5,.75);
const pooling=(t:number)=>Math.max(0,4*t-3);
const focus=(u:number)=>rise(u,.015,.317);
const axis=(k:number,u:number)=>y0+k*(.58+1.044*(1-Math.exp(-4.1*u))+.136*u+.04*sin(6*u+k)*u);
const normal=(u:number)=>.58-.263*u;
const lumen=(k:number,u:number,t:number)=>{
  const h=normal(u);
  if(k<0)return h;
  const affected=focus(u),loss=remodel(t);
  return mix(h-.051*affected*inflammation(t),.768-.023*u,affected*loss);
};
const thickness=(k:number,u:number,t:number)=>
  .138+.035*sin(PI*u)+.014*sin(14*u)+.016*u+(k>0?.151*focus(u)*inflammation(t):0);
const artery=(u:number)=>.641-.274*u;
const length=6.04;
const arc=(u:number)=>.822*rise(u,.642,1);
// Centre line integrated once. Section normals stay orthogonal as the
// distal stumps turn, keeping both rings on the same transverse plane.
const bend=seq(513,i=>{
  const u=i/512;
  return {x:fork+u*length,z:0,a:arc(u)};
});
for(let i=1;i<bend.length;i++){
  const a=arc((i-.5)/512);
  bend[i].x=bend[i-1].x+length*cos(a)/512;
  bend[i].z=bend[i-1].z+length*sin(a)/512;
}
function cross(u:number,y:number,z:number,dx=0):P{
  const i=Math.min(511,Math.floor(u*512)),f=u*512-i;
  const a=arc(u),x=mix(bend[i].x,bend[i+1].x,f),d=mix(bend[i].z,bend[i+1].z,f);
  return [x-sin(a)*z+dx,y,d+cos(a)*z];
}
const aperture=(u:number,v:number)=>PI*v+(2*v-1)*PI*.5*rise(u,.721,.876);
const wedge=(v:number)=>.241*rise(v,.35,1);
function daughter(k:number,u:number,v:number,t:number,w=0,offset=0):P{
  const a=aperture(u,v),lip=w*(1-rise(u,0,.24));
  const fold=(.013*sin(10*a+3*u)+.009*sin(17*a+1.3*u))*sin(PI*u);
  const r=lumen(k,u,t)+w*thickness(k,u,t)+fold+offset;
  return cross(u,axis(k,u)+k*(lip*.138+r*cos(a)),-r*sin(a),lip*wedge(v));
}
function parent(k:number,u:number,v:number,w:number):P{
  const radius=1.012-.143*u+(.243-.019*u)*w+.022*cos(22*v+u*3)*sin(PI*u);
  const x=mix(origin,fork,u),a=PI*.5*(v-(1-v)*(1-rise(u,.202,.308)));
  const f=rise(u,.47,1),r=.58+.138*w;
  return [x+f*w*wedge(v),y0+k*mix(radius*cos(a),r*(1+cos(PI*v)),f),
    -mix(radius*sin(a),r*sin(PI*v),f)];
}

// A second, closed Y surface sits behind the bronchial bifurcation. The
// artery is displaced alongside the expanding wall, without changing calibre.
function vascular(k:number,u:number,v:number,t:number,face:number,r=artery(u)):P{
  const reveal=rise(u,0,.352),depth=-2.072*(1-rise(u,.237,.64));
  const edge=axis(k,u)+k*(lumen(k,u,t)+thickness(k,u,t)+artery(u)+.073);
  const center=mix(y0+.358+k*artery(0),edge,reveal);
  return cross(u,center+k*r*cos(PI*v),depth+face*r*sin(PI*v));
}
function arteries(host:Host,ticks:Tick[]){
  const adventitia=mat(0x69688d,.45),tunica=mat(0xb4929c,.49),blood=mat(0x633a52,.29);
  for(const k of [1,-1]){
    for(const sign of [1,-1]){
      patch(host,'Pulmonary arterial trunk',adventitia,34,18,(u,v)=>{
        const f=rise(u,.42,1),r=1.08-.096*u;
        const cy=y0+mix(1.49,.358,rise(u,.08,1));
        return [mix(origin,fork,u),cy+k*mix(r*cos(PI*v*.5),artery(0)*(1+cos(PI*v)),f),
          -2.072+sign*mix(r*sin(PI*v*.5),artery(0)*sin(PI*v),f)];
      });
      ticks.push(patch(host,k>0?'Companion artery':'Reference artery',adventitia,64,18,
        (u,v,t)=>vascular(k,u,v,t,sign),keys).seek);
    }
    for(const [name,m,inner,outer] of [
      ['Pulmonary arterial wall',tunica,.795,1],['Pulmonary arterial blood',blood,0,.795],
    ] as const){
      ticks.push(patch(host,name,m,36,5,(u,v,t)=>{
        const a=u*2;
        return vascular(k,1,a,t,1,artery(1)*mix(inner,outer,v));
      },keys).seek);
    }
  }
  patch(host,'Proximal arterial cut',blood,48,6,(u,v)=>[origin,y0+1.49+1.08*v*cos(tau*u),-2.072+1.08*v*sin(tau*u)]);
}

function airways(host:Host,ticks:Tick[]){
  const surface=mat(0xce8676,.51),wall=mat(0xe9ad92,.55),outside=mat(0xb66f61,.57);
  const lining=mat(0xd88f7b,.39),swollen=mat(0xedad8f,.56),outer=mat(0xc57b67,.54);
  const red=tint(lining,0x9f4341),edema=tint(swollen,0xd16b59),scar=tint(outer,0xae5c59);
  ticks.push(t=>{red(inflammation(t));edema(inflammation(t));scar(remodel(t));});
  for(const k of [1,-1]){
    const rim=k>0?swollen:wall;
    // Carry the normal lining through the carina. The inflammatory colour
    // develops gradually along the affected branch, with a healthy root.
    const transition=(o:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>,m:T.MeshStandardMaterial,reference:T.MeshStandardMaterial)=>{
      if(k<0)return;
      const c=o.geometry.attributes.color,base=c.array.slice();
      const weights=seq(81,i=>1-rise(i/80,0,.19));
      ticks.push(()=>{
        const r=reference.color.r/m.color.r-1,g=reference.color.g/m.color.g-1,b=reference.color.b/m.color.b-1;
        for(let i=0;i<c.count;i++){
          const f=weights[i%81];
          if(f)c.setXYZ(i,base[3*i]*(1+f*r),base[3*i+1]*(1+f*g),base[3*i+2]*(1+f*b));
        }
        c.needsUpdate=true;
      });
    };
    for(const w of [0,1]){
      patch(host,w?'Parent outer wall':'Parent epithelium',w?outside:surface,48,24,(u,v)=>parent(k,u,v,w));
      const name=w?'Bronchial adventitia':k>0?'Affected bronchial lumen':'Reference bronchial lumen';
      const m=k>0?(w?outer:lining):(w?outside:surface);
      const sleeve=patch(host,name,m,80,24,(u,v,t)=>daughter(k,u,v,t,w),keys);
      if(!w){
        const c=sleeve.o.geometry.attributes.color;
        for(let i=0;i<c.count;i++){
          const u=(i%81)/80,v=Math.floor(i/81)/24;
          const shade=(.98-.722*rise(u,.673,.828)+.234*rise(u,.845,1))*
            (.86+.085*cos(11*PI*v+3*u)+.092*rand(i));
          c.setXYZ(i,shade,shade,shade);
        }
      }
      transition(sleeve.o,m,w?outside:surface);
      ticks.push(sleeve.seek);
    }
    patch(host,'Bronchial cut face',wall,24,7,(v,w)=>parent(k,0,v,w));
    patch(host,'Proximal wall section',wall,48,7,(u,w)=>parent(k,u,0,w));
    ticks.push(patch(host,k>0?'Dilated cut face':'Reference cut face',rim,48,7,
      (v,w,t)=>daughter(k,1,v,t,w),keys).seek);
    for(const edge of [0,1]){
      const margin=patch(host,k>0?'Affected wall':'Reference wall',rim,80,7,
        (u,w,t)=>daughter(k,u,edge,t,w),keys);
      transition(margin.o,rim,wall);
      ticks.push(margin.seek);
      // The front margins close over each terminal collar. Both margins
      // share the same vertex ring once the longitudinal cut ends.
      ticks.push(patch(host,'Mucosal border',k>0?lining:surface,50,3,(s,w,t)=>{
        const u=.033+.67*s;
        const p=daughter(k,u,edge,t,.043+.226*w);p[2]+=.012;return p;
      },keys).seek);
    }
    ticks.push(patch(host,'Distal mucosa',k>0?lining:surface,48,4,(v,w,t)=>{
      const p=daughter(k,1,v,t,.022+.239*w);
      p[0]+=.008*cos(arc(1));p[2]+=.008*sin(arc(1));return p;
    },keys).seek);
  }

  // The healthy branch keeps its short ciliary fringe. A few folds of
  // the lining run continuously along each cut surface into the collar.
  const intact=cells(host,'Preserved ciliary border',mat(0xf4c695,.61),114,new T.CylinderGeometry(.006,.011,1,5));
  ticks.push(t=>{
    for(let i=0;i<114;i++){
      const u=.096+.592*(i+.16*rand(i))/114,p=daughter(-1,u,0,t);
      const dx=-.032+.051*sin(7*t*tau-.29*i),h=.078+.028*rand(i+36);
      intact.place(i,[p[0]+dx*.5,p[1]+.42*h,-.013-.019*rand(i)],[1,Math.hypot(h,dx),1],[dx,h,0]);
    }
  });
  for(const k of [-1,1]){
    const folds=mat(k===1?0xc97367:0xd8907c,.59);
    if(k>0){
      const pink=tint(folds,0x974038);
      ticks.push(t=>pink(inflammation(t)));
    }
    for(let i=0;i<3;i++){
      ticks.push(patch(host,'Longitudinal mucosal fold',folds,44,5,(a,b,t)=>{
        const u=.048+.656*a;
        const v=.175+.178*i+.016*sin(9*a+i)+.025*(b-.5);
        const offset=.004-.022*sin(b*PI)*sin(a*PI);
        return daughter(k,u,v,t,0,offset);
      },keys).seek);
    }
  }
  const plates=cells(host,'Discontinuous cartilage plates',mat(0xf0cc9b,.49),40);
  const glands=cells(host,'Submucosal glands',mat(0xeeb188,.54),48,new T.SphereGeometry(1,8,5));
  const cuts=cells(host,'Bronchial microvessels',mat(0x9a3949,.48),48,new T.SphereGeometry(1,8,5));
  const cartilage=tint(plates.o.material,0xdeb88c);
  ticks.push(t=>{
    cartilage(.34*inflammation(t));
    for(let j=0;j<12;j++){
      const k=j<6?1:-1;
      const u=.310+.119*(j%6)+.023*rand(j+72);
      const p=parent(k,u,0,.647);p[2]+=.015;
      plates.place(j,p,[.122+.035*rand(j+3),.058+.019*rand(j+12),.034],k*.21*sin(7*u+3));
    }
    for(let j=0;j<28;j++){
      const k=j<14?1:-1,v=Math.floor(j/7)%2;
      const u=.099+.088*(j%7)+.025*rand(j+22);
      const p=daughter(k,u,v,t,.708);p[2]+=.018;
      const strength=k>0?1-.54*focus(u)*remodel(t):1;
      const slope=k*Math.atan(.73*Math.exp(-4.1*u));
      plates.place(j+12,p,[(.124+.052*rand(j+18))*strength,.047*strength,.03],slope+.14*sin(j*6.1));
    }
    for(let j=0;j<48;j++){
      const k=j<24?1:-1,v=Math.floor(j/12)%2;
      const u=.087+.051*(j%12)+.019*rand(j+123);
      const response=k===1?focus(u)*inflammation(t):0;
      const p=daughter(k,u,v,t,.392),q=daughter(k,u+.021,v,t,.528);
      p[2]+=.021;q[2]+=.029;
      const r=(.026+.009*rand(j+33))*(1+.736*response);
      glands.place(j,p,[1.79*r,.83*r,.029],.36*k);
      cuts.place(j,q,[r*1.17,r*.78,.025],-.38*k);
    }
  });
}

function clearance(host:Host,ticks:Tick[]){
  const n=41;
  const cilia=cells(host,'Ciliary tufts',mat(0xfcd7a5,.48),4*n,new T.CylinderGeometry(.008,.012,1,5));
  const cellsOnEdge=cells(host,'Ciliated epithelial cells',mat(0xf6ba8f,.52),n,new T.SphereGeometry(1,8,5));
  const mucus=cells(host,'Transported mucus',mat(0xf6d279,.27),17);
  const inflammationCells=cells(host,'Inflammatory infiltrate',mat(0xe8ada4),88,new T.SphereGeometry(1,7,5));
  const tufts=seq(n,i=>.088+.598*(i+.25*rand(i+7))/n);
  ticks.push(t=>{
    const failure=injury(t);
    for(let i=0;i<n;i++){
      const u=tufts[i],p=daughter(1,u,1,t,.061);
      const weak=failure*rise(u,.247,.45)*(.76+.23*rand(i));
      const slope=Math.atan(.714*Math.exp(-4.1*u));
      cellsOnEdge.place(i,[p[0],p[1]-.003,.026],[.041,.039-.014*weak,.033],slope);
      for(let j=0;j<4;j++){
        const beat=sin(tau*(8.5*t-.047*i)+.12*j);
        const d=(.154+.037*rand(i+4))*(1-.876*weak);
        const dx=d*(-.28+.49*beat*(1-weak)-.45*slope);
        cilia.place(4*i+j,[p[0]+.016*(j-1.5)+dx*.5,p[1]+d*.5+.022,.012-.027*j],
          [1,Math.hypot(d,dx),1],[dx,d,0]);
      }
    }
    // Transport slows toward stasis as the effective ciliary stroke falls.
    const drift=.232*(1-(1-Math.min(1,t/.29))**2)+.024*t;
    for(let j=0;j<17;j++){
      const u=.092+(.048+.032*j+.58-drift)%.58;
      const p=daughter(1,u,1,t);
      const a=rise(u,.092,.151)*(1-rise(u,.626,.673));
      const h=.018+.029*failure*rise(u,.14,.36);
      const d=a*(1-.97*pooling(t))*(1-.63*failure*rise(u,.137,.284));
      p[1]+=.156-.104*failure*rise(u,.247,.45)+h*.34;p[2]=-.096;
      mucus.place(j,p,[(.052+.043*rand(j))*d,h*d,.073*d],.14);
    }
    for(let i=0;i<88;i++){
      const u=.168+.51*rand(224+i);
      const p=daughter(1,u,i%2,t,.38+.499*rand(i+4));p[2]+=.033;
      const r=(.016+.016*rand(472+i))*inflammation(t);
      inflammationCells.place(i,p,[r,1.03*r,r]);
    }
  });
}

function secretions(host:Host,ticks:Tick[]){
  // The pool is bounded by the inferior mucosal arc of the opened branch.
  // Its depth is measured from the remodelling surface, not a fixed axis.
  const height=(u:number,v:number,t:number)=>{
    const q=.106*injury(t)+.052*inflammation(t)+.485*pooling(t);
    const h=.16+.67*bell(u-.499,.183)+.19*bell(u-.296,.063)+.055*sin(49*u+9*v)+.047*cos(24*v-23*u);
    return q*h*rise(u,.132,.244)*(1-rise(u,.60,.701))*rise(v,.626+.04*cos(32*u),.932);
  };
  const wet=mat(0xe4b052,.26),cut=mat(0xf2c86a,.38);
  const pool=patch(host,'Retained bronchial mucus',wet,52,18,(s,v,t)=>{
    const u=.12+.59*s,a=.58+.42*v;
    return daughter(1,u,a,t,0,.004*(1-v)-height(u,a,t));
  },keys);
  const margin=patch(host,'Mucus in section',cut,52,7,(s,v,t)=>{
    const u=.12+.59*s,h=height(u,1,t);
    const p=daughter(1,u,1,t,0,-h*v);
    p[2]+=.043*h*sin(PI*v);
    return p;
  },keys);
  const flecks=cells(host,'Mucus aggregates',mat(0xf0ca74,.3),34,new T.SphereGeometry(1,9,6));
  ticks.push(t=>{
    for(const piece of [pool,margin]){piece.seek(t);piece.o.visible=t>0;}
    for(let i=0;i<34;i++){
      const u=.235+.411*rand(i+457),v=.751+.237*rand(i+64),h=height(u,v,t);
      const r=Math.min(h*.37,.031+.048*rand(i));
      flecks.place(i,daughter(1,u,v,t,0,-h+r*.42),[1.38*r,r,r],i);
    }
  });
  for(const side of [0,1]){
    for(let j=0;j<3;j++){
      ticks.push(patch(host,'Bronchial circulation',mat(j===2?0x91394d:0xab4042,.46),47,6,(u,v,t)=>{
        const k=j===0?u:(j===1?.147:.546)+.30*u;
        const s=.133+.552*k;
        const f=.506+.073*cos(12*k+side)+.058*sin(36*k)+(j===0?0:j===1?.18:-.151)*sin(PI*u);
        const r=(j===0?.012:.009)*(1+.795*inflammation(t));
        const p=daughter(1,s,side,t,f);
        p[1]+=r*cos(v*tau);p[2]+=.042+r*sin(v*tau);return p;
      },keys).seek);
    }
  }
}

export const mechanism:Mechanism={
  title:['Silindirik bronşektazi','Cylindrical bronchiectasis'],kind:'change',
  note:[
    'Sağ alt lobdan büyütülmüş bir örnek. Üstte etkilenen bronş, altta karşılaştırma dalı görülür. Mor damarlar pulmoner arter dallarıdır. Siller büyütüldü, kronik süreç hızlandırıldı.',
    'Enlarged example from the right lower lobe. The affected bronchus is above the comparison branch. Purple vessels are pulmonary arterial branches. Cilia are enlarged and the chronic process is compressed in time.',
  ],
  sources:[
    ['NHLBI','https://www.nhlbi.nih.gov/health/bronchiectasis'],
    ['MSD Manual Professional','https://www.msdmanuals.com/professional/pulmonary-disorders/bronchiectasis-and-atelectasis/bronchiectasis'],
    ['Breathe · European Respiratory Society','https://pmc.ncbi.nlm.nih.gov/articles/PMC6717619/'],
    ['British Thoracic Society','https://pmc.ncbi.nlm.nih.gov/articles/PMC6326298/'],
  ],
  steps:[
    stage(0,[2.239732,1.986888,0],'Normal çap azalması','Normal tapering',
      'Bronş ve yanındaki pulmoner arter dallandıkça incelir. Siller mukusu soldaki daha büyük bronşa doğru taşır.',
      'The bronchus and its companion pulmonary artery taper as they branch. Cilia move mucus towards the larger bronchus on the left.'),
    stage(.25,[.64788,.924028,.012],'Sillerin etkisi azalır','Impaired ciliary clearance',
      'Bu örnekte üst dalın silli epiteli hasar görür. Mukus daha yavaş taşınır ve bir kısmı bronşta kalır.',
      'In this example, damage to the ciliated lining of the upper branch slows mucus transport. Some mucus remains in the bronchus.'),
    stage(.5,[1.400802,2.077407,.057949],'Bronş duvarı hasarı','Bronchial wall injury',
      'Tekrarlayan enfeksiyon ve iltihap duvarı kalınlaştırabilir. Süren iltihap bronşa destek veren elastik dokuyu ve kas liflerini zedeler.',
      'Repeated infection and inflammation can thicken the bronchial wall. Persistent inflammation damages the elastic tissue and muscle fibres that support it.'),
    stage(.75,[3.992306,2.453523,1.058516],'Kalıcı silindirik genişleme','Permanent cylindrical dilation',
      'Üst dal artık uca doğru incelmez. Uç kesitinde genişlemiş bronşun iç çapı, eşlik eden pulmoner arterin dış çapından büyüktür.',
      'The upper branch no longer tapers. At the cut end, its internal diameter is larger than the outer diameter of the accompanying pulmonary artery.'),
    stage(1,[1.254462,1.137686,.004337],'Geniş bronşta mukus birikimi','Mucus retention in the dilated bronchus',
      'Genişleyen bronş salgıları yeterince temizleyemez. Biriken mukus yeni enfeksiyon ve iltihabı kolaylaştırarak döngüyü sürdürebilir.',
      'The dilated bronchus cannot clear secretions effectively. Retained mucus can favour further infection and inflammation, sustaining the cycle.'),
  ],
  center:[-.14,.045,-.66],eye:[.268,.112,1],size:[10.16,7.01],
  build(root){
    const ticks:Tick[]=[];
    arteries(root,ticks);
    airways(root,ticks);
    clearance(root,ticks);
    secretions(root,ticks);
    const pose=play(...ticks);
    return t=>{
      const a=Math.min(3,Math.floor(4*t))*.25,b=a+.25;
      pose(mix(a,b,rise(t,a,b)));
    };
  },
};
