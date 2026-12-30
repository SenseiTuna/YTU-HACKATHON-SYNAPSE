import { erythrocytes } from './shared/g06/blood.ts';
import type { Mechanism } from './types.ts';
import * as T from 'three';
import {ramp, noise, ball, cloud, cable, curve, tint, TAU, sin, cos} from './shared/g06.ts';

export const mechanism:Mechanism = {
  kind:'function',
  title:["Demir kısıtlı eritropoez","Iron-restricted erythropoiesis"],
  note:["İlik ve kan yayması farklı büyütmelerde. Altın renkli tanecikler demir depolarını temsil eder. Hücre boyutları tanı ölçütü değildir.","Marrow and blood film are shown at different magnifications. Gold granules represent stored iron. Cell sizes are not diagnostic measurements."],
  sources:[
    ["MSD Manuals","https://www.msdmanuals.com/professional/hematology/anemias-caused-by-deficient-erythropoiesis/iron-deficiency-anemia"],
    ["The Erythroblastic Island","https://pmc.ncbi.nlm.nih.gov/articles/PMC3234703/"],
    ["StatPearls","https://www.ncbi.nlm.nih.gov/sites/books/NBK560876/"],
  ],
  eye:[0.04,0.14,1],center:[0,0.03,0],size:[8.25,5.4],
  steps:[
    {at:0, point:[-2.12,0.54,0.56], title:["İlik adacığı","Marrow island"],
      text:["Solda eritrosit öncülleri bir makrofaj çevresinde olgunlaşır. Sağ üstte karşılaştırma için olgun eritrositler görülür.","On the left, red cell precursors mature around a macrophage. Mature red cells at upper right provide a reference."]},
    {at:0.25, point:[-1.643,0.464,0.6], title:["Depolar azalır","Depleted stores"],
      text:["Depodaki demir azaldıkça gelişen hücrelere sağlanabilen demir de azalabilir.","As iron stores decline, less iron may be available to developing cells."]},
    {at:0.5, point:[-0.69,0.15,0.43], title:["Hemoglobin yapımı","Haemoglobin synthesis"],
      text:["Demir yetersizliği hem yapımını kısıtlar. Öncül hücre olgunlaşırken yeterli hemoglobin birikmez.","Iron shortage limits haem synthesis. The maturing precursor accumulates less haemoglobin."]},
    {at:0.75, point:[-1.655,0.26,0.56], title:["Çekirdeğin atılması","Nuclear extrusion"],
      text:["Yoğunlaşmış çekirdek makrofaj tarafından alınır. Çekirdeksiz genç hücre kan dolaşımına katılır.","The macrophage takes up the condensed nucleus. The young enucleated cell enters the circulation."]},
    {at:1, point:[2.04,-0.38,0.073], title:["Küçük ve soluk hücreler","Small, pale red cells"],
      text:["Alttaki yayma örneğinde eritrositler daha küçük ve değişken boyutlu. Santral solukluk alanı daha geniş.","Red cells in the lower film are smaller and vary in size. Their area of central pallor is wider."]},
  ],
  build(root) {
    const healthy=erythrocytes(root,4),affected=erythrocytes(root,8,true);
    const sinus=cable(root,0xa95551,curve([[-3.75,-1.4,-.18],[-2.24,-1.23,-.26],[-.78,-1.52,-.07],[.18,-1.42,-.15]]),.49,52,24,.31);
    sinus.obj.material.side=T.DoubleSide;
    const stroma=cloud(root,32,0xbe8a74);
    for(let i=0;i<32;i++){
      const a=TAU*i/32;stroma.put(i,-2.11+1.57*cos(a),.45+1.45*sin(a),-.56,.34,.22,.33,a);
    }
    stroma.end();
    const macrophage=ball(root,0xb36b47,[-2.08,.48,0],[.99,.94,.56]);
    macrophage.material.roughness=.71;
    ball(root,0x633b57,[-2.36,.45,.52],[.34,.23,.11]).rotation.z=-.45;
    for(let i=0;i<11;i++){
      const a=i*TAU/11;
      cable(root,0xb7704e,curve([[-2.08+.49*cos(a),.48+.46*sin(a),.16],
        [-2.08+.91*cos(a+.16),.48+.86*sin(a+.16),.18],[-2.08+1.32*cos(a),.48+1.29*sin(a),.07]]),
        u=>.14-.1*u,18,7);
    }
    const precursors=cloud(root,9,0xcc776d,20),nuclei=cloud(root,9,0x613758,14),iron=cloud(root,22,0xf4be61);
    const precursor=ball(root,0xa76d8e,[-.72,.48,.16],[.61,.61,.5]);
    const nucleus=ball(root,0x583353,[-.72,.48,.63],[.32,.32,.2]);
    return t=>{
      const loss=ramp(t,0,.31),mature=ramp(t,.25,.62),extrude=ramp(t,.55,.72),exit=ramp(t,.6,.84);
      for(let i=0;i<9;i++){
        const a=.79+i*.563,r=.41-.011*i,x=-2.07+1.34*cos(a),y=.49+1.32*sin(a);
        precursors.put(i,x,y,.18,r,r*.99,r);nuclei.put(i,x,y,.18+r*.74,r*.54,r*.52,r*.36);
      }
      for(let i=0;i<22;i++){
        const r=.073*(1-ramp(loss,i/26,(i+5)/26));
        iron.put(i,-1.91+.294*cos(i*2.39)*Math.sqrt(i/22),.5+.56*sin(i*2.39)*Math.sqrt(i/22),.57,r);
      }
      for(const c of [precursors,nuclei,iron])c.end();
      const x=-.71+.28*exit,y=.45-.56*mature-1.42*exit;
      const r=.602-.208*mature;
      precursor.position.set(x,y,.17);precursor.scale.set(r,r,r*(.87-.52*exit));
      precursor.material.transparent=true;
      precursor.material.opacity=1-ramp(t,.74,.84);
      precursor.visible=t<.84;
      tint(precursor,0x9c698d,0xe19a83,mature);
      nucleus.position.set(-.71-.94*extrude,.47-.38*mature+.17*extrude,.63-.16*mature);
      nucleus.scale.setScalar((.345-.159*mature)*(1-ramp(t,.7,.81)));
      for(let i=0;i<4;i++)healthy(i,1.23+(i%2)*1.37,.9+Math.floor(i/2)*1.18,0,.54,1,i,.18*sin(i));
      for(let i=0;i<8;i++){
        const k=ramp(t,.72+i*.017,.87+i*.017);
        const size=(.36+.15*noise(i+3))*k;
        // The smear is a separate field. Cells should not fly through
        // the sinus or traverse each other on their way into the field.
        affected(i,1+(i%3)*1.04,-.38-Math.floor(i/3)*.946,.05,
          Math.max(.00001,size),i===5?.62:.95,.54*i,.2*cos(i));
      }
    };
  },
};
