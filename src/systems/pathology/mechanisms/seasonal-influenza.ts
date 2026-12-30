import * as T from 'three';
import type {Mechanism} from './types.ts';
import {type P,type Tick,mat,patch,solid,cells,cord,play,seq,sin,cos,rise,rand,mix,stage,bell,tau,tint} from './shared/g02.ts';

const area=(x:number)=>bell(x+.06,1.72);
const apex=(x:number,d:number)=>.53+.049*sin(5*x)-d*area(x)*(.38+.14*cos(8*x));
const foot=(x:number)=>-.94+.078*sin(2.15*x);
const layer=(x:number,d:number)=>1.18+.072*sin(3*x)-d*area(x)*.526;
const goblet=(i:number)=>i===3||i===13;
export const mechanism:Mechanism={
  title:['İnfluenzada silli epitel hasarı','Ciliated epithelial injury in influenza'],kind:'function',
  note:['Büyütülmüş trakea kesitinde yutak sağdadır. Virüsler ve siller ölçekli değildir. Ateş ve kas ağrısı sistemik yanıta eşlik edebilir.',
    'Enlarged tracheal section with the pharynx to the right. Virions and cilia are not to scale. Fever and muscle aches can accompany the systemic response.'],
  sources:[['European Respiratory Review','https://publications.ersnet.org/content/errev/34/175/240224'],
    ['WHO','https://www.who.int/news-room/fact-sheets/detail/influenza-%28seasonal%29']],
  steps:[
    stage(0,[1.63052,.85282,-.032],'Düzenli silya hareketi','Coordinated ciliary beating','Soluk borusundaki siller, mukusu ve tuttuğu parçacıkları yutağa doğru taşır.','Cilia in the trachea move mucus and trapped particles towards the pharynx.'),
    stage(.25,[-.61,.76,.23],'Virüs epitele ulaşır','Virus reaches the epithelium','İnfluenza virüsü solunum epitelinin yüzeyine bağlanarak duyarlı hücreleri enfekte edebilir.','Influenza virus can attach to the respiratory lining and infect susceptible cells.'),
    stage(.5,[.21,-.02,.17],'Yerel hücre hasarı','Local cell injury','Virüsün çoğaldığı bölgede epitel hücreleri hasar görebilir. Çevrede iltihap yanıtı başlar.','Epithelial cells can be injured where the virus replicates. A local inflammatory response begins.'),
    stage(.75,[.39092,.43556,-.032],'Sillerin hareketi bozulur','Impaired ciliary motion','Hasarlı alanda bazı siller kaybolur. Kalan sillerin eşgüdümlü hareketi azalabilir.','Some cilia are lost in the damaged area. The remaining cilia may beat less effectively.'),
    stage(1,[.01,.87,.14],'Mukus taşınması yavaşlar','Slower mucus transport','Siller mukusu yeterince ilerletemeyince salgı ve içindeki parçacıklar yüzeyde daha uzun kalır.','When cilia propel mucus less effectively, secretions and trapped particles remain on the surface longer.'),
  ],
  center:[0,.16,-.33],eye:[-.08,.16,1],size:[7.64,4.94],
  build(root){
    const ticks:Tick[]=[],column=mat(0xe19b85,.43),injured=mat(0xe3a18b,.43),secretory=mat(0xecca9f,.33);
    const change=tint(injured,0xb3555a);
    solid(root,'Lamina propria',mat(0xb97169),[[-3.33,-1],[-2.54,-.94],[-1.16,-1],[1,-.88],[3.29,-.97],[3.32,-1.98],
      [1.53,-2.04],[-1.17,-1.98],[-3.29,-2.02]],-.07,1.24);
    const vessel=mat(0x9c3543);
    for(let k=0;k<3;k++){
      cord(root,'Subepithelial vessel',vessel,seq(31,(_,u)=>[-3.27+6.67*u,-1.23-.259*k+.069*sin(22*u+k),-.06]),k?.039:.066);
    }
    cord(root,'Basement membrane',mat(0xf3c9a2),seq(54,(_,u)=>[-3.35+6.83*u,foot(-3.35+6.83*u),.028]),.064);
    const nuclei=cells(root,'Epithelial nuclei',mat(0x8e5366),17);
    const granules=cells(root,'Goblet cell secretions',mat(0xf9daa4),38);
    const immune=cells(root,'Inflammatory cells',mat(0xf4c899),32);
    for(let i=0;i<17;i++){
      const x=(i-8)*.39,g=goblet(i);
      const body=patch(root,g?'Goblet cell':'Ciliated columnar cell',g?secretory:area(x)>.45?injured:column,22,18,(u,v,d)=>{
        const a=tau*u,shape=.181+.031*sin(v*Math.PI);
        const width=g?shape*(.775+.282*rise(v,.26,.67)):shape;
        return [x+width*cos(a)+.039*sin(5*v+i)*(1-v),mix(foot(x),apex(x,d),v),-.239+.441*sin(a)];
      },[0,1]);
      ticks.push(body.seek);
      // Close the apical face, including under the ciliary roots.
      const cap=patch(root,'Apical surface',body.o.material,22,4,(u,v,d)=>{
        const a=tau*u;
        return [x+.181*(g?1.057:1)*v*cos(a),apex(x,d)+.024*(1-v*v),-.239+.441*v*sin(a)];
      },[0,1]);
      ticks.push(cap.seek);
      if(g)for(let j=0;j<19;j++)granules.place((i===3?0:19)+j,[x+.132*sin(5*j),.012+.36*rand(j+1),.212],[.043,.061,.046],j);
    }
    const tuft=cells(root,'Ciliary shafts',mat(0xf7bf94,.42),15*12*3,new T.CylinderGeometry(.012,.014,1,5));
    const film=patch(root,'Mucus blanket',mat(0x9fcac5,.18,.61),72,20,(u,v,d)=>{
      const x=-3.34+6.68*u;
      return [x,layer(x,d)+(.104+.27*rise(d,.62,1)*area(x))*cos(tau*v),-.24+.62*sin(tau*v)];
    },[0,.62,1]);
    const beads=cells(root,'Particles in mucus',mat(0xe2b065,.25),25);
    const virus=cells(root,'Influenza virions',mat(0x995477),6);
    const spikes=cells(root,'Viral surface proteins',mat(0xe79789),6*31);
    return play(p=>{
      const contact=rise(p,.006,.26),infection=rise(p,.26,.52);
      const d=.42*rise(p,.31,.54)+.306*rise(p,.5,.75)+.274*rise(p,.75,1);
      const injury=rise(p,.47,.77);
      change(infection);film.seek(d);
      for(const apply of ticks)apply(d);
      let j=0;
      for(let i=0;i<17;i++){
        const x=(i-8)*.39;
        nuclei.place(i,[x+.046*cos(i),-.53+.38*rand(i+17)-.18*d*area(x),.183],[.103,.168,.054],.16*sin(i));
        if(goblet(i))continue;
        for(let k=0;k<12;k++){
          const b=x-.131+.0524*(k%6),z=-.032-.31*Math.floor(k/6),loss=injury*area(b);
          const phase=tau*5*p-2.4*b+.22*k;
          const wave=.148+.503*sin(phase)*(1-.89*loss)+.64*loss;
          const length=.64*(1-loss*(.47+.51*rand(17*i+k)));
          const bend=Math.max(0,-cos(phase))*(1-loss);
          let xp=b,yp=apex(x,d)-.012;
          for(let h=1;h<=3;h++){
            const u=h/3,dx=length*(u*sin(wave)-.58*bend*u*u*(1-u));
            const dy=length*(u*cos(wave)-.183*bend*u*u);
            const x1=b+dx*(1-.79*rise(Math.abs(b),2.89,3.26)),y1=apex(x,d)-.012+dy;
            tuft.place(j++,[(xp+x1)*.5,(yp+y1)*.5,z],[1,Math.hypot(x1-xp,y1-yp)+.012,1],[x1-xp,y1-yp,0]);
            xp=x1;yp=y1;
          }
        }
      }
      for(let i=0;i<32;i++){
        const x=2.21*sin(13*i),r=.089*infection*area(x);
        immune.place(i,[x,-1.81+.732*rand(i+88),.04],[r,r*1.18,r]);
        if(i<25){
          const f=p<.5?1.16*p:.58+.47*(p-.5)-.42*(p-.5)**2;
          const x=6.51*((i/25+f)%1)-3.26;
          beads.place(i,[x,layer(x,d)+.036*sin(i),.273],[.042,.036,.059],i);
        }
        if(i<6){
          const a=-1.33+i*.527,x=a-.26*(1-contact),y=mix(2.08+.18*cos(i),apex(a,d)+.155,contact);
          const r=(.136+.03*rand(i+3))*contact*(1-.87*infection);
          virus.place(i,[x,y,.309],[r,r,r]);
          for(let k=0;k<31;k++){
            const t=k*2.4,b=Math.acos(1-2*(k+.5)/31);
            const q:P=[cos(t)*sin(b),cos(b),sin(t)*sin(b)];
            spikes.place(i*31+k,[x+q[0]*r,y+q[1]*r,.309+q[2]*r],[r*.121,r*.33,r*.121],q);
          }
        }
      }
    });
  },
};
