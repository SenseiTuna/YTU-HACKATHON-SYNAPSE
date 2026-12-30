import type {Mechanism} from './types.ts';
import * as T from 'three';
import {type P, Tissue, cells, curve, E, rand, cos, sin, PI, tau} from './shared/g05.ts';

function build(root:T.Group){
  const ovary=new Tissue(),medulla=new Tissue();
  const face=(a:number,r:number,z:number):P=>[
    2.71*r*cos(a)+.135*r*sin(a*3),2.04*r*sin(a)+.107*r*cos(2*a),z+.022*cos(a*7)*r];
  ovary.surface(117,49,0xe8ae92,(u,v)=>face(u*tau,v,-.022+.018*sin(22*v+4*u)),0xe8ae92,.119);
  ovary.surface(117,27,0xe9ba92,(u,v)=>face(u*tau,cos(PI*v/2),-1.23*sin(PI*v/2)-.022));
  ovary.tube(0xf3cca5,u=>face(u*tau,1,0),.071,128,9);
  ovary.tube(0xce896e,u=>face(u*tau,.95,0),.025,128,8);
  for(let i=0;i<94;i++){
    const a=i*2.399,r=.21+.74*rand(i);
    ovary.tube(i%3?0xd29379:0xf9cca3,u=>face(a+.313*u,r+.036*sin(7*u+i),.007),
      u=>.012*sin(PI*u),12,5);
  }
  for(let i=0;i<11;i++){
    const a=i*.552;
    medulla.tube(i%2?0xa7474f:0x87627b,u=>{
      const p=face(a+.42*u,.573*u,.042);
      return [p[0]+.083*sin(u*14+i)*u,p[1]-.22+.083*cos(14*u+i)*u,p[2]];
    },u=>.046*(1-.74*u),27,8);
  }
  for(let i=0;i<2;i++)medulla.tube(i?0x856280:0xaf4344,curve([-.65+i*.24,-2.27,-.32],[-.45+i*.18,-1.05,-.28],[-.39+i*.18,-.54,.074],[0,-.21,.054]),.071,31,9);
  ovary.mount(root,'Right ovarian cortex and tunica albuginea');
  medulla.mount(root,'Coiled medullary vessels at the ovarian hilum');
  const wall=cells(root,'Follicular wall',26,0xb87264,23);
  const granulosa=cells(root,'Granulosa cells',26*23,0xffd5a7,8);
  const antrum=cells(root,'Antral fluid',26,0x637d87,21);
  const egg=cells(root,'Oocytes retained within the follicles',26,0xf9c873,12);
  const sites=Array.from({length:26},(_,i)=>{
      const a=i<18?i*tau/18+.055*sin(7*i):.295+(i-18)*tau/8;
      const q=i<18?.777+.03*cos(11*i):.489+.031*cos(i*11);
      const [x,y]=face(a,q,.013);
      return {x,y,a};
  });
  // Retain a film of stroma between neighbouring follicular walls.
  const limit=sites.map(({x,y},i)=>.489*Math.min(...sites.map(
    (other,j)=>i===j?Infinity:Math.hypot(x-other.x,y-other.y))));
  return (t:number)=>{
    for(let i=0;i<26;i++){
      const {x,y,a}=sites[i];
      const start=rand(i)*.213;
      const grow=E(t,start,.47+start);
      const other=E(t,.432+.034*(i%4),.777);
      const shrink=E(t,.74,.998)*(i%4===0?.74:.093);
      const r=Math.min(limit[i],(.112+.031*rand(77+i)+grow*(.096+.043*rand(i+4))+other*(i<18?.063:.012))*(1-shrink));
      const cavity=r*(.205+.56*E(t,start,.42));
      wall(i,[x,y,.036],r,r*.946,.58*r,a);
      antrum(i,[x,y,.042+.32*r],cavity,.937*cavity,.385*r,a);
      for(let j=0;j<23;j++){
        const b=tau*j/23;
        granulosa(23*i+j,[x+.859*r*cos(b),y+.817*r*sin(b),.036+.318*r],.107*r,.126*r,.088*r,b);
      }
      egg(i,[x+.51*cavity*cos(a),y+.51*cavity*sin(a),.043+.63*r],.142*r);
    }
  };
}

export const mechanism:Mechanism={
  title:["PKOS’ta folikül gelişimi","Follicle development in PCOS"],kind:'function',
  note:["Sağ overde yumurtlama olmayan tek bir döngü gösterilir. Her PKOS döngüsü böyle seyretmez. Folikül sayısı ve görünümü tek başına tanı koydurmaz.","This example shows one anovulatory cycle in the right ovary. Cycles in PCOS vary. Follicle count and appearance alone cannot establish the diagnosis."],
  sources:[["Disordered follicle development","https://pmc.ncbi.nlm.nih.gov/articles/PMC3727408/"]],
  eye:[-0.09,0.098,1],center:[0.01,0.02,0],size:[6.63,4.88],
  steps:[
    {at:0,title:["Korteksteki foliküller","Follicles in the cortex"],
      text:["Overin dış bölümünde farklı gelişim basamaklarında çok sayıda küçük folikül bulunur.","The outer ovary contains many small follicles at different stages of development."],
      point:[1.6023,0.946,0.0844]},
    {at:0.25,title:["Sıvı boşluğu","Fluid cavity"],
      text:["Gelişen foliküllerde antrum adı verilen sıvı dolu boşluklar belirginleşir.","Fluid-filled spaces called antra become visible in growing follicles."],
      point:[-0.4349,1.5145,0.1237]},
    {at:0.5,title:["Birlikte büyüme","Growth of a cohort"],
      text:["Bu döngüde birden fazla küçük antral folikül büyümeye devam eder.","Several small antral follicles continue to grow together during this cycle."],
      point:[-1.8233,0.7236,0.1964]},
    {at:0.75,title:["Baskın folikül seçilemez","No dominant follicle"],
      text:["Foliküllerin hiçbiri olgunlaşıp diğerlerinin önüne geçmez. Bazılarının gelişimi durur.","No follicle matures ahead of the others. Some stop developing."],
      point:[1.3158,-1.2863,0.1555]},
    {at:1,title:["Yumurtlama olmaz","No ovulation"],
      text:["Bir kısmı gerilerken küçük foliküller kalır. Bu döngüde oosit salınmaz ve yeni sarı cisim oluşmaz.","Some follicles regress while small follicles persist. No oocyte is released and no new corpus luteum forms this cycle."],
      point:[0.421,-1.571,0.221]},
  ],
  build,
};
