import * as T from 'three';
import {v,tau,tube,oval,section,batch} from './forms.js';
const {cos,sin}=Math;

// An isolated anatomical section. The cut duct openings are anterior (left)
// and the pectoral fascia is posterior (right).
const contour=[[-2.156,-.036],[-2.05,.115],[-1.864,.187],[-1.536,.696],[-1.162,1.019],
  [-.584,1.27],[.113,1.419],[.787,1.704],[1.541,1.854],[1.62,.858],
  [1.524,-.157],[1.546,-1.115],[1.547,-1.729],[.771,-1.758],[-.095,-1.693],
  [-.936,-1.478],[-1.583,-.99],[-1.861,-.434],[-1.988,-.182]];

function layers(group,m) {
  const key='gland';
  section(group,m.base,key,contour,-.37,.48,.041);
  section(group,m.glass,key,contour,.616,.209,.046);
  const edge=new T.CatmullRomCurve3(contour.map(([x,y])=>v([x,y,.058])),true);
  tube(group,m.skin,key,edge,.065,151,10);
  tube(group,m.sheath,key,edge,.107,151,10);
  const fascia=[[1.665,-1.855,-.15],[1.656,-.943,-.157],[1.666,.211,-.201],[1.755,1.867,-.266]];
  tube(group,m.muscle,key,fascia,u=>.186+.064*u,34,18);
  for(let i=0;i<9;i++){
    const x=1.493+.044*i;
    tube(group,m.skin,key,[[x,-1.75,-.014],[x+.043,-.36,.016],[x+.064,.707,.021],[x+.137,1.813,-.02]],.012,31,6);
  }
  for(let i=0;i<4;i++){
    const y=-1.427+.943*i;
    oval(group,m.pale,key,[1.978,y,-.364],[.204,.312,.313],.045);
    oval(group,m.base,key,[1.991,y,-.064],[.139,.219,.048],.045);
  }
  const fat=[[],[]],adipocytes=[];
  for(let j=0;j<=8;j++)for(let i=0;i<11;i++) {
    const y=-1.431+j*.338+.037*cos(12*i+j);
    const x=-1.763+.32*i+.076*sin(8*j+i);
    if(x>1.341||x<-1.777+Math.abs(y+.08)**1.78*.658||y>1.162+.31*x||y< -1.458-.12*x)continue;
    const r=.226+.034*sin(i*19+j*7);
    fat[(i+j)%2].push([[x,y,-.165+.042*sin(6*j-i)],[r*1.13,r*.916,r],.7*sin(i+j)]);
    for(let k=0;k<9;k++){
      const a=k*2.37+i,offset=.181*Math.sqrt(k/9);
      const size=.106+.025*sin(i+k*9+j*3);
      adipocytes.push([[x+offset*cos(a),y+offset*sin(a),-.053-.061*k/9],
        [size,size*.96,size*.74],a]);
    }
  }
  batch(group,m.fat,key,fat[0]);batch(group,m.pale,key,fat[1]);
  batch(group,m.pale,key,adipocytes);
  for(const s of [-1,1])for(let j=0;j<4;j++){
    const x=-1.621+j*.713;
    tube(group,m.pale,key,[[x,s*(.363+j*.333),.045],[x+.311,s*(.274+j*.18),.084],
      [x+.543,s*.295,.092],[1.46,s*.12,.029]],u=>.023-.012*u,23,7);
  }
}

function ducts(group,m) {
  const clusters=[],buds=[],tips=[];
  const channels=[
    [[-1.874,.047,.173],[-1.539,.226,.149],[-1.049,.661,.178],[-.553,.916,.192],[.278,1.165,.182]],
    [[-1.907,.019,.235],[-1.384,.129,.198],[-.614,.442,.211],[.152,.644,.174],[.879,.892,.221]],
    [[-1.862,-.041,.318],[-1.324,-.041,.314],[-.7,.031,.334],[-.182,.072,.352],[.415,.187,.292],[1.081,.278,.174]],
    [[-1.913,-.084,.266],[-1.356,-.184,.221],[-.748,-.294,.204],[-.047,-.358,.213],[.738,-.287,.173],[1.207,-.406,.149]],
    [[-1.857,-.13,.207],[-1.392,-.279,.184],[-.846,-.595,.187],[-.255,-.859,.231],[.564,-1.114,.173]],
    [[-1.915,-.167,.171],[-1.579,-.323,.148],[-1.194,-.736,.201],[-.555,-1.208,.194],[.096,-1.341,.137]],
  ];
  // A terminal duct branches into small, irregular groups of acini.
  function unit(point,angle,i) {
    const x=point.x,y=point.y,z=point.z;
    const terminal=[x+.145*cos(angle),y+.145*sin(angle),z+.034];
    tube(group,m.gland,'lobule',[point.toArray(),[x+.063*cos(angle),y+.066*sin(angle),z+.026],terminal],.026,9,6);
    const [a,b,c]=terminal;
    const size=.883+.157*cos(i*7.75);
    clusters.push([terminal,[.176*size,.143*size,.12],angle]);
    for(let k=0;k<12;k++){
      const theta=k*2.401+i,offset=.139*size*Math.sqrt(k/12);
      const r=(.058+.019*cos(i*15+k))*size;
      const p=[a+offset*cos(theta),b+offset*sin(theta),c+.121-.046*k/12];
      buds.push([p,[r,r*1.092,r*.942],theta]);
      if(k%3===0)tips.push([[p[0],p[1],p[2]+.83*r],[.019,.023,.009],theta]);
    }
    return terminal;
  }
  let duct,lobule;
  for(let i=0;i<channels.length;i++) {
    const intro=[-2.156,.033-.032*i,.137+.018*i];
    const path=tube(group,m.duct,'duct',[intro,...channels[i]],u=>
      .031+.029*sin(Math.PI*u)+.018*Math.exp(-110*(u-.226)**2),58,12);
    if(i===2)duct=path.getPointAt(.584);
    const tip=unit(path.getPointAt(1),i<3?.19:-.17,i);
    if(i===1)lobule=v(tip);
    for(let j=0;j<4;j++){
      const u=.386+j*.154+.021*sin(i*19+j),p=path.getPointAt(u);
      const sign=(i+j)%2?1:-1;
      const rise=sign*(.193+.044*sin(i*7+j));
      const q=p.clone().add(v([.181+.041*cos(i+2*j),rise,.052*cos(i+j)]));
      if(Math.abs(q.y)>(q.x<-.6?.955:1.392)||q.x>1.25)continue;
      const secondary=tube(group,m.duct,'duct',[p.toArray(),[p.x+.121,p.y+.059*sign,p.z+.021],q.toArray()],
        a=>.036-.015*a,15,8);
      unit(q,sign*(.708+.392*cos(j)),i*4+j);
      if(j===3&&i!==5){
        const start=secondary.getPointAt(.703);
        unit(start,.156*sign,i+13);
      }
    }
  }
  batch(group,m.acini,'lobule',clusters);batch(group,m.bud,'lobule',buds);
  batch(group,m.duct,'lobule',tips);
  return {duct,lobule,gland:v([.233,-.725,.244])};
}

export function gland(group,m) {
  layers(group,m);
  const targets=ducts(group,m);
  // A regional lymphatic follows the upper outer margin, away from the duct lumen.
  tube(group,m.lymph,null,[[-1.652,.283,.121],[-1.198,.875,.135],[-.463,1.242,.23],
    [.394,1.43,.232],[1.014,1.704,.21],[1.523,1.916,.165]],.025,46,9);
  return targets;
}
