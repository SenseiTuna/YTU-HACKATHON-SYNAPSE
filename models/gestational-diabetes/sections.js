import * as T from 'three';
import {curve,v,mix,tau,tube,section,oval,batch} from './forms.js';
import {iliac,hepatic} from './placenta.js';
const {sin,cos}=Math;

function pancreas(parent,m,key,origin,scale) {
  const g=new T.Group();
  g.position.fromArray(origin);g.scale.setScalar(scale);
  parent.add(g);
  const outline=[[-1.13,-.178],[-.996,.181],[-.73,.227],[-.42,.116],[.09,.226],
    [.597,.25],[1.04,.336],[1.284,.242],[.952,.071],[.522,-.029],[.169,-.119],
    [-.34,-.135],[-.661,-.068],[-.511,-.334],[-.89,-.371]];
  section(g,m.gland,key,outline,.122,.269,.052);
  // Pancreatic head in the duodenal C, with the tail tapering laterally.
  tube(g,m.gut,key,[[-.817,.387,-.062],[-1.184,.288,-.076],[-1.288,-.142,.014],
    [-1.103,-.455,.018],[-.728,-.532,0],[-.328,-.488,-.055],[.038,-.264,-.137]],.123,42);
  const lobes=[],acini=[];
  for(let k=0;k<29;k++) {
    const u=k/28,x=mix(-1.08,1.205,u);
    const head=Math.exp(-75*(u-.089)**2);
    const radius=.147*(1-.65*u**4)+.157*head;
    const y=.26*u-.084*head-.04;
    for(let j=-1;j<=1;j++){
      const p=[x+.023*cos(k*14+j),y+j*radius*.66+.035*cos(k*17+j),.155+.049*sin(k+j)];
      const r=.098+.016*sin(k*33+j)-.037*u**7;
      lobes.push([p,[r*1.15,r,r*.9],u]);
      for(let i=0;i<4;i++){
        acini.push([[p[0]+.066*cos(i*4+j),p[1]+.048*sin(i*9+k),p[2]+.049],[r*.48,r*.55,r*.54]]);
      }
    }
  }
  batch(g,m.gland,key,lobes);batch(g,m.lobule,key,acini);
  const duct=curve([[-1.176,-.156,.24],[-.972,-.061,.299],[-.661,.006,.298],[-.266,.018,.264],
    [.161,.084,.269],[.526,.114,.273],[1.118,.242,.203]]);
  tube(g,m.duct,key,duct,u=>.021-.012*u,39,8);
  for(let j=0;j<14;j++){
    const p=duct.getPointAt(.09+j*.057);
    tube(g,m.duct,key,[p.toArray(),[p.x+.061,p.y+(j%2?.092:-.082),p.z-.013],
      [p.x+.119,p.y+(j%2?.133:-.128),p.z-.075]],.009,7,6);
  }
  const blood=tube(g,m.vessel,key,[[-1.613,-.681,.251],[-1.102,-.786,.331],[-.445,-.797,.349],
    [.19,-.755,.353],[1.02,-.682,.336],[1.548,-.522,.289]],.114,54,16);
  const islets=[[-.752,-.196,.295],[-.027,.006,.27],[.737,.116,.233]];
  islets.forEach(([x,y,z],i)=>{
    oval(g,m.duct,key,[x,y,z],[.092,.061,.064],.5*i);
    const to=blood.getPointAt(.31+i*.23);
    tube(g,m.vessel,key,[[x,y,z],[x+.04,y-.163,z+.05],[to.x-.05,to.y+.128,.34],to.toArray()],.05,21,8);
  });
  // World-space coordinates here mean the shared unscaled sectional model.
  const toBody=p=>p.multiplyScalar(scale).add(v(origin));
  return {key,scale,point:u=>toBody(blood.getPointAt(u)),islets:islets.map(p=>toBody(v(p)))};
}

