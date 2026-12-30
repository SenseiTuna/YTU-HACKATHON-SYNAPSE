import * as T from 'three';
import type {Mechanism} from './types.ts';
import {
  type P,type Tick,type Host,stage,mat,patch,cells,play,mix,tau,PI,sin,cos,sqrt,rise,rand,seq,
  bell,group,tint,bundle,abs,
} from './shared/g02.ts';

// Proximal mouth at left, one selected path to an acinus at right. The same
// moving radial boundaries drive the exposed edges, lining, gel and air.
const inlet=-4.62, neck=.94, level=-.265;
const X=(u:number)=>mix(inlet,neck,u);
const axis=(x:number)=>mix(.32,level,rise(x,-4.42,neck));
const distal=(x:number)=>rise(x,-.44,neck);
const injury=(x:number)=>bell(x+1.49,1.39)*(1-distal(x));
const cut=(x:number)=>-PI*.5*(1-rise(x,-4.31,-3.58));
const angle=(x:number,v:number)=>mix(cut(x),PI-cut(x),v);
const damage=(t:number)=>rise(t,.01,.28);
// Sample dynamic details on the same interpolation intervals as the wall.
const keyedRise=(t:number,a:number,b:number)=>{
  const k=Math.floor(8*t)/8;
  return mix(rise(k,a,b),rise(k+.125,a,b),8*(t-k));
};
const swelling=(t:number)=>keyedRise(t,.14,.5);
const secretion=(t:number)=>keyedRise(t,.5,.75);
const inhale=(t:number)=>keyedRise(t,.5,.75);
const expire=(t:number)=>keyedRise(t,.75,1);
const expansion=(t:number)=>1+.225*inhale(t)-.058*expire(t);
const keys=[0,.125,.25,.375,.5,.625,.75,.875,1];
function radial(x:number,a:number,r:number):P{
  return [x,axis(x)+r*cos(a),-r*sin(a)];
}
function resting(x:number,a:number){
  const fold=.023*sin(11*a+1.6*x)+.018*sin(4.9*x+2*a)+.012*cos(7*a+6*x);
  return mix(1.24-.052*(x-inlet)+fold,.58,distal(x));
}
function lining(x:number,a:number,t:number){
  // Loss of radial support on expiration affects both sides of the wall.
  const strain=.044*inhale(t)-.204*expire(t);
  return resting(x,a)*mix(1,expansion(t),distal(x))+injury(x)*(strain-swelling(t)*(.342+.041*sin(x*3+a)+.023*cos(6*a-x)));
}
function outside(x:number,a:number,t:number){
  return (resting(x,a)+mix(.441+.03*sin(5*x-3*a),.115,distal(x)))*mix(1,expansion(t),distal(x))
    +injury(x)*(.109*swelling(t)+.044*inhale(t)-.204*expire(t));
}
function gel(x:number,a:number,t:number){
  const side=.331-.12*cos(a)+.046*sin(6.7*x+2*a)+.029*cos(9*a+4*x);
  const plaque=bell(x+1.4+.17*sin(3*a),.84)*side+.086*bell(x+2.57,.38);
  // The adherent crescents do not form a sheet over the back wall.
  const edge=.563+.099*sin(4*x+2*cos(a))+.072*cos(7*x)+.051*sin(15*x);
  const fraction=rise(abs(cos(a)),edge,edge+.208);
  return secretion(t)*plaque*fraction*rise(x,-3.87,-3.24)*(1-rise(x,-.67,.34));
}
const free=(x:number,a:number,t:number)=>lining(x,a,t)-gel(x,a,t);
function wall(host:Host,ticks:Tick[]){
  const outer=mat(0xb66c60,.58),surface=mat(0xc87c72,.46);
  const tissue=mat(0xf1b396,.59),muscle=mat(0xab5758),basal=mat(0xefa172,.53);
  const flush=tint(tissue,0xdb837a),inflame=tint(surface,0xac474b);
  ticks.push(t=>{flush(swelling(t));inflame(damage(t));});
  for(const [name,m,radius] of [
    ['Peribronchiolar connective tissue',outer,outside],['Bronchiolar lining',surface,lining],
  ] as const){
    ticks.push(patch(host,name,m,84,32,(u,v,t)=>{
      const x=X(u),a=angle(x,v);
      return radial(x,a,radius(x,a,t));
    },keys).seek);
  }
  ticks.push(patch(host,'Proximal cut face',tissue,64,8,(u,v,t)=>{
    const a=angle(inlet,u);
    return radial(inlet,a,mix(lining(inlet,a,t),outside(inlet,a,t),v));
  },keys).seek);
  const cap=mat(0x9b3846,.45),venule=mat(0x893e53,.5);
  for(const edge of [0,1]){
    const profile=(u:number,v:number,t:number,depth=0):P=>{
      const x=X(u),a=angle(x,edge);
      const p=radial(x,a,mix(lining(x,a,t),outside(x,a,t),v));
      p[2]+=depth*rise(x,-4.3,-3.57);return p;
    };
    ticks.push(patch(host,'Edematous wall',tissue,84,8,profile,keys).seek);
    ticks.push(patch(host,'Smooth muscle band',muscle,84,4,(u,v,t)=>{
      const d=(1-distal(X(u)))*(.85-.23*injury(X(u))*swelling(t));
      return profile(u,1-(.098+.201*v+.018*sin(47*u))*d,t,.019*d);
    },keys).seek);
    ticks.push(patch(host,'Epithelial cut edge',basal,84,4,(u,v,t)=>{
      const x=X(u),w=(1-distal(x))*(1-.63*injury(x)*swelling(t));
      return profile(u,.315*v*w,t,.021*w);
    },keys).seek);
    // The vascular loops run in the wall, never across the lumen.
    for(let i=0;i<3;i++){
      ticks.push(patch(host,'Subepithelial microvessel',i===2?venule:cap,55,6,(u,v,t)=>{
        const k=i===0?u:i===1?.16+.32*u:.48+.44*u;
        const q=.199+.72*k;
        const h=.485+.066*sin(19*k+edge)+.042*sin(36*k+edge);
        const wave=i===0?0:(i===1?.134:-.152)*sin(PI*u);
        const r=(i===0?.022:.012)*(1+.48*swelling(t)*injury(X(q)));
        const p=profile(q,h+wave,t,.003);
        p[1]+=r*sin(tau*v);p[2]+=r*cos(tau*v);
        return p;
      },keys).seek);
    }
  }
}

