import type { Mechanism } from './types.ts';
import { Color } from 'three';
import { studio, mix, ease, cos, sin, pi, tau, hash, type P } from './shared/g01/tissue.ts';
import { specimen } from './shared/g01/atlas.ts';

export const mechanism: Mechanism = {
  title:["Böbrek arterlerinin altında aort anevrizması","Infrarenal aortic aneurysm"], kind:'change', atlas:true,
  note:["Atlas yüzeyinin yanında aynı bölgenin büyütülmüş temsili enine kesiti görülür. Genişleme ve lifler ölçüm değildir. Yırtılma gösterilmez.","The atlas is paired with an enlarged illustrative cross-section of the same region. Expansion and fibres are not measurements. Rupture is not shown."],
  sources:[["MSD Manual Professional","https://www.msdmanuals.com/professional/cardiovascular-disorders/diseases-of-the-aorta-and-its-branches/abdominal-aortic-aneurysms-aaa"]],
  center:[37,1067,-82], size:[216,224], eye:[-0.18,0.05,1],
  steps:[
    {at:0, title:["Böbrek arterleri","Renal arteries"],
      text:["İki böbrek arterinin aorttan ayrıldığı düzey genişlemenin üstünde kalır.","Both renal arteries arise above the segment that will dilate."], point:[26.1372,1062.2397,-77.2065]},
    {at:0.25, title:["Elastik destek","Elastic support"],
      text:["Kesitte duvarın elastik lif düzeni bozulur. Duvarın yük taşıma kapasitesi azalabilir.","The elastic network becomes disrupted in the section. The wall may lose some of its load-bearing capacity."], point:[102,1016,-76]},
    {at:0.5, title:["Çevresel genişleme","Circumferential expansion"],
      text:["Böbrek arterlerinin altında duvar tüm çevresi boyunca dışarı doğru yer değiştirir.","The wall expands around the full circumference below the renal arteries."], point:[26.76,1005.34,-56.14]},
    {at:0.75, title:["İğ biçimli kese","Fusiform sac"],
      text:["Genişleme ortada en belirgindir. Kese iki uçta daha dar aort segmentlerine geçer.","The bulge is widest in the middle and tapers towards narrower aorta at both ends."], point:[29.9962,996.3622,-71.7565]},
    {at:1, title:["Kalıcı çap artışı","Persistent enlargement"],
      text:["Nabız dalgası geçse de genişleme kalır. Kesitte açık lümen ile duvarın dış sınırı ayrı izlenir.","Enlargement persists between pulses. The section distinguishes the patent lumen from the outer wall."], point:[100.54,1031.13,-75.45]},
  ],
  build(root, parts) {
    const s=studio(root), add=specimen(s,parts);
    const damaged=new Color('#b57865');
    const growth=(t:number)=>.13*ease(t,.09,.28)+.43*ease(t,.26,.56)+.54*ease(t,.53,.98);
    const dilation=(t:number)=>growth(t)+.039*sin(29*t);
    // Section centres sampled from HRAF0732, 20 mm apart.
    const centres:P[]=[[10.3,969,-64.4],[13.9,989,-65.7],[17.2,1009,-69.4],[17.9,1029,-76.8],[16.8,1049,-82.4]];
    add(647,'#be5445');add(648,'#be5445');
    add(732,'#b64c43',1,([x,y,z],t,c)=>{
      if(y<=969||y>=1049)return [x,y,z];
      const h=(y-969)/20,i=Math.floor(h),a=centres[i],b=centres[i+1];
      const cx=mix(a[0],b[0],h-i),cz=mix(a[2],b[2],h-i);
      const w=sin(pi*h/4)**1.62;
      c.lerp(damaged,w*ease(t,.05,.86)*(.83+.1*sin(3*x)));
      const d=w*dilation(t);
      return [x+(x-cx)*d,y,z+(z-cz)*d];
    });
    const r=(t:number)=>15.8*(1+dilation(t));
    const thickness=(t:number)=>6.9-2.08*growth(t);
    const cross=(u:number,h:number,z:number,t:number):P=>{
      const a=tau*u,k=r(t)+h*thickness(t)+.57*sin(a*5)+.31*sin(9*a);
      return [101+k*cos(a),995+k*sin(a),z];
    };
    for(const [lo,hi,color] of [[0,.16,'#e8a084'],[.16,.71,'#b14c41'],[.71,1,'#d49270']] as const){
      s.sheet('Transverse wall layers',color,88,6,(u,v,t)=>cross(u,mix(lo,hi,v),-76,t));
      s.sheet('Deep cut',color,88,4,(u,v,t)=>cross(u,mix(lo,hi,v),-91,t));
    }
    for(const h of [0,1])s.sheet('Section edge',h?'#c87a62':'#943a38',88,8,(u,v,t)=>cross(u,h,-91+15*v,t));
    for(let j=0;j<3;j++)s.sweep('Elastic lamella','#f4c591',(u,t)=>
      .42*(1-.97*ease(t,.04,.25)*ease(sin(89*u+j*4)+.44*sin(65*u),-.2,.31)),
      (u,t)=>cross(u,.23+.201*j+.034*sin(14*pi*u),-75.76,t),146);
    s.cells('Red cells in the lumen','#af3837',64,(o,i,t)=>{
      const h=Math.sqrt(hash(i))*(r(t)-1.9);
      o.position.set(101+h*cos(i*2.4),995+h*sin(i*2.4),-91+12*((hash(i+42)+t*1.59)%1));
      o.scale.set(1.71,.8,1.71);o.rotation.set(i+t*4,i*4,i);
    },true);
    return s.pose;
  },
};
