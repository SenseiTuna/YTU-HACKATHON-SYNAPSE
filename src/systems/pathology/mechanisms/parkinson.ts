import * as T from 'three';
import type { Mechanism } from './types.ts';
import { anatomy, ease, field, Fibres, grain, grains, pigment, rand, step, trace, v } from './shared/g03.ts';

const id='parkinson';
const axons=Array.from({length:7},(_,i)=>trace(id,i));
const volley=(t:number,i:number)=>t<.6?ease(.026,.452,t-i*.003):ease(.733,.965,t-i*.002);
function arbor(i:number,j:number){
  const a=j*2.4+2*i;
  const d=v(Math.sin(a)*1.64,1.7+rand(i*31+j)*3.4,Math.cos(a)*2.81);
  // HRAF0214 narrows at the posterior endpoints. Fit the terminal
  // arborisations to the tissue around each measured axonal endpoint.
  if(i===0)d.set(d.x+2,d.y*.7,d.z*.83);
  if(i===1)d.set(.52*d.x+.67,d.y*.6,d.z*.75);
  if(i===3||i===5)d.multiplyScalar(.64);
  return d;
}
const terminal=(i:number,j:number)=>axons[i].getPoint(1).add(arbor(i,j)).toArray();

export const mechanism:Mechanism={
  title:['Nigrostriatal dopamin iletimi','Nigrostriatal dopamine signalling'],
  kind:'change',atlas:true,eye:[.36,-.43,1],center:[-16,1578,-63],size:[57,56],
  note:['Sağ taraftaki bağlantının iki durumu karşılaştırılıyor. Atlas tüm substantia nigrayı gösterir. Büyütülmüş hücreler ve salım işaretleri, hücre sayısını ya da klinik evreyi ölçmez.',
    'Two states of the right-sided projection are compared. The atlas outlines the entire substantia nigra. Enlarged cells and release signals do not quantify cell counts or clinical stage.'],
  sources:[['PubMed Central · Neurodegeneration and Neuroprotection in Parkinson Disease','https://pmc.ncbi.nlm.nih.gov/articles/PMC534919/'],
    ['PubMed Central · Structural Imaging and Parkinson’s Disease','https://pmc.ncbi.nlm.nih.gov/articles/PMC5008231/']],
  steps:[
    step(0,[-10,1562.8,-69],'Dopamin nöronları','Dopamine neurons','Orta beyindeki substantia nigranın pars compacta bölümünde dopamin üreten nöronlar bulunur.','Dopamine-producing neurons lie in the pars compacta of the substantia nigra in the midbrain.'),
    step(.25,axons[3].getPointAt(volley(.25,3)).toArray(),'Aksonda uyarı','Axonal impulse','Elektriksel uyarı akson boyunca aynı taraftaki putamene ilerler.','An electrical impulse travels along the axon towards the putamen on the same side.'),
    step(.5,terminal(2,1),'Uçlardan salım','Terminal release','Uyarı sinir uçlarına ulaşınca dopamin salınır. Dopamin hareketle ilişkili devreleri düzenler.','When the impulse reaches the terminals, dopamine is released. It modulates circuits involved in movement.'),
    step(.75,[-11,1563.7,-70.6],'Nöron ve uç kaybı','Loss of neurons and terminals','Parkinson hastalığında bu nöronların ve putamendeki uçlarının bir bölümü zamanla kaybolur.','In Parkinson disease, some of these neurons and their terminals in the putamen are lost over time.'),
    step(1,terminal(1,2),'Daha az dopamin','Less dopamine','Kalan uçlarda salım sürer. Azalan dopamin etkisi hareketlerin yavaşlamasına katkıda bulunabilir.','Surviving terminals still release dopamine. Reduced dopaminergic input can contribute to slowness of movement.'),
  ],
  build(root,parts){
    const change:((a:number)=>void)[]=[];
    for(const [key,m] of parts){
      const n=+key.slice(4);
      const alpha=n===310?.82:n===214?.53:n<=213?.34:n===232?.092:.11;
      const color=n===310?0xad714a:n===214?0xa0bdd1:n<=213?0xc68c74:n===232?0xb5a1a9:0xdbc6ac;
      anatomy(root,key,m,color,alpha);
      m.renderOrder=n===310||n===214?2:1;
      if(n===214)change.push(field(m,[-26,1583,-63],[13,16,22],0xbc8293));
      if(n===310)change.push(field(m,[-10,1563,-69],[10,10,11],0xeec39f));
    }
    const network=axons.map((path,i)=>{
      const soma=path.getPoint(0),tip=path.getPoint(1),spared=i===1||i===5;
      const tree=new Fibres().add(path.points,.44,.26,52,10);
      const bulbs=grains(root,9,0xffcc9a,12);
      grain(bulbs,0,soma,.89,1.28,.91,path.getTangent(0));
      bulbs.setColorAt(0,new T.Color(0xffdb89));
      const ends:T.Vector3[]=[];
      for(let j=0;j<8;j++){
        const a=j*2.4+2*i;
        const d=arbor(i,j);
        const p=tip.clone().add(d);
        const mid=tip.clone().addScaledVector(d,.56).add(v(.48*Math.cos(a),.3,.31*Math.sin(a)));
        tree.add([tip,mid,p],.22,.09,8);
        tree.add([mid,mid.clone().lerp(p,.3).add(v(-.52,0,.11)),p.clone().add(v(-.78,-.33,.41))],.14,.037,7);
        tree.add([soma,soma.clone().addScaledVector(d,-.31).add(v(.3,.1,0)),soma.clone().addScaledVector(d,-.71)],.266,.046,7);
        grain(bulbs,j+1,p,.33,.39,.28);
        ends.push(p);
      }
      const branch=tree.mesh(root,pigment(0x60d7c6,.96));
      branch.material.emissive.setHex(0x245850);
      branch.renderOrder=3;
      bulbs.material.emissive.setHex(0x79411f);
      bulbs.material.transparent=true;bulbs.material.depthWrite=false;bulbs.renderOrder=4;
      const impulses=grains(root,3,0xffbd59);
      const release=grains(root,32,0xe89735,8);
      release.material.emissive.setHex(0x653109);
      impulses.material.emissive.setHex(0x86481d);
      return (t:number)=>{
        // Compare two impulses. Loss is a time jump between examples,
        // not an effect of the first impulse.
        const strength=spared?1:1-ease(.545+i*.012,.70+i*.011,t);
        const u=volley(t,i);
        branch.material.opacity=.96*strength;
        bulbs.material.opacity=strength;
        // Both volleys give way to terminal release, including on replay.
        const activity=ease(0,.09,u)*(1-ease(.88,1,u))*strength;
        for(let k=0;k<3;k++){
          const s=Math.max(0,u-k*.038),r=activity*(.72-.13*k)*ease(0,.045,s);
          grain(impulses,k,path.getPointAt(s),r,r*1.52,r,path.getTangentAt(s));
        }
        impulses.instanceMatrix.needsUpdate=true;
        const fire=ease(.88,1,u)*strength*(t<.6?1-ease(.51,.6,t):1);
        const elapsed=t<.6?ease(.39,.6,t):ease(.93,1.06,t);
        ends.forEach((p,j)=>{
          for(let k=0;k<4;k++){
            const phase=k*1.57+j*2.8;
            const q=p.clone().addScaledVector(v(Math.cos(phase),.35+Math.sin(phase),rand(k+j)-.42),.19+elapsed*.52);
            grain(release,4*j+k,q,fire*(.24+rand(17*j+k)*.11));
          }
        });
        release.instanceMatrix.needsUpdate=true;
      };
    });
    return t=>{
      for(const draw of network)draw(t);
      for(const paint of change)paint(ease(.54,.8,t)*.89);
    };
  },
};
