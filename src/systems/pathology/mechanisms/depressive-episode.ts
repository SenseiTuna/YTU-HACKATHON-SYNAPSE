import * as T from 'three';
import type { Mechanism } from './types.ts';
import { anatomy, ease, field, Fibres, grain, grains, pigment, rand, step, v } from './shared/g03.ts';
import type { P } from './shared/g03.ts';

// Centres are paired locations on this HRA specimen. Sample local branches
// separately in each nucleus or gyrus, without drawing a causal chain.
const locations:Record<number,[number,P]>={
  80:[0,[8,1575,-44]],215:[0,[-11,1575,-45]],
  139:[1,[13.73,1571.24,-17.4]],272:[1,[-13.78,1571.36,-17.81]],
  165:[2,[3.9,1594.08,-25.75]],298:[2,[-6.97,1593.69,-26.75]],
};
const response=[
  [.77,1,.52,.19,.34], // accumbens
  [1,.55,.48,.27,.43], // medial orbitofrontal cortex
  [.45,.48,1,.56,.37], // anterior cingulate
];

function localActivity(root:T.Group,m:T.Mesh,k:number,center:P){
  const origin=v(...center),pos=m.geometry.attributes.position;
  const radius:P=k===0?[9,7,7]:k===1?[11,9,16]:[8,16,14];
  const samples:T.Vector3[]=[];
  for(let i=0;i<pos.count;i++){
    const p=v().fromBufferAttribute(pos,i).multiplyScalar(1000);
    if(p.clone().sub(origin).divide(v(...radius)).length()<1)samples.push(p);
  }
  const selected=[origin];
  // Farthest-point selection follows the real surface even where the
  // two anterior cingulate gyri are separated only by the midline.
  for(let i=0;i<14;i++){
    let far=0,next=origin;
    for(const q of samples){
      let d=Infinity;
      for(const p of selected)d=Math.min(d,p.distanceToSquared(q));
      if(d>far){far=d;next=q}
    }
    selected.push(next);
  }
  const paths=new Fibres();
  const points=grains(root,42,0xffffff,9);
  const sites=selected.slice(1).map((point,i)=>{
    const start=origin.clone().lerp(point,.16);
    const mid=origin.clone().lerp(point,.6).add(v(.42*Math.cos(i),.71*Math.sin(i),-.53));
    const end=point.clone().lerp(origin,.08);
    paths.add([start,mid,end],.347,.123,9);
    const sibling=selected[1+(i+4)%14];
    const fork=end.clone().lerp(sibling,.24);
    paths.add([mid,fork.clone().lerp(mid,.53).add(v(.31,.49,0)),fork],.24,.072,7);
    return {mid,end,fork};
  });
  const neutral=new T.Color(0x53888a),warm=new T.Color(0xffbf62),tint=new T.Color();
  const branch=paths.mesh(root,pigment(0xe99b54,.84));
  branch.renderOrder=3;
  const highlight=field(m,center,radius,0xe58c48);
  const posTemp=v();
  return (t:number)=>{
    const n=Math.min(3,Math.floor(t*4)),s=ease(0,1,t*4-n);
    const intensity=T.MathUtils.lerp(response[k][n],response[k][n+1],s);
    const pulse=.82+.18*Math.cos(t*8*Math.PI+.44*k);
    highlight(intensity*pulse);
    branch.material.opacity=.29+.68*intensity;
    branch.material.color.copy(neutral).lerp(warm,intensity);
    sites.forEach(({mid,end,fork},i)=>{
      const u=(t*3.37+rand(i+5*k))%1;
      const level=ease(rand(i)*.71,.98,intensity);
      const amplitude=.1+.9*level*(.58+.42*Math.sin(Math.PI*u));
      const r=.28+1.03*amplitude;
      grain(points,i,end,r,r*.87,r);
      grain(points,i+14,fork,r*.65);
      grain(points,i+28,posTemp.lerpVectors(mid,end,u),.21+.46*amplitude);
      tint.copy(neutral).lerp(warm,amplitude);
      for(let j=0;j<3;j++)points.setColorAt(i+14*j,tint);
    });
    points.instanceColor!.needsUpdate=true;
    points.instanceMatrix.needsUpdate=true;
  };
}

