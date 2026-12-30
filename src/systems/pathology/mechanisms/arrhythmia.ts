import type { Mechanism } from './types.ts';
import { Color } from 'three';
import { studio, ease, sin, cos, pulse, curve, type P } from './shared/g01/tissue.ts';
import { specimen } from './shared/g01/atlas.ts';

export const mechanism: Mechanism = {
  title:["Atriyal fibrilasyonda uyarı yayılımı","Electrical activation in atrial fibrillation"], kind:'function', atlas:true,
  note:["Arkadan görünüm. Altın renkli dalgalar elektriksel uyarıyı temsil eder. Tetikleyici örnektir. Son ışık alanı, derindeki AV bileşkenin arka yüzeye izdüşümüdür.","Posterior view. Gold waves represent electrical activation. The trigger is one example. The final highlight projects the deeper AV junction onto the posterior surface."],
  sources:[["ACC/AHA/ACCP/HRS","https://pmc.ncbi.nlm.nih.gov/articles/PMC11095842/"]],
  center:[4,1241,-77], size:[106,114], eye:[0.09,0.16,-1],
  steps:[
    {at:0, title:["Düzenli uyarı","Coordinated activation"],
      text:["Sinüs ritminde sağ kulakçıktan başlayan uyarı iki kulakçığı düzenli biçimde etkinleştirir.","In sinus rhythm an impulse beginning in the right atrium activates both atria in sequence."], point:[-12.45,1240.2,-87]},
    {at:0.25, title:["Erken uyarı","Premature impulse"],
      text:["Bu örnekte sol alt pulmoner ven ağzı yakınında erken bir elektriksel uyarı doğar.","A premature impulse arises near the left inferior pulmonary vein opening in this example."], point:[23.18,1263.32,-111.02]},
    {at:0.5, title:["Birden çok dalga","Multiple wavefronts"],
      text:["Uyarı farklı yönlere ayrılır. Kulakçık kasında birbirini izleyen düzensiz dalgalar oluşur.","Activation splits in different directions. Irregular waves follow one another across atrial muscle."], point:[11,1260,-108]},
    {at:0.75, title:["Eşgüdüm kaybı","Loss of coordination"],
      text:["Kulakçıklar birlikte kasılamaz. Düzenli kulakçık kasılmasının doluşa katkısı azalır.","The atria no longer contract together. The coordinated atrial contribution to ventricular filling is reduced."], point:[-5,1250,-108]},
    {at:1, title:["Düzensiz iletim","Irregular conduction"],
      text:["Uyarıların yalnız bir kısmı atriyoventriküler düğümü geçer. Karıncık atımları arasındaki süre değişir.","Only some impulses traverse the atrioventricular node. Intervals between ventricular beats vary."], point:[5.7,1236.1,-105.6]},
  ],
  build(root, parts) {
    const s=studio(root),add=specimen(s,parts);
    const gold=new Color('#ffcf75');
    const ectopic=(t:number)=>pulse(t,.14,.25,.43),disorder=(t:number)=>ease(t,.27,.65);
    for(const id of [702,703,704])add(id,'#81556b');
    add(705,'#885268',1,([x,y,z],t,c)=>{
      c.lerp(gold,ectopic(t)*(1-ease(x,23,36)));return [x,y,z];
    });
    // Projection of the deep junction on the visible atrial mesh. A separate
    // sphere at the nodal depth would be obscured by posterior myocardium.
    const conduction=(t:number)=>pulse(t,.61,.655,.697)+pulse(t,.714,.76,.782)+pulse(t,.87,.914,.94)+ease(t,.96,.998);
    const highlight=new Color('#fff0b6');
    for(const id of [616,618])add(id,id===616?'#a94f44':'#974648',1,([x,y,z],t,c)=>{
      const d=disorder(t);
      const r=Math.hypot(x+20,y-1260,z+66),origin=Math.hypot(x-22,y-1263,z+109);
      const wave=pulse(r-244*t,15,32,43)*(1-ease(t,.14,.26));
      const local=pulse(origin-(t-.23)*148,-6,1,11)*ease(t,.15,.25);
      const broken=sin(.37*origin-t*57+2*sin(y*.28+t*13)+sin(x*.34))+cos(.41*x+.18*z+38*t);
      c.lerp(gold,Math.min(1,.91*wave+local+.89*d*ease(broken,.77,1.85)));
      const junction=1-ease(Math.hypot(x-5.6,y-1236,z+105),2.1,8.4);
      c.lerp(highlight,junction*conduction(t));
      const k=.068*(1-d)*pulse(t,-.14,.06,.19)+.012*d*broken;
      const f=k*(1-ease(y,1251,1262));
      return [x+(5-x)*f,y+(1254-y)*f,z+(-80-z)*f];
    });
    const paths:P[][]=[
      [[29,1263,-111],[22,1263,-109.7],[18,1263,-108.9],[14,1263,-108.5],[10,1260,-108.8],[2,1263,-107.8],[-4,1269,-104.2],[6,1274,-103.7],[15,1272,-105.6]],
      [[18,1263,-108.9],[16,1261,-108.6],[15,1254,-107.7],[7,1248,-108.3],[-4,1250,-108.4],[-8,1254,-110.5]],
      [[7,1248,-108.3],[1,1243.6,-104.3],[3.7,1240.2,-106.5],[5.7,1236.1,-106.1]]];
    paths.forEach((points,i)=>{
      const f=curve(points);
      s.sweep('Moving activation front','#ffcd73',(u,t)=>{
        const q=((t-.185-i*.081)*(2.76+i*.21)+2)%1;
        return ease(t,.18+i*.08,.26+i*.13)*(.25+1.04*pulse(u-q,-.43,-.05,.095));
      },f,58);
    });
    return s.pose;
  },
};
