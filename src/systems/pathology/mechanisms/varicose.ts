import type { Mechanism } from './types.ts';
import { studio, ease, pulse, mix, sin, pi, type P } from './shared/g01/tissue.ts';
import { vein } from './shared/g01/vein.ts';

export const mechanism: Mechanism = {
  title:["Büyük safen vende reflü","Great saphenous reflux"], kind:'function',
  note:["Sağ bacağın yüzeyel veninde önce sağlam kapanış, ardından yetersiz kapanış örneği gösterilir. Kalıcı genişleme tek adımda oluşmaz.","The right superficial vein shows competent and then incomplete closure. Persistent dilatation develops over time, not in one stride."],
  sources:[["NHLBI","https://www.nhlbi.nih.gov/health/varicose-veins"]],
  center:[0.04,0,-0.21], size:[5.65,7.35], eye:[0.05,0.03,1],
  steps:[
    {at:0, title:["Kalbe doğru","Towards the heart"],
      text:["Baldır kaslarının pompaladığı kan yukarı ilerlerken kapak açılır.","As the calf pump promotes upward flow, the valve opens."], point:[-1.061,0.27,0.128]},
    {at:0.25, title:["Sağlam kapanış","Competent closure"],
      text:["Kas gevşediğinde yaprakçıkların kenarları buluşarak geri akımı sınırlar.","When the muscle relaxes the cusps meet, limiting backflow."], point:[-1.05,0.48,0.02]},
    {at:0.5, title:["Kapanma kusuru","Incomplete closure"],
      text:["Genişlemiş safen vende yaprakçıklar ortada bir aralık bırakır.","In the dilated saphenous vein the leaflets leave a central gap."], point:[-1.207,0.445,0.01]},
    {at:0.75, title:["Aşağı kaçış","Downward reflux"],
      text:["Gevşeme sırasında kan aralıktan ayağa doğru geri kaçabilir.","During relaxation, blood can leak back through the gap towards the foot."], point:[-1.166,-1.11,0.064]},
    {at:1, title:["Kıvrımlı yüzeyel dal","Tortuous tributary"],
      text:["Tekrarlayan basınç yükü yüzeyel dalın genişlemesi ve kıvrılmasıyla ilişkili olabilir.","Recurrent pressure loading can contribute to enlargement and twisting of the superficial tributary."], point:[1.64,-1.43,0.192]},
  ],
  build(root) {
    const s=studio(root);
    const late=(t:number)=>ease(t,.69,1),bad=(t:number)=>ease(t,.26,.52);
    const {x,radius}=vein(s,-1.05,t=>.225*bad(t),t=>.014+.55*(1-ease(t,0,.24))+.229*bad(t),
      (y,t)=>.106*sin(1.59*y)*bad(t));
    const path=(u:number,t:number):P=>{const y=mix(-3.45,3.45,u);return [x(y,t),y,.04];};
    s.stream('Proximal flow','#e2cbe0',path,18,.135,t=>1-ease(t,.08,.22),t=>1.85*t,.057);
    s.stream('Reflux','#efa486',(u,t)=>path(1-u,t),18,.124,t=>ease(t,.5,.71),t=>1.35*t,.043);
    const branch=(u:number,t:number):P=>{
      // Preserve a single continuous lumen. Keeping the axial coordinate
      // monotone prevents neighbouring turns folding into one another.
      const y=1.67-4.83*u,a=late(t),v=ease(u,0,.296);
      return [x(1.67,t)+radius(1.67,t)+.066+v*(1.346+a*.438*sin(11.87*u))+.141*sin(8*u),
        y+.095*sin(pi*u*2),-.109+.062*a*sin(11*u)];
    };
    const calibre=(u:number,t:number)=>.119+.021*sin(u*pi)+late(t)*(.128+.037*sin(25*u))*ease(u,.19,.39);
    s.sweep('Superficial tributary','#65547b',calibre,branch,94,[0,0,1],20);
    s.stream('Tributary reflux','#e9ac9e',(u,t)=>{const p=branch(u,t);p[2]+=calibre(u,t)+.012;return p;},
      13,.078,t=>ease(t,.62,.92),t=>1.24*t);
    for(let j=0;j<5;j++)s.sweep('Underlying skeletal muscle','#9e5049',u=>.12+.14*sin(pi*u),
      (u,t)=>[.53+j*.383+sin(pi*u)*(.28-.23*pulse(t,-.18,0,.28)),-3.18+u*(6.36-.64*pulse(t,-.18,0,.28)),-.94+.04*j]);
    return s.pose;
  },
};
