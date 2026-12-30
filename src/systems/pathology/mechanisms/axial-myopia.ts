import * as T from 'three';
import type { Mechanism } from './types.ts';
import { ease, pigment, step, v } from './shared/g03.ts';
import { dissect, fovea, light } from './shared/g03/eye.ts';

function minusLens(root:T.Group){
  const profile:T.Vector2[]=[];
  for(const side of [-1,1])for(let j=0;j<=32;j++){
    const r=6.7*(side<0?j/32:1-j/32);
    profile.push(new T.Vector2(r,side*(.38+.022*r*r)));
  }
  const shell=new T.LatheGeometry(profile,64);
  const mat=pigment(0x70bfdb,.46);
  mat.side=T.DoubleSide;mat.roughness=.16;
  const glass=new T.Mesh(shell,mat);
  glass.rotation.x=Math.PI/2;
  glass.position.set(-35.8,1558.1,30);
  root.add(glass);
  return glass;
}

export const mechanism:Mechanism={
  title:['Göz ekseni uzadığında odak','Focus as the eye elongates'],
  kind:'change',atlas:true,eye:[-1,.044,.073],center:[-35.6,1558,16],size:[39,27],
  note:['Sağ göz kesitinde uzama ve ışın kalınlığı büyütüldü. Kornea ve doğal merceğin kırıcılığı sabit kabul edildi. Bu ışın çizimi gözlük numarası vermez.',
    'Elongation and ray thickness are exaggerated in this right eye section. Corneal and crystalline lens powers are held fixed. This ray model cannot determine a prescription.'],
  sources:[['National Eye Institute · Nearsightedness','https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/nearsightedness-myopia']],
  steps:[
    step(0,fovea.toArray(),'Retinada odak','Focus on the retina','Uzak bir noktadan gelen paralel ışınlar kornea ve mercekte kırılır, foveada birleşir.','Parallel rays from a distant point are refracted by the cornea and lens and converge at the fovea.'),
    step(.25,[-35.4,1557.6,.77],'Arka kutup uzar','Posterior elongation','Gözün ön kısmı aynı kalırken arka duvar geriye uzar. Retina odak düzleminden uzaklaşır.','The front of the eye stays in place as the back wall moves posteriorly. The retina moves away from the focal plane.'),
    step(.5,fovea.toArray(),'Odak retinanın önünde','Focus in front of the retina','Işınlar retinaya ulaşmadan kesişip yeniden ayrılır. Uzak bir noktanın görüntüsü bulanıklaşır.','The rays cross and diverge before reaching the retina. A distant point forms a blurred image.'),
    step(.75,[-35.8,1558.1,30],'Iraksak mercek','Diverging lens','İnce merkezli eksi gözlük camı, göze girmeden önce ışınları hafifçe birbirinden uzaklaştırır.','A minus spectacle lens with a thin centre spreads the rays slightly before they enter the eye.'),
    step(1,[-35.4,1557.6,-.851],'Düzeltilmiş odak','Corrected focus','Işınlar artık daha geride, foveada birleşir. Gözün eksen uzunluğu değişmez.','The rays now meet farther back at the fovea. The axial length of the eye is unchanged.'),
  ],
  build(root,parts){
    const stretch=dissect(root,parts),glass=minusLens(root);
    const beam=light(root,42,0xffd357,.95),spread=light(root,7,0xf28143,.98);
    const spot=new T.Mesh(new T.SphereGeometry(1,28,18),pigment(0xffe891,.93));
    spot.material.emissive.setHex(0xbb6d0d);
    spot.renderOrder=6;root.add(spot);
    const vertex=v(),end=v(),cross=v();
    return t=>{
      const extra=3.25*ease(.035,.465,t),correct=ease(.61,.75,t);
      stretch(extra);
      glass.visible=t>.605;
      glass.material.opacity=.53*correct;
      // Follow a fresh wavefront after placing the negative lens.
      const transit=1-ease(.565,.705,t)+ease(.751,.992,t);
      const blur=extra*(1-correct);
      const extent=.155+blur*.083;
      spot.position.copy(fovea);spot.position.z+=.09-extra;
      spot.scale.set(extent,extent,.094);
      spot.visible=transit>.992;
      beam.start();spread.start();
      for(let j=-3;j<=3;j++){
        const s=j/3,a=1558.1;
        const p0=v(-35.8,a+s*(1.6-.138*correct),34.3);
        const p1=v(p0.x,p0.y,30);
        const p2=v(-35.8,a+s*1.6,25.7-.145*s*s);
        const p3=v(-35.8,a+s*(1.25+.082*correct),22.61);
        const p4=v(-35.72,1558.02+s*(1.06+.136*correct),19.05);
        cross.copy(fovea);cross.z-=extra*correct;
        beam.segment(p0,p1,.055);
        beam.segment(p1,p2,.055);
        beam.segment(p2,p3,.052);
        beam.segment(p3,p4,.052);
        vertex.lerpVectors(p4,cross,transit);
        beam.segment(p4,vertex,.056);
        if(blur>.001&&transit>.999){
          end.copy(cross).addScaledVector(vertex.subVectors(cross,p4),blur/(p4.z-cross.z));
          spread.segment(cross,end,.069);
        }
      }
      beam.finish();spread.finish();
    };
  },
};
