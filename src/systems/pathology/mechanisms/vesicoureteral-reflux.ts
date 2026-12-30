import type {Mechanism} from './types.ts';
import * as T from 'three';
import {type Line, reservoir, Tissue, cells, curve, stream, E, cos, sin, PI, urine} from './shared/g05.ts';

function build(root:T.Group){
  const neck:Line=(u,_k)=>[.055*sin(u*PI),-.94-1.59*u,0];
  const bladder=reservoir(root,neck,2.04,3.1,.162,.154);
  const ducts=new Tissue();
  ducts.duct(neck,(u,k)=>.009+.133*k+.012*cos(11*u)*k,.134);
  const right=curve([-2.64,2.47,.17],[-2.46,1.28,.17],[-1.96,.55,.18],[-1.11,-.01,.19],[-.54,-.29,.2]);
  const left=curve([2.64,2.47,.17],[2.51,1.21,.17],[2.04,.59,.18],[1.69,.19,.19],[1.39,-.05,.2]);
  ducts.duct(right,(u,k)=>.126*(1-.946*k*E(u,.48,.67)),.076);
  ducts.duct(left,(u,k)=>.126+.045*k*E(u,.1,.63),.081);
  const close=ducts.mount(root,'Distal ureters, intramural tunnels and urethra');
  const fillR=stream(root,'Right inlet',right,11,.068,urine);
  const fillL=stream(root,'Left inlet',left,10,.069,urine);
  const out=stream(root,'Urethral flow',neck,9,.069,0xf5be59);
  const back=cells(root,'Reflux front in the left ureter',12,0xdd712d,16);
  return (t:number)=>{
    const pressure=E(t,.26,.53),voiding=E(t,.28,1);
    bladder(.23*(1-E(t,0,.27))+voiding);close(pressure);
    fillR(.27+1.13*t,0,1-pressure);
    fillL(.08+t,0,1-E(t,.28,.46));
    out(2.7*t,pressure,pressure);
    const progress=E(t,.51,1);
    for(let i=0;i<12;i++){
      const v=progress-.076*i;
      const p=left(Math.max(0,1-v*.89),0),s=.093*E(v,0,.047);
      back(i,p,s,1.27*s,s,-.52*(1-v));
    }
  };
}

export const mechanism:Mechanism={
  title:["İşeme sırasında sol üretere reflü","Left ureteric reflux during voiding"],kind:'function',
  note:["Önden görünümde sol üreter sağda. Burada geri akım üreterle sınırlıdır. İzler akış yönünü gösterir, reflü derecesini ölçmez.","In front view the left ureter is on the right. Reflux here stays within the ureter. Tracers show direction, not grade."],
  sources:[["NIDDK · Vesicoureteral reflux","https://www.niddk.nih.gov/health-information/urologic-diseases/hydronephrosis-newborns/vesicoureteral-reflux"]],
  eye:[0.06,0.03,1],center:[0,0,0],size:[6.45,5.5],
  steps:[
    {at:0,title:["Mesanenin dolması","Bladder filling"],
      text:["İdrar iki üreterden de mesaneye iner. Üretra kapalıdır.","Urine drains from both ureters into the bladder. The urethra is closed."],
      point:[-1.2403,0.0798,0.2049]},
    {at:0.25,title:["Kısa tünel","Short tunnel"],
      text:["Solda üreterin mesane duvarı içinde eğik ilerlediği bölüm kısadır. Bu fark dolarken de vardır.","On the left, the oblique segment within the wall is short. This difference is present even during filling."],
      point:[1.4826,0.0113,0.2633]},
    {at:0.5,title:["İşeme başlar","Voiding begins"],
      text:["Mesane kasılırken üretra açılır. Sağdaki uzun tünel basıyla yassılaşır.","As the bladder contracts the urethra opens. Pressure flattens the longer tunnel on the patient’s right."],
      point:[-1.3146,0.0777,0.2041]},
    {at:0.75,title:["Geri kaçış","Backward flow"],
      text:["Sol tünel tam kapanmaz. İdrarın bir kısmı mesaneden sol üretere kaçar.","The left tunnel fails to close fully. Some urine flows back from the bladder into the left ureter."],
      point:[1.7306,0.3006,0.2663]},
    {at:1,title:["İki farklı yön","Two directions"],
      text:["İdrar üretradan dışarı akarken bir kısmı sol üreterde yukarı ilerler.","While urine flows out through the urethra, some travels up the left ureter."],
      point:[2.5954,1.6123,0.2385]},
  ],
  build,
};
