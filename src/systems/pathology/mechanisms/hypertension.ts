import type { Mechanism } from './types.ts';
import { studio, ease, sin, cos, pi, tau, mix, pulse, type P } from './shared/g01/tissue.ts';

export const mechanism: Mechanism = {
  title:["Basınç yükü ve sol karıncık hipertrofisi","Pressure load and left ventricular hypertrophy"], kind:'change',
  note:["Papiller kas düzeyindeki kısa eksen kesiti hem atım içi hareketi hem uzun dönem uyumu karşılaştırır. Bu yanıt her hastada gelişmez.","A short-axis section at papillary level compares movement within a beat and long-term adaptation. This response does not occur in everyone."],
  sources:[["American Heart Association","https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/what-is-left-ventricular-hypertrophy-lvh"]],
  center:[-0.38,0,-0.47], size:[7.58,5.77], eye:[0.047,0.11,1],
  steps:[
    {at:0, title:["Diyastolik kesit","Diastolic section"],
      text:["Yuvarlak sol karıncık boşluğunda iki papiller kas, septumun karşı yanında hilal biçimli sağ karıncık görülür.","The round left ventricular cavity contains two papillary muscles. Across the septum is the crescent-shaped right ventricle."], point:[1.35,1.02,0.02]},
    {at:0.25, title:["Yüksek ard yük","Increased afterload"],
      text:["Sol karıncık yüksek aort basıncını aşmak için daha fazla basınç üretir. Sistolde boşluk daralır.","The left ventricle must generate more pressure to overcome high aortic pressure. Its cavity narrows in systole."], point:[2.06,-0.32,0.03]},
    {at:0.5, title:["Uzun süreli uyum","Long-term adaptation"],
      text:["Süreğen basınç yükü kas hücrelerinin enine büyümesine yol açabilir. Duvar diyastolde de kalınlaşır.","Sustained pressure loading can increase myocyte width. Wall thickness rises even in diastole."], point:[0.24,-1.96,0.04]},
    {at:0.75, title:["Konsantrik hipertrofi","Concentric hypertrophy"],
      text:["Serbest duvar ve septum kalınlaşır. Kasılma sırasında küçük boşluk daha da daralır.","The free wall and septum thicken. The smaller cavity narrows further during contraction."], point:[-1.17,0.25,0.04]},
    {at:1, title:["Kısıtlı doluş","Impaired filling"],
      text:["Gevşeyen karıncık başlangıçtaki kadar genişleyemez. Ejeksiyon fraksiyonu korunsa bile doluş basıncı yükselebilir.","The relaxing ventricle expands less than at baseline. Filling pressure can rise despite a preserved ejection fraction."], point:[0.431,-0.059,-1.24]},
  ],
  build(root) {
    const s=studio(root);
    const beat=(t:number)=>pulse(t,.025,.25,.438)+pulse(t,.53,.75,1);
    const growth=(t:number)=>ease(t,.274,.735);
    const cavity=(t:number)=>1.75-.552*growth(t)-(.449-.096*growth(t))*beat(t);
    const lv=(a:number,h:number,z:number,t:number):P=>{
      const r=mix(cavity(t),2.43+.071*growth(t)-.124*beat(t),h)+.061*sin(3*a)+.035*sin(7*a+z*1.5);
      return [.55+r*cos(a),r*.984*sin(a),z];
    };
    for(const [lo,hi,c] of [[0,.055,'#efb592'],[.055,.27,'#b44e41'],[.27,.77,'#a1403c'],[.77,.947,'#b75545'],[.947,1,'#df9871']] as const)
      s.sheet('LV myocardial layers',c,96,11,(u,v,t)=>lv(u*tau,mix(lo,hi,v),.022*sin(v*pi),t),true,.104);
    for(const h of [0,1])s.sheet('LV longitudinal surface',h?'#993934':'#833534',92,15,(u,v,t)=>lv(tau*u,h,-v*1.38,t));
    s.sheet('Blood pool','#742736',72,12,(u,v,t)=>{const p=lv(tau*u,0,-1.24,t);return [mix(.55,p[0],v),p[1]*v,p[2]];});
    for(let i=0;i<9;i++)s.sweep('Circumferential fibres',i%2?'#c3654e':'#d3795a',(_u,t)=>.011+.008*growth(t),
      (u,t)=>lv(u*tau,.137+.085*i+.018*sin(12*pi*u+i),.019,t),96);
    for(let i=0;i<17;i++)s.sweep('Endocardial trabeculae','#bd5b47',u=>.024+.065*sin(pi*u),
      (u,t)=>lv(i*tau/17+.12*sin(u*4+i),-.073*sin(pi*u),-1.27+1.27*u,t),14,[0,1,0]);
    for(const a of [.905,-1.39]){
      for(const off of [-.081,.095])s.sweep('Papillary muscle','#c16551',(u,t)=>(.19+.062*growth(t))*(1+.26*sin(u*pi))*Math.sqrt(1-u**14),
        (u,t)=>{
          const p=lv(a+off,0,-1.29+u*1.382,t);
          const d=(.13+.41*u)*(1-.21*beat(t));
          return [p[0]-cos(a)*d,p[1]-sin(a)*d,p[2]];
        },25,[0,1,0],18);
    }
    const rv=(u:number,h:number,z:number,t:number):P=>{
      const a=pi+(u-.5)*2.04,p=lv(a,1,z,t),b=sin(pi*u)**.82;
      return [p[0]-b*(1.56+.34*h-.19*beat(t)),p[1]*(1+.22*b),z];
    };
    s.sheet('RV cavity','#703844',54,14,(u,v,t)=>{
      const p=lv(pi+(u-.5)*2.04,1,-1.24,t),q=rv(u,0,-1.24,t);
      return [mix(p[0],q[0],v),mix(p[1],q[1],v),-1.24];
    });
    s.sheet('RV free wall','#be6851',54,9,(u,v,t)=>rv(u,v,0,t));
    for(const h of [0,1])s.sheet('RV lining','#933d38',54,9,(u,v,t)=>rv(u,h,-1.38*v,t));
    return s.pose;
  },
};