function epithelium(host:Host,ticks:Tick[]){
  const n=36;
  const ep=cells(host,'Simple epithelium',mat(0xf3c69e,.48),2*n);
  const nuclei=cells(host,'Epithelial nuclei',mat(0x914e55),2*n,new T.SphereGeometry(1,8,5));
  const tufts=cells(host,'Motile cilia',mat(0xffddb0,.47),8*n,new T.CylinderGeometry(.009,.014,1,5));
  const debris=cells(host,'Shed epithelial fragments',mat(0xe3a37f,.43),2*n,new T.DodecahedronGeometry(1));
  const flecks=cells(host,'Nuclear fragments in mucus',mat(0x8b494e,.46),2*n,new T.SphereGeometry(1,7,5));
  const color=new T.Color(),normal=new T.Color(0xfff7ed),damaged=new T.Color(0xb05356);
  const row=seq(2*n,i=>{
    const index=i%n,side=i<n?1:-1,a=i<n?0:PI;
    const x=-3.51+(index+.18*rand(i+7))*4.08/(n-1);
    const ciliated=rand(i+18)>.14+.45*distal(x);
    const loss=rise(injury(x)*(.72+.66*rand(i+125)),.32,.8);
    return {a,x,side,ciliated,loss};
  });
  ticks.push(t=>{
    const hurt=damage(t);
    for(let i=0;i<row.length;i++){
      const {a,x,side,ciliated,loss}=row[i],k=loss*hurt;
      const r=lining(x,a,t),z=.023+.009*cos(6*i),c=1-k*.75;
      const height=(ciliated?.091:.117)*(1-.48*distal(x));
      const y=axis(x)+side*(r+.061+height*k*.29);
      ep.place(i,[x,y,z],[.065,c*height,.068],.1*cos(i));
      color.lerpColors(normal,damaged,k);ep.o.setColorAt(i,color);
      nuclei.place(i,[x,y+side*.009,z+.052],[.036,c*.043,c*.034]);
      for(let j=0;j<4;j++){
        const move=tau*(9*t-.048*i)+.2*j;
        const dx=-.052+.069*sin(move)*(1-k)+.012*cos(2*i+j);
        const len=(ciliated?.155:0)*(1-.94*k)*(1-.6*distal(x));
        const tilt=dx*len/.155;
        const start=y-side*height*c*.77;
        tufts.place(4*i+j,[x+.024*(j-1.5)+tilt*.5,start-side*.49*len,z-.025*j],
          [1,Math.hypot(len,tilt),1],[tilt,-side*len,0]);
      }
      // Cells lift into the attached secretion at sites of denudation.
      const d=k*rise(t,.17+.08*rand(i),.38+.18*rand(i+6));
      const dx=.032*sin(7*i)*d;
      const dep=gel(x+dx,a,t);
      const h=(.052+.022*rand(i+14))*d;
      const q=axis(x+dx)+side*(lining(x+dx,a,t)-.014-d*dep*(.44+.45*rand(i+55)));
      debris.place(i,[x+dx,q,.006],[h*1.18,h*.89,h],d*2.14+i);
      flecks.place(i,[x+dx+.012,q+.009,h*.78+.008],[h*.57,h*.42,h*.43],i+d);
    }
    ep.o.instanceColor!.needsUpdate=true;
  });
  const aggregates=cells(host,'Debris on the mucus surface',mat(0xe9a572,.46),42,new T.DodecahedronGeometry(1));
  const flecksInGel=cells(host,'Exfoliated cell remnants',mat(0xa65d4d),42,new T.SphereGeometry(1,7,5));
  ticks.push(t=>{
    for(let j=0;j<42;j++){
      const x=-2.94+2.54*rand(j+15),u=.149+.598*rand(j+25);
      const a=j%2?u:PI-u;
      const h=gel(x,a,t);
      const r=Math.min(.032+.036*rand(j+17),h*.34);
      const p=radial(x,a,free(x,a,t)+r*.27);
      aggregates.place(j,p,[1.38*r,.89*r,r],j);
      const q=radial(x,a,free(x,a,t)-r*.49);
      flecksInGel.place(j,q,[.68*r,.48*r,.45*r],j);
    }
  });
  const honey=mat(0xe2ab4e,.34),lip=mat(0xf2d287,.37);
  const film=patch(host,'Adherent mucus',honey,84,32,(u,v,t)=>{
    const x=X(u),a=angle(x,v);
    return radial(x,a,free(x,a,t)+.003);
  },keys);
  const edges=[0,PI].map(a=>patch(host,'Mucoid obstruction',lip,84,7,(u,v,t)=>{
    const x=X(u),h=gel(x,a,t);
    const p=radial(x,a,lining(x,a,t)-v*h);
    p[2]=.025*h*sin(PI*v);
    return p;
  },keys));
  ticks.push(t=>{
    for(const s of [film,...edges]){
      s.o.visible=t>.5;s.seek(t);
    }
  });
}

