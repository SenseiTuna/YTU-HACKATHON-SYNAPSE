import type {Mechanism} from './types.ts';
import * as T from 'three';
import {type Line, reservoir, Tissue, cells, fract, E, bell, rand, cos, sin, PI, tau, urine} from './shared/g05.ts';

function build(root:T.Group){
  const path:Line=u=>[.052*sin(7*u),.53-3.3*u,.092];
  const bladder=reservoir(root,path,1.86,2.25,.214,.302);
  const prostate=new Tissue(),lumen=new Tissue();
  for(const s of [-1,1]){
    prostate.oval(0xb26958,[s*.51,-.526,-.38],[.944,1.021,.511],
      [s*.68,-.57,-.38],[1.098,1.179,.55],0xaf6553,-.169*s,47);
    for(let j=0;j<14;j++){
      const a=PI*(j/13-.51),x=.43+.74*cos(a),y=-.55+.77*sin(a);
      prostate.oval(j%2?0xd19176:0xe1a682,[s*x,y,.014],[.28,.186,.163],
        [s*(x+.22),y+.12*sin(a),.014],[.313,.216,.176],0xcb876f,s*a,17);
      for(let i=0;i<6;i++){
        const h=tau*i/6;
        prostate.oval(0x905049,[s*(x+.127*cos(h)),y+.08*sin(h),.16],[.036,.028,.021],
          [s*(x+.22+.127*cos(h)),y+.12*sin(a)+.08*sin(h),.17],[.035,.032,.023],0x8e4b46,0,8);
      }
    }
    for(let i=0;i<9;i++)prostate.tube(i%2?0xe2aa80:0x9c524c,(u,k)=>{
      const a=PI*(u-.5);
      return [s*(.41+.13*k+(.954+.161*k+.01*i)*cos(a)),-.55+(1+.15*k)*sin(a),-.014+.012*i];
    },.024,37,6);
  }
  const radius=(u:number,k:number)=>.188-.15*k*bell((u-.305)/.21)+.033*bell(u/.088);
  lumen.duct(path,radius,.107,0xc97765);
  const gland=prostate.mount(root,'Peripheral glands, stroma and outer capsule');
  const compress=lumen.mount(root,'Continuous bladder outlet and urethra');
  const nodules=cells(root,'Transition zone nodules',22,0xd18b61,22);
  const acini=cells(root,'Hyperplastic glandular spaces',110,0xfcd2a1,10);
  const flow=cells(root,'Voiding stream',21,urine);
  return (t:number)=>{
    const k=E(t,.15,.94),pinch=E(t,.34,.916);
    gland(k);compress(pinch);bladder(E(t,.685,1));
    for(let i=0;i<22;i++){
      const s=i<11?-1:1,u=.132+.034*(i%11),p=path(u,0);
      const a=E(t,.022+.131*rand(i),.69+.118*rand(i+18));
      const r=.048+a*(.184+.28*bell((u-.276)/.126))*(.84+.19*rand(i+12));
      const x=p[0]+s*(radius(u,pinch)+r+.109),y=p[1],z=.192+.042*sin(7*i);
      nodules(i,[x,y,z],r,r*.833,r*.668,.183*s);
      for(let j=0;j<5;j++){
        const h=tau*j/5+i;
        acini(i*5+j,[x+.62*r*cos(h),y+.47*r*sin(h),z+.518*r],.119*r,.074*r,.056*r,h);
      }
    }
    const volume=1-.68*pinch-.32*E(t,.94,1);
    for(let i=0;i<21;i++){
      const u=fract(2.01*t-.883*t*t+i/21);
      const transverse=Math.min(.074,.76*radius(u,pinch));
      const show=E(Math.min(u,1-u),0,.052)*E(volume,.88*rand(i+17),.88*rand(i+17)+.11);
      flow(i,path(u,0),show*transverse,show*.09,show*transverse);
    }
  };
}

export const mechanism:Mechanism={
  title:["Prostatın geçiş zonunda büyüme","Growth in the prostatic transition zone"],kind:'change',
  note:["Bu boyuna kesitte büyümenin akışa etkisi örnekleniyor. Prostat boyutu tek başına tıkanmanın şiddetini belirlemez.","This longitudinal section shows one possible effect on flow. Prostate size alone does not determine obstruction severity."],
  sources:[["NIDDK · Benign prostatic hyperplasia","https://www.niddk.nih.gov/health-information/urologic-diseases/prostate-problems/enlarged-prostate-benign-prostatic-hyperplasia"]],
  eye:[0.105,0.055,1],center:[0,0.08,0],size:[5,5.98],
  steps:[
    {at:0,title:["Mesane çıkışı","Bladder outlet"],
      text:["İşeme sırasında idrar, mesane boynundan prostat içindeki üretraya geçer.","During voiding, urine passes through the bladder neck into the prostatic urethra."],
      point:[0.006,0.423,0.148]},
    {at:0.25,title:["Geçiş zonu","Transition zone"],
      text:["Üretrayı çevreleyen geçiş zonunda bez ve destek dokusu hücreleri çoğalabilir.","Glandular and stromal cells can proliferate in the transition zone around the urethra."],
      point:[0.4763,-0.3219,0.1946]},
    {at:0.5,title:["Nodüler büyüme","Nodule enlargement"],
      text:["İyi huylu nodüller büyüdükçe çevredeki prostat dokusu dışa doğru yer değiştirir.","As benign nodules enlarge, surrounding prostate tissue is displaced outwards."],
      point:[-0.663,-0.4663,0.387]},
    {at:0.75,title:["Lümen daralır","Luminal narrowing"],
      text:["İki yandan bası üretra lümenini daraltır ve idrarın geçişine karşı direnci artırır.","Pressure from both sides narrows the urethral lumen and increases resistance to urine flow."],
      point:[0.05074,-0.4458,0.14179]},
    {at:1,title:["Boşalma zorlaşır","Impaired emptying"],
      text:["Bu örnekte akım zayıflar ve işeme sonunda mesanede bir miktar idrar kalır.","In this example flow weakens and some urine remains in the bladder after voiding."],
      point:[-0.0129,0.9332,-0.0829]},
  ],
  build,
};
