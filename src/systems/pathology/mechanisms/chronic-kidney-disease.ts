import type {Mechanism} from './types.ts';
import * as T from 'three';
import {corpuscle, Tissue, cells, E, rand, cos, sin, PI} from './shared/g05.ts';

function build(root:T.Group){
  const {centers,run}=corpuscle(root);
  const matrix=cells(root,'Extracellular matrix and obliterated loops',7*19,0xe9bf99,15);
  const fibers=new Tissue();
  // Embed both ends of each collagen strand in the corresponding scar.
  // The last loop is still partly patent at t=1.
  const order=[.82,.67,.49,.32,.19,.043,.56];
  for(let j=0;j<7;j++){
    const [x,y,z]=centers[j],extent=E(1,order[j],order[j]+.32);
    for(let i=0;i<14;i++){
      const h=(rand(i+j*11)-.5)*.49;
      fibers.tube(i%3?0xe9c49d:0xb58573,(u,k)=>{
        const r=k*extent;
        return [x+r*(u-.5)*.628,y+r*(h+.044*sin(12*u+i)),z+.24+r*(.178*sin(PI*u)-.026)];
      },(u,k)=>.016*k*sin(PI*u),15,5);
    }
  }
  const scar=fibers.mount(root,'Collagen around damaged glomerular loops');
  return (t:number)=>{
    const f=E(t,.04,1);
    const active=(j:number)=>1-E(t,order[j],order[j]+.32);
    for(let j=0;j<7;j++){
      const [x,y,z]=centers[j],s=1-active(j);
      for(let i=0;i<19;i++){
        const a=i*2.399,r=Math.sqrt(i/19)*.337;
        matrix(j*19+i,[x+s*r*cos(a),y+s*r*sin(a),z+.24+.076*cos(i*13)],
          s*(.102+.094*rand(i+j)),s*.158,s*.136,a);
      }
    }
    scar(E(t,.76,1));run(1.58*t-.61*t*t,1-.73*f,1-.93*f,.93*f,active);
  };
}

export const mechanism:Mechanism={
  title:["Glomerülde kronik skarlaşma","Progressive glomerular scarring"],kind:'change',
  note:["Tek bir glomerülün büyütülmüş kesitidir. Skar dağılımı değişebilir. Aşamalar klinik böbrek hastalığı evrelerini göstermez.","This enlarged section shows one glomerulus. Scarring patterns vary. The sequence does not represent clinical stages of kidney disease."],
  sources:[["Merck Manual · Chronic kidney disease","https://www.merckmanuals.com/en-ca/professional/nephrology/chronic-kidney-disease/chronic-kidney-disease"],["NIDDK · Your kidneys and how they work","https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work"],["National Kidney Foundation · Glomerular scarring","https://www.kidney.org/kidney-topics/focal-segmental-glomerulosclerosis-fsgs"]],
  eye:[0.085,0.13,1],center:[0,0,0],size:[6.91,3.86],
  steps:[
    {at:0,title:["Açık kılcal halkalar","Patent capillary loops"],
      text:["Kan getirici arteriyolden kılcal yumağa girer. Süzüntü Bowman boşluğuna geçer.","Blood enters the tuft through the afferent arteriole. Filtrate enters Bowman’s space."],
      point:[-0.9585,0.2155,0.0779]},
    {at:0.25,title:["Yerel hasar","Local damage"],
      text:["Bu örnekte yumağın üst bölümünde destek dokusu artmaya başlar.","In this example, matrix starts to accumulate in the upper part of the tuft."],
      point:[0.1858,0.8803,0.6045]},
    {at:0.5,title:["Halka kaybı","Loss of open loops"],
      text:["Skar dokusu bazı kılcal damarların içini daraltır. Diğer halkalardan kan geçebilir.","Scar tissue narrows some capillaries. Blood can still pass through other loops."],
      point:[0.6616,0.5736,0.4993]},
    {at:0.75,title:["Süzme alanı azalır","Less filtering surface"],
      text:["Daha fazla halka kapandıkça su ve küçük moleküllerin süzülebileceği yüzey azalır.","As more loops close, less surface remains for filtering water and small molecules."],
      point:[0.9543,-0.0982,0.6379]},
    {at:1,title:["Tübüle daha az süzüntü","Less tubular filtrate"],
      text:["Bu nefron daha az süzüntü üretir. Toplam işlev kaybı, kaç nefronun etkilendiğine de bağlıdır.","This nephron produces less filtrate. Overall loss of function also depends on how many nephrons are affected."],
      point:[2.0087,0.266,0.0579]},
  ],
  build,
};
