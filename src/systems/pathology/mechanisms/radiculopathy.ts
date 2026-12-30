import type { Mechanism } from './types.ts';
import * as T from 'three';
import {ramp, bell, cable, curve, native, warp, ellipsoid, tint, TAU, sin, cos} from './shared/g06.ts';

export const mechanism:Mechanism = {
  atlas:true, kind:'change',
  title:["L4–L5 diski ve sol L5 kökü","L4–L5 disc and left L5 root"],
  note:["Kökün seyri ve lifler temsili. Her disk çıkıntısı belirti vermez. Bu örnek bir görüntüleme tanısı değildir.","The root course and fibres are illustrative. Disc protrusions can be silent. This example is not an imaging diagnosis."],
  sources:[
    ["PubMed Central","https://pmc.ncbi.nlm.nih.gov/articles/PMC5685963/"],
    ["AAOS","https://orthoinfo.aaos.org/en/diseases--conditions/herniated-disk-in-the-lower-back/"],
  ],
  eye:[0.22,1,-0.46],center:[1,985,-106.5],size:[65,62],
  steps:[
    {at:0, point:[1,987,-105], title:["Diskin iki katmanı","Disc layers"],
      text:["Dıştaki lifli halka, diskin daha yumuşak çekirdeğini çevreler.","A fibrous ring surrounds the softer nucleus of the disc."]},
    {at:0.25, point:[7.93,986.73,-112.98], title:["Öne eğilme yükü","Flexion loading"],
      text:["Öne eğilme sırasında arka lifler gerilebilir. Burada çekirdeğin bir bölümü arkaya kayıyor.","During forward bending the posterior fibres can stretch. Here part of the nucleus shifts backwards."]},
    {at:0.5, point:[8,988,-120], title:["Solda çıkıntı","Left-sided protrusion"],
      text:["Diskin arka kenarı orta hattın solunda omurilik kanalına doğru kabarıyor.","The posterior disc margin bulges towards the canal just left of the midline."]},
    {at:0.75, point:[8,987,-123], title:["L5 köküne temas","L5 root contact"],
      text:["Çıkıntı bu seviyeden aşağı geçen L5 köküne ulaşıyor. Bu seviyede çıkan kök L4’tür.","The protrusion reaches the traversing L5 root. L4 is the root exiting at this level."]},
    {at:1, point:[8.5,988,-125.2], title:["Kökün sıkışması","Root compression"],
      text:["Kök yer değiştirip yassılaşıyor. Tahriş, bacağın dış yanına ve ayak sırtına yayılan ağrıya eşlik edebilir.","The root shifts and flattens. Irritation may accompany pain along the outer leg and top of the foot."]},
  ],
  build(root,parts) {
    const disc=native(root,parts,'HRAF0901',0xe4bf89,.28);
    const core=native(root,parts,'HRAF0895',0x4f9ea4);
    const bulge=(p:T.Vector3,t:number)=>{
      const weight=ellipsoid((p.x-8)/10,(p.y-988)/6,(p.z+118)/14);
      p.z-=weight*6.35*ramp(t,.14,.93);
    };
    const poses=[warp(disc,bulge),warp(core,(p,t)=>{
      const k=ellipsoid((p.x-8)/12,(p.y-987.5)/7,(p.z+110)/14);
      p.z-=k*(2.95*ramp(t,0,.25)+2.85*ramp(t,.3,.88));
    })];
    for(let i=0;i<5;i++){
      const band=cable(root,0xc68b57,(u,t,p)=>{
        const x=-20+42*u;
        p.set(x,985.45+i*.85-.019*x,-117.93+.0056*(x-2)**2);
        bulge(p,t);
      },.26,42,6,1,undefined,[0,1,0]);
      poses.push(band.update);
    }
    const route=curve([[5.2,1000,-127],[6.3,994,-126.3],[7.5,991,-125.6],[8,987,-122],
      [7.7,983,-123.4],[7,977,-124],[9,970,-123],[13,964,-122]]);
    const axis=(u:number,t:number,p:T.Vector3)=>{
      route(u,t,p);
      p.z-=2.8*bell((p.y-987)/3.45)*ramp(t,.54,.96);
    };
    const pressure=(u:number,t:number)=>bell((u-.427)/.107)*ramp(t,.67,1);
    const sheath=cable(root,0xefbd64,axis,(v,t)=>1.57+.76*pressure(v,t),56,18,.78,(v,t)=>1.55-.67*pressure(v,t));
    poses.push(sheath.update);
    for(let j=0;j<6;j++){
      const a=j*TAU/6;
      poses.push(cable(root,j%2?0xc58139:0xffdda0,(v,t,p)=>{
        axis(v,t,p);
        const k=pressure(v,t);
        p.x+=cos(a+v)*(.95+.48*k);p.z+=sin(a+v)*(.9-.47*k);
      },.31,46,7).update);
    }
    return t=>{for(const update of poses)update(t);tint(sheath.obj,0xf7c766,0xb95232,ramp(t,.68,1))};
  },
};
