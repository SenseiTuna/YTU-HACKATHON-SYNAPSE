import type {Mechanism} from './types.ts';
import {ease,gauss,mix,seed,shade,step,tau,tissue,type P} from './shared/g04.ts';
const {sin,cos,sqrt,PI}=Math;

const axis=(u:number):P=>[mix(-3.43,3.43,u),-.182+.538*cos(6.08*u+.28),0];
const pockets=(u:number)=>.675+.277*sqrt(.54+.458*cos(13*PI*u+.46));

export const mechanism:Mechanism={
  title:['Kolonda gecikmiş ilerleme','Delayed colonic transit'],
  kind:'function',eye:[.061,.181,1],center:[0,-.15,-.31],size:[7.42,4.23],
  note:['Transvers kolondan büyütülmüş bir bölüm. İki itici dalga arasındaki bekleme kısaltıldı. Yavaş geçiş fiziksel tıkanma anlamına gelmez.',
    'An enlarged segment of transverse colon. The interval between propulsive waves is compressed. Slow transit does not imply mechanical obstruction.'],
  sources:[['Idiopathic slow transit constipation','https://pmc.ncbi.nlm.nih.gov/articles/PMC10819559/'],
    ['NIDDK · Constipation','https://www.niddk.nih.gov/health-information/digestive-diseases/constipation/symptoms-causes']],
  steps:[
    step(0,[-2.1121,.0902,.5137],'Yumuşak içerik','Soft contents','Su içeren bağırsak içeriği kolonun kese biçimli bölümlerinden birinde durur.','Water-rich contents rest in one of the sacculations of the colon.'),
    step(.25,[-2.1994,.6746,0],'İtici kasılma','Propulsive contraction','Kasılma içeriğin arkasından ilerler ve onu kısa bir mesafe öteye taşır.','A contraction travels behind the contents and moves them a short distance.'),
    step(.5,[-1.0202,-.3698,.5034],'Uzun bekleme','Long pause','Bu örnekte itici kasılmalar seyrektir. Lümen açıkken bile içerik aynı bölgede uzun süre kalır.','In this example propulsive contractions are infrequent. Contents remain in one region despite an open lumen.'),
    step(.75,[-1.269,-1.4106,.1232],'Suyun geri emilimi','Water reabsorption','Temas süresi uzadıkça kolon daha çok su emebilir. İçeriğin hacmi azalır.','Longer contact allows the colon to absorb more water. The contents lose volume.'),
    step(1,[.328,-.6596,.3704],'Sertleşen dışkı','Firmer stool','Bir sonraki kasılma daha kuru, parçalı içeriği ileri taşır. Toplam ilerleme sınırlı kalır.','The next contraction advances drier, lumpier contents. Overall progress remains limited.'),
  ],
  build(root){
    const {lumen,tube,grid,put,oval,run}=tissue(root,'Transverse colon · haustra and longitudinal muscle');
    let wave=0,near=0,dry=0,pos=.188;
    const bore=(u:number)=>pockets(u)*(1-.488*wave*gauss(u-near,.069));
    lumen(axis,bore,.164,{transverse:[0,1],segments:114,folds:5,inner:0xda8d79});
    // A taenia follows the outer wall on the uncut posterior surface.
    for(let j=-2;j<=2;j++)tube(v=>{
      const [x,y]=axis(v),r=bore(v)+.166;
      return [x,y+r*.431+.032*j,-r*.903];
    },.029,0xd9a588,86);
    grid(42,29,(u,v,i)=>{
      const a=tau*u,b=PI*v,h=cos(b),p=pos+h*(.11-.029*dry),[x,y]=axis(p);
      const d=(.51-.138*dry)*sin(b)*(1+.044*sin(5*a+b)+(.018+.137*dry)*cos(14*b+.28*sin(a)));
      put(i,x,y+cos(a)*d,.037+d*sin(a),shade(0xc29457,0x835336,dry),.941+.061*sin(22*a+11*b));
    });
    return run(t=>{
      const one=ease(.024,.326,t),two=ease(.789,1,t);
      pos=.188+.162*one+.199*two;
      near=pos-.145;
      wave=sin(PI*one)+sin(PI*two);dry=ease(.288,.867,t);
      for(let j=0;j<32;j++){
        const u=pos+(seed(j+38)-.5)*.137,[x,y]=axis(u),s=.049+.097*dry;
        const a=seed(71+j)*tau;
        oval(x,y+.241*sin(a),.194+.068*cos(a),s,s*.827,s,shade(0xb78648,0x895131,dry),a);
      }
      for(let j=0;j<25;j++){
        const u=pos+(seed(31+j)-.5)*.115,[x,y]=axis(u),sg=j%2?1:-1;
        const flow=ease(.31+.012*j,.586+.012*j,t),r=.049*(1-ease(.89,1,flow));
        oval(x,y+sg*mix(.226,bore(u)+.051,flow),.421*(1-flow)+.038,r,r*1.15,r,0x84c0c5);
      }
    });
  },
};
