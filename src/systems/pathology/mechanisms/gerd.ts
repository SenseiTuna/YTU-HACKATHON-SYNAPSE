import type {Mechanism} from './types.ts';
import {ease,gauss,mix,seed,shade,step,tissue} from './shared/g04.ts';
const {sin,cos,max,PI}=Math;

const y=(u:number)=>2.62-4.88*u;
const mid=(u:number)=>-.79+.98*ease(.425,.82,u)+.061*sin(9*u);
const junction=.391;

export const mechanism:Mechanism={
  title:['Mide ile özofagus arasındaki bariyer','The gastroesophageal barrier'],
  kind:'function',eye:[.12,.15,1],center:[.02,.14,-.68],size:[5.92,5.46],
  note:['Kardiya ve distal özofagusun boyuna kesiti. Tek bir reflü atağı tanı koydurmaz. Son kare temizlenmeyi gösterir.',
    'Longitudinal section of the cardia and distal esophagus. One reflux episode alone does not establish a diagnosis. The final view shows clearance.'],
  sources:[['NIDDK · GER and GERD','https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/symptoms-causes']],
  steps:[
    step(0,[-.79,.71,0],'Kapalı bariyer','Closed barrier','Alt özofagus sfinkterinin tonusu ve diyaframın kas lifleri mide içeriğini aşağıda tutar.','Lower esophageal sphincter tone and the crural diaphragm help retain gastric contents.'),
    step(.25,[-.82,.67,0],'Yutma','Swallowing','Sfinkter gevşer. Lokma özofagustan mideye doğru iner.','The sphincter relaxes. The bolus descends from the esophagus toward the stomach.'),
    step(.5,[-.8,.65,0],'Yeniden kapanma','Closure after transit','Lokma mideye ulaşınca kas tonusu geri döner.','After the bolus enters the stomach, sphincter tone returns.'),
    step(.75,[-.73,1.53,.02],'Geri kaçış','Reflux','Yutma dışında gelişen gevşeme, mide içeriğinin distal özofagusa yükselmesine izin verir.','Relaxation between swallows allows gastric contents to rise into the distal esophagus.'),
    step(1,[-.515,1.107,-.125],'Özofagusun temizlenmesi','Esophageal clearance','İtici kasılma sıvıyı aşağı taşır. Tekrarlayan temas yanmaya yol açabilir.','A propulsive contraction moves fluid back down. Repeated exposure can cause heartburn.'),
  ],
  build(root){
    const {lumen,tube,grid,put,oval,run}=tissue(root,'Cardia and gastroesophageal junction');
    let opening=0,backflow=0,clear=0,time=0;
    function bore(u:number){
      const stomach=ease(.427,.785,u);
      const squeeze=.13*gauss(u-(.115+.26*clear),.049)*sin(PI*clear);
      return .354+.018*sin(21*u)-.314*(1-opening)*gauss(u-junction,.062)-squeeze
        +stomach*(1.51-.31*ease(.852,1,u));
    }
    lumen(u=>[mid(u),y(u),0],bore,u=>.174+.11*gauss(u-junction,.088),{
      segments:107,transverse:[1,0],folds:10,relief:.118,
      inner:u=>shade(0xe99d8a,0xb83b32,max(ease(.44,.55,u)*.59,backflow*gauss(u-.32,.16))),
    });
    for(const side of [-1,1]){
      for(let k=0;k<5;k++)tube(v=>{
        const u=.38+.019*k+.15*v;
        return [mid(u)+side*(.56+.15*opening+1.41*v),y(u)+.18*sin(v*PI),-.21-.32*v];
      },u=>.081*(1-.76*u),k%2?0x943b37:0xae5044,32);
      for(let k=0;k<4;k++)tube(v=>{
        const u=.51+.49*v,r=bore(u),a=.27+.33*k+.082*sin(23*u+k);
        return [mid(u)+side*(r-.043)*cos(a),y(u),-(r-.043)*sin(a)];
      },v=>.068*sin(PI*v),0xe78865,39);
    }
    // A continuous liquid column narrows through the sphincter.
    grid(26,62,(a,b,i)=>{
      const edge=.715-.548*backflow+.015*sin(9*time+a*6)*(.48+backflow);
      const u=mix(edge,1,b),w=bore(u)*.92*(.51+.49*ease(0,.066,b));
      put(i,mid(u)+(2*a-1)*w,y(u),.006+.034*sin(PI*a)+.009*sin(29*b+3*a),0xbb782f,.93+.08*sin(18*a+5*b));
    });
    return run(t=>{
      time=t;
      opening=max(gauss(t-.25,.093),ease(.54,.68,t)*(1-ease(.865,.972,t)));
      backflow=ease(.585,.745,t)*(1-ease(.769,.96,t));
      clear=ease(.754,1,t);
      const u=mix(.08,.74,ease(.044,.464,t)),q=1-ease(.401,.496,t);
      oval(mid(u),y(u),-.011,.25*q,.372*q,.225*q,0xe3b982);
      for(let k=0;k<32;k++){
        const a=k*2.4,f=seed(k+3),s=.047*q;
        oval(mid(u)+.18*sin(a)*f,y(u)+.29*cos(a)*f,.16*q,s,s*1.32,s,0xd39b61,a);
      }
      for(let k=0;k<39;k++){
        const a=seed(k+76),v=.758+.217*seed(k+17),r=.014+.031*seed(k+22);
        oval(mid(v)+(a-.5)*2.43,y(v)+.045*sin(k+6*t),.05,r,r*.77,r,0xe3aa52);
      }
    });
  },
};
