import type {Mechanism} from './types.ts';
import {type P,type XY,type Tick,stage,solid,mat,path,flex,cord,tint,cells,play,rand,sin,cos,bell,rise,seq} from './shared/g02.ts';

export const mechanism:Mechanism={
  title:['Nezlede burun tıkanıklığı','Nasal congestion in a cold'],kind:'function',
  note:['Tek burun boşluğunun yandan kesiti. Septum kaldırıldı. Virüsler büyütüldü. Açık renkli izler soluk alma yönünü gösterir.',
    'Side view of one nasal cavity with the septum removed. Virus particles are enlarged. Pale tracers show inhalation.'],
  sources:[['MSD Manual','https://www.msdmanuals.com/professional/infectious-diseases/respiratory-viruses/common-cold'],['PubMed Central','https://pmc.ncbi.nlm.nih.gov/articles/PMC2866558/']],
  steps:[
    stage(0,[-2.35,-.8,.09],'Burundan soluk alma','Nasal inspiration','Hava burun deliğinden girer, konkaların çevresinden geriye doğru ilerleyerek yutağa ulaşır.','Air enters a nostril and passes backwards around the turbinates to the pharynx.'),
    stage(.25,[-1.28,-.59,.19],'Virüs mukozaya ulaşır','Virus reaches the lining','Soğuk algınlığına yol açabilen bir virüs, örneğin rinovirüs, burun epitelini enfekte eder.','A respiratory virus such as rhinovirus infects the nasal epithelium.'),
    stage(.5,[-.126,-.17,.257],'Damarlar dolar','Vascular engorgement','Yerel bağışıklık yanıtıyla konka mukozasındaki damarlar genişler ve dokuda sıvı artar.','The local immune response dilates vessels in the turbinate lining and increases tissue fluid.'),
    stage(.75,[-.85639,-.85326,.1594],'Şişlik ve akıntı','Swelling and discharge','Kalınlaşan mukoza ve artan salgı hava geçitlerini daraltır.','The swollen lining and increased secretions narrow the nasal passages.'),
    stage(1,[1.69353,-1.01584,.12103],'Burun hava akımı azalır','Less airflow through the nose','Aynı soluk alma çabasıyla burundan daha az hava geçebilir. Tıkanıklık genellikle geçicidir.','Less air can pass through the nose for the same inspiratory effort. Congestion is usually temporary.'),
  ],
  eye:[-.095,.13,1],center:[-.15,.06,-.41],size:[7.94,5.46],
  build(root){
    const ticks:Tick[]=[],skin=mat(0xd39376),rose=mat(0xe3947f,.36),bone=mat(0xecd0a5,.65);
    const roof:XY[]=[[-3.59,-.98],[-3.69,-.59],[-3.12,.13],[-2.53,1.21],[-2.15,2.19],
      [-1.08,2.46],[.71,2.26],[2.21,1.66],[3.08,.88],[3.43,-.19],[3.26,-2.42],[2.71,-2.44],
      [2.74,-.48],[2.37,.52],[1.41,1.14],[-.18,1.68],[-1.76,1.36],[-2.58,.31],[-2.91,-.62],[-3.28,-1.04]];
    solid(root,'Nasal roof and pharyngeal wall',skin,roof,-.08,1.22);
    solid(root,'Nasal floor and palate',rose,[[-2.85,-1.41],[-2.12,-1.18],[-.83,-1.17],[1.12,-1.19],[1.96,-1.63],
      [2.11,-2.14],[1.94,-2.29],[1.42,-1.92],[-.14,-1.76],[-2.28,-1.91],[-2.78,-1.81]],.027,1.35);
    solid(root,'Hard palate',bone,[[-2.53,-1.54],[-1.91,-1.36],[.73,-1.37],[1.11,-1.53],[.3,-1.58],[-2.14,-1.65]],.075,.15);
    solid(root,'Nasal bone',bone,[[-2.82,.49],[-2.4,1.5],[-2.04,1.94],[-1.72,1.77],[-2.37,1.11]],-.012,.31);
    // The scrolls arise from one continuous lateral wall. Recess the uncut
    // wall to preserve the inferior and middle meatus in the sectional view.
    solid(root,'Lateral nasal wall',mat(0x834144,.64),[[-2.65,-.27],[-2.4,.76],[-1.54,1.53],
      [-.38,1.73],[1.62,1.16],[2.13,.44],[2.16,-.57],[1.74,-1.42],[-1.98,-1.32],[-2.54,-1.04]],-1.05,.21);
    const decks:XY[][]=[
      [[-1.98,-.35],[-1.52,-.08],[-.77,.02],[.68,-.02],[1.71,-.26],[1.89,-.54],[1.31,-.7],[-.61,-.64],[-1.63,-.69]],
      [[-1.64,.49],[-1.19,.94],[-.42,1.01],[.68,.81],[1.62,.46],[1.42,.26],[.23,.37],[-1.19,.33]],
      [[-.7,1.455],[-.25,1.565],[.54,1.425],[1.01,1.175],[.59,1.145],[-.47,1.325]],
    ];
    const change=tint(rose,0xc35953);
    const swell=(p:number)=>.21*rise(p,.32,.5)+.49*rise(p,.5,.75)+.3*rise(p,.75,1);
    const blood=cells(root,'Submucosal venous spaces',mat(0x943d50),75);
    for(const [j,outline] of decks.entries()){
      const y=[-.35,.599,1.375][j],a=[-1.65,-1.28,-.463][j],b=[1.526,1.18,.61][j];
      const turb=solid(root,['Inferior turbinate','Middle turbinate','Superior turbinate'][j],rose,outline,.14,1.09);
      const shift=flex(turb,[0,1],(x,y0,z,p)=>[x+.055*p*x,y0+p*(y0-y)*(j===0?(y0<y?.437:.309):.115),z+.042*p]);
      ticks.push(p=>shift(swell(p)));
      const center=(u:number)=>j===2?1.439-.171*u:j===1?.581+.113*sin(3.33*u)-.07*u:y+.048*sin(4*u)-.032*u;
      const calibre=j===2?.61:1;
      const pts=seq(21,(_,u):P=>[a+(b-a)*u,center(u),.205]);
      cord(root,'Bony lamella',bone,pts,j===0?.076:.047);
      for(const sign of [-1,1])cord(root,'Venous plexus',mat(0x963b47),pts.map(([x,h,z],i)=>[x,h+sign*calibre*(.118+.014*sin(i*1.3)),z+.032]),.024);
      ticks.push(p=>{
        const f=rise(p,.225,.52);
        for(let i=0;i<25;i++){
          const u=(i+.28)/26,r=(.041+.031*f)*(.68+.41*rand(i))*calibre;
          blood.place(25*j+i,[a+(b-a)*u,center(u)+(i%2?1:-1)*calibre*(.113+.018*f),.232],[r*1.64,r,.054],.21*cos(i));
        }
      });
    }
    const viral=cells(root,'Rhinovirus particles',mat(0xe5ad55),13);
    const mucus=cells(root,'Nasal secretions',mat(0xf4d594,.18,.8),40);
    const air=cells(root,'Inspiratory tracers',mat(0xb5dee0,.21,.85),28);
    const route=path([[-3.173,-1.537,.08],[-2.91,-1.127,.082],[-2.62,-.858,.09],[-2.16,-.827,.08],[-.71,-.918,.13],[.78,-.93,.14],[1.73,-.997,.12],[2.22,-1.351,.1],[2.36,-1.78,.07],[2.38,-2.38,.03]]);
    ticks.push(p=>{
      const v=rise(p,.022,.252),f=rise(p,.28,.57),s=swell(p),wet=rise(p,.51,.88);
      change(.85*f);
      for(let i=0;i<13;i++){
        const r=(.053+.041*rand(i))*v*(1-.83*f);
        viral.place(i,[-2.85+v*(.94+rand(i+42)),-1.23+v*(.51+.31*rand(i))-.25*s,.28],[r,r,r]);
      }
      for(let i=0;i<40;i++){
        const j=i%2,k=(i-j)/2;
        const x0=(j?-1.28:-1.56)+(k+.37*rand(i+7))*(j?.127:.154)-.049*wet;
        const x=x0*(1+.055*s);
        // Follow each scroll's own inferior edge as its lining swells.
        const edge=j?.329-.025*x0-.037*x0*x0-.037*bell(x0+1.05,.46):-.708+.034*cos(2.8*x0);
        const h=edge+(edge-(j?.599:-.35))*s*(j?.115:.437);
        const r=(.034+.059*rand(i+77))*wet;
        mucus.place(i,[x,h-.14*r,.13+.042*s],[r*1.57,r*.88,r],.102*sin(i));
      }
      for(let i=0;i<28;i++){
        const u=(i/28+1.53*p-.527*p*p)%1,q=route.getPointAt(u),d=route.getTangentAt(u);
        const r=.044*(1-.52*s)*(1-.92*rise(p,.77,1)*(i%3?1:0));
        air.place(i,[q.x,q.y-.079*s*bell(q.x,1.87)+.044*sin(i*4)*(1-.8*s),q.z],[r,2.34*r,r],[d.x,d.y,d.z]);
      }
    });
    return play(...ticks);
  },
};
