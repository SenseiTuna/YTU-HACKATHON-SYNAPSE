import * as T from 'three';
import {sin,cos,PI,TAU,patch,tube} from './surface.js';

export const lumen=x=>-1.306+.072*sin(x*1.88)-.05*cos(2.65*x);
export const basal=x=>.479+.04*cos(3.45*x)+.016*sin(6.69*x);
export const lining=x=>.746+.025*cos(4*x)-.032*sin(2.7*x);
const gap=z=>.219*Math.sqrt(Math.max(0,1-(z/.44)**2));
const grid=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));

// Bile occupies a groove between two apposed apical membranes. At the
// lateral limits of this groove the cells meet along the junctional seam.
export function section(group,kit){
  const {put,oval,scatter}=kit;
  const rim=(name,fn,r,col,target,opts)=>put(group,name,tube(grid(55,i=>fn(i/54)),r,92),col,target,opts);
  const xAt=u=>8.54*u-4.27;
  const back=patch(102,32,(u,v)=>{
    const x=xAt(u);
    return [x,lumen(x)+.214*cos(PI*v),-.44*sin(PI*v)];
  });
  put(group,'Canaliculus bilifer • lumen',back,0x165e5c,'canal',{shine:.26,rough:.72});
  for(const dir of [-1,1]){
    const apical=(x,z)=>lumen(x)+dir*gap(z);
    put(group,'Apical membrane',patch(108,24,(u,v)=>{
      const x=xAt(u),z=.44*sin(PI*(v-.5));
      return [x,apical(x,z),z];
    }),0x4cc6a4,'canal',{alpha:.27,order:1});
    rim('Canalicular margin',u=>{
      const x=xAt(u);
      return [x,apical(x,0),.026];
    },.025,0x7ee8bd,'canal');
    scatter(group,'Apical microvilli',new T.CapsuleGeometry(.009,.046,3,6),grid(122,i=>{
      const x=xAt((i+.22*sin(8*i))/122);
      return [[x,apical(x,0)-dir*.034,.03*cos(5*i)],[1,1+.25*sin(i),1],[0,0,.43*sin(3*i)]];
    }),0x68cab0,'canal');
  }
  // A partial second row extends below the canaliculus.
  function plate(left,right,upper){
    const bank=(u,v)=>{
      const x=left+(right-left)*u+.049*sin(7*v+left)*(1-Math.abs(v-.5)*2);
      const lo=upper?lumen(x)+gap(0):lumen(x)-1.8;
      const hi=upper?basal(x):lumen(x)-gap(0);
      return [x,lo+(hi-lo)*v,-.21-.52*(sin(PI*u)*sin(PI*v))**.5+.023*cos(26*u+4*sin(7*v))];
    };
    put(group,'Hepatocyte • section',patch(56,35,bank),upper?0x285969:0x244557,'hepatocyte',
      {rough:1.32,shine:.21});
    put(group,'Hepatocyte • near membrane',patch(42,23,(u,v)=>{
      const [x,y]=bank(u,v);
      return [x,y,.16+.66*Math.sqrt(sin(PI*u)*sin(PI*v))];
    }),0x47dac8,undefined,{shell:true,order:5});
    for(const side of [0,1])rim('Lateral membrane',v=>{
      const [x,y]=bank(side,v);
      return [x,y,.02];
    },.026,0x529aa6,'hepatocyte');
  }
  for(const [a,b] of [[-4.27,-1.718],[-1.68,1.789],[1.83,4.27]])plate(a,b,true);
  for(const [a,b] of [[-4.27,-.685],[-.644,2.39],[2.432,4.27]])plate(a,b,false);
  for(const [x,upper] of [[-1.699,true],[1.809,true],[-.664,false],[2.411,false]]){
    put(group,'Intercellular contact',patch(6,28,(u,v)=>{
      const t=x+.16*(u-.5);
      const y=upper?lumen(t)+gap(0):lumen(t)-1.8;
      return [t,y+((upper?basal(t):lumen(t)-gap(0))-y)*v,-.263];
    }),0x2e5666,'hepatocyte');
  }
  function nucleus(x,y,r){
    const p=[x,y,-.162];
    oval(group,'Hepatocyte nucleus',p,[r,r*.844,r*.899],0x65488e,'hepatocyte',{rough:1.6});
    oval(group,'Nuclear envelope',p,[r*1.047,r*.89,r*.967],0xb898ea,'hepatocyte',{alpha:.26,order:2});
    oval(group,'Nucleolus',[x-.082,y+.035,r*.69],[r*.268,r*.269,r*.17],0xc48be1,'hepatocyte');
    const grains=grid(49,i=>{
      const a=2.39*i,s=.9*Math.sqrt(i/49),size=.009+.014*(1+sin(i*7));
      return [[x+r*s*cos(a),y+.826*r*s*sin(a),r*.896*Math.sqrt(1-s*s)-.149],[size,size,size],[0,0,0]];
    });
    scatter(group,'Chromatin',new T.IcosahedronGeometry(1,1),grains,0xa382c9,'hepatocyte');
  }
  nucleus(-.934,-.241,.493);
  nucleus(2.666,-.273,.46);
  nucleus(-2.722,-.442,.387);
  nucleus(.327,-2.288,.44);
  // Tubular smooth ER surrounds the highlighted UGT1A1 reaction site.
  const branches=[];
  for(let j=0;j<6;j++){
    const points=grid(17,i=>{
      const a=i/16*PI*1.56+.68;
      const r=.267+j*.052+.027*sin(4*a+j)+.046*cos(3*a-1.5*j);
      return [.471+r*1.39*cos(a),-.317+r*sin(a),-.126+.077*sin(3*a+j)];
    });
    branches.push(points);
    put(group,'Smooth endoplasmic reticulum',tube(points,.029,57),j%2?0x5c90bc:0x75b8ce,'enzyme');
  }
  for(let j=0;j<5;j++)for(let k=1;k<16;k+=5){
    put(group,'ER branch',tube([branches[j][k],branches[j+1][k+1]],.022,6),0x6ab8c2,'enzyme');
  }
  const mitochondria=[[-1.43,.23],[-.602,.285],[-1.36,-.762],[-.451,-.744],[1.387,.179],
    [1.45,-.312],[1.18,-.82],[-2.11,-.37],[-2.35,.092],[2.101,.06],[2.16,-.82],
    [2.86,.292],[1.53,-1.916],[-1.317,-1.763],[-2.44,-1.84]];
  for(const [i,[x,y]] of mitochondria.entries()){
    const organelle=new T.Group();
    group.add(organelle);
    organelle.position.set(x,y,-.158);
    organelle.rotation.z=.91*sin(i*1.95);
    oval(organelle,'Mitochondrion',[0,0,0],[.188,.079,.081],0xb07e62,'hepatocyte',{rough:.85});
    put(organelle,'Cristae',tube(grid(12,j=>[(j-5.5)*.023,.042*(j%2?1:-1),.069-.001*(j-5.5)**2]),.009,30,5),
      0xf1b782,'hepatocyte');
  }
  scatter(group,'Cytoplasmic granules',new T.IcosahedronGeometry(1,0),grid(347,i=>{
    const x=3.36*sin(i*.618+2.392*i*i),y=-1.76+2.12*(i*.719%1);
    const r=.008+.017*(.5+.5*sin(13*i));
    return [[x,Math.abs(y-lumen(x))<.29?y+.768:y,-.244-.13*cos(i*7)],[r,r,r],[0,0,0]];
  }),0x79a5b3,'hepatocyte',{rough:1});
  rim('Sinusoidal membrane',u=>[xAt(u),basal(xAt(u)),.082],.028,0x7bc6c5,'hepatocyte');
  scatter(group,'Basal microvilli',new T.CapsuleGeometry(.009,.084,3,6),grid(146,i=>{
    const x=xAt((i+.32*cos(i*3))/146);
    return [[x,basal(x)+.049,.031*sin(i)],[1,.83+.27*sin(i),1],[0,0,.48*sin(3*i)]];
  }),0x669d9e,'hepatocyte');
  // A discontinuous endothelial lining, then a genuine gap (space of Disse).
  const cut=[-4.27,-3.46,-2.78,-2.19,-1.807,-1.05,-.649,-.217,.214,.582,1.179,1.721,2.378,2.952,3.48,4.27];
  for(let k=0;k<cut.length-1;k++){
    const a=cut[k]+.042,b=cut[k+1]-.042;
    put(group,'Fenestrated sinusoidal endothelium',patch(17,12,(u,v)=>{
      const x=a+(b-a)*u;
      return [x,lining(x)+.036*cos(TAU*v),-.19+.315*sin(TAU*v)];
    }),0x649aaf,'sinusoid');
  }
  for(const x of [-1.347,1.473,2.764]){
    oval(group,'Endothelial nucleus',[x,lining(x),.056],[.191,.083,.071],0x7773a6,'sinusoid');
  }
  put(group,'Sinusoid • blood space',patch(85,32,(u,v)=>{
    const x=xAt(u);
    return [x,lining(x)+(2.122-lining(x))*v,-.368-.44*sin(PI*v)+.023*cos(7*x+12*v)];
  }),0x482638,'sinusoid',{rough:.92,shine:.14});
  put(group,'Sinusoid • front',patch(80,23,(u,v)=>{
    const x=xAt(u);
    return [x,lining(x)+(2.122-lining(x))*v,.368+.53*sin(PI*v)];
  }),0x8c7291,undefined,{shell:true,order:4});
  rim('Opposite endothelium',u=>[xAt(u),2.108+.062*sin(9*u),0],.038,0x5b8ca6,'sinusoid');
}
