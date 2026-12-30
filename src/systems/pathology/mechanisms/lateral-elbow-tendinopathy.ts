import type { Mechanism } from './types.ts';
import * as T from 'three';
import {pigment, ramp, bell, cable, curve, pulse, native, warp, ellipsoid, sin, cos} from './shared/g06.ts';

export const mechanism:Mechanism = {
  atlas:true, kind:'change',
  title:["ECRB tendonunda yük ve lif düzeni","Load and fibre alignment in the ECRB tendon"],
  note:["Sağ dirsekteki lif ve damarlar büyütülmüş örneklerdir. Her tendinopatide aynı değişiklikler veya tam kopma görülmez.","Enlarged illustrative fibres and vessels in a right elbow. Features vary, and tendinopathy does not imply rupture."],
  sources:[
    ["AAOS","https://orthoinfo.aaos.org/en/diseases--conditions/tennis-elbow-lateral-epicondylitis/"],
    ["Clinics in Shoulder and Elbow","https://pmc.ncbi.nlm.nih.gov/articles/PMC7714311/"],
  ],
  eye:[-1,0.03,-0.55],center:[-217,1122,-35],size:[91,100],
  steps:[
    {at:0, point:[-232,1152,-45], title:["Ortak başlangıç","Common origin"],
      text:["Kısa radiyal el bileği ekstansörü (ECRB), lateral epikondildeki ortak ekstansör tendona katılır.","Extensor carpi radialis brevis (ECRB) shares the common extensor origin at the lateral epicondyle."]},
    {at:0.25, point:[-242.41,1114.36,-45.99], title:["Çekiş","Tension"],
      text:["El bileğini geriye kaldırırken oluşan çekiş dirsekteki bağlantıya kadar iletilir.","Wrist extension loads the tendon all the way to its elbow attachment."]},
    {at:0.5, point:[-238,1135,-47], title:["Düzensiz lifler","Disordered fibres"],
      text:["Tekrarlayan yüklerle ilişkili bu örnekte bazı kollajen demetleri paralel dizilimini kaybediyor.","In this example associated with repeated loading, some collagen bundles lose their parallel alignment."]},
    {at:0.75, point:[-239,1140,-48], title:["Yerel kalınlaşma","Local thickening"],
      text:["Demetler arasındaki matriks değişirken kemiğe yakın tendon kalınlaşabilir.","As the matrix between bundles changes, the tendon near the bone may thicken."]},
    {at:1, point:[-239.3,1138.59,-43.51], title:["Küçük damarlar","Small vessels"],
      text:["Değişmiş dokuya küçük damarlar uzanabilir. Liflerin bir bölümü hâlâ kemiğe bağlıdır.","Small vessels can extend into altered tissue. Some fibres remain attached to bone."]},
  ],
  build(root,parts) {
    for(const id of ['FJ3368','FJ3349','FJ3391'])native(root,parts,id,0xe1cfb4,1,[1075,1168]);
    const ecrb=native(root,parts,'FJ1489',0xb15b46,1,[1075,1168]);
    pigment(ecrb,0xb15b46,0xdac1a2,(_x,y)=>ramp(y,1095,1142));
    const strain=(p:T.Vector3,t:number)=>{
      const w=ellipsoid((p.x+236)/19,(p.y-1134)/23,(p.z+45)/17);
      const k=ramp(t,.47,.84)*w;
      p.x+=k*(.35*(p.x+234)-2.25);
      p.z+=k*(.38*(p.z+45)-1.32);
      p.y+=3.15*pulse(t,0,.53)*ramp(1154-p.y,0,47);
    };
    const poses=[warp(ecrb,strain)];
    for(let i=0;i<23;i++){
      const a=-1.26+2.35*i/22;
      const path=curve([[-229.28,1156.59,-43.06],[-233.6,1149,-45.2],[-235.5,1138,-45.9],
        [-238,1123,-45],[-240,1108,-42.8],[-243.2,1094,-38],[-244.4,1081,-32]]);
      const fiber=cable(root,i%4===1?0xd2b291:0xe7d0af,(s,t,p)=>{
        // End within the muscle belly before the distal surface curves away.
        const u=s*.64;
        path(u,t,p);
        const k=ramp(u,0,.36),w=ramp(t,.23,.63)*bell((u-.32)/.224)*ramp(u,0,.14);
        p.x-=cos(a)*3.58*k+w*1.22*sin(39*u+1.5*i);
        p.z+=sin(a)*4.3*k+w*1.67*cos(26*u+i);
        strain(p,t);
      },s=>(.085+.24*ramp(s*.64,0,.28))*(1-.99*ramp(s,.78,1)),34,7);
      poses.push(fiber.update);
    }
    for(let j=0;j<4;j++){
      const branch=cable(root,0x973c32,(u,t,p)=>{
        const q=u*ramp(t,.7,1);
        p.set(-245+j*.71+q*8.4+sin(q*14+j)*.51,1121+3*j+q*20,-48.7+1.46*j-1.4*sin(q*6+j));
      },(u,t)=>.019+.36*ramp(t,.7,1)*(1-.62*u),26,7);
      poses.push(t=>{branch.obj.visible=t>.705;branch.update(t)});
    }
    return t=>{for(const f of poses)f(t)};
  },
};
