import type {Mechanism} from './types.ts';
import {type P,type Tick,stage,mat,patch,solid,cord,cells,play,rise,rand,sin,cos,mix,max,seq,tint} from './shared/g02.ts';

const width=(y:number)=>.703+.074*max(y,0)-.253*rise(-y,.21,2.83)-.35*rise(-y,2.52,3.07);
const keys=[0,.25,.5,.75,1];
// The CEJ stays at y=0. Free margin, epithelial attachment and bone crest
// are separate landmarks, each measured against that fixed reference.
function support(side:number,p:number){
  const active=side>0?p:0,red=rise(active,.235,.49),loss=rise(active,.51,.773),bone=rise(active,.672,1);
  const margin=.309+.208*red-.741*bone,base=-.041-.789*loss-.563*bone;
  const crest=(u:number)=>-.497-.248*u-.039*cos(12*u)-(.662*loss+.806*bone)*(1-.66*rise(u,.012,.94));
  const soft=(u:number)=>margin+.094*sin(8*u)-.682*u-.186*u*u;
  const gap=.089+.06*red+.142*loss+.086*bone;
  return {base,margin,crest,soft,gap,red,loss,bone};
}
export const mechanism:Mechanism={
  title:['Periodontitiste diş desteğinin kaybı','Loss of tooth support in periodontitis'],kind:'change',
  note:['Sol alt ikinci küçük azıdan örnek kesit. Sağda yanak tarafı gösterilir. Her gingivit periodontitise ilerlemez. Cep derinliği ölçekli değildir.',
    'Section of the lower left second premolar, with the cheek side on the right. Gingivitis does not always progress to periodontitis. Pocket depth is illustrative.'],
  sources:[['NIDCR','https://www.nidcr.nih.gov/health-info/gum-disease']],
  steps:[
    stage(0,[.719,.014,.16],'Sabit mine-sement sınırı','Fixed cementoenamel junction','Sağlıklı diş eti kenarı sığ bir oluk oluşturur. Kök, periodontal bağ ile alveol kemiğine tutunur.','The healthy gingival margin forms a shallow sulcus. The periodontal ligament anchors the root to alveolar bone.'),
    stage(.25,[.924,.383,.199],'Diş eti kenarında plak','Plaque at the gumline','Diş yüzeyinde ve diş eti oluğunun girişinde bakteri içeren bir biyofilm birikir.','A bacterial biofilm collects on the tooth and at the entrance to the gingival sulcus.'),
    stage(.5,[1.18,.401,.11],'Gingivit','Gingivitis','Diş eti kızarır ve şişer. Bu aşamada köke tutunma düzeyi ve kemik tepesi korunur.','The gum becomes red and swollen. Attachment to the tooth and the bone crest are still preserved.'),
    stage(.75,[.78021,-.93265,.134],'Ataşman kaybı ve cep','Attachment loss and pocketing','Bu örnekte tutunma kaybıyla cebin tabanı mine-sement sınırından kök ucuna doğru ilerler.','In this example, loss of attachment shifts the base of the pocket from the cementoenamel junction towards the root tip.'),
    stage(1,[.923,-1.98,-.018],'Kemik desteği azalır','Bone support recedes','Alveol kemiğinin tepesi geriler. Diş eti çekilmesi kök yüzeyini açığa çıkarır ve daha az bağ lifi destek sağlar.','The alveolar crest recedes. Gingival recession exposes the root, and fewer ligament fibres remain to support the tooth.'),
  ],
  center:[0,-.52,-.47],eye:[.066,.126,1],size:[5.48,6.37],
  build(root){
    const ticks:Tick[]=[],dentin=mat(0xe4b77a),bone=mat(0xd3ad81,.72),enamel=mat(0xf6ebcd,.28);
    const rose=mat(0xe29a87,.41),affected=mat(0xde8b78,.37),lig=mat(0xb87966);
    const shift=tint(affected,0xb7484e);
    solid(root,'Single premolar root',dentin,[[-.683,.22],[-.676,-.74],[-.572,-1.62],[-.425,-2.53],[-.312,-2.91],[-.072,-3.058],
      [.206,-2.991],[.432,-2.58],[.555,-1.76],[.665,-.81],[.691,.223]],.019,1.21,.023);
    solid(root,'Premolar enamel',enamel,[[-.691,.014],[-.98,.76],[-.922,1.48],[-.564,1.862],[-.252,1.68],[.024,1.55],
      [.535,2.014],[.895,1.68],[1.029,1.01],[.697,.017]],.056,1.25,.029);
    solid(root,'Coronal dentin',dentin,[[-.684,.018],[-.779,.805],[-.533,1.465],[-.022,1.218],[.51,1.641],[.799,.91],[.696,.018]],.091,.21,.014);
    solid(root,'Pulp and canal',mat(0xb7504a),[[-.157,-.69],[-.26,.43],[-.33,.963],[0,.829],[.272,1.125],[.305,.381],[.157,-.73],
      [.039,-2.93],[-.063,-2.86]],.145,.18,.016);
    cord(root,'Neurovascular supply',mat(0x8a3039),[[-.032,-3.31,.058],[.001,-2.8,.17],[.014,-.87,.18],[-.122,.62,.17]],.021);
    // The apical socket continues beneath the root. A narrow canal is
    // reserved for the neurovascular bundle, rather than a void to the base.
    solid(root,'Apical socket',bone,[[-.495,-3.385],[-.504,-3.037],[-.349,-3.061],
      [-.183,-3.154],[.081,-3.174],[.33,-3.056],[.471,-3.043],[.47,-3.381]],-.021,1.18,.022);
    solid(root,'Apical ligament',lig,[[-.371,-2.836],[-.23,-2.965],[-.04,-3.018],[.2,-2.96],
      [.376,-2.861],[.363,-3.052],[.139,-3.174],[-.179,-3.148],[-.358,-3.059]],.011,.96,.021);
    const plaque=cells(root,'Plaque biofilm',mat(0xd5af5f,.48),94);
    for(const side of [-1,1]){
      const gum=side>0?affected:rose;
      const outline=seq(42,(_,u):P=>[side*width(-3.02*u),-3.02*u,.062]);
      cord(root,'Cementum',mat(0xcc995f),outline,.041);
      const boneAt=(u:number,v:number,p:number):P=>{
        const {crest}=support(side,p);
        const y=mix(crest(u),-3.42,v);
        return [side*mix(width(y)+.202,2.353+.046*sin(6*y),u),y,-.018];
      };
      const gumAt=(u:number,v:number,p:number):P=>{
        const {crest,soft,base,gap}=support(side,p);
        const y=mix(crest(u),soft(u),v);
        const next=width(y)+.041+.318*max(0,y)+gap*rise(y,base-.017,base+.114);
        return [side*mix(next,2.429+.074*sin(v*3.14),u),y,.072+.046*sin(3.14*v)];
      };
      for(const [name,m,point] of [['Alveolar bone',bone,boneAt],['Gingiva',gum,gumAt]] as const){
        const cut=patch(root,name,m,39,42,point,keys);
        ticks.push(cut.seek);
        for(let i=0;i<3;i++){
          const volume=patch(root,name+' margin',m,42,6,(u,v,p)=>{
            const q=i===0?point(u,name==='Gingiva'?1:0,p):point(i-1,u,p);
            return [q[0],q[1]+.017*sin(6*v)*sin(5*u),q[2]-1.23*v];
          },keys);ticks.push(volume.seek);
        }
        ticks.push(patch(root,name+' posterior',m,24,24,(u,v,p)=>{
          const [x,y,z]=point(u,v,p);return [x,y,z-1.23];
        },keys).seek);
      }
      const plane=patch(root,'Periodontal ligament',lig,6,32,(u,v,p)=>{
        const y=mix(support(side,p).crest(0),-3.002,v);
        return [side*(width(y)+.198*u),y,.025];
      },keys);ticks.push(plane.seek);
      const attached=patch(root,'Junctional epithelium',mat(0x9a4749),9,6,(u,v,p)=>{
        const y=support(side,p).base-.141*u;
        return [side*(width(y)+.034+v*.098),y,.134];
      },keys);ticks.push(attached.seek);
      const fibers=cells(root,'Ligament fibres',mat(0xf0c49e),34);
      const spaces=cells(root,'Trabecular spaces',mat(0x9d7255),108);
      const network=cells(root,'Gingival vessels',mat(0x9b3942),32);
      ticks.push(p=>{
        const a=support(side,p);
        for(let i=0;i<108;i++){
          const u=.086+.847*rand(i+39),v=.064+.85*rand(i+72);
          const [x,y]=boneAt(u,v,p),r=.025+.056*rand(i+117);
          spaces.place(i,[x,y,.002],[r,r*1.4,.031],i);
          if(i<34){
            const h=-.597-i*.069,w=rise(a.crest(.022)-h,0,.093);
            fibers.place(i,[side*(width(h)+.115),h,.071],[.014*w,.102*w,.014],-side*1.139);
          }
          if(i<32){
            const [gx,gy]=gumAt(.073+.82*i/32,.689+.152*cos(i*3.22),p);
            const k=.023+.022*a.red;
            network.place(i,[gx,gy,.126],[k,1.8*k,k],i);
          }
        }
      });
    }
    return play(...ticks,p=>{
      const a=support(1,p);shift(.9*a.red);
      for(let i=0;i<94;i++){
        const y=mix(.635,a.base+.111,rand(i+11)),r=(.028+.039*rand(i))*rise(p,.02,.243);
        plaque.place(i,[width(y)+.326*max(0,y)+.043+.046*rand(i+5),y,.174],[r,r*1.17,r],i);
      }
    });
  },
};
