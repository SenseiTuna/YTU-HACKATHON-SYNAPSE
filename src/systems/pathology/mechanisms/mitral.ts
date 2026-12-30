import type { Mechanism } from './types.ts';
import { studio, type P, mix, sin, cos, pi, ease, pulse, lerp } from './shared/g01/tissue.ts';
import { ventricle, outlet } from './shared/g01/chamber.ts';

export const mechanism: Mechanism = {
  title:["Arka mitral yaprakçık prolapsusu","Posterior mitral leaflet prolapse"], kind:'function',
  note:["Uzun eksen kesitinde ön taraf ve aort soldadır. Bu örnekte kordalar uzamıştır. İzler kaçak hacmini ölçmez.","In this long-axis section the aorta and anterior side are on the left. This example has elongated chordae. Traces do not quantify regurgitation."],
  sources:[["American Heart Association","https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-mitral-valve-regurgitation"],["European Heart Journal","https://pubmed.ncbi.nlm.nih.gov/2598943/"]],
  center:[-0.03,-0.06,-0.4], size:[5.26,6.57], eye:[0.005,0.055,1],
  steps:[
    {at:0, title:["Diyastolik doluş","Diastolic filling"],
      text:["Mitral kapak açılır ve sol kulakçıktan sol karıncığa kan geçer.","The mitral valve opens and blood passes from the left atrium to the left ventricle."], point:[0.5,0.31,0.05]},
    {at:0.25, title:["Yaprakçıklar yaklaşır","Leaflets approach"],
      text:["Karıncık basıncı yükselir. Papiller kaslara bağlı kordalar yaprakçık hareketini sınırlar.","Ventricular pressure rises. Chordae attached to the papillary muscles restrain leaflet motion."], point:[0.96,0.04,-0.11]},
    {at:0.5, title:["Arka yaprakçık sarkar","Posterior prolapse"],
      text:["Uzamış kordalar arka yaprakçığın bir bölümünü tutamaz. Kenarlar sistolde tam birleşmez.","Elongated chordae allow part of the posterior leaflet to prolapse. The edges fail to meet in systole."], point:[0.91,1.02,0.02]},
    {at:0.75, title:["İki yönde akım","Two flow paths"],
      text:["Kanın bir kısmı aorta atılırken bir kısmı aralıktan öne, sol kulakçığa doğru kaçar.","Some blood enters the aorta while an eccentric jet travels anteriorly through the gap into the left atrium."], point:[0.21,1.59,0.09]},
    {at:1, title:["Yeniden doluş","Refilling"],
      text:["Diyastolde geri kaçan hacim de karıncığa döner. Süreğen kaçak her iki boşlukta hacim yükü yaratabilir.","In the next diastole the regurgitated volume returns to the ventricle. Chronic leakage can volume-load both chambers."], point:[0.48,-0.51,0.08]},
  ],
  build(root) {
    const s=studio(root);
    const closing=(t:number)=>ease(t,.049,.3)*(1-ease(t,.79,.96));
    const prolapse=(t:number)=>ease(t,.21,.49)*(1-ease(t,.755,.91));
    const contraction=(t:number)=>ease(t,.22,.74)*(1-ease(t,.8,1));
    const eject=(t:number)=>ease(t,.31,.45)*(1-ease(t,.75,.823));
    const {pap}=ventricle(s,0,.63,1.52,3.42,contraction);
    outlet(s,-1,.63,.52,2.34,eject,-.47);
    function atrium(u:number,v:number,t:number,h:number):P{
      const a=pi*v, y=.63+2.26*u, q=Math.sqrt(Math.max(0,1-u**3));
      const r=q*(1+.196*sin(pi*u)+.148*prolapse(t)*sin(pi*u)+h);
      return [.52+.19*u+cos(a)*r,y+h*u,-sin(a)*r];
    }
    for(const h of [0,.154])s.sheet('Left atrium',h?'#ac534a':'#813e3e',42,26,(u,v,t)=>atrium(u,v,t,h));
    for(const v of [0,1])s.sheet('Atrial myocardium','#d98971',40,5,(u,w,t)=>atrium(u,v,t,w*.154));
    for(const side of [-1,1]){
      const posterior=side>0;
      const leaflet=(u:number,v:number,t:number):P=>{
        const d=closing(t),p=prolapse(t)*(1-v*v)**2;
        const anchor=.52+side*(1-.63*v*v);
        const edge=.688+side*(.029+.485*(1-d)+.111*p);
        const y=.63-(1-d)*(posterior?.64:.91)+d*(.055+(posterior?.297*p:0));
        const arch=sin(pi*u)*(posterior?.051+.225*p:.077)*d;
        return [mix(anchor,mix(edge,anchor,v**3),u),mix(.63,y,u*(1-v**3))+arch,-.85*v];
      };
      s.sheet(posterior?'Posterior leaflet':'Anterior leaflet','#e9bd98',36,16,leaflet);
      s.sweep('Leaflet edge','#ffe0b6',.036,(u,t)=>leaflet(u,0,t),24);
      for(let j=0;j<6;j++)s.sweep('Chordae tendineae','#e5c3a1',.014,(u,t)=>{
        const p=lerp(pap(side,1,t),leaflet(.61+.36*(j%3)/2,.064+.109*j,t),u);
        p[0]+=side*sin(pi*u)*(.031+.064*(1-closing(t))+.024*j);return p;
      },15);
    }
    s.stream('Mitral inflow','#f4bf9c',[[.44,2.45,.08],[.49,.6,.081],[.5,-.55,.08],[.25,-1.98,.09]],16,.127,
      t=>.8*(1-ease(t,.049,.217))+1.12*ease(t,.87,.964),t=>1.89*t,.104);
    s.stream('Aortic outflow','#ffd292',[[-.54,-1.53,.072],[-.85,-.06,.064],[-1.02,.66,.072],[-1.45,2.91,.07]],15,.112,eject,t=>1.49*t,.072);
    s.stream('Anterior regurgitant jet','#f99b75',[[.54,-.82,.086],[.691,.68,.086],[.59,1.04,.092],[.12,1.65,.103],[-.12,2.19,.12]],16,.093,
      t=>pulse(t,.284,.581,.84)+.56*pulse(t,.62,.75,.812),t=>2.29*t,.029);
    return s.pose;
  },
};
