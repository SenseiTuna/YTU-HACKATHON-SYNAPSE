import type {Mechanism} from './types.ts';
import {ease,mix,seed,shade,step,tau,tissue,type P} from './shared/g04.ts';
const {sin,cos,sqrt,max,PI}=Math;

const appendix=(u:number):P=>[-1.54+3.03*u*u,-.387-1.338*sin(1.923*u),0];
const cecum=(u:number):P=>[-1.54,2.127-2.514*u,0];
const caliber=(u:number)=>.222+.876*sqrt(max(0,1-ease(.661,1,u)))+.055*sin(5.7*PI*u)*(1-ease(.606,.882,u));
const outlet=.157;
export const mechanism:Mechanism={
  title:['Apendikste tıkanma ve iltihap','Appendiceal obstruction and inflammation'],
  kind:'change',eye:[.114,.077,1],center:[.011,-.053,-.28],size:[6.61,5.03],
  note:['Fekalite bağlı bir örnek. Apendiksin konumu değişebilir ve her apandisitte fekalit bulunmaz. Çaplar görünürlük için büyütüldü.',
    'An example involving an appendicolith. Appendix position varies and not all appendicitis involves a stone. Diameters are enlarged for clarity.'],
  sources:[['MSD Manual · Appendicitis','https://www.msdmanuals.com/professional/gastrointestinal-disorders/acute-abdomen-and-surgical-gastroenterology/appendicitis'],
    ['NCBI Bookshelf · Appendix anatomy','https://www.ncbi.nlm.nih.gov/books/NBK580514/']],
  steps:[
    step(0,[-1.54,-.412,.012],'Çekuma açılan apendiks','Opening into the cecum','Kör uçlu apendiks, terminal ileumun çekuma açıldığı yerin altında boşalır.','The blind-ended appendix drains into the cecum below the terminal ileal opening.'),
    step(.25,[-1.464,-.788,.104],'Fekalit','Appendicolith','Sertleşmiş dışkı parçası apendiksin tabanına yakın yerleşerek çıkışı kapatır.','A hardened fecal concretion lodges near the appendiceal base and blocks the outlet.'),
    step(.5,[.41,-1.72,.052],'Salgı birikimi','Retained secretions','Salgılar çekuma boşalamaz. Kör uca doğru lümen genişler.','Secretions cannot drain into the cecum. The lumen distends toward the blind end.'),
    step(.75,[-.285,-1.259,.041],'Duvar ödemi','Wall edema','Artan basınç venöz dönüşü zorlaştırabilir. Damarlar dolgunlaşır ve duvar şişer.','Increasing pressure can impede venous drainage. Vessels become engorged and the wall swells.'),
    step(1,[1.167,-1.354,.101],'Yerel iltihap','Local inflammation','Apendiks duvarı kalınlaşır ve kızarır. Bu örnekte ileoçekal geçiş açıktır ve perforasyon yoktur.','The appendix wall thickens and reddens. The ileocecal passage remains open and no perforation is shown.'),
  ],
  build(root){
    const {lumen,tube,grid,put,oval,run}=tissue(root,'Cecum, terminal ileum and pelvic appendix');
    let fluid=0,edema=0,red=0;
    // A medial window accommodates the lips of the ileocecal valve.
    const aperture=(y:number)=>.354*sqrt(max(0,1-((y-.773)/.363)**2));
    for(const outer of [0,1]){
      grid(35,76,(u,v,i)=>{
        const [x,y]=cecum(v),a=mix(aperture(y),PI,u);
        const r=caliber(v)+.14*outer+.028*sin(39*u+sin(23*v))*sin(PI*u);
        put(i,x+cos(a)*r,y,-r*sin(a),outer?0xb95752:0xe0967e,.91+.075*cos(40*u+sin(9*v)));
      },true);
      grid(7,76,(u,v,i)=>{
        const [x,y]=cecum(v),a=outer?PI:aperture(y),r=caliber(v)+.14*u;
        put(i,x+r*cos(a),y,-r*sin(a),u<.5?0xefad85:0xa84f48);
      },true);
    }
    lumen(u=>[3.061-3.554*u,.773+.228*sin(PI*u)+.142*sin(tau*u),0],
      u=>.372-.098*ease(.831,1,u)+.023*cos(21*u),.113,{transverse:[0,1],fixed:true});
    for(const s of [-1,1])tube(v=>[-.382-.381*v,.773+s*(.307-.171*v),-.112*sin(PI*v)],.092,0xe4a486,16,9,true);
    const local=(u:number)=>ease(.116,.448,u);
    const bore=(u:number)=>(.222+.132*fluid*local(u))*sqrt(max(0,1-ease(.923,1,u)));
    const thick=(u:number)=>(.14+.116*edema*local(u))*sqrt(max(0,1-ease(.952,1,u)));
    lumen(appendix,bore,thick,{inner:u=>shade(0xd58470,0xa02425,red*local(u)),outer:u=>shade(0xbb5951,0x941529,red*local(u)),relief:.024});
    function section(u:number,f:number):P{
      const [x,y]=appendix(u),dx=6.06*u,dy=-2.573*cos(1.923*u),l=Math.hypot(dx,dy);
      return [x-f*dy/l,y+f*dx/l,.021];
    }
    grid(9,64,(u,v,i)=>{
      const a=.22+.78*v,[x,y,z]=section(a,(2*u-1)*bore(a)*.956*fluid);
      put(i,x,y,z-.011,0xe0b258,.918+.081*cos(11*v+u));
    });
    for(const sign of [1,-1])tube(v=>{
      const u=.065+.887*v;
      return section(u,sign*(bore(u)+thick(u)*(.45+.125*sin(23*v))));
    },v=>(.014+.031*edema)*sin(v*PI),sign>0?0x96343b:0x79455b,54);
    return run(t=>{
      const stop=ease(.038,.252,t);
      fluid=ease(.252,.592,t);edema=ease(.452,.839,t);red=ease(.531,1,t);
      const [x,y]=appendix(outlet),r=.232*stop;
      oval(x,y,.023,r,r*1.105,r,0x6f4227);
      for(let k=0;k<32;k++){
        const a=2.383*k,d=.837*sqrt(seed(39+k)),w=.047*stop;
        oval(x+r*d*sin(a),y+r*d*cos(a),.027+r*sqrt(1-d*d),w,w,w,k%2?0x9d6940:0x704527);
      }
      for(let k=0;k<24;k++){
        const u=.253+.669*seed(86+k),[x,y]=section(u,(seed(k+21)-.5)*bore(u)*1.32),d=.043*fluid;
        oval(x,y,.038,d,d*.707,d,0xf5d792);
      }
      for(let j=0;j<5;j++){
        const [x,y]=appendix(.915-.166*j-.116*t),r=.052*(1-stop);
        oval(x,y,.05,r,r,r,0xcca75f);
      }
    });
  },
};
