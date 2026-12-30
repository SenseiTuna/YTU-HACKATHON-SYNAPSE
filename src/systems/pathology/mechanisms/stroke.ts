import * as T from 'three';
import type { Mechanism } from './types.ts';
import { anatomy, ease, field, Fibres, grain, grains, overlay, pigment, rand, step, trace, v } from './shared/g03.ts';

const main=trace('stroke',0);
const position=(t:number)=>ease(.035,.49,t);

export const mechanism:Mechanism = {
  title:['Sol orta serebral arterde dal tıkanması','Branch occlusion in the left middle cerebral artery'],
  kind:'change',atlas:true,eye:[1,.14,.17],center:[32,1578,-71],size:[177,164],
  note:['Damarlar ve akım, sol yarımküre üzerinde büyütülerek gösterildi. Mor alan azalan kanlanmayı gösterir. Kalıcı infarktın sınırları bu örnekten belirlenemez.',
    'Vessels and flow are enlarged over the left hemisphere. Purple indicates reduced perfusion. This example cannot define the extent of permanent infarction.'],
  sources:[['NCBI Bookshelf · Middle cerebral artery','https://www.ncbi.nlm.nih.gov/books/NBK27374/'],
    ['Continuum · Imaging of Ischemic Stroke','https://pmc.ncbi.nlm.nih.gov/articles/PMC5898964/']],
  steps:[
    step(0,[41.6,1576,-45],'İki açık dal','Two patent branches','Kan, insula yakınındaki ayrımdan hem frontal hem temporal kortekse ulaşır.','Blood passes the division near the insula to reach both frontal and temporal cortex.'),
    step(.25,main.getPointAt(position(.25)).toArray(),'Üst dalda emboli','Embolus in the upper branch','Akımla taşınan pıhtı üst dala girer. Alt dalın girişi açık kalır.','A clot carried by the blood enters the superior division. The inferior division remains open.'),
    step(.5,[59.1,1587,-51],'Pıhtı takılır','Clot lodges','Damar daraldıkça pıhtı ilerleyemez. Üst dalda tıkanma oluşur.','At a narrower segment the clot lodges and obstructs the superior branch.'),
    step(.75,[61.5,1601,-60],'Akım azalır','Reduced downstream flow','Tıkacın ötesindeki kortikal dallara daha az kan ulaşır. Temporal dalda akım sürer.','Less blood reaches cortical branches beyond the clot. Flow continues in the temporal branch.'),
    step(1,[59.3,1614,-62],'Motor korteks risk altında','Motor cortex at risk','Sol motor kortekse oksijen taşınması azalır. Sağ tarafta güçsüzlük gelişebilir.','Oxygen delivery falls in the left motor cortex. Weakness may develop on the right side.'),
  ],
  build(root,parts){
    const perfusion:((t:number)=>void)[]=[];
    for(const [key,m] of parts){
      const id=+key.slice(4);
      anatomy(root,key,m,id===118?0xe8d5b4:id>=181&&id<=188?0xae7766:0xd8b098);
      if(id===133)perfusion.push(field(m,[58,1605,-59],[23,34,28],0x623d59));
      if(id===145)perfusion.push(field(m,[63,1604,-70],[19,29,24],0x75566e));
      if([135,136,137].includes(id))perfusion.push(field(m,[56,1605,-45],[19,26,22],0x856177));
    }
    // Preserve the common origin and the side branches at their measured
    // surface landmarks. The opercular portions are seen through the pia.
    const branches=[main,...[1,2,3,4,5].map(i=>trace('stroke',i))];
    // Use the actual bifurcation rather than a fixed fraction of the
    // entire upper route. Distal particles must not wrap past a lodged clot.
    const split=main.getLengths(200)[40]/main.getLength();
    const vessels=branches.map((path,i)=>{
      const r=[1.8,1.42,1,1.44,1.35,1.1][i];
      const mesh=new Fibres().add(path.points,r,r*.69,54,12).mesh(root,pigment(0xae342e,i<2?.86:.91));
      const mat=overlay(mesh,2);
      return {path,r,mat,length:path.getLength()};
    });
    const flow=grains(root,120,0xffcea0);
    overlay(flow,3);
    const clot=grains(root,36,0x732139,14);
    overlay(clot,5);
    for(let i=0;i<36;i++){
      const a=i*2.39996,b=i/35-.5,d=i===0?0:1.27*Math.sin(Math.PI*i/35);
      const p=i?v(Math.cos(a)*d,b*4,Math.sin(a)*d):v();
      grain(clot,i,p,i?.8:1.9,i?.95:2.8,i?.8:1.9);
      clot.setColorAt(i,new T.Color(i%4===1?0x8f3441:i%3===1?0x41192c:0x67172e));
    }
    const open=new T.Color(0xae342e),stagnant=new T.Color(0x593746),up=v(0,1,0);
    return t=>{
      const u=position(t),blocked=ease(.4,.54,t),loss=ease(.48,.75,t);
      main.getPointAt(u,clot.position);
      clot.quaternion.setFromUnitVectors(up,main.getTangentAt(u));
      clot.scale.setScalar(ease(.035,.14,t)*(1+.21*blocked));
      clot.visible=t>.035;
      let k=0;
      vessels.forEach(({path,mat,r,length},i)=>{
        const n=Math.ceil(length/4.9);
        mat.color.copy(open).lerp(stagnant,i>=3?loss:0);
        for(let j=0;j<n;j++){
          const time=i>=3?Math.min(t,.49):t;
          const residual=i>=3?Math.max(0,t-.49)*68*(1-.5*ease(.49,.75,t)):0;
          const f=(j/n+time*68/length)%1+residual/length;
          if(f>1||i===0&&f>split&&blocked>.97)continue;
          const fade=i>=3?1-ease(.49,.607+f*.14,t):i===0&&f>split?1-blocked:1;
          if(fade<.01)continue;
          const s=r*(.51+rand(j)*.1)*fade;
          grain(flow,k++,path.getPointAt(f),s,s*1.48,s,path.getTangentAt(f));
        }
      });
      flow.instanceMatrix.array.fill(0,k*16);
      flow.count=k;
      flow.instanceMatrix.needsUpdate=true;
      perfusion.forEach((paint,i)=>paint(ease(.59+i*.025,.97,t)*.99));
    };
  },
};