function fetalProfile(g,m) {
  const key='fetal';
  // Sagittal cranial and abdominal section. The belly faces the cord.
  const skull=[[.381,-1.021],[.351,-.852],[.43,-.683],[.65,-.548],[.927,-.518],[1.205,-.61],
    [1.339,-.818],[1.305,-1.064],[1.19,-1.19],[1.143,-1.284],[.922,-1.382],[.85,-1.343],
    [.74,-1.344],[.672,-1.422],[.617,-1.411],[.577,-1.367],[.532,-1.343],[.513,-1.302],
    [.468,-1.292],[.456,-1.254],[.422,-1.232],[.417,-1.19],[.337,-1.182],[.322,-1.152]];
  const trunk=[[.947,-1.28],[1.107,-1.014],[1.462,-1.058],[1.719,-1.227],
    [1.895,-1.558],[1.907,-1.976],[1.756,-2.34],[1.423,-2.526],[.979,-2.46],
    [.743,-2.315],[.572,-2.084],[.584,-1.84],[.733,-1.586],[.927,-1.43]];
  for(const shape of [trunk,skull]){
    section(g,m.tissue,key,shape,-.143,.215,.026);
    const outline=new T.CatmullRomCurve3(shape.map(([x,y])=>v([x,y,-.046])),true);
    tube(g,m.rim,key,outline,.016,90,7);
    section(g,m.glass,key,shape,.194,.183);
  }
  // Cortical folds, ventricular space, cerebellar folia and calvarial rim.
  const cortex=[[.44,-.91],[.473,-.763],[.663,-.618],[.95,-.583],[1.155,-.658],
    [1.247,-.838],[1.202,-.921],[1.007,-.992],[.941,-1.081],[.81,-1.144],[.658,-1.063]];
  section(g,m.brain,key,cortex,.018,.071,.024);
  tube(g,m.bone,key,[[.403,-.972,.043],[.439,-.731,.046],[.659,-.567,.042],[.947,-.547,.04],
    [1.173,-.627,.04],[1.302,-.842,.042],[1.238,-1.056,.059],[1.177,-1.122,.056]],.018,42,9);
  for(let i=0;i<14;i++){
    const a=(.84+i*.099)*tau*.5;
    const p=[.843+.36*cos(a),-.849+.238*sin(a),.038];
    if(p[1]>-.605||p[1]<-1.034)continue;
    tube(g,m.cortex,key,[p,[p[0]+.04,p[1]-.026,.038],[p[0]+.062,p[1]+.018,.04]],.01,11,6);
  }
  tube(g,m.cortex,key,[[.663,-.928,.046],[.699,-.817,.049],[.838,-.784,.044],
    [.968,-.821,.046],[1.041,-.897,.043]],.028,22,9);
  tube(g,m.tissue,key,[[.732,-.928,.049],[.798,-.852,.05],[.944,-.891,.05],[.951,-.928,.05]],.021,21,7);
  oval(g,m.brain,key,[1.095,-1.064,.028],[.113,.094,.064],.4);
  for(let i=0;i<6;i++) {
    const x=1.042+i*.024;
    tube(g,m.cortex,key,[[x,-1.119,.076],[x+.019,-1.046,.093],[x+.047,-1.008,.063]],.009,8,6);
  }
  oval(g,m.venule,key,[.495,-1.052,.024],[.052,.052,.041]);
  oval(g,m.bone,key,[.471,-1.063,.056],[.016,.022,.012]);
  tube(g,m.cortex,key,[[.447,-1.25,.034],[.558,-1.267,.033],[.702,-1.259,.012],
    [.861,-1.152,.02]],.016,21,7);
  tube(g,m.bone,key,[[.577,-1.334,.025],[.689,-1.337,.029],[.832,-1.24,.026]],.013,19,7);
  // Keep only a subdued dorsal canal. No repeated rib shapes along the abdomen.
  tube(g,m.brain,key,[[.964,-.998,.029],[1.074,-1.111,.071],[1.387,-1.20,.014],
    [1.654,-1.451,-.042],[1.793,-1.773,-.069],[1.735,-2.135,-.081],[1.565,-2.34,-.091]],
    u=>.022+.026*sin(u*Math.PI),40,10);
  oval(g,m.brain,key,[1.271,-1.435,.043],[.209,.109,.066],-.54);
  oval(g,m.wall,key,[1.028,-1.49,.047],[.112,.139,.083],-.33);
  oval(g,m.wall,key,[1.101,-1.456,.049],[.092,.093,.088],.41);
  const bifurcation=[1.548,-2.168,-.056];
  tube(g,m.arteriole,key,[[1.046,-1.488,.091],[1.143,-1.367,.126],[1.256,-1.413,.085],
    [1.479,-1.566,.024],[1.625,-1.937,-.011],bifurcation],.028,39,9);
  for(const [i,branch] of iliac.entries()){
    tube(g,m.art,'umbilical',[bifurcation,[1.48,-2.225,.016-i*.106],branch],.031,13,9);
  }
  tube(g,m.stem,key,[[.747,-1.587,.091],[1.151,-1.58,.112],[1.527,-1.673,.027]],.015,20,8);
  section(g,m.liver,key,[[.666,-1.796],[.731,-1.657],[.871,-1.591],[1.11,-1.615],
    [1.304,-1.686],[1.332,-1.762],[1.147,-1.794],[.854,-1.864]],.084,.157,.032);
  for(let i=0;i<3;i++){
    tube(g,m.vein,'umbilical',[hepatic,[.913+i*.066,-1.767+i*.046,.124],
      [.96+i*.138,-1.813+i*.069,.088]],u=>.03-.019*u,17,9);
  }
  tube(g,m.gut,key,[[1.011,-1.311,-.039],[1.163,-1.567,-.02],[1.396,-1.737,-.012],
    [1.283,-1.838,.012],[1.011,-1.826,-.012]],u=>.026+.07*Math.exp(-((u-.661)**2)*59),40);
  tube(g,m.brain,key,[[.887,-2.157,-.072],[.989,-2.227,-.057],[1.109,-2.153,-.06],
    [1.212,-2.216,-.051],[1.304,-2.111,-.074],[1.413,-2.157,-.057]],.043,56,9);
  oval(g,m.tissue,key,[1.098,-2.32,-.036],[.145,.093,.058]);
}

export function organs(group,m) {
  fetalProfile(group,m);
  const mother=pancreas(group,m,'mother',[0,2.144,.025],.966);
  const fetal=pancreas(group,m,'fetal',[1.209,-1.973,.147],.232);
  return {mother,fetal};
}