// A single continuous, open duct. The radial pockets are recesses of the
// duct wall, separated by thin septa. Their mouths share its air space.
const length=2.83;
function recess(u:number,v:number,out:number):P{
  const a=PI*v;
  const s=3*u+.11*sin(5*a+2.3*u)*sin(PI*u)+.1*sin(tau*u);
  const ridge=sin(PI*s),lobe=cos(2*a+.38*sin(s*2.8)*sin(a));
  const k=ridge*ridge*lobe*lobe;
  const pocket=(sqrt(.025+1.036*k/(.285+.751*k))-.158114)/.85431;
  const h=pocket*(.59+.39*rise(u,0,.68)+.114*cos(7*a+11*u)+.058*sin(14*a-5*u));
  const r=.58+h+out;
  return [length*u,r*cos(a),-r*sin(a)];
}
function endSac(u:number,v:number,out:number):P{
  const a=PI*v,b=u*PI*.5;
  const r=(.58+out+.286*sin(2*b)+.05*cos(5*a)*sin(2*b))*cos(b);
  return [length+(.845+out)*sin(b),r*cos(a),-r*sin(a)];
}
function acinus(host:Host,ticks:Tick[]){
  const sac=group(host,'Distal respiratory unit');
  sac.position.set(neck,level,0);
  const inside=mat(0xc47872,.59),shell=mat(0xda8b79),rim=mat(0xf5bb91,.5);
  const cap=mat(0xa34150,.44),loops:[P[],number][]=[];
  for(const [fn,n] of [[recess,78],[endSac,23]] as const){
    patch(sac,'Open alveolar recesses',inside,n,48,(u,v)=>fn(u,v,0));
    patch(sac,'Outer alveolar wall',shell,n,48,(u,v)=>fn(u,v,.115));
    for(const side of [0,1]){
      patch(sac,'Cut alveolar septum',rim,n,4,(u,v)=>fn(u,side,v*.115));
      const line=seq(n+1,i=>fn(i/n,side,.057));
      loops.push([line,.026]);
    }
    // Branching capillaries just under the exchange surface.
    for(const edge of [.235,.745]){
      const line=seq(n+1,i=>fn(i/n,edge+.027*sin(19*i/n+edge*5),-.009));
      loops.push([line,.018]);
    }
  }
  for(let j=0;j<3;j++){
    for(const side of [0,1]){
      const x=(j+.48)/3;
      for(const sign of [-1,1]){
        const line=seq(32,i=>{
          const v=i/31;
          return recess(x+sign*.089*sin(v*PI)+.018*sin(12*v),
            mix(side,side===0?.235:.745,v),.053*(1-rise(v,0,.17))-.009);
        });
        loops.push([line,.015]);
      }
    }
  }
  bundle(sac,'Septal capillary arcades',cap,loops);
  // The last bronchiolar ring follows the same expansion factor as this
  // section. The pockets retain some distension at end expiration.
  const air=cells(sac,'Retained distal air',mat(0x99dedc,.34),36,new T.SphereGeometry(1,9,6));
  const sites=seq(36,i=>{
    const row=Math.floor(i/12),column=Math.floor(i/4)%3;
    const u=(column+.2+.18*(i%4)+.062*rand(i+1))/3;
    const v=[.023,.39,.826][row]+.133*rand(i+72);
    const [x,y,z]=recess(u,v,0);
    const k=.059+.025*rand(i+13),r=Math.hypot(y,z);
    // Leave room for both the marker radius and axial drift beside the
    // narrow septal folds. This bound is evaluated only at construction.
    let clearance=r;
    for(let ix=-4;ix<=4;ix++)for(let ia=-3;ia<=3;ia++){
      const [,py,pz]=recess(u+.013*ix,Math.abs(v+.018*ia),0);
      clearance=Math.min(clearance,Math.hypot(py,pz));
    }
    const d=Math.min(.53+.303*rand(i+103),(clearance-k-.057)/r);
    return {x,y,z,k,d};
  });
  ticks.push(t=>{
    const breath=inhale(t),release=expire(t);
    const scale=expansion(t);
    sac.scale.set(1+.114*breath-.034*release,scale,scale);
    for(let i=0;i<sites.length;i++){
      const {x,y,z,k,d}=sites[i];
      const admission=rise(t,.55+.09*rand(i+4),.75+.02*rand(i));
      const stay=i%5!==0;
      const scatter=d*(.76+.24*admission-(stay?.059:.45)*release);
      const r=k*((i%4===0?.71:0)+admission*(i%4===0?.29:1))*(stay?1:1-release);
      air.place(i,[x+.039*sin(17*t+4*i),y*scatter,z*scatter],[r,r,r]);
    }
  });
}