export const mechanism:Mechanism={
  title:['Çizimden alınan haz ve ödül ağı','Enjoyment of drawing and the reward network'],
  kind:'function',atlas:true,eye:[.54,-.37,-1],center:[0,1602,-44],size:[133,119],
  note:['Bir öğrencinin öyküsü üzerinden ödülle ilişkili işlevler karşılaştırılıyor. Parlaklık olası yanıt farklarını simgeler. Bu bir beyin ölçümü, hasar haritası veya tanı testi değildir.',
    'Reward-related functions are compared through one student’s story. Brightness illustrates possible differences in response. It is not a brain measurement, injury map or diagnostic test.'],
  sources:[['PubMed Central · Prefrontal cortex and depression','https://pmc.ncbi.nlm.nih.gov/articles/PMC8617037/'],
    ['PubMed Central · Ventral striatum and reward processing','https://pmc.ncbi.nlm.nih.gov/articles/PMC10622982/'],
    ['PubMed · Effort for rewards in depression','https://pubmed.ncbi.nlm.nih.gov/34274800/']],
  steps:[
    step(0,locations[139][1],'Sevilen bir etkinlik','A favourite activity','Öğrenci çizim yapmaktan keyif alır. Medial orbitofrontal korteks, bir etkinliğin kişiye ne kadar değerli geldiğinin değerlendirilmesine katılır.','A student enjoys drawing. The medial orbitofrontal cortex helps evaluate the personal value of an activity.'),
    step(.25,locations[215][1],'Ödül beklentisi','Anticipating a reward','Çizime başlamayı düşünmek bile istek uyandırabilir. Nucleus accumbens ödül beklentisine yanıt veren bölgelerden biridir.','The thought of starting a drawing can be motivating. The nucleus accumbens is one region that responds to anticipated reward.'),
    step(.5,locations[165][1],'Çabayı değerlendirmek','Weighing the effort','Çizimi sürdürmek emek ister. Ön singulat korteks çaba ile beklenen ödülün birlikte değerlendirilmesine katılır.','Continuing a drawing takes effort. The anterior cingulate cortex helps weigh that effort against the expected reward.'),
    step(.75,locations[80][1],'Hazda azalma','Diminished pleasure','Öğrenci artık çizimden eskisi kadar keyif almıyor. Bazı kişilerde ödülle ilişkili yanıtlar daha zayıf olabilir.','The student no longer enjoys drawing as much. Reward-related responses may be weaker in some people.'),
    step(1,locations[272][1],'Günlük yaşama etkisi','Impact on everyday life','Üç haftada uyku sık bölünüyor, ilgi azalıyor ve daha az çizim tamamlanıyor. Süre ve günlük işlev birlikte değerlendirilir.','Over three weeks, sleep is often interrupted, interest wanes and fewer drawings are completed. Duration and daily functioning are assessed together.'),
  ],
  build(root,parts){
    const circuits:((t:number)=>void)[]=[];
    for(const [key,m] of parts){
      const id=+key.slice(4),site=locations[id];
      if(site){
        const [k,center]=site;
        anatomy(root,key,m,[0x65b8b2,0xb58383,0xbda3b0][k],[.8,.6,.65][k]);
        m.renderOrder=2;
        circuits.push(localActivity(root,m,k,center));
      }else{
        const striatum=[76,79,211,214].includes(id),callosum=id===120||id===253;
        anatomy(root,key,m,callosum?0xe3c6a5:0xd2a995,callosum?.19:striatum?.25:.13);
      }
    }
    return t=>{for(const activate of circuits)activate(t)};
  },
};
