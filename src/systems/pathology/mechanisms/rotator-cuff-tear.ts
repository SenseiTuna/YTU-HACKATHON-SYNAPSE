import type { Mechanism } from './types.ts';
import * as T from 'three';
import {ramp, noise, pigment, cable, curve, pulse, native, warp, ellipsoid, sin, cos} from './shared/g06.ts';

export const mechanism:Mechanism = {
  atlas:true, kind:'change',
  title:["Supraspinatusun çekişi","Supraspinatus tension"],
  note:["Sağ omuzda sınırlı bir tam kat yırtık örneği. Lifi görünür kılmak için akromiyon saydamlaştırıldı. Bu, her yırtığın seyri değildir.","A focal full-thickness tear in a right shoulder. The acromion is translucent to reveal the fibres. Tears do not all follow this course."],
  sources:[
    ["AAOS","https://orthoinfo.aaos.org/en/diseases--conditions/rotator-cuff-tears/"],
  ],
  eye:[-.74,1,.81],center:[-153,1397,-43],size:[130,127],
  steps:[
    {at:0, point:[-179,1414,-19], title:["Tutunma yeri","Tendon footprint"],
      text:["Supraspinatus tendonu akromiyonun altından geçerek humerusun büyük tüberkülüne tutunur.","The supraspinatus tendon passes under the acromion to the greater tubercle of the humerus."]},
    {at:0.25, point:[-160,1419,-26], title:["Yük aktarımı","Force transfer"],
      text:["Kolu kaldırırken kasın çekişi, devamlı tendon lifleri üzerinden kemiğe iletilir.","During arm elevation, continuous tendon fibres transmit the pull of the muscle to bone."]},
    {at:0.5, point:[-181,1410,-15], title:["Yerel ayrılma","Focal separation"],
      text:["Bu örnekte ön bölümdeki lifler tutunma yerinden ayrılıyor.","Here the anterior fibres separate from their attachment."]},
    {at:0.75, point:[-174,1419,-18], title:["Geri çekilme","Retraction"],
      text:["Serbest tendon kenarı kasa doğru çekilince kemikteki tutunma alanı açığa çıkıyor.","The free tendon edge recoils towards the muscle, exposing part of its footprint."]},
    {at:1, point:[-184,1407,-14], title:["Kesintili çekiş","Interrupted pull"],
      text:["Tam kat açıklıkta doğrudan çekiş kesilir. Komşu sağlam lifler yük taşımayı sürdürebilir.","Direct pull is lost across the full-thickness gap. Intact adjacent fibres can still transmit load."]},
  ],
  build(root,parts) {
    const bone=native(root,parts,'FJ3368',0xe0cba9,1,[1376,1434]);
    native(root,parts,'FJ3384',0xe5d3b7,.26,[1376,1434]);
    native(root,parts,'FJ1500',0x934e46,.56,[1376,1434]);
    const supra=native(root,parts,'FJ1506',0xb56253);
    pigment(supra,0xb56253,0xe4cba7,x=>ramp(-x,138,176));
    const footprint=pigment(bone,0xe0cba9,0xb47755,(x,y,z)=>ellipsoid((x+183)/12,(y-1408)/12,(z+14)/9));
    const retract=(p:T.Vector3,t:number)=>{
      const load=pulse(t,0,.51),loss=ramp(t,.29,.82),pull=ramp(t,.78,1);
      const k=ellipsoid((p.x+184)/23,(p.y-1408)/25,(p.z+14)/14);
      const w=ellipsoid((p.x+143)/40,(p.y-1412)/23,(p.z+43)/40);
      p.x+=k*(10*loss+2.1*pull)+w*2.75*load;
      p.y+=k*(7.25*loss+1.55*pull)+w*1.7*(load+pull);
      p.z-=k*(3.65*loss+1.5*pull);
    };
    const poses=[warp(supra,retract)];
    // Divide the sheet across its width so a posterior bridge remains attached.
    for(let i=0;i<20;i++){
      const f=i/19;
      const path=curve([[-120,1407,-49-19*f],[-142,1416,-30-19*f],
        [-160,1419,-18-18*f],[-174,1417,-12-17*f],[-182,1413,-10-15*f],[-185,1404+6*f,-12-12*f]]);
      const strand=cable(root,i%3?0xe5ceb0:0xcda481,(u,t,p)=>{
        path(u,t,p);retract(p,t);
        const fray=ramp(t,.34,.75)*ramp(u,.64,1)*(1-ramp(f,.28,.77));
        p.x+=fray*(noise(i)*2.1+.65*sin(31*u+i));p.y+=fray*1.25*cos(21*u+i);
      },u=>.19+.53*ramp(u,0,.42),32,8);
      poses.push(strand.update);
    }
    return t=>{
      for(const move of poses)move(t);
      const k=ramp(t,.39,.89);
      footprint(k);
    };
  },
};
