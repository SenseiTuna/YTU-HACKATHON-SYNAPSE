import type {Mechanism} from './types.ts';
import {ease,gauss,mix,shade,step,tau,tissue,type P} from './shared/g04.ts';
const {sin,cos,PI}=Math;

const gut=(u:number):P=>[-1.79+.176*sin(4*u),2.27-4.52*u,-.023];


export const mechanism:Mechanism={
  title:['İnen kolonda gerilme duyusu','Stretch sensation in the descending colon'],
  kind:'function',eye:[.053,.047,1],center:[0,0,-.18],size:[6.81,5.01],
  note:['İBS’de görülebilen visseral aşırı duyarlılık örneği. Aynı gerilme iki yanıtla karşılaştırılır. Sinir yolu kısaltıldı. Odaksal doku hasarı gösterilmez.',
    'An example of visceral hypersensitivity in IBS. Two responses to equal stretch are compared. The nerve pathway is shortened. No focal tissue injury is implied.'],
  sources:[['NIDDK · Irritable bowel syndrome','https://www.niddk.nih.gov/health-information/digestive-diseases/irritable-bowel-syndrome/symptoms-causes'],
    ['Neural mechanisms of visceral hypersensitivity','https://pmc.ncbi.nlm.nih.gov/articles/PMC3362095/']],
  steps:[
    step(0,[-1.604,.056,.295],'Açık lümen','Patent lumen','Kolon duvarında kıvrımlar ve kas katmanları izlenir. Duyu lifleri duvarda dallanır.','The colon has folds and muscle layers. Sensory fibers branch within its wall.'),
    step(.25,[-.539,-.20,.064],'Gerilme','Stretch','İçerik duvarı gerer. Mekanik uyarı duvardaki duyu uçlarını etkinleştirir.','Contents stretch the wall. The mechanical stimulus activates sensory endings.'),
    step(.5,[1.825,.174,.272],'Olağan yanıt','Usual response','Seyrek uyarılar duyu lifi boyunca omuriliğe doğru iletilir. Duyu nöronunun gövdesi arka kök gangliyonundadır.','Sparse impulses travel toward the spinal cord. The sensory neuron cell body lies in the dorsal root ganglion.'),
    step(.75,[-.539,-.20,.064],'Aynı gerilme','Equal stretch','İkinci örnekte duvar aynı miktarda gerilir. Duyarlı uçlar aynı uyarana daha sık yanıt verir.','The second example has the same wall stretch. Sensitized endings respond more often to the same stimulus.'),
    step(1,[2.58,.483,.213],'Artmış duyusal iletim','Heightened sensory signaling','Artan sinyal trafiği normal miktarda içeriğin bile ağrılı algılanmasına katkıda bulunabilir.','Increased signaling can contribute to pain even with a normal amount of bowel contents.'),
  ],
  build(root){
    const {lumen,tube,oval,run}=tissue(root,'Descending colon and spinal sensory neuron');
    let stretch=0;
    // Let the folds yield at contact instead of intersecting the contents.
    // Both sensory responses use this exact same distension.
    const bore=(u:number)=>{
      const [x,y]=gut(u);
      const h=(y+.066)/(.628+.197*stretch);
      const contact=(.52+.308*stretch)*Math.sqrt(Math.max(0,1-h*h))+Math.abs(x+1.698);
      return Math.max(.622+.093*cos(11*PI*u)+.29*stretch*gauss(u-.515,.156),contact+.052);
    };
    lumen(gut,bore,.213,{transverse:[1,0],inner:0xe39886,relief:.052});
    const end=(u:number)=>gut(u)[0]+bore(u)+.114;
    // The sensory trunk emerges from the moving muscle layer. Keep
    // the ganglion fixed and taper the displacement along the axon.
    const trunk=.547;
    const nerve=(u:number):P=>{
      const attachment=1-ease(0,.37,u);
      return [-.887+3.942*u+attachment*(end(trunk)+.935),
        -.154+.77*u+.22*sin(7.21*u)-.049*cos(24*u),.211-.186*attachment];
    };
    // Afferent terminals sit within the outer muscle, with the soma
    // on a short stem off the conducting axon (pseudounipolar neuron).
    for(let j=0;j<8;j++)tube(v=>{
      const u=mix(trunk,.525+(j-3.5)*.043,v);
      return [end(u)+mix(.048,.018*cos(8*v+j),v),gut(u)[1],.025];
    },v=>.034*(1-.62*v),0xe2ac49,17);
    for(let j=-2;j<=2;j++)tube(v=>{
      const [x,y,z]=nerve(v);
      return [x,y+.043*j+.022*sin(22*v+j),z-.008*j*j];
    },.026,j===0?0xffcc72:0xbf8135,69);
    const [x,y,z]=nerve(.68);
    tube(v=>[x+.121*sin(PI*v),y-.685*v,z],.068,0xd39a3c,26);
    return run(t=>{
      const a=ease(.019,.246,t)*(1-ease(.503,.604,t)),b=ease(.604,.749,t);
      stretch=a+b;
      oval(-1.698,-.066,-.205,.52+.308*stretch,.628+.197*stretch,.539,0xb99c68);
      for(let k=0;k<52;k++){
        const u=k/51,[X,Y]=gut(u);
        oval(X-bore(u)-.119,Y,.016,.037,.049,.023,0xc97766,.1);
      }
      oval(x,y-.857,z,.333,.322,.264,0xd69b45);
      oval(x-.04,y-.876,z+.211,.121,.128,.079,0x795267);
      for(let j=0;j<17;j++){
        const angle=j*tau/17;
        oval(x+.342*cos(angle),y-.866+.341*sin(angle),z+.052,.058,.043,.046,0xb89a71,angle);
      }
      for(let j=0;j<8;j++){
        const u=.525+(j-3.5)*.043;
        oval(end(u),gut(u)[1],.021,.046,.066,.043,shade(0xc59246,0xffdf93,stretch),.14);
      }
      for(let k=0;k<11;k++){
        const u=k<2?(t-.233)*3.02-k*.38:(t-.685)*3.03-(k-2)*.105;
        if(u<0||u>1)continue;
        const [px,py,pz]=nerve(u);
        oval(px,py,pz+.067,.114,.081,.062,0xffed9e);
      }
    });
  },
};
