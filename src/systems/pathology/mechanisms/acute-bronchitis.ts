import * as T from 'three';
import type {Mechanism} from './types.ts';
import {type P,type Tick,stage,mat,patch,path,play,rise,rand,sin,cos,tau,bell,cells,tint,cord,seq} from './shared/g02.ts';

// Proximal on the left. A longitudinal opening exposes the ciliated surface.
// Only the conducting bronchus carries discontinuous cartilage plates.
const axis=(u:number)=>.13*cos(4*u)-.32*u+.19;
const radius=(u:number)=>1.27-.45*u+.076*sin(3.6*u);
const effect=(u:number)=>.306*bell(u-.48,.37);
const duct=(u:number,r:number,a:number):P=>[-4.4+5.61*u,axis(u)+r*cos(a),-r*sin(a)];
export const mechanism:Mechanism={
  title:['Akut bronşitte mukus ve öksürük','Mucus and cough in acute bronchitis'],kind:'change',
  note:['Sağ orta lobdan boyuna kesit. Solda büyük bronş, sağda uç dallar bulunur. Kirpikler büyütüldü ve ara dallar kısaltıldı.',
    'Longitudinal section in the right middle lobe. A larger bronchus is on the left and distal branches on the right. Cilia are enlarged and intermediate branches shortened.'],
  sources:[['CDC','https://www.cdc.gov/acute-bronchitis/about/'],['European Respiratory Review','https://publications.ersnet.org/content/errev/34/175/240224']],
  steps:[
    stage(0,[-1.05,-.82,.01],'Silli yüzey','Ciliated lining','Siller ince mukus tabakasını küçük dallardan büyük bronşlara doğru taşır.','Cilia move a thin film of mucus from smaller branches towards larger bronchi.'),
    stage(.25,[-1.86,.797,.085],'Bronş iltihabı','Bronchial inflammation','Çoğunlukla viral bir enfeksiyon bronşun iç yüzeyinde iltihaba yol açar.','An infection, usually viral, inflames the lining of the bronchus.'),
    stage(.5,[-1.48,-.63,.13],'Duvar kalınlaşır','The wall thickens','Ödem mukozayı lümene doğru kabartır ve hava geçidini daraltır.','Edema makes the lining swell inwards and narrows the airway.'),
    stage(.75,[-.56,-.26,.21],'Mukus birikir','Mucus collects','Artan salgı hava yolunda birikir. İltihap ve mukus öksürüğü tetikleyebilir.','Excess secretion collects in the airway. Inflammation and mucus can trigger coughing.'),
    stage(1,[-3.62,-.34,.22],'Öksürükle taşınma','Clearance by coughing','Öksürük mukusun bir bölümünü büyük bronşa doğru taşır. İltihap hemen kaybolmaz.','A cough shifts some mucus towards the larger bronchus. Inflammation does not clear immediately.'),
  ],
  eye:[-.11,.28,1],center:[.12,.01,-.34],size:[9.63,5.29],
  build(root){
    const ticks:Tick[]=[],lining=mat(0xe59a83,.39),edge=mat(0xeeac8e),coat=mat(0xb56758);
    const change=tint(lining,0xc5504c),red=tint(edge,0xd47369);
    for(let i=0;i<2;i++){
      const layer=patch(root,i?'Respiratory epithelium':'Adventitia',i?lining:coat,64,36,(u,v,t)=>{
        const a=-.12+v*(Math.PI+.24);
        const r=i?radius(u)-.307-t*effect(u)+.024*cos(17*a+2*u):radius(u);
        return duct(u,r,a);
      },[0,1]);ticks.push(layer.seek);
    }
    const glands=cells(root,'Bronchial glands',mat(0xf1bf8b),96);
    const vessels=cells(root,'Congested vessels',mat(0x993f4c),68);
    for(const side of [-1,1]){
      const a=side>0?-.12:Math.PI+.12;
      const margin=patch(root,'Exposed mucosa',edge,66,12,(u,v,s)=>duct(u,radius(u)-v*(.307+s*effect(u)-.024*cos(17*a+2*u)),a),[0,1]);
      ticks.push(margin.seek);
      for(let i=0;i<8;i++){
        const u=.045+.123*i;
        patch(root,'Cartilage plate',mat(0xe5cba2),11,8,(b,c)=>{
          const k=u+.044*cos(b*tau)*sin(Math.PI*c);
          const r=radius(k)-.107+.094*sin(b*tau)*sin(Math.PI*c);
          return [duct(k,r,a)[0],duct(k,r,a)[1],.109+.111*cos(c*Math.PI)];
        });
      }
    }
    for(const sign of [-1,1]){
      const line:P[]=[[.85,-.21,-.36],[1.66,sign*.37-.16,-.36],[2.42,sign*.981,-.41],[3.51,sign*1.58,-.54]];
      const c=path(line);
      const base=mat(0xc77a6c);
      patch(root,'Bronchiolar wall',base,36,24,(u,v)=>{
        const q=c.getPoint(u),d=c.getTangent(u),r=.52-.373*u;
        return [q.x-r*d.y*cos(v*tau),q.y+r*d.x*cos(v*tau),q.z+r*sin(v*tau)];
      });
      const sacs=cells(root,'Aerated distal sacs',mat(0xe09d88,.41),23);
      const net=mat(0x9b5356);
      for(let i=0;i<23;i++){
        const a=2.4*i,w=.112*Math.sqrt(i),r=.206+.089*rand(i+8);
        sacs.place(i,[3.69+w*cos(a),sign*(1.69+w*sin(a)),-.51+.17*cos(i)],[r,r*1.08,r],a);
      }
      for(let i=0;i<3;i++){
        cord(root,'Acinar capillary',net,seq(15,(_,u)=>[3.29+.94*u,sign*(1.42+.197*i+.125*sin(7*u+i)),-.21+.081*cos(6*u)]),.026);
      }
    }
    const cilia=cells(root,'Cilia',mat(0xf4bf9a),180,new T.CylinderGeometry(.009,.014,1,5));
    const gel=cells(root,'Mucus layer',mat(0xf0cd7b,.2,.88),59);
    const sputum=cells(root,'Mobilised mucus',mat(0xe2b454,.22),32);
    const base=(u:number,p:number)=>axis(u)-radius(u)+.317+effect(u)*p;
    return play(p=>{
      const infl=rise(p,.02,.27),swelling=rise(p,.18,.53),wet=rise(p,.43,.727),cough=rise(p,.75,.98);
      change(infl);red(infl);
      for(const tick of ticks)tick(swelling);
      for(let i=0;i<180;i++){
        const u=.01+.98*((i%90)/90),dx=-.04+.055*sin(i*.69+tau*p*7);
        cilia.place(i,[-4.4+5.61*u+dx*.5,base(u,swelling)+.059,i>=90?-.12:.126],[1,.135,1],[dx,.105,0]);
        if(i<96){
          const k=rand(i+53),s=i%2?-1:1,r=.038+.026*rand(i);
          glands.place(i,[-4.4+5.61*k,axis(k)+s*(radius(k)-.235),.153],[r*1.39,r,.045],.21*sin(i));
        }
        if(i<68){
          const k=(i+.5)/68,w=.026+.026*infl;
          vessels.place(i,[-4.4+5.61*k,axis(k)+(i%2?1:-1)*(radius(k)-.257-.146*swelling),.182],[w*1.72,w,w],sin(i));
        }
        if(i<59){
          const k=.015+.964*i/59,d=.029+.09*wet*(1-.48*cough)*(.55+.52*rand(i));
          gel.place(i,[-4.4+5.61*k,base(k,swelling)+.143,.063],[.149,d,.189],-.059);
        }
        if(i<32){
          const k=.697-.523*cough+.247*(rand(i)-.5),d=wet*(.084+.115*rand(47+i));
          sputum.place(i,[-4.4+5.61*k,base(k,swelling)+.143+d*(.41+.54*rand(i+1)),.037+.17*rand(i+12)],[1.24*d,d,d],i);
        }
      }
    });
  },
};