function ventilation(host:Host,ticks:Tick[]){
  // Blunt head and tapered tail distinguish the two flow directions.
  const drop=new T.SphereGeometry(1,10,6),pos=drop.attributes.position;
  for(let j=0;j<pos.count;j++){
    const f=.61+.42*pos.getX(j);
    pos.setY(j,pos.getY(j)*f);pos.setZ(j,pos.getZ(j)*f);
  }
  drop.computeVertexNormals();
  const traces=cells(host,'Air through residual lumen',mat(0x8bdadb,.34),27,drop);
  ticks.push(t=>{
    const adverse=swelling(t),wet=secretion(t),out=expire(t);
    const forward=1-rise(t,.75,.777);
    const stride=3.82*Math.min(t,.76)-.449*adverse-.294*wet-.095*inhale(t)-.596*out;
    for(let i=0;i<27;i++){
      const lane=i%3-1;
      const f=(i/27+stride+.029*lane+.026*rand(i+23)+1)%1;
      const x=mix(-4.19,2.42,f);
      const top=free(x,0,t),bottom=free(x,PI,t);
      const center=axis(x)+(top-bottom)*.5;
      const span=.5*(top+bottom);
      const w=rise(f,0,.066)*(1-rise(f,.88,1));
      const fade=lane===0?1:(1-.37*adverse-.38*wet)*(1-out);
      const r=Math.min(.092,span*.188)*w*fade;
      const y=center+span*(.46*lane+.047*sin(4*x+i));
      const z=-span*(.112+.061*cos(i+4*x));
      const length=r*(1.52+.6*forward)*(1-.93*bell(t-.76,.004));
      const slope=(axis(x+.025)-axis(x-.025))/.05;
      traces.place(i,[x,y,z],[length,r,r],Math.atan(slope)+(t>.76?PI:0));
    }
  });
}

