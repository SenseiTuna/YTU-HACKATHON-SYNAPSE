import { Color } from 'three';
import type { Mechanism } from './types.ts';
import { studio, sin, pi, mix, curve, ease, pulse, hash } from './shared/g01/tissue.ts';
import { artery } from './shared/g01.ts';

export const mechanism: Mechanism = {
  title:["Femoral darlık ve yürüyüş","Femoral stenosis during walking"], kind:'function',
  note:["Sol uyluk damarı ve beslediği baldır kasları farklı ölçeklerdedir. Kas rengindeki değişim oksijen açığını temsil eder.","The left thigh artery and downstream calf muscle bed are shown at different scales. Muscle colour represents an oxygen deficit."],
  sources:[["NHLBI","https://www.nhlbi.nih.gov/health/peripheral-artery-disease"],["American Heart Association","https://www.heart.org/en/health-topics/peripheral-artery-disease/symptoms-of-pad"]],
  center:[-0.02,0,-0.28], size:[6.55,7.58], eye:[0.08,0.01,1],
  steps:[
    {at:0, title:["Daralmış femoral arter","Femoral narrowing"],
      text:["Sabit plak uyluk atardamarındaki geçişi daraltır. Kan diz yönüne akmaya devam eder.","Fixed plaque narrows the thigh artery. Blood continues towards the knee."], point:[-1.17,1.22,0.052]},
    {at:0.25, title:["İstirahatte beslenme","Supply at rest"],
      text:["Darlığın ilerisindeki akım, dinlenen baldır kasının ihtiyacını karşılayabilir.","Downstream flow can meet the needs of resting calf muscle."], point:[0.742,-2.319,0.354]},
    {at:0.5, title:["Yürüyüş","Walking"],
      text:["Kas lifleri kasılıp kısalır. Küçük damarlar artan oksijen ihtiyacına yanıt olarak genişler.","Muscle fibres contract and shorten. Small vessels dilate in response to rising oxygen demand."], point:[1.6253,-1.51,-0.251]},
    {at:0.75, title:["Kladikasyo","Claudication"],
      text:["Akım yeterince artamazsa çalışan kas iskemik hâle gelir ve ağrıyabilir.","If flow cannot increase enough, active muscle becomes ischaemic and may ache."], point:[2.67,-1.15,-0.105]},
    {at:1, title:["Yürüyüşe ara","Rest after walking"],
      text:["Kas gevşeyince oksijen ihtiyacı düşer ve ağrı hafifleyebilir. Darlık sürer.","Relaxation lowers oxygen demand and may ease the pain. The stenosis persists."], point:[1.417,-1.184,-0.252]},
  ],
  build(root) {
    const s=studio(root), dusky=new Color('#733f6d');
    const active=(t:number)=>ease(t,.24,.47)*(1-ease(t,.77,.98));
    const deficit=(t:number)=>pulse(t,.47,.76,1);
    const {flow}=artery(s,(x,y,z)=>[-1.46+y,-x,z],()=>1,1.63,-1.24,1.45);
    s.stream('Distal arterial flow','#ffc39a',flow,21,.123,()=>1,t=>1.4*t+.18*ease(t,.32,.79),.064);
    const fascicle=(i:number,u:number,t:number):[number,number,number]=>{
      const c=active(t)*(.7+.24*sin(39*t+i*.29)),p=sin(pi*u);
      return [.38+i*.36+p*(.31+.25*c),-3.08+u*(5.67-.8*c)+.17*sin(i),-.49+.14*sin(4*u+i)];
    };
    for(let i=0;i<7;i++){
      const bundle=s.sweep('Calf muscle fascicle','#b35648',(u,t)=>(.07+.179*sin(pi*u))*(1+.24*active(t)),(u,t)=>fascicle(i,u,t),44,[0,0,1],16);
      s.drive(t=>bundle.material.color.set('#b35648').lerp(dusky,deficit(t)*(.64+.36*hash(i))));
      for(const j of [-1,1])s.sweep('Perimysium','#e19a7c',.018,(u,t)=>{
        const p=fascicle(i,u,t);p[0]+=.08*j*sin(u*pi);p[2]+=.068+.2*sin(pi*u)*(1+.22*active(t));return p;
      });
    }
    const feeder=curve([[-.318,-2.36,-.124],[.13,-2.54,.12],[.91,-2.35,.24],[2.27,-2.44,.21],[2.75,-2.41,-.28]]);
    s.sweep('Distal arterial branch','#9a3336',u=>.15-.08*ease(u,.72,1),feeder,42);
    for(let i=0;i<5;i++){
      // Fix each origin to the actual parent vessel and the distal end
      // to the contracting muscle rather than an independent plane.
      const a=feeder(.36+.118*i,0);
      const path=(u:number,t:number):[number,number,number]=>{
        const b=fascicle(Math.round(i*1.5),.844,t);
        return [mix(a[0],b[0],u)+.062*(sin(12*u+i)-sin(i))+.187*sin(pi*u),
          mix(a[1],b[1],u),mix(a[2],b[2],ease(u,.745,1))+.045*sin(8*u)];
      };
      const radius=(u:number,t:number)=>(.061+.042*active(t))*(1-.61*u);
      s.sweep('Intramuscular arteriole','#a93638',radius,path,38);
      s.stream('Calf perfusion','#ffc197',(u,t)=>{const p=path(u,t);p[2]+=radius(u,t);return p;},9,.041,
        t=>.78+.19*ease(t,0,.25)+.16*active(t),t=>1.4*t+.14*ease(t,.31,.8));
    }
    return s.pose;
  },
};
