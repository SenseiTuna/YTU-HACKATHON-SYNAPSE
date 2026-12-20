import * as T from 'three';
import {v,tau,tube,batch,section,mix} from './forms.js';
import {radial} from './histology.js';
const {sin,cos,PI}=Math;
const inside=(x,y)=>(x/2.208)**4+(y/1.712)**4<.97;

function fibres(group,m) {
  const key='stroma',field=[];
  for(let j=0;j<54;j++){
    const a=j/54*tau;
    const w=1+.017*cos(a*13)+.006*sin(a*19);
    field.push([Math.sign(cos(a))*Math.abs(cos(a))**.487*2.306*w,
      Math.sign(sin(a))*Math.abs(sin(a))**.487*1.795*w]);
  }
  section(group,m.bed,key,field,-.552,.166,.035);
  section(group,m.cover,key,field,.392,.049,.021);
  const spindle=[],nuclei=[];
  for(let i=0;i<96;i++){
    // Undulating collagen bundles run tangential to the duct, turning laterally
    // into a looser mesh around stromal fibroblasts.
    const a=(i*.618%1)*tau, r=1.569+.054*(i%9);
    const path=[];
    for(let j=0;j<12;j++){
      const t=j/11,angle=a+t*(.39+.27*cos(i*.54));
      const y=.028*sin(13*t+i)+.057*sin(4*t+i*3);
      const p=radial(angle,r+y,-.323+.047*(i%8));
      if(inside(p[0],p[1]))path.push(p);
    }
    if(path.length<3)continue;
    tube(group,i%4===0?m.fibre:m.darkFibre,key,path,.006+.009*(i%3),15,6);
    if(i%4===0&&inside(path[1][0]*1.058,path[1][1]*1.058)){
      const p=path[1];
      spindle.push([[p[0],p[1],.004],[.027,.131,.021],a]);
      nuclei.push([[p[0],p[1],.026],[.016,.056,.012],a]);
    }
  }
  for(let i=0;i<57;i++){
    const h=-1.699+(i+.5)*3.397/57;
    const left=.938-.318*h*h;
    const path=[];
    for(let j=0;j<16;j++){
      const x=mix(left,2.19,j/15);
      const y=h+.052*cos(x*8+i*.68)+.034*sin(x*14+i*.3)-.099*sin(x*3+i*.74);
      if(inside(x,y)&&Math.hypot(x+.443,y)>1.518)path.push([x,y,-.192+.13*sin(i*4)]);
    }
    if(path.length>2)tube(group,i%3?m.darkFibre:m.fibre,key,path,.008+.004*(i%3),18,6);
    if(i%5===1){
      const x=1.351+.546*cos(i*7);
      if(inside(x*1.085,h*1.065)&&Math.hypot(x+.443,h)>1.59) {
        const a=.46*sin(i);
        spindle.push([[x,h,-.047],[.154,.035,.031],a]);
        nuclei.push([[x,h,-.018],[.073,.023,.022],a]);
      }
    }
  }
  batch(group,m.fibro,key,spindle);batch(group,m.myoNucleus,key,nuclei);
}

function channel(group,m) {
  // Local lymphatic in oblique section, with a thin endothelial lining and
  // an empty, irregular lumen. No tumour or circulating cell enters this channel.
  const key='lymph';
  const points=[[1.179,.541],[1.334,.653],[1.465,.724],[1.538,.942],
    [1.736,1.06],[1.767,1.243],[1.893,1.319],[2.011,1.292],
    [1.967,1.112],[1.975,.94],[1.909,.775],[1.72,.664],
    [1.574,.498],[1.431,.449],[1.237,.416]];
  section(group,m.empty,key,points,.024,.242,.012);
  const path=new T.CatmullRomCurve3(points.map(([x,y])=>v([x,y,.057])),true);
  tube(group,m.lymph,key,path,u=>.02+.007*cos(12*PI*u),98,8);
  const cells=[];
  for(let i=0;i<11;i++){
    const u=(i+.37)/11,p=path.getPointAt(u),d=path.getTangentAt(u);
    cells.push([[p.x,p.y,.084],[.072,.028,.021],Math.atan2(d.y,d.x)]);
  }
  batch(group,m.endothelial,key,cells);
  const film=section(group,m.sheath,key,points,.125,.04,.018);
  return view=>{
    film.scale.z=1-.45*view.drainage;
    m.sheath.opacity*=1-.94*view.drainage;
    m.lymph.emissive.copy(m.lymph.color).multiplyScalar(.11+.62*view.drainage);
  };
}

export function matrix(group,m){
  fibres(group,m);
  return channel(group,m);
}
