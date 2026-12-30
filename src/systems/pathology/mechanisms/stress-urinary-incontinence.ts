import type {Mechanism} from './types.ts';
import * as T from 'three';
import {type Line, reservoir, Tissue, cells, E, bell, cos, sin, PI, urine} from './shared/g05.ts';

function build(root:T.Group){
  const neck:Line=(u,k)=>[-.44-.25*u+.53*k*(1-u)+.065*sin(PI*u),.02-2.01*u-.59*k*(1-u),.12];
  const bladder=reservoir(root,neck,1.66,2.42,.135,.076);
  const pelvic=new Tissue(),outlet=new Tissue();
  pelvic.oval(0xe1bf96,[-1.68,-.9,-.15],[.54,.8,.46],undefined,undefined,undefined,-.36,40);
  pelvic.oval(0xad8070,[-1.68,-.9,.15],[.32,.59,.19],undefined,undefined,undefined,-.36,27);
  const vagina:Line=(u,k)=>[1.18-1.29*u+.25*k*(1-u),.13-2.28*u-.39*k*(1-u),-.054];
  pelvic.duct(vagina,.072,.22,0xb46566);
  for(let j=0;j<21;j++)pelvic.tube(j%3?0xa44c51:0xe18276,(u,k)=>{
    const f=sin(PI*u),x=-1.54+3.72*u;
    return [x,-1.29-.35*f+.022*j-.26*k*f+.55*u*u+.042*sin(j+6*u),-.61-.11*f+.021*j];
  },u=>.054*(.4+.6*sin(PI*u)),32,7);
  for(let i=0;i<9;i++)pelvic.tube(0xe1af95,(u,k)=>{
    const p=vagina(.2+.67*u,k);
    return [p[0]-.27-.07*i-.137*sin(PI*u),p[1]+.032*i,-.031];
  },u=>.052*sin(PI*u),23,7);
  outlet.duct(neck,(u,k)=>.007+k*(.097+.083*bell(u/.24)),.135,0xd78a78);
  for(const sign of [-1,1])for(let j=0;j<7;j++){
    outlet.tube(j%2?0x943944:0xb14c55,(u,k)=>{
      const p=neck(.33+.043*j,k),h=(u-.5)*PI;
      return [p[0]+sign*(.156+.096*k+.085*cos(h)),p[1]+.038*sin(h),p[2]-.18*sin(h)];
    },.049,18,9);
  }
  const support=pelvic.mount(root,'Pubis, vaginal wall, endopelvic fascia and pelvic floor');
  const urethra=outlet.mount(root,'Urethral wall and striated sphincter');
  const jet=cells(root,'Escaping urine',14,urine,16);
  return (t:number)=>{
    const k=E(t,.025,.535)*(1-E(t,.721,.987));
    bladder(k);support(k);urethra(k);
    const drop=.088*E(t,.745,.889);
    jet(13,[-.69,-2.13-.64*E(t,.75,1),.13],drop,drop*1.42,drop);
    for(let i=0;i<13;i++){
      const f=(t-.433)*4.28-i*.062;
      const p=neck(Math.max(0,Math.min(1,f)),k);
      const s=.073*E(f,0,.06)*(1-E(f,1.08,1.51));
      p[1]-=.98*Math.min(.51,Math.max(0,f-1));
      jet(i,p,s,1.72*s,s,-.25*k);
    }
  };
}

export const mechanism:Mechanism={
  title:["Öksürükte idrar kaçırma","Urine leakage during a cough"],kind:'function',
  note:["Yandan kesitte ön taraf soldadır. Bu örnek desteği azalmış, hareketli bir üretrayı gösterir. Başka mekanizmalar da mümkündür.","In this side section the front is on the left. This example shows a mobile urethra with reduced support. Other mechanisms are possible."],
  sources:[["Reviews in Urology · Pathophysiology of stress urinary incontinence","https://pmc.ncbi.nlm.nih.gov/articles/PMC1472873/"]],
  eye:[0.09,0.04,1],center:[0.08,-0.18,0],size:[5.5,5.75],
  steps:[
    {at:0,title:["İstirahatte kapanma","Closure at rest"],
      text:["Mesane boynunun altındaki üretra, sfinkter ve çevre dokuların desteğiyle kapalı kalır.","The sphincter and surrounding tissues help keep the urethra below the bladder neck closed."],
      point:[-0.4773,-0.8933,0.1387]},
    {at:0.25,title:["Karın içi basınç","Abdominal pressure"],
      text:["Öksürükle mesaneye iletilen basınç artar. Mesane tabanı ve destek dokuları aşağı doğru hareket eder.","A cough raises pressure on the bladder. Its base and supporting tissues move down."],
      point:[-0.2612,-0.2201,0.0502]},
    {at:0.5,title:["Boyun hareketi","Neck displacement"],
      text:["Yetersiz destek nedeniyle mesane boynu aşağı ve arkaya kayar. Üretra basınca karşı kapalı kalamaz.","With limited support the neck moves down and back. The urethra cannot stay closed against the pressure."],
      point:[0.0495,-0.5553,0.1495]},
    {at:0.75,title:["Üretradan kaçak","Urethral leakage"],
      text:["Mesane basıncı üretranın kapatma basıncını aşınca idrar dışarı kaçar.","Urine leaks out when bladder pressure exceeds urethral closure pressure."],
      point:[-0.6648,-2.2477,0.1575]},
    {at:1,title:["Basınç azalır","Pressure subsides"],
      text:["Öksürük geçince üretra yeniden kapanır. Damlanın dışarı çıkması bu kısa kaçağı gösterir.","After the cough, the urethra closes again. The escaped drop marks the brief leak."],
      point:[-0.6044,-2.7526,0.1375]},
  ],
  build,
};
