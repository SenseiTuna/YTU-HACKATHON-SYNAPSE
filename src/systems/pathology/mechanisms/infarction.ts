import type { Mechanism } from './types.ts';
import { Color } from 'three';
import { studio, curve, ease, sin, cos, pi, tau, hash, type P } from './shared/g01/tissue.ts';
import { specimen } from './shared/g01/atlas.ts';

export const mechanism: Mechanism = {
  title:["Orta LAD tıkanması ve ön duvar enfarktüsü","Mid-LAD occlusion and anterior infarction"], kind:'change', atlas:true,
  note:["Büyütülmüş kesit plak ve trombüsü gösterir. Mor alan kanlanma kaybının yaklaşık bölgesidir. Hücre ölümü yüzey renginden ölçülemez.","The enlargement shows plaque and thrombus. Purple marks an approximate zone of lost perfusion. Surface colour cannot quantify cell death."],
  sources:[["Annals of Noninvasive Electrocardiology","https://pmc.ncbi.nlm.nih.gov/articles/PMC6932179/"],["Heart Failure Clinics","https://pmc.ncbi.nlm.nih.gov/articles/PMC2704908/"]],
  center:[72,1237,-61], size:[167,122], eye:[0.66,0.13,1],
  steps:[
    {at:0, title:["Diyagonal dal açık","Patent diagonal branch"],
      text:["Plak, diyagonal dalın ayrıldığı noktanın ilerisindedir. Sol ön inen arterde (LAD) akım sürer.","Plaque lies downstream of the diagonal branch. Flow continues through the left anterior descending artery (LAD)."], point:[68.61,1267.12,-43.08]},
    {at:0.25, title:["Plak yüzeyi bozulur","Plaque disruption"],
      text:["Bu örnekte fibröz başlık yırtılır. Trombositler açığa çıkan yüzeye tutunur.","In this example the fibrous cap ruptures. Platelets adhere to the exposed surface."], point:[130.78,1252.15,-80.81]},
    {at:0.5, title:["Akut tıkanma","Acute occlusion"],
      text:["Büyüyen trombüs LAD akımını keser. Daha önce ayrılan diyagonal dal açık kalır.","An expanding thrombus interrupts LAD flow. The upstream diagonal branch stays open."], point:[71.4783,1244.9565,-28.1417]},
    {at:0.75, title:["Bölgesel kasılma kaybı","Regional dysfunction"],
      text:["Kanlanması azalan ön duvar ve kalp ucu, çevredeki kas kadar güçlü kasılamaz.","The poorly perfused anterior and apical myocardium contracts less than adjacent muscle."], point:[91.81,1221.36,-26.25]},
    {at:1, title:["Uzamış iskemi","Prolonged ischaemia"],
      text:["Kanlanma düzelmezse hücre ölümü iç tabakadan dışa yayılabilir. Etki alanı kollateral akıma da bağlıdır.","Without reperfusion, cell death can spread outwards from the subendocardium. Collateral flow influences the extent."], point:[109.16,1209.81,-38.11]},
  ],
  build(root, parts) {
    const s=studio(root),add=specimen(s,parts);
    const tear=(t:number)=>ease(t,.04,.25), occlusion=(t:number)=>ease(t,.24,.5);
    const ischemia=(t:number)=>ease(t,.44,.73),injury=(t:number)=>ease(t,.72,1);
    const dusk=new Color('#754d6a'),pale=new Color('#9c8385'),stagnant=new Color('#593545');
    const beat=(t:number)=>.5+.5*sin(26*t);
    // Apply the same regional strain to the wall, LAD and its intraluminal trace.
    const motion=([x,y,z]:P,t:number):P=>{
      const w=1-ease(Math.hypot((x-95)/29,(y-1216)/29,(z+38)/34),.51,1.22);
      const k=.128*beat(t)*(1-w*ischemia(t))*(1-ease(y,1230,1260));
      return [x+(66-x)*k,y+(1248-y)*k,z+(-66-z)*k];
    };
    add(617,'#b85243',1,([x,y,z],t,c)=>{
      const w=1-ease(Math.hypot((x-95)/29,(y-1216)/29,(z+38)/34),.51,1.22);
      c.lerp(dusk,w*ischemia(t)).lerp(pale,w*w*injury(t)*(.76+.12*sin(x)));
      return motion([x,y,z],t);
    });
    add(619,'#964942',.26,motion);
    for(const id of [718,720,721])add(id,'#a63431');
    add(719,'#b7342a',.67,motion);
    add(717,'#c74233',.59,([x,y,z],t,c)=>{
      c.lerp(stagnant,occlusion(t)*(1-ease(y,1242,1246)));return motion([x,y,z],t);
    });
    const upstream:P[]=[[68.1,1258,-35.2],[68.5,1255,-33],[69,1252,-31.3],[70.5,1248,-29.2]];
    const distal:P[]=[[71.7,1245,-27.8],[73.1,1242,-26.5],[75.6,1238,-25.2],[78.9,1233,-24.2],[81.6,1228,-23.4],
      [84,1222,-23.1],[86.9,1216,-23.8],[89.3,1210,-25.1],[90.6,1205,-26.9]];
    const attached=(path:P[])=>{
      const line=curve(path);return (u:number,t:number)=>motion(line(u,t),t);
    };
    s.stream('LAD before thrombus','#ffcea0',attached(upstream),6,.67,t=>1-.88*occlusion(t));
    s.stream('Distal LAD flow','#ffdaac',attached(distal),15,.69,t=>1-occlusion(t));
    s.stream('Diagonal flow','#ffdaac',attached([[68,1267,-44],[72,1266.8,-46.6],[80,1264.9,-52.1],[88,1260.7,-62.5],[95,1253.2,-73.5]]),13,.66,()=>1);
    s.cells('Occlusive thrombus','#782337',38,(o,i,t)=>{
      const y=2.18*sin(i);
      o.position.set(...motion([71.7-.35*y+.59*cos(7*i),1245+y,-27.8-.37*y+.64*sin(i*2.4)],t));o.scale.setScalar(.83*occlusion(t));
    });
    // Magnified cross-section, oriented towards the initial camera.
    const cut=(x:number,y:number,z:number):P=>[130+.835*x+.55*z,1257+y,-84-.55*x+.835*z];
    for(const [r1,r2,color] of [[14,15,'#f2b9a1'],[15,18.7,'#ae4c3e'],[18.7,20,'#df8d68']] as const)
      s.sheet('Coronary cross section',color,70,6,(u,v)=>cut((r1+(r2-r1)*v)*cos(tau*u),(r1+(r2-r1)*v)*sin(tau*u),0),false);
    for(const r of [14,20])s.sheet('Coronary wall',r===14?'#7f302d':'#bb6a53',62,5,(u,v)=>cut(r*cos(tau*u),r*sin(tau*u),-8*v),false);
    const plaque=(u:number,v:number,t:number):P=>{
      const x=13.45*(2*u-1),y=-Math.sqrt(14**2-x*x)+v*(9.5-2.26*tear(t)*Math.exp(-.37*x*x))*sin(pi*u)**.84;
      return cut(x,y,.38);
    };
    s.sheet('Plaque core','#e3a449',54,12,plaque);
    for(const dir of [-1,1])s.sweep('Disrupted cap','#ffe0a7',.73,(u,t)=>plaque(.5+dir*(.499*u+.081*tear(t)*(1-u)),1,t));
    // Occlusion must cover the lateral recesses beside the plaque too.
    s.sheet('Occlusive clot base','#752034',46,18,(u,v,t)=>{
      const d=occlusion(t),x=(2*u-1)*13.97*d,edge=Math.sqrt(14**2-x*x);
      const floor=-edge+9.46*Math.max(0,cos(pi*x/26.9))**.84;
      const q=1.76*(1-d)+d*edge;
      return cut(x,(1-v)*floor+v*(floor+d*(q-floor)),.49+.11*sin(u*37+v*18));
    });
    s.cells('Platelet and fibrin mass','#832132',184,(o,i,t)=>{
      const r=Math.sqrt(hash(i)),d=occlusion(t);
      const k=ease(t,.125,.25);
      const x=r*cos(i*2.4)*(1.4+10.39*d),y=-5.56+8.49*d+r*sin(i*2.4)*(1.21+7.65*d);
      o.position.set(...cut(x,y,.45+hash(i+6)*1.95));o.scale.setScalar(k*(.72+d*1.41));
    });
    return s.pose;
  },
};
