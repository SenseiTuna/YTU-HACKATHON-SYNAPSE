import type {Mechanism} from './types.ts';
import {ease,mix,seed,step,tau,tissue} from './shared/g04.ts';
const {abs,sin,cos,PI}=Math;

const apical=(x:number)=>-.906+.081*sin(2.86*x);
const basal=(x:number)=>.818+.057*cos(4.11*x);

export const mechanism:Mechanism={
  title:['Yenidoğanda bilirubin işlenmesi','Bilirubin handling in the newborn'],
  kind:'function',eye:[-.065,.117,1],center:[0,0,-.161],size:[6.95,4.49],
  note:['Zamanında doğmuş bir bebekte fizyolojik örnek. Molekül hareketi ve günler farklı ölçeklerdedir. İlk 24 saatte görülen sarılık acil değerlendirme gerektirir.',
    'A physiologic example in a term newborn. Molecular transit and postnatal days use different time scales. Jaundice in the first 24 hours requires urgent assessment.'],
  sources:[['MSD Manual · Neonatal hyperbilirubinemia','https://www.msdmanuals.com/professional/pediatrics/metabolic-electrolyte-and-toxic-disorders-in-neonates/neonatal-hyperbilirubinemia'],
    ['NCBI Bookshelf · Neonatal jaundice','https://www.ncbi.nlm.nih.gov/books/NBK532930/']],
  steps:[
    step(0,[-1.2612,1.435,.2443],'Kanda taşıma','Transport in blood','Eritrositlerin yıkımından oluşan indirekt bilirubin kanda albümine bağlı taşınır.','Unconjugated bilirubin formed during red cell breakdown travels in blood bound to albumin.'),
    step(.25,[-.2092,1.027,.25],'Karaciğere alım','Hepatic uptake','Bilirubin albüminden ayrılır ve hepatositin sinüzoide bakan yüzünden hücreye girer.','Bilirubin dissociates from albumin and enters the hepatocyte across its sinusoidal surface.'),
    step(.5,[-.2927,-.2265,.2443],'Konjugasyon sınırlı','Limited conjugation','İlk günlerde UGT1A1 etkinliği düşüktür. Bilirubine glukuronik asit eklenmesi üretim hızına yetişemeyebilir.','UGT1A1 activity is low in the first days. Addition of glucuronic acid to bilirubin may lag behind bilirubin production.'),
    step(.75,[.3813,1.3428,.1461],'Geçici yükselme','Transient rise','Bu örnekte ilk 24 saatten sonra indirekt bilirubin artar. Zamanında doğan bebeklerde düzey genellikle 3–5. günlerde en yüksektir.','In this example unconjugated bilirubin rises after 24 hours. In term infants levels typically peak on days 3–5.'),
    step(1,[-1.8532,-.8247,.2443],'Safraya atılım','Excretion into bile','Konjuge bilirubin iki hepatosit arasındaki kanaliküle atılır. Karaciğer olgunlaştıkça kandaki yük azalır.','Conjugated bilirubin enters the canaliculus between hepatocytes. As the liver matures, the circulating burden falls.'),
  ],
  build(root){
    const {grid,put,tube,oval,run}=tissue(root,'Hepatocyte plate · sinusoid and canalicular pole');
    grid(76,14,(u,v,i)=>{
      const x=mix(-3.17,3.17,u);
      put(i,x,mix(1.015,1.939,v),-.415-.171*sin(v*PI),0x9e504d,.958+.048*cos(53*u+8*v));
    },true);
    for(const sign of [1,-1])for(let j=-1;j<=1;j++){
      grid(29,24,(u,v,i)=>{
        const x=2.097*(j+u-.5)+.041*sin(v*6+j),a=apical(x)+sign*.157;
        const y=mix(a,sign>0?basal(x):-1.926,v);
        put(i,x,y,-.074-.323*(abs(2*u-1)**6+abs(2*v-1)**7),sign===1?0xc7785f:0xb06555,.946+.047*cos(19*u+21*v));
      },true);
      const k=j*2.097;
      for(let a=0;a<7;a++)tube(v=>{
        const x=k-.836+v*.717;
        return [x,sign===1?-.469+.076*a+.059*sin(7*v+j): -1.761+.073*a+.041*sin(6*v),.021];
      },.021,sign>0&&!j?0x804764:0x9e514d,18,6,true);
    }
    for(let j=-5;j<=5;j++){
      const x=j*.592+.115;
      tube(v=>[x+.387*(v-.5),1.059+.024*cos(6*v+j),.044],v=>.067*sin(PI*v),0xc18475,16,7,true);
    }
    for(const s of [-1,1])tube(u=>{
      const x=mix(-3.13,3.13,u);
      return [x,apical(x)+s*.153,.094];
    },.034,0xbd9952,85,8,true);
    grid(104,11,(u,v,i)=>{
      const x=mix(-3.14,3.14,u);
      put(i,x,apical(x)+.151*(v*2-1),.071-.124*sin(PI*v),0x788044,.927+.071*cos(u*36));
    },true);
    function albumin(x:number,y:number,r:number){
      for(let j=0;j<6;j++){
        const a=j*tau/6;
        oval(x+.075*r*cos(a),y+.055*r*sin(a),.058+.035*cos(4*a),r*.089,r*.068,r*.047,0xaab8ba,a);
      }
    }
    return run(t=>{
      for(const s of [-1,1])for(let j=-1;j<=1;j++){
        const x=j*2.097+.553,y=s===1?.065:-1.511;
        oval(x,y,.025,.307,.263,.157,0x784560);
        oval(x-.068,y+.043,.168,.084,.057,.03,0x4e2944);
        for(let k=0;k<19;k++){
          const a=x-1.299+1.461*seed(7+k),b=s===1?-.558+1.172*seed(47+k):-1.798+.467*seed(47+k);
          if((a-x)**2+(b-y)**2<.146||(!j&&s>0&&a<.17))continue;
          oval(a,b,.016,.117,.048,.034,0x9f452f,k*2.63);
        }
      }
      for(let k=0;k<8;k++){
        const x=5.887*((k/8+.435*t)%1-.5);
        oval(x,1.731+.058*sin(k*13+t*6),-.028,.233,.117,.131,0xab3037,.168*cos(k));
        const a=mix(2.881,-2.881,(k/8+.57*t)%1);
        oval(a,apical(a),.103,.071,.041,.036,0xbcc978);
      }
      const peak=ease(.116,.751,t)*(1-ease(.763,1,t));
      const drift=ease(0,.202,t),uptake=ease(.153,.46,t),excrete=ease(.688,.829,t);
      const carrierX=-1.254+1.061*drift+.943*ease(.231,.658,t);
      for(let k=0;k<13;k++){
        const v=(k/13+.327*t)%1,x=5.88*(v-.5),y=1.342+.095*cos(21*k+3*t);
        // Leave the tracked albumin legible as blood moves past it.
        const space=ease(.218,.338,Math.hypot(x-carrierX,y-1.413));
        albumin(x,y,.715*space);
        const r=.055*space*(k%4===0?1:peak);
        oval(x+.044,y-.03,.133,r,r,r,0xf8c638);
      }
      albumin(carrierX,1.413,1);
      const x=mix(mix(-1.254,-.187,drift),-.281,uptake)-1.567*ease(.826,1,t);
      const y=mix(mix(1.418,-.236,uptake),apical(x),excrete);
      const bind=ease(.528,.711,t);
      oval(x,y,.172,.117,.081,.078,0xffc12a,-.184);
      for(const s of [-1,1])oval(x+s*.124,y+.057*bind,.169,.051*bind,.055*bind,.047*bind,0x84c493);
    });
  },
};
