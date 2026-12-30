import type {Mechanism} from './types.ts';
import {type P,type Tick,stage,mat,patch,cells,bundle,play,mix,tau,sin,cos,sqrt,max,rise,tint,rand,group,cord,seq} from './shared/g02.ts';

export const mechanism:Mechanism={
  title:['Pnömonide alveollerin dolması','Alveolar filling in pneumonia'],kind:'change',
  note:['Sağ alt lobdan büyütülmüş örnek. Kesit sıvının kapladığı alanı gösterir. Hücre ve akım işaretleri ölçekli değildir.',
    'Enlarged example from the right lower lobe. The section shows the extent of filling. Cells and flow tracers are not to scale.'],
  sources:[['NHLBI','https://www.nhlbi.nih.gov/health/pneumonia']],
  steps:[
    stage(0,[-.24413,.26362,-.11597],'Hava dolu alveoller','Aerated alveoli','Hava, ince duvarlı keseciklere ulaşır. Çevredeki kılcal damarlardan kan geçer.','Air reaches thin-walled sacs, and blood flows through the surrounding capillaries.'),
    stage(.25,[-1.21,.54,.14],'Yerel iltihap','Local inflammation','Enfeksiyona yanıt veren bölgede kılcal damarlar genişler ve geçirgenlik artar.','In the affected region, capillaries dilate and become more permeable in response to infection.'),
    stage(.5,[-.15,-.8,.18],'Alveole sıvı geçer','Fluid enters the alveolus','Damarlardan sızan proteinli sıvı alveoldeki havanın bir bölümünün yerini alır.','Protein-rich fluid leaking from blood vessels displaces some of the air in the alveolus.'),
    stage(.75,[-.25541,-.07532,.26039],'Hücreli eksüda','Cellular exudate','Savunma hücreleri sıvıya katılır. Komşu keseciklerin bir bölümü de dolmaya başlar.','Immune cells enter the fluid. Some neighbouring sacs begin to fill as well.'),
    stage(1,[.15,.63,.27],'Bölgesel konsolidasyon','Regional consolidation','Etkilenen alveollerde hava azalırken kan akışı sürebilir. Burada kana oksijen geçişi zorlaşır.','Affected sacs contain less air, although blood may still flow past them. Less oxygen can reach the blood here.'),
  ],
  center:[0,.1,-.38],eye:[.09,.15,1],size:[7.76,6.05],
  build(root){
    const ticks:Tick[]=[],epithelium=mat(0xe5a08d,.42),deep=mat(0xb36768,.54);
    const veins=mat(0x923548),edge=mat(0xf1bdac),fluid=mat(0xe4b766,.32),cellsMat=mat(0xffe3a5);
    const change=tint(veins,0x9e192a),flush=tint(epithelium,0xcc655d);
    const pockets=[
      [0,.04,1.35,.97],[-2.24,-.64,1.09,.64],[2.12,-.91,1.07,.38],
      [-1.95,1.48,1,0],[1.97,1.29,1.08,0],[-.33,-1.96,.83,.49],
    ];
    // Connected duct runs behind the cut, with openings into each sac.
    const branches:[P[],number][]=[];
    for(const [x,y,r] of pockets)branches.push([[[0,1.74,-2.01],[x*.52,1.1+.36*y,-2.08],[x,y,-1.73],[x,y,-r*.916]],.22*r]);
    bundle(root,'Alveolar duct branches',mat(0xae6a61),branches,12);
    cord(root,'Alveolar duct',mat(0xc17d6d),[[0,2.79,-1.82],[0,2.16,-1.93],[0,1.69,-2.01]],.354);
    for(const [j,[x,y,r,fill]] of pockets.entries()){
      const sac=group(root,'Alveolus '+j);sac.position.set(x,y,0);sac.scale.setScalar(r);
      const round=(a:number)=>.974+.044*sin(5*a+j)+.032*cos(3*a-j)+.012*cos(11*a);
      const point=(a:number,w:number,z:number):P=>[cos(a)*w*round(a),sin(a)*w*round(a),z];
      patch(sac,'Alveolar epithelium',fill?epithelium:deep,72,20,(u,v)=>{
        const a=tau*u,t=1.34*v;
        return point(a,.93*cos(t),-.89*sin(t)+.032*cos(5*a+j)*cos(t));
      });
      patch(sac,'Outer alveolar surface',deep,64,18,(u,v)=>point(tau*u,1.021*cos(1.35*v),-.974*sin(1.35*v)));
      // Recess the branch mouths behind the acinar lining. The inner and
      // outer wall meet around the duct rather than capping the air space.
      patch(sac,'Duct opening',deep,72,6,(u,v)=>{
        const a=tau*u,lip=-.89*sin(1.34)+.032*cos(5*a+j)*cos(1.34);
        return point(a,mix(.93*cos(1.34),1.021*cos(1.35),v)-.027*sin(Math.PI*v),mix(lip,-.974*sin(1.35),v));
      });
      cord(sac,'Interalveolar septum',edge,seq(56,(_,u)=>point(u*tau,.964,.001)),.078,true,94);
      const loops:[P[],number][]=[];
      for(let i=0;i<12;i++){
        loops.push([seq(10,(_,q)=>point((i+q*1.55)*tau/12,.885-.076*sin(q*3.14),.046-.27*sin(q*3.14))),.025]);
      }
      bundle(sac,'Capillary mesh',veins,loops);
      const vessel=patch(sac,'Perfused capillary',veins,82,9,(u,v,p)=>{
        const w=.036+(fill?.043:0)*p;
        return point(u*tau,.947+w*cos(tau*v),.064+w*sin(tau*v));
      },[0,1]);
      const red=cells(sac,'Erythrocytes',mat(0xce4645),17);
      const bubbles=cells(sac,'Inspired air',mat(0xb4e1e2,.22,.71),10);
      const ex=group(sac,'Exudate');
      // Chord coordinates keep the pool inside the alveolar rim at every level.
      const chord=(u:number,v:number,h:number):P=>{
        const b=mix(-.999,-.999+1.981*h,v),a=(2*u-1)*sqrt(max(0,1-b*b));
        const d=round(Math.atan2(b,a))*.862;
        return [a*d,b*d,.086+.076*(1-a*a-b*b)+.019*sin(15*a+2*b)*cos(13*b)];
      };
      const pool=patch(ex,'Protein-rich fluid',fluid,38,22,(u,v,h)=>chord(u,v,h),[0,.17,.33,.5,.66,.83,1]);
      const white=cells(ex,'Leukocytes',cellsMat,34),nuclei=cells(ex,'Lobulated nuclei',mat(0x98606b),68);
      const flecks=cells(ex,'Fibrin and debris',mat(0xc68c49),48);
      ticks.push(p=>{
        const f=fill*rise(p,j?.54:.29,j?.99:.94);
        const infl=rise(p,.014,.27);vessel.seek(infl);pool.seek(f);ex.visible=f>.003;
        for(let i=0;i<17;i++){
          const a=tau*(i/17+.52*p);red.place(i,point(a,.947,.107+.036*infl*fill),[.026+.027*infl*fill,.062,.033],a);
          if(i<10){
            const k=(rand(i+7)+p*1.6)%1,w=.047*(1-.95*f);
            bubbles.place(i,point(i*2.4,.15+.51*k,.04-.63*k),[w,w,w]);
          }
        }
        if(!ex.visible)return;
        for(let i=0;i<48;i++){
          const u=(i*.618034+.119*j)%1,v=(i+.5)/34;
          const [a,b,c]=chord(.073+.854*u,.087+.826*(v%1),f);
          const w=(.046+.033*rand(i+28))*Math.min(1,sqrt(1.51*f))*rise(f,.02,.18)*rise(p,.47,.76);
          const dust=rise(f,.008,.16);
          flecks.place(i,[a,b,c+.005],[.036*dust,.015*dust,.019*dust],i);
          if(i<34){
            white.place(i,[a,b,c+.034],[w,w,.76*w]);
            for(let k=0;k<2;k++)nuclei.place(2*i+k,[a+(.51*k-.25)*w,b+.19*w*sin(i+k),c+.033+.69*w],[.29*w,.36*w,.14*w],i);
          }
        }
      });
    }
    return play(...ticks,p=>{change(rise(p,.02,.26));flush(rise(p,.01,.3));});
  },
};
