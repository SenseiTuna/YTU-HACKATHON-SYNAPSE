import type {Mechanism} from './types.ts';
import {ease,gauss,mix,shade,step,tau,tissue} from './shared/g04.ts';
const {sin,cos,sqrt,max,PI}=Math;

const base=-1.23;
const mean=(j:number)=>2.43+.169*cos(j*5+.62);
const axis=(j:number,v:number)=>j*.889+.054*sin(6*v+j)*v+.02*j*v;
const rim=(v:number)=>.228*sqrt(max(0,1-ease(.866,1,v)))*(.962+.062*sin(7*v));
export const mechanism:Mechanism={
  title:['Norovirüs ve bağırsakta sıvı dengesi','Norovirus and intestinal fluid balance'],
  kind:'function',eye:[.069,.123,1],center:[0,.08,-.19],size:[6.97,4.51],
  note:['İnce bağırsak mukozası büyütülmüştür. Mavi izler net sıvı hareketini gösterir. Emilim ve salgının göreli katkısı enfeksiyonlar arasında değişir.',
    'Enlarged small bowel mucosa. Blue traces represent net fluid movement. The relative contributions of absorption and secretion vary between infections.'],
  sources:[['Gut · Human norovirus infection','https://pubmed.ncbi.nlm.nih.gov/19036950/'],
    ['Intestinal ion transport and diarrhea','https://pmc.ncbi.nlm.nih.gov/articles/PMC152597/']],
  steps:[
    step(0,[-.0144,1.415,.1445],'Emici yüzey','Absorptive surface','Villusları örten enterositlerin fırçamsı kenarı lümene bakar. Su emilimi sıvıyı villus içindeki damarlara doğru taşır.','Enterocyte brush borders face the lumen. Absorption moves water toward the vessels inside each villus.'),
    step(.25,[-.0151,1.3832,.157],'Epitel hasarı','Epithelial injury','Bu norovirüs örneğinde bazı enterositler hasar görür ve epitelin sızdırmazlığı azalır.','In this norovirus example some enterocytes are injured and the epithelial barrier becomes more permeable.'),
    step(.5,[-.0151,.4769,.157],'Yüzey küçülür','Loss of surface area','Villuslar kısaldıkça emilim yüzeyi azalır. Emilim tamamen durmaz.','Shorter villi offer less absorptive surface. Some absorption continues.'),
    step(.75,[.4536,-.8065,.186],'Lümene salgı','Secretion into the lumen','Artan anyon salgısını su izler. Geçirgenliği artmış epitelden de lümene sıvı geçebilir.','Water follows increased anion secretion. Fluid can also leak into the lumen through the more permeable epithelium.'),
    step(1,[.1008,1.4061,.037],'Sulu ishal','Watery diarrhea','Emilim kaybı ve salgı artışı lümende kalan sıvıyı artırır. Bu sıvı bağırsak boyunca ilerler.','Reduced absorption and increased secretion leave excess fluid in the lumen. This fluid moves downstream.'),
  ],
  build(root){
    const {tube,grid,put,oval,run}=tissue(root,'Jejunal villi, capillary loops and crypt secretion',1900);
    let injury=0,blunt=0,secrete=0,water=0;
    const damage=(j:number)=>.366+.634*gauss(j,2.1);
    const H=(j:number)=>mean(j)*(1-.458*damage(j)*blunt);
    const floor=(x:number)=>base-.284*(.5-.5*cos(tau*x/.889))**2;
    grid(102,11,(u,v,i)=>{
      const x=mix(-3.135,3.135,u);
      put(i,x,mix(-1.899,floor(x),v),-.017+.008*sin(33*x+12*v),0xd68473,.94+.071*cos(25*x-9*v));
    },true);
    tube(u=>[mix(-3.12,3.12,u),-1.742+.016*sin(14*u),.037],.073,0xa95b61,45,9,true);
    for(let j=-3;j<=3;j++){
      grid(18,29,(u,v,i)=>{
        const a=PI*u,r=rim(v);
        put(i,axis(j,v)+r*cos(a),base+v*H(j),-r*sin(a),0xda9478,.972+.132*cos(8*a+6*v));
      });
      grid(12,30,(u,v,i)=>{
        put(i,axis(j,v)+rim(v)*(2*u-1),base+v*H(j),.019*sin(PI*u),0xe9b58e,.942+.052*sin(28*v+9*u));
      });
      for(const s of [-1,1]){
        tube(u=>{
          const v=.916*u;
          return [axis(j,v)+s*.113*(1-ease(.762,.911,v))+.012*cos(23*v),mix(-1.731,base+.916*H(j),u),.054];
        },.026,s<0?0xad3e39:0x715777,34);
      }
    }
    // Fluid is behind the cut face, leaving the villus tips visible.
    grid(83,12,(u,v,i)=>{
      const x=mix(-3.136,3.136,u),y=1.947+.066*sin(11*u+4*water)+.033*sin(27*u-5*water);
      put(i,x,y-v*(.19+.967*water),-.576-.193*sin(PI*v),0x86bbc5,.936+.065*cos(23*u+12*v));
    });
    return run(t=>{
      injury=ease(.075,.329,t);blunt=ease(.188,.653,t);
      secrete=ease(.509,.746,t);water=ease(.645,1,t);
      for(let j=-3;j<=3;j++){
        for(let s of [-1,1])for(let k=0;k<16;k++){
          const v=(k+.48)/16*.921,x=axis(j,v),y=base+v*H(j),r=rim(v);
          const damageAtTip=injury*damage(j)*ease(.48,.92,v);
          const half=.036*H(j),w=.096*(1-.22*damageAtTip);
          oval(x+s*r,y,.031,w,half,.084,shade(k%7?0xefaa82:0xffdeb0,0xc95b50,damageAtTip),.042*sin(j+k));
          oval(x+s*(r-.041),y,.104,.024,half*.421,.018,0x69394e,.163*cos(k));
          for(let a=-1;a<=1;a++)oval(x+s*(r+w),y+half*a*.562,.048,.024*(1-.67*damageAtTip),.012,.012,0xffd595);
        }
        for(let k=0;k<7;k++){
          const a=PI*k/6,dx=.175*cos(a),dy=.106*sin(a),slough=(k===3?1:0)*damage(j)*gauss(t-.321,.066);
          const scl=1-.372*damage(j)*injury;
          oval(axis(j,1)+dx,base+H(j)-.089+dy+.273*slough,.094,.079*scl,.122*scl,.063,shade(0xefaf83,0xd4745e,injury*damage(j)),a-PI/2);
        }
        for(let k=0;k<4;k++){
          const v=.795-.172*k,amt=(2*t+.161*k)%1,rr=.046*(1-.754*blunt*damage(j));
          oval(axis(j,v)+mix(.402,.073,amt),base+v*H(j),.158,rr,rr,rr,0x397e9f);
        }
        if(j<3)for(let k=0;k<6;k++){
          const f=(k/6+1.02*max(0,t-.502))%1,r=.056*secrete;
          oval((j+.5)*.889+.026*sin(11*f+j),mix(-1.465,1.138,f),.141,r*.782,r,r*.81,0x488db1);
        }
        for(let k=0;k<10;k++){
          const x=j*.889+(k-4.5)*.084;
          oval(x,floor(x)+.005,.037,.068,.084,.058,0xe9997c,.378*sin(k));
        }
      }
      for(let j=0;j<22;j++){
        const s=.065*water;
        oval(6.162*((j/22+.38*t)%1-.5),1.357+.124*sin(j*16+5*t),-.028,s*1.4,s,s,0x478bad);
      }
    });
  },
};
