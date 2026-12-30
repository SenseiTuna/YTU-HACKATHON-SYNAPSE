import type { Mechanism } from './types.ts';
import { studio, ease, pulse, sin, pi, mix, curve } from './shared/g01/tissue.ts';
import { artery } from './shared/g01.ts';

export const mechanism: Mechanism = {
  title:["LAD darlığı ve koroner akım rezervi","LAD stenosis and coronary flow reserve"], kind:'function',
  note:["LAD ve ön duvarın kesitinde farklı damar çapları okunabilmesi için büyütülmüştür. Mor alan geçici iskemiyi gösterir.","Vessel calibres are exaggerated in this section of the LAD and anterior wall. Purple indicates reversible ischaemia."],
  sources:[["NHLBI","https://www.nhlbi.nih.gov/health/coronary-heart-disease/causes"],["European Heart Journal","https://pmc.ncbi.nlm.nih.gov/articles/PMC4940452/"]],
  center:[0,0.1,-0.3], size:[7.65,5.65], eye:[0.05,0.09,1],
  steps:[
    {at:0, title:["Diyagonal dal","Diagonal branch"],
      text:["Sol ön inen arterden (LAD) ayrılan diyagonal dal, gösterilen darlık bölgesinin önündedir.","The diagonal branch leaves the left anterior descending artery (LAD) upstream of the site of narrowing."], point:[-2.604,0.189,0.159]},
    {at:0.25, title:["Sabit darlık","Fixed narrowing"],
      text:["Duvar içindeki plak LAD lümenini daraltır. Kan plağın üzerinden geçebilir.","Plaque in the LAD wall narrows the lumen. Blood can still pass over the plaque."], point:[0,1.758,0.064]},
    {at:0.5, title:["Dinlenme akımı","Resting flow"],
      text:["Darlığın ilerisindeki küçük damarlar genişleyerek istirahat akımını korumaya yardımcı olur.","Small vessels downstream dilate to help maintain resting flow."], point:[2.539,-0.442,0.467]},
    {at:0.75, title:["Eforla iskemi","Ischaemia on exertion"],
      text:["Ön duvarın oksijen ihtiyacı artar. Kalan genişleme kapasitesi ihtiyacı karşılamaya yetmez.","Oxygen demand rises in the anterior wall. The remaining capacity to dilate cannot meet this demand."], point:[0.3261,-1.6049,-0.2971]},
    {at:1, title:["Dinlenmeyle toparlanma","Recovery at rest"],
      text:["İhtiyaç azalınca iskemi geriler. Plak aynı yerde ve aynı boyuttadır.","As demand falls, ischaemia resolves. The plaque remains in place at the same size."], point:[1.044,-1.328,-0.199]},
  ],
  build(root) {
    const s=studio(root), work=(t:number)=>pulse(t,.5,.76,.98);
    const reserve=(t:number)=>ease(t,.22,.48)+.13*work(t);
    const {flow}=artery(s,(x,y,z)=>[x,y+1.43,z],t=>ease(t,0,.25),1.62,.05);
    s.stream('LAD flow','#ffc299',flow,23,.118,()=>1,t=>t*1.82,.052);
    for(let i=0;i<8;i++) {
      const y=-.45-i*.256;
      const muscle=s.sheet('Anterior myocardial fibres','#b0544c',44,16,(u,v,t)=>{
        const x=mix(-3.55,3.55,u),a=v*pi*2;
        const r=(.35+.038*sin(u*12+i))*(1+.09*work(t)*sin(t*48+i*.09));
        return [x,y+.071*sin(u*6+i*.32)+r*.499*sin(a),-.45+.12*sin(8*u+i*.21)+r*Math.cos(a)];
      });
      const colors=muscle.geometry.attributes.color;
      const base=colors.array.slice();
      s.drive(t=>{
        for(let j=0;j<colors.count;j++) {
          const x=j%45/44,f=work(t)*ease(x,.2,.58)*(.78+.22*sin(8*x+i));
          colors.setXYZ(j,base[j*3]*(1-.58*f),base[j*3+1]*(1-.02*f),base[j*3+2]*(1+1.47*f));
        }
        colors.needsUpdate=true;
      });
    }
    const diagonal=curve([[-2.57,.315,-.112],[-2.61,-.16,.11],[-2.17,-.84,.22],[-1.59,-1.64,.11],[-1.14,-2.28,-.303]]);
    s.sweep('Patent diagonal branch','#9b3536',u=>.18-.094*u,diagonal);
    s.stream('Diagonal supply','#ffbc8e',(u,t)=>{const p=diagonal(u,t);p[2]+=.16-.084*u;return p;},8,.062,()=>1);
    const trunk=curve([[2.83,.295,-.087],[2.67,.01,.26],[2.48,-.62,.29],[1.74,-1.16,.21],[.73,-2.26,-.326]]);
    const radius=(u:number,t:number)=>(.145+.098*reserve(t))*(1-.62*u);
    s.sweep('Distal resistance vessel','#a63639',radius,trunk);
    s.stream('Distal supply','#ffbe95',(u,t)=>{const p=trunk(u,t);p[2]+=radius(u,t);return p;},11,.061,
      t=>.86-.32*pulse(t,.12,.25,.48)+.14*reserve(t),t=>1.8*t+.12*ease(t,.5,.82));
    for(let i=0;i<5;i++){
      const u=.235+.127*i, p=trunk(u,0), side=i%2?1:-1;
      const twig=curve([p,[p[0]+side*.37,p[1]-.23,.17],[p[0]+side*.612,-1.51-.118*i,.087],[p[0]+side*.827,-2.27,-.342]]);
      s.sweep('Arteriolar bed','#b8423a',(v,t)=>(.056+.038*reserve(t))*(1-.7*v),twig);
    }
    return s.pose;
  },
};
