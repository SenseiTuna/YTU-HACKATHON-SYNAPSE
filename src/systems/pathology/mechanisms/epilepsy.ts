import * as T from 'three';
import type { Mechanism } from './types.ts';
import { anatomy, ease, field, Fibres, grain, grains, overlay, pigment, rand, step, trace, v } from './shared/g03.ts';

const short=trace('epilepsy',0),long=trace('epilepsy',1);
const travel=(t:number)=>ease(.515,.948,t);

export const mechanism:Mechanism = {
  title:['Temporal odaktan ağ boyunca yayılım','Recruitment from a temporal focus'],
  kind:'function',atlas:true,eye:[1,.16,-.29],center:[34,1579,-71],size:[180,163],
  note:['Sol yarımkürede olası bir fokal nöbet gösteriliyor. Lifler ve eşzamanlı etkinlik temsilîdir. Bu görünüm kişiye özgü bağlantıları veya kalıcı hasarı göstermez.',
    'One possible focal seizure is shown in the left hemisphere. The fibres and synchronous activity are illustrative. They do not map individual connections or permanent injury.'],
  sources:[['ILAE · Focal onset seizures','https://www.epilepsydiagnosis.org/seizure/focal-seizure-overview'],
    ['PubMed Central · Superficial white matter','https://pmc.ncbi.nlm.nih.gov/articles/PMC6232419/']],
  steps:[
    step(0,[60.35,1563,-46],'Dağınık etkinlik','Distributed activity','Sol temporal kortekste küçük nöron toplulukları farklı anlarda etkinleşir.','Small populations in the left temporal cortex activate at different times.'),
    step(.25,[60.35,1563,-46],'Fokal başlangıç','Focal onset','Orta temporal girusta bir grup nöron olağan dışı biçimde birlikte ateşlenir.','A group of neurons in the middle temporal gyrus starts firing together abnormally.'),
    step(.5,[64,1578,-61],'Komşu kıvrım','Adjacent gyrus','Oluk altından geçen kısa U lifleri boyunca üst temporal girustaki komşu ağ da etkinleşir.','Short U-fibres beneath the sulcus recruit a neighbouring network in the superior temporal gyrus.'),
    step(.75,long.getPointAt(travel(.75)).toArray(),'Derin bağlantı','Deeper connection','Bu örnekte etkinlik, beyaz cevherde daha uzun bir bağlantı boyunca parietal loba yayılır.','In this example, activity spreads towards the parietal lobe along a longer white matter connection.'),
    step(1,[64.2,1599,-103],'Uzak ağ katılır','Distant recruitment','Supramarjinal girustaki topluluk da etkinleşir. Her fokal nöbet bu kadar uzağa yayılmaz.','A population in the supramarginal gyrus joins in. Some focal seizures remain more localised.'),
  ],
  build(root,parts){
    const centres=[short.getPoint(0),short.getPoint(1),long.getPoint(1)];
    const fields:((a:number)=>void)[]=[];
    for(const [key,m] of parts){
      const id=+key.slice(4),k=[152,151,147].indexOf(id);
      anatomy(root,key,m,id===118?0xf3dfc6:0xcea996,k>=0?.56:id===118?.16:id>=181&&id<=188?.95:1);
      if(k>=0)fields[k]=field(m,centres[k].toArray(),[18,18,21],[0xc84113,0xe18e1a,0x1a8574][k]);
    }
    // Separate parallel fascicles turn into the underlying white matter.
    const bundles=[short,long].map((path,k)=>{
      const b=new Fibres();
      for(let i=-2;i<=2;i++){
        const a=path.points.map((p,j)=>p.clone().addScaledVector(v(.35,.73,.54),i*1.08*Math.sin(Math.PI*j/(path.points.length-1))));
        b.add(a,.55,.38,48);
      }
      const mat=overlay(b.mesh(root,pigment(k?0x2e6d70:0x8f4826,.42)),3);
      const pulses=grains(root,13,k?0x64dbba:0xffc053,12);
      overlay(pulses,5);
      return (t:number)=>{
        const f=k?travel(t):ease(.235,.49,t);
        mat.opacity=.38+.57*ease(0,.12,f);
        for(let j=0;j<13;j++){
          const u=Math.max(0,f-.024*j),p=path.getPointAt(u);
          const r=(1-j/17)*(1.94+.3*Math.cos(j))*ease(0,.12,f);
          p.y+=Math.sin(14*u+j)*.7;
          grain(pulses,j,p,r,1.48*r,r,path.getTangentAt(u));
        }
        pulses.instanceMatrix.needsUpdate=true;
      };
    });
    const trees=centres.map((c,k)=>{
      const network=new Fibres();
      const population=grains(root,28,0xffffff);
      overlay(population,6);
      const nodes=Array.from({length:28},(_,i)=>{
        const a=i*2.4+k,d=10.5*Math.sqrt(i/28);
        const p=c.clone().add(v(4*rand(i+k)-2-d*d*.034,d*Math.cos(a)*.75,d*Math.sin(a)));
        const rootPoint=c;
        network.add([rootPoint,c.clone().lerp(p,.76).add(v(-1,1,-.6)),p],.49,.26,7);
        for(let j=0;j<3;j++){
          const d=v(rand(i+j)-.5,Math.cos(a+j*2),Math.sin(a+j*2)).multiplyScalar(2.6);
          network.add([p,p.clone().addScaledVector(d,.6).add(v(.3,.4,0)),p.clone().add(d)],.32,.08,5,5);
        }
        return p;
      });
      const dark=new T.Color([0x772826,0x874526,0x184e59][k]),bright=new T.Color([0xff8c37,0xffc14b,0x65d7bb][k]),color=new T.Color();
      const dendrites=overlay(network.mesh(root,pigment(dark.getHex(),.64)),4);
      return (t:number)=>{
        const fired=ease([.07,.38,.83][k],[.24,.5,.98][k],t);
        const drive=fired*(.88+.12*Math.cos((t-k*.25)*Math.PI*16));
        fields[k](drive);
        dendrites.opacity=.42+.56*drive;
        nodes.forEach((p,i)=>{
          const local=drive+(1-drive)*Math.pow(.5+.5*Math.cos(43*t+i*3.7+k),8)*.53;
          const r=.61+1.14*local;
          grain(population,i,p,r,r*.86,r);
          population.setColorAt(i,color.copy(dark).lerp(bright,local));
        });
        population.instanceMatrix.needsUpdate=true;
        population.instanceColor!.needsUpdate=true;
      };
    });
    return t=>{for(const draw of bundles)draw(t);for(const draw of trees)draw(t)};
  },
};
