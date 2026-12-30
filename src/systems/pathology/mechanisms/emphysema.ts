import type {Mechanism} from './types.ts';
import {type P,type Tick,stage,mat,patch,cells,cord,play,mix,tau,sin,cos,rise,rand,seq,group} from './shared/g02.ts';

// Sections of radial septa share the same alveolar duct and pleated outer wall.
// Retraction begins at the free margins. The partitions on the right survive.
const wall=(a:number)=>2.28+.196*cos(8*a)+.099*sin(3*a)+.047*sin(15*a);
function polar(a:number,r:number,z:number):P{return [r*cos(a),.88*r*sin(a),z];}
export const mechanism:Mechanism={
  title:['Amfizemde alveol duvarı kaybı','Alveolar wall loss in emphysema'],kind:'change',
  note:['Sağ üst lobdan büyütülmüş bir asinus kesiti. Uzun süreli hasar ve tek bir soluk verme birlikte gösterilir. Tanecikler havayı temsil eder.',
    'Enlarged acinus in the right upper lobe. Long-term damage and a single expiration are shown together. Particles represent air.'],
  sources:[['American Lung Association','https://www.lung.org/lung-health-diseases/lung-disease-lookup/emphysema']],
  steps:[
    stage(0,[-.92,.34,.09],'İnce bölmeler','Thin partitions','Alveoller ortak bir kanala açılır. Aralarındaki bölmelerde kılcal damarlar ve elastik lifler bulunur.','Alveoli open into a shared duct. Their partitions contain capillaries and elastic fibres.'),
    stage(.25,[-1.21,-.48,.13],'Duvar hasarı','Wall damage','Bazı alveol bölmelerinde doku ve elastik lif kaybı başlar.','Some alveolar partitions begin to lose tissue and elastic fibres.'),
    stage(.5,[-1.521,.212,-.962],'Hava boşlukları birleşir','Air spaces merge','Bölmeler parçalandıkça komşu hava boşlukları büyür ve gaz alışverişi yüzeyi azalır.','As partitions break down, neighbouring spaces enlarge and the area for gas exchange decreases.'),
    stage(.75,[-2.3084,.6785,.1367],'Elastik destek azalır','Loss of elastic support','Soluk alma sonunda bu genişlemiş bölgeyi geri çekecek elastik doku daha azdır.','At the end of inspiration, less elastic tissue is available to pull the enlarged region back.'),
    stage(1,[.14,2.52,-.57],'Hava hapsi','Air trapping','Soluk verirken küçük hava yolu daralabilir. Hasarlı kesim yeterince boşalamaz ve içinde fazla hava kalır.','During expiration the small airway can narrow. The damaged region empties incompletely and retains excess air.'),
  ],
  eye:[.12,.14,1],center:[-.22,.4,-.47],size:[6.52,6.49],
  build(root){
    const sac=group(root,'Sectioned acinus'),ticks:Tick[]=[];
    const margin=mat(0xefaa8d),cap=mat(0x9f4249,.42),elastic=mat(0xf1c297),septum=mat(0xd97f6e);
    patch(sac,'Pleated acinar floor',mat(0xab5f5f),128,25,(u,v)=>{
      const a=u*tau,r=wall(a)*v;
      return polar(a,r,-.28-.86*(1-v*v)+.119*cos(8*a)*v);
    });
    patch(sac,'Shared alveolar surface',margin,128,15,(u,v)=>{
      const a=u*tau;
      return polar(a,wall(a)+.128*sin(v*3.14),mix(-.57,.12,v)+.047*sin(19*a));
    });
    for(const [m,b,z] of [[margin,.108,.116],[cap,.042,.193],[elastic,.028,.171]] as const)
      cord(sac,'Septal rim',m,seq(120,(_,u)=>polar(tau*u,wall(tau*u)+(m===elastic?.073:0),z)),b,true,192);
    for(let i=0;i<8;i++){
      const a=(i+.5)*tau/8,loss=[.05,.1,.94,.8,.99,.89,.36,.04][i];
      const edge=(s:number,t:number,z:number,w:number)=>{
        const b=a+.027*sin(6*s+i)+.019*z+.016*t*sin(10*s);
        const r=mix(.62,wall(a)+.05,s);
        const x=polar(b,r,z);
        return [x[0]-w*sin(b),x[1]+w*cos(b),x[2]] as P;
      };
      const at=(u:number,p:number)=>mix(.98*loss*rise(p,.014+i*.011,.527+i*.013),1,u);
      for(const k of [-1,1]){
        const l=patch(sac,'Interalveolar septum',septum,25,12,(u,v,p)=>{
          const s=at(u,p);
          return edge(s,p,mix(-1+.65*s,.154+.053*sin(9*s+i),v),k*(.055-.034*p*loss));
        },[0,.25,.5,.75,1]);ticks.push(l.seek);
      }
      for(const k of [-1,0,1]){
        const l=patch(sac,k===0?'Capillary':'Elastic fibres',k===0?cap:elastic,31,7,(u,v,p)=>{
          const s=at(u,p),d=(k===0?.051:.029)*(1-.42*loss*rise(p,.05,.25));
          return edge(s,p,.146+.053*sin(9*s+i)+d*cos(v*tau),k*.062+d*sin(v*tau));
        },[0,.25,.5,.75,1]);ticks.push(l.seek);
      }
    }
    const throat=patch(root,'Noncartilaginous bronchiole',mat(0xcb7669),28,21,(u,v,p)=>{
      const a=u*tau;
      const r=.46-.31*p*sin(v*2.66);
      return [.26*v+r*cos(a),1.805+1.365*v,-1.061+.38*rise(v,0,.47)+r*sin(a)];
    },[0,1]);
    const specks=cells(sac,'Trapped and exhaled air',mat(0xb8dfe0,.25,.8),53);
    return play(...ticks,p=>{
      const destruction=rise(p,.22,.69),breath=rise(p,.54,.75),out=rise(p,.75,1);
      const w=1+.092*destruction+.074*breath-.054*out;
      sac.scale.set(w,1+.058*destruction+.078*breath-.051*out,1+.156*destruction);
      sac.position.x=-.264*destruction;
      throat.seek(out);
      for(let j=0;j<53;j++){
        const a=rand(j+4)*tau,r=.37+1.49*rand(j+72);
        const trapped=cos(a)<-.18;
        const f=out*(trapped?.12:.86+.14*rand(j));
        const q=polar(a+.27*breath,r,-.32+.12*sin(j*6));
        const d=.052+.039*rand(j+188);
        // First reach the mouth, then follow the centre of the narrowing
        // bronchiole in world space, compensating for the acinus motion.
        const via=rise(f,.01,.72),exit=rise(f,.72,1);
        const x=(.196*exit-sac.position.x)/sac.scale.x;
        const y=(1.809+1.017*exit)/sac.scale.y;
        const z=(-1.061+.38*rise(exit,0,.59))/sac.scale.z;
        const k=d*(trapped?1:1-rise(f,.6,.91));
        specks.place(j,[mix(q[0],x,via),mix(q[1],y,via),mix(q[2],z,via)],[k,k*1.19,k]);
      }
    });
  },
};
