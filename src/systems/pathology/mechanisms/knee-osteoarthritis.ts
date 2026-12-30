import type { Mechanism } from './types.ts';
import {ramp, cable, curve, native, warp, ellipsoid, tint, PI, sin, cos} from './shared/g06.ts';

export const mechanism:Mechanism = {
  atlas:true, kind:'change',
  title:["Dizin iç bölümünde yük paylaşımı","Load sharing in the medial knee"],
  note:["Sol dizde olası bir örnek. Doku değişiklikleri büyütüldü. Eklem aralığı ağrının şiddetini göstermez.","One possible pattern in a left knee. Tissue changes are exaggerated. Joint space does not measure pain intensity."],
  sources:[
    ["AAOS","https://orthoinfo.aaos.org/en/diseases--conditions/arthritis-of-the-knee/"],
    ["Osteoarthritis Initiative","https://pmc.ncbi.nlm.nih.gov/articles/PMC4624520/"],
  ],
  eye:[-1,-.085,.18],center:[109,410,-81],size:[86,56],
  steps:[
    {at:0, point:[94,407,-82], title:["Eklem yüzeyi","Joint surface"],
      text:["İç kondilin kıkırdağı ve menisküs, yükü tibia üzerine dağıtır.","Cartilage on the medial condyle and the meniscus distribute load across the tibia."]},
    {at:0.25, point:[95,408,-78], title:["Bölgesel aşınma","Focal wear"],
      text:["Yük taşıyan yüzeyde kıkırdak inceliyor. Sağlam kenarla geçişi izleyin.","Cartilage thins over the weight-bearing surface. Follow its transition to the preserved rim."]},
    {at:0.5, point:[86,404,-87], title:["Menisküs taşması","Meniscal extrusion"],
      text:["İç menisküsün kenarı dışa kayıyor. Yükü paylaşan alan azalabilir.","The medial meniscus extends beyond the rim. Less of it may remain available to distribute load."]},
    {at:0.75, point:[95.74,408.89,-84.89], title:["Yük altında daralma","Narrowing under load"],
      text:["İç bölümde femur ve tibianın kemik yüzeyleri birbirine yaklaşıyor.","The bony surfaces of the femur and tibia approach each other in the medial compartment."]},
    {at:1, point:[84,401,-83], title:["Kemik kenarı","Bony rim"],
      text:["Eklem kenarında osteofit denen bir kemik çıkıntısı oluşabilir.","An outgrowth of bone called an osteophyte may form at the joint margin."]},
  ],
  build(root,parts) {
    const poses:((t:number)=>void)[]=[];
    for(let i=937;i<=945;i++)if(i!==942)native(root,parts,'HRAF0'+i,0xe5d3b8,1,[388,434]);
    for(let i=946;i<=952;i++){
      const m=native(root,parts,'HRAF0'+i,0x85bfc9,1,[388,434]);
      poses.push(warp(m,(p,t)=>{
        const k=ellipsoid((p.x-94)/30,(p.y-407)/19,(p.z+82)/31);
        p.y+=k*1.85*ramp(t,.03,.36);
      }));
      if(i===950)poses.push(t=>tint(m,0x85bfc9,0xab5340,ramp(t,.02,.36)));
    }
    const men=native(root,parts,'HRAF0936',0xb7856c);
    const tibia=native(root,parts,'HRAF0954',0xe0ceb6,1,[386,420],true);
    for(const id of ['HRAF0934','HRAF0935'])native(root,parts,id,0xd8c7ac,.8);
    poses.push(t=>tint(men,0xbe9e8d,0x885241,ramp(t,.25,.54)));
    const load=(x:number,y:number,z:number,t:number)=>ramp(t,.48,.79)*ellipsoid((x-91)/55,(y-402)/64,(z+84)/62);
    poses.push(warp(tibia,(p,t)=>{p.y+=3.2*load(p.x,p.y,p.z,t)}));
    poses.push(warp(men,(p,t)=>{
      const k=ellipsoid((p.x-90)/32,(p.y-405)/17,(p.z+84)/40)*ramp(t,.25,.54);
      p.y+=2.5*load(p.x,p.y,p.z,t)-k*.28*(p.y-403);
      p.x-=3.6*k;
    }));
    // Medial plateau rim sampled on the HRA tibia at Y=398 mm.
    const rim=curve([[90.92,398,-98],[88.19,398,-94],[86.35,398,-90],[86.21,398,-86],
      [86.3,398,-82],[87.3,398,-78],[88.94,398,-74],[91.93,398,-70]]);
    const spur=cable(root,0xc59962,(v,t,p)=>{
      rim(v,t,p);p.y+=3.2*load(p.x,p.y,p.z,t);
      p.x-=.85*ramp(t,.74,1)*sin(PI*v);
    },(v,t)=>.02+3.9*ramp(t,.74,1)*sin(PI*v)*(.91+.11*cos(32*v)),42,14,1,
      (v,t)=>.01+2.32*ramp(t,.74,1)*sin(PI*v));
    return t=>{for(const update of poses)update(t);spur.obj.visible=t>.74;spur.update(t)};
  },
};