export const mechanism:Mechanism={
  title:['Akut bronşiyolitte hava hapsi','Air trapping in acute bronchiolitis'],kind:'change',
  note:[
    'Bebekte kısmi tıkanma örneği. Büyütülmüş kesitte ara dallar kısaltıldı. Turkuaz izler havayı, sarı tabaka mukusu gösterir. Son iki aşama bir soluktan kesitlerdir.',
    'An example of partial obstruction in an infant. Intermediate branches are shortened in this enlarged section. Teal traces show air and yellow shows mucus. The last two stages depict one breath.',
  ],
  sources:[
    ['MSD Manual Professional','https://www.msdmanuals.com/professional/pediatrics/respiratory-disorders-in-young-children/bronchiolitis'],
    ['Bronchiolitis · NCBI','https://pmc.ncbi.nlm.nih.gov/articles/PMC7173594/'],
    ['University of Leeds · Histology Guide','https://histology.leeds.ac.uk/home/respiratory/conducting/'],
    ['University of Utah · WebPath','https://webpath.med.utah.edu/HISTHTML/NORMAL/NORMAL11.html'],
  ],
  steps:[
    stage(0,[-2.59136,-1.03377,.10853],'Açık bronşiyol','Open bronchiole',
      'Kıkırdaksız küçük hava yolundan sağdaki alveollere hava geçer. Epiteldeki siller salgıları büyük hava yollarına doğru taşır.',
      'Air passes through the small, cartilage-free airway to the alveoli on the right. Epithelial cilia sweep secretions towards larger airways.'),
    stage(.25,[-1.60837,-1.08089,.04862],'Silli epitel hasarı','Ciliated epithelial injury',
      'Bu örnekte solunum sinsityal virüsü (RSV) silli hücrelere zarar verir. Bazı hücreler yüzeyden ayrılır ve salgıların temizlenmesi zorlaşır.',
      'In this example, respiratory syncytial virus (RSV) damages ciliated cells. Some cells detach, impairing clearance of secretions.'),
    stage(.5,[-1.37745,.9776,0],'Duvar ödemi','Wall edema',
      'İltihapla birlikte epitelin altındaki doku şişer. Bebeğin zaten dar olan bronşiyolünde hava için daha az yer kalır.',
      'Inflammation causes the tissue beneath the epithelium to swell. Less space remains for air in the infant’s already narrow bronchiole.'),
    stage(.75,[-1.351318,-.478782,.062394],'Mukus ve hücre döküntüleri','Mucus and cell debris',
      'Mukus ve dökülen hücreler geçidi kısmen tıkar. Soluk alırken dar açıklıktan hâlâ bir miktar hava geçer ve ilerideki alveoller genişler.',
      'Mucus and shed cells partially block the passage. During inspiration, some air still passes through the gap and the downstream alveoli expand.'),
    stage(1,[2.534321,.927058,-.278333],'Soluk verirken hava hapsi','Air trapping on expiration',
      'Soluk verirken bronşiyol daha da daralır. Hava yeterince hızlı çıkamaz ve sağdaki alveollerde normalden fazla hava kalır.',
      'The bronchiole narrows further during expiration. Air cannot escape fast enough, leaving excess air in the alveoli on the right.'),
  ],
  eye:[-.255,.14,1],center:[.08,-.055,-.305],size:[9.972,5.63],
  build(root){
    const ticks:Tick[]=[];
    wall(root,ticks);
    epithelium(root,ticks);
    acinus(root,ticks);
    ventilation(root,ticks);
    return play(...ticks);
  },
};
