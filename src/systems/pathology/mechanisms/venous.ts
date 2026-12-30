import type { Mechanism } from './types.ts';
import { studio, sin, cos, pi, hash, mix, ease, type P } from './shared/g01/tissue.ts';
import { vein } from './shared/g01/vein.ts';

export const mechanism: Mechanism = {
  title:["Venöz basınç ve ayak bileği ödemi","Venous pressure and ankle oedema"], kind:'change',
  note:["Solda baldırın derin veni, sağda ayak bileği derisinin büyütülmüş kesiti. İki ölçek aynı basınç yükünün farklı etkilerini gösterir.","A deep calf vein on the left and magnified ankle skin on the right show effects of venous pressure at different scales."],
  sources:[["MSD Manual Professional","https://www.msdmanuals.com/professional/cardiovascular-disorders/peripheral-venous-disorders/chronic-venous-insufficiency-and-post-thrombotic-syndrome"]],
  center:[0.03,0,-0.38], size:[8.62,7.52], eye:[0.03,0.1,1],
  steps:[
    {at:0, title:["Baldır pompası","Calf pump"],
      text:["Kaslar derin veni sıkıştırır. Kan açık kapaktan kalbe doğru ilerler.","Calf muscles compress the deep vein and drive blood towards the heart through the open valve."], point:[-2.72,0.41,0.04]},
    {at:0.25, title:["Süren basınç yükü","Persistent pressure"],
      text:["Bu örnekte kapak tam kapanmaz. Geri kaçış, yürürken ayak bileğindeki venöz basıncın düşmesini sınırlar.","Here the valve fails to close. Reflux limits the normal fall in ankle venous pressure during walking."], point:[-2.72,-0.561,0.025]},
    {at:0.5, title:["İnterstisyel ödem","Interstitial oedema"],
      text:["Kılcal damarlardan dokuya geçen sıvı uzaklaştırılandan fazladır. Doku aralıkları genişler.","More fluid leaves capillaries than can be cleared. Spaces within the tissue expand."], point:[1.22,0.4,0.15]},
    {at:0.75, title:["Demir birikimi","Iron deposition"],
      text:["Dokuya çıkan eritrositler parçalanır. Hemosiderin birikimi kahverengi renk değişimine katkıda bulunur.","Red cells escaping into tissue break down. Haemosiderin deposits contribute to brown pigmentation."], point:[2.16,1.32,0.21]},
    {at:1, title:["Kronik doku değişikliği","Chronic tissue change"],
      text:["Uzun süreli inflamasyon deri ve deri altında lif artışına ve sertleşmeye yol açabilir.","Persistent inflammation may increase fibrosis and stiffen the skin and subcutaneous tissue."], point:[2.52,-0.87,0.22]},
  ],
  build(root) {
    const s=studio(root), reflux=(t:number)=>ease(t,.04,.25);
    const fluid=(t:number)=>ease(t,.23,.54),iron=(t:number)=>ease(t,.55,.79),fibrosis=(t:number)=>ease(t,.74,1);
    vein(s,-2.72,t=>-.17+.29*reflux(t),t=>.52-.31*reflux(t));
    for(const sign of [-1,1])for(let i=0;i<2;i++)s.sweep('Calf pump','#a8544a',(u,t)=>.145+(.14-.082*reflux(t))*sin(pi*u),
     (u,t)=>[-2.72+sign*(1.1+i*.26+.13*reflux(t)),-3.39+u*(6.49+.25*reflux(t)),-.35+.18*i]);
    s.stream('Deep venous return','#bfc7ee',[[-2.72,-3.35,0],[-2.72,3.35,0]],16,.127,t=>1-ease(t,.03,.14),t=>2.1*t);
    s.stream('Reflux during relaxation','#edaa92',[[-2.72,3.35,0],[-2.72,-3.35,0]],18,.102,t=>ease(t,.14,.25),t=>1.7*t);
    const top=(x:number,t:number)=>1.61+.56*fluid(t)+.066*sin(6*x)+.032*sin(15*x);
    const bottom=(t:number)=>-1.96-.36*fluid(t);
    for(const [color,lo,hi] of [['#e4af7a',0,.32],['#c4816b',.32,.89],['#e4b089',.89,.961],['#a35644',.961,1]] as const){
      const layer=(u:number,v:number,t:number):P=>{
        const x=mix(-.7,4.08,u);
        return [x,mix(bottom(t),top(x,t),mix(lo,hi,v)),-.47+.066*sin(u*27+mix(lo,hi,v)*3)];
      };
      s.sheet('Dermis and subcutis',color,62,14,layer);
      for(const v of [0,1])s.sheet('Skin section',color,56,3,(u,w,t)=>{const p=layer(u,v,t);p[2]-=w*1.05;return p;});
      for(const u of [0,1])s.sheet('Skin margin',color,16,3,(v,w,t)=>{const p=layer(u,v,t);p[2]-=w*1.05;return p;});
    }
    // The reverse face of the specimen follows the same swelling as the cut.
    s.sheet('Deep tissue margin','#bb8068',55,15,(u,v,t)=>{
      const x=mix(-.7,4.08,u);
      return [x,mix(bottom(t),top(x,t),v),-1.52+.066*sin(u*27+v*3)];
    });
    s.cells('Adipose lobules','#efc285',68,(o,i,t)=>{
      o.position.set(-.57+4.48*hash(i),bottom(t)+.16+.96*hash(i+69),-.188);
      const r=.14+.14*hash(i+61);o.scale.set(r,.91*r,r);
    });
    for(let i=0;i<7;i++){
      const x=-.38+.634*i;
      s.sweep('Capillary loop',i%2?'#80415c':'#913e4a',(_u,t)=>.051+.028*reflux(t),
        (u,t)=>[x+.21*cos(pi*u)+.038*sin(16*u),-.63+(.94+top(x,t)*.62)*sin(u*pi),.012+.043*sin(12*u+i)],40);
    }
    s.tube('Dermal venous plexus','#684260',.097,[[-.64,-.63,0],[.8,-.66,.04],[2.3,-.61,.02],[3.74,-.64,0]]);
    const fluidMesh=s.cells('Interstitial fluid','#a9cfcd',102,(o,i,t)=>{
      o.position.set(-.57+4.42*hash(i),-.97+hash(i+86)*(1.85+.53*fluid(t)),.095);
      const r=(.063+.115*hash(i+9))*fluid(t)*(1-.32*fibrosis(t));
      o.scale.set(r*.77,r*1.23,r*.67);o.rotation.z=sin(i);
    });
    fluidMesh.material.transparent=true; fluidMesh.material.opacity=.68; fluidMesh.material.depthWrite=false;
    s.cells('Extravasated red cells','#922f3d',27,(o,i,t)=>{
      o.position.set(-.17+3.6*hash(i),.56+.91*hash(292+i),.192);
      const r=.11*ease(t,.38,.57)*(1-.84*iron(t));o.scale.set(r,.59*r,r);o.rotation.set(.76,i,3*i);
    },true);
    s.cells('Haemosiderin','#834328',177,(o,i,t)=>{
      o.position.set(-.4+4.19*hash(i),.84+.99*hash(i+67),.135+.08*hash(i+36));
      o.scale.setScalar(iron(t)*(.031+.063*hash(i+8)));
    });
    for(let j=0;j<12;j++)s.sweep('Fibrotic collagen','#efc6a0',(_u,t)=>.014+.039*fibrosis(t),(u,t)=>[
      -.61+4.58*u,-.52-.091*j+.093*sin(13*u+j)+.32*sin(6*u+j*.85)*fibrosis(t),.23+.042*sin(8*u+j)
    ]);
    return s.pose;
  },
};
