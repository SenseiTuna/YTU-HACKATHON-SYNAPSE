import type {Mechanism} from './types.ts';
import {type P,type Tick,stage,mat,patch,cells,play,mix,tau,sin,cos,rise,bell,tint,rand} from './shared/g02.ts';

// Proximal cut at z=0. Distal air moves in the positive Z direction on expiration.
const contraction=(p:number)=>rise(p,.02,.29);
const edema=(p:number)=>rise(p,.23,.54);
const plug=(p:number)=>rise(p,.49,.83);
const fold=(a:number)=>.5+.5*cos(11*a+.68*sin(3*a));
function radius(i:number,a:number,z:number,p:number){
  const m=contraction(p),e=edema(p),s=plug(p),waist=.69+.31*bell(z+.42,1.42);
  const base=2.74+.073*cos(3*a+.16*z)+.045*sin(7*a-.31*z);
  const lumen=base-1.01-waist*(.426*m+.249*e+.062*rise(p,.768,1))-(.041+.229*m+.111*e)*fold(a+z*.044);
  const film=(.033+s*(.404*bell(a-4.89,.69)+.228*bell(a-2.19,.47))*bell(z+.41,1.39));
  return [base,base-.274,base-.397-.23*m*waist,base-.598-.494*m*waist,lumen+.104,lumen,Math.max(.185,lumen-film)][i];
}
function polar(a:number,r:number,z:number):P{return [cos(a)*r,sin(a)*r,z];}
export const mechanism:Mechanism={
  title:['Astım atağında bronş daralması','Bronchial narrowing during an asthma attack'],kind:'change',
  note:['Sol alt lobdan bir bronşun büyütülmüş örnek kesiti. Kasılma ve ödem örtüşebilir. Açık renkli tanecikler hava akışını temsil eder.',
    'Enlarged section of a left lower lobe bronchus. Contraction and swelling can overlap. Pale particles trace airflow.'],
  sources:[['NHLBI','https://www.nhlbi.nih.gov/health/asthma/causes']],
  steps:[
    stage(0,[.07722,.34786,-.15043],'Açık bronş','Open bronchus','Soluk verirken hava bronşun açık lümeninden daha büyük hava yollarına geçer.','During expiration, air flows through the open lumen towards larger airways.'),
    stage(.25,[-1.87,.18,.03],'Düz kas kasılır','Smooth muscle contracts','Tetikleyiciye yanıt olarak bronşu çevreleyen düz kas kısalır. İç yüzey kıvrılır.','In response to a trigger, smooth muscle tightens around the bronchus and the lining folds inward.'),
    stage(.5,[.6,1.24,.04],'Mukoza şişer','Mucosal swelling','İltihaplı mukoza kalınlaşır. Kıvrımlar arasındaki hava geçidi küçülür.','Inflammation thickens the lining and narrows the passage between folds.'),
    stage(.75,[.15,-.64,.12],'Mukus birikir','Mucus accumulates','Koyu salgı kıvrımları örter ve açık lümenin bir bölümünü doldurur.','Thick mucus coats the folds and fills part of the remaining lumen.'),
    stage(1,[-.01566,.02994,.18093],'Soluk verme uzar','Slower expiration','Dar kesimde akıma karşı direnç artar. Uç hava yollarındaki hava daha yavaş boşalabilir.','Resistance rises through the narrowed segment. Air can take longer to leave distal airways.'),
  ],
  eye:[.144,.119,1],center:[0,0,-1.24],size:[6.68,6.53],
  build(root){
    const coats=[mat(0xbc796b),mat(0xd99880),mat(0x9c3942),mat(0xd97f73),mat(0xf6baa0,.38),mat(0xedd193,.24)];
    const ticks:Tick[]=[],keys=[0,.25,.5,.75,1];
    for(let i=0;i<6;i++){
      ticks.push(patch(root,['Adventitia','Submucosa','Smooth muscle','Lamina propria','Epithelium','Mucus'][i],
        coats[i],154,7,(u,v,p)=>{
          const a=u*tau;
          return polar(a,mix(radius(i,a,0,p),radius(i+1,a,0,p),v),
            (.046+.044*(i===2?1:0)+.09*(i===5?plug(p):0))*sin(v*Math.PI)+.009*sin(17*a)*sin(v*Math.PI));
        },keys).seek);
    }
    for(const i of [0,6]){
      ticks.push(patch(root,i?'Luminal film':'Outer wall',i?coats[5]:coats[0],154,32,(u,v,p)=>{
        const z=-3.45*v,a=u*tau;
        return polar(a,radius(i,a,z,p),z);
      },i?keys:undefined).seek);
    }
    ticks.push(patch(root,'Distal margin',coats[3],154,4,(u,v,p)=>polar(tau*u,mix(radius(0,u*tau,-3.45,p),radius(6,u*tau,-3.45,p),v),-3.45),keys).seek);
    const cartilage=cells(root,'Cartilage plates',mat(0xe5ceb0,.59),15);
    const glands=cells(root,'Bronchial glands',mat(0xf9c88f,.46),82);
    const fibers=cells(root,'Smooth muscle bundles',mat(0xe48675),94);
    const plexus=cells(root,'Mucosal plexus',mat(0x963343),55);
    const air=cells(root,'Expiratory airflow',mat(0xb8e4e4,.26,.78),28);
    const shine=cells(root,'Mucus beads',mat(0xffda8b,.14),28);
    const redness=tint(coats[3],0xb9454c);
    for(let i=0;i<15;i++){
      const a=tau*i/15+.018*sin(3*i);
      cartilage.place(i,polar(a,radius(0,a,0,0)-.14,.015),[.115,.34+.11*rand(i),.105],a);
    }
    ticks.push(p=>{
      const m=contraction(p),e=edema(p),s=plug(p),slow=rise(p,.74,1);
      redness(e);
      for(let i=0;i<94;i++){
        const a=i*2.39996,r=mix(radius(2,a,0,p),radius(3,a,0,p),.25+.53*rand(i));
        fibers.place(i,polar(a,r,.087),[.022+.026*m,.16-.05*m,.025],a+.074*sin(7*i));
        if(i<82)glands.place(i,polar(a,radius(1,a,0,p)-.071-.134*m,.06),[.063+.034*m,.079,.047],a);
        if(i<55)plexus.place(i,polar(a,radius(3,a,0,p)-.116-.09*e,.059),
          [.045+.041*e,.059+.054*e,.045],a);
        if(i<28){
          const b=4.89+.85*(rand(i+7)-.5),k=s*(.069+.074*rand(i+31));
          shine.place(i,polar(b,radius(6,b,0,p)+.067,.089),[k,k*1.14,k*.91],b);
          const t=(rand(i+79)+2.1*p-1.02*p*p)%1,z=-3.24+t*3.76;
          const r=.068*(1-.16*s)*(1-.946*slow*rise(i,4,11));
          const flow=(.13+.83*rand(i+16))*(1-.57*m-.16*e)*(1-.61*slow);
          const limit=radius(6,a,Math.min(0,z),p)-r;
          air.place(i,polar(a,Math.min(flow,limit),z),[r,r,2.54*r]);
        }
      }
    });
    return play(...ticks);
  },
};
