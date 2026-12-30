import type {Mechanism} from './types.ts';
import {type P,ease,gauss,mix,seed,shade,step,tau,tissue} from './shared/g04.ts';
const {abs,sin,cos,PI}=Math;

const membrane=(x:number)=>.216+.046*cos(3*x)+.043*sin(5*x);
const sites=[-2.39,-1.55,-.72,.28,1.24,2.32];
function trackedGlucose(t:number):P {
  return [sites[2]+.05*sin(7*t),mix(.953,-.542,ease(.719,.98,t)),.2];
}
export const mechanism:Mechanism={
  title:['Kas hücresinde insülin direnci','Insulin resistance in muscle'],
  kind:'function',eye:[.095,.122,1],center:[0,-.026,-.313],size:[6.94,4.36],
  note:['Tip 2 diyabette kasın insüline yanıtı örneklenir. Pankreas ve karaciğer de rol oynar. Moleküller ve taşıyıcı sayıları temsildir.',
    'This example focuses on muscle insulin resistance in type 2 diabetes. The pancreas and liver also contribute. Molecules and transporter counts are illustrative.'],
  sources:[['Physiological Reviews · Insulin action and resistance','https://pmc.ncbi.nlm.nih.gov/articles/PMC6170977/'],
    ['NIDDK · Symptoms and causes of diabetes','https://www.niddk.nih.gov/health-information/diabetes/overview/symptoms-causes']],
  steps:[
    step(0,trackedGlucose(0),'Glukoz hücre dışında','Extracellular glucose','Yemekten sonra glukoz kas lifinin çevresine ulaşır. GLUT4 taşıyıcılarının çoğu hücre içindeki keseciklerdedir.','After a meal glucose reaches the muscle fiber. Most GLUT4 transporters are in intracellular vesicles.'),
    step(.25,[-2.4,.735,.048],'İnsülin bağlanır','Insulin binds','Pankreastan gelen insülin, kas hücresi yüzeyindeki reseptöre bağlanır.','Insulin released by the pancreas binds to receptors on the muscle cell surface.'),
    step(.5,[-.72,-.51,.077],'Zayıf hücre içi yanıt','Impaired signaling','Bu örnekte insülin sinyali yalnızca bazı GLUT4 keseciklerini zara yöneltir.','In this example insulin signaling recruits only some GLUT4 vesicles to the membrane.'),
    step(.75,[-.72,.244,.056],'Sınırlı taşıyıcı yerleşimi','Limited transporter insertion','Bir kesecik zarla kaynaşır. Diğerleri hücre içinde kaldığından yüzeye daha az GLUT4 yerleşir.','A vesicle fuses with the membrane. Others stay inside the cell, so fewer GLUT4 transporters reach the surface.'),
    step(1,trackedGlucose(1),'Glukoz alımı azalır','Reduced glucose uptake','Bir miktar glukoz kasa girer. Yetersiz alım kan glukozunun yüksek kalmasına katkıda bulunur.','Some glucose enters the muscle. Reduced uptake contributes to elevated blood glucose.'),
  ],
  build(root){
    const {grid,put,tube,oval,run}=tissue(root,'Skeletal myocyte · sarcolemma and GLUT4 vesicles');
    let fusion=0,response=0;
    // The cut membrane puckers, then flattens as vesicular membrane merges.
    const edge=(x:number)=>membrane(x)-.229*gauss(x+.72,.259)*sin(PI*fusion);
    grid(108,24,(u,v,i)=>{
      const x=mix(-3.25,3.25,u);
      put(i,x,mix(-1.886,edge(x),v),-.521+.018*sin(x*13+v*27),0xa54c48,.87+.112*cos(55*v+2*x));
    });
    grid(106,14,(u,v,i)=>{
      const x=mix(-3.25,3.25,u);
      put(i,x,edge(x)+.018*cos(8*v+x),.093-v*1.24,0xd89a77,.92+.081*sin(26*u+4*v));
    });
    for(let j=0;j<6;j++){
      const y=-1.836+.118*j;
      tube(u=>[mix(-3.22,3.22,u),y+.029*sin(5*u+j),-.134],.061,u=>sin(55*u)>.2?0xc57764:0x9b4743,102,10,true);
    }
    for(const x of [sites[0],sites[4]])for(const s of [-1,1]){
      tube(v=>[x+s*(.083+.075*sin(v*PI)),membrane(x)+mix(-.285,.428,v),.114],.058,0x5f7779,20,8,true);
      tube(v=>[x+s*(.087+.154*v),membrane(x)+.405+.062*sin(PI*v),.116],.077,0x779893,14,8,true);
    }
    return run(t=>{
      const bind=ease(0,.251,t);
      response=ease(.251,.618,t);
      fusion=ease(.54,.749,t);
      for(let k=0;k<62;k++){
        const x=(k-30.5)*.105;
        if(abs(x+.72)<.153* fusion)continue;
        for(const side of [-1,1])oval(x,edge(x)+side*.056,.131,.053,.047,.046,side>0?0xf1c293:0xd78b60);
      }
      for(const x of [sites[0],sites[4]]){
        const y=mix(1.671,membrane(x)+.537,bind);
        for(let k=0;k<11;k++)oval(x+.118*cos(k*2.4),y+.066*sin(k*2.4),.15+.047*sin(k),.071,.063,.068,k%2?0x3d8996:0x52acb0,k);
        for(let k=0;k<3;k++)oval(x+.179*k,membrane(x)-.364-.126*k,.116,.078,.05,.054,shade(0x83594f,0xf4c782,response*(1-.37*k)));
      }
      for(const [j,x] of sites.entries()){
        const active=j===2;
        const v=active?fusion:0;
        const y=active?mix(-.916,membrane(x)-.333,response):-.829+.084*sin(1.4*j+t*5);
        const r=.296*(1-v);
        oval(x,y,.01,r,r,.172*(1-v),0x683e5f);
        for(let k=0;k<15;k++){
          const a=tau*k/15;
          oval(x+cos(a)*r,y+sin(a)*r,.076,.068*(1-v),.051*(1-v),.047*(1-v),0xeabb87,a+PI/2);
        }
        for(let k=0;k<4;k++){
          const a=tau*k/4;
          oval(mix(x+.283*cos(a),x+(k-1.5)*.091,v),mix(y+.283*sin(a),membrane(x),v),.169,.056,.137,.066,0x397c78,(1-v)*(a+PI/2));
        }
      }
      oval(...trackedGlucose(t),.072,.082,.081,0xf2b952);
      for(let k=1;k<25;k++){
        const x=-2.93+5.87*seed(k+61);
        const y=.801+.992*seed(8+k)+.062*cos(7*t+k);
        oval(x+.05*sin(7*t+k),y,.2,.072,.082,.081,0xf2b952,k);
      }
    });
  },
};
