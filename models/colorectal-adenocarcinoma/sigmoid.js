import * as T from 'three';
import {V,PI,TAU,sin,cos,exp,patch,tube} from './surface.js';

// Anterior view. The descending colon enters on the patient's left.
// Station 5 is the common centre of the luminal and microscopic specimens.
const course=new T.CatmullRomCurve3([
  [1.74,2.03,-.41],[1.781,1.258,-.221],[1.65,.544,-.102],[1.259,.192,.167],
  [.665,.123,.342],[0,.118,.393],[-.634,.157,.36],[-1.231,.067,.201],
  [-1.546,-.385,-.061],[-1.274,-.904,-.28],[-.566,-1.021,-.434],
  [.04,-1.345,-.598],[.083,-2.01,-.701]
].map(p=>new V(...p)),false,'catmullrom',.42);

function frame(u){
  const t=u/12;
  const tangent=course.getTangent(t);
  const top=new V(tangent.y,-tangent.x,0).normalize();
  return {center:course.getPoint(t),top,front:new V().crossVectors(top,tangent).normalize()};
}
export function colonPoint(u,angle,depth=1){
  const {center,top,front}=frame(u);
  const haustra=1-T.MathUtils.smoothstep(u,9.06,11.95);
  const phase=TAU*(u*1.225+.042*sin(2*u))+.383*cos(3*angle+.5);
  const fold=((1+cos(phase))*.5)**4;
  const r=(.478+.021*sin(4*u)+haustra*(.043-.095*fold+.037*cos(3*angle+.4)))*depth;
  const lining=depth<.8?.072*fold*(.68+.31*sin(2*angle+u)):0;
  return center.addScaledVector(top,(r-lining)*sin(angle)).addScaledVector(front,(r-lining)*cos(angle));
}
const start=3,end=7,half=1.31;
const skin=0xb97681;
const mucosa=0xd07876;
const wall=.735;

export function sigmoid(group,kit,affected){
  const {put,oval}=kit,flaps=[];
  function surface(a,b,c,d,depth,color,options={},segments=80,steps=42){
    const geo=patch(segments,steps,(s,t)=>colonPoint(a+(b-a)*s,c+(d-c)*t,depth).toArray());
    return put(group,depth>.8?'Colon sigmoideum':'Tunica mucosa',geo,color,
      options.shell?undefined:depth>.8?'sigmoid':'polyp',options);
  }
  function margin(fn){
    put(group,'Cut edge of sigmoid wall',patch(87,9,(u,v)=>{
      const [s,a]=fn(u);
      return colonPoint(s,a,wall).lerp(colonPoint(s,a),v).toArray();
    }),0xeab6a3,'sigmoid',{rough:1});
  }
  for(const [a,b] of [[0,start],[start,end],[end,12]]){
    const aperture=a===start?half:0;
    surface(a,b,aperture,TAU-aperture,1,skin,{mottled:true,rough:.86,shine:.45},96,58);
    surface(a,b,aperture,TAU-aperture,wall,mucosa,{rough:1.18,shine:.54},96,58);
  }
  // Retract the anterior sector from its centre. The posterior epithelium
  // and polyp base remain at their original 3D coordinates.
  for(const dir of [-1,1]){
    const m=surface(start,end,dir*half,0,1,skin,{mottled:true,rough:.86},96,48);
    flaps.push(m);
    margin(u=>[start+(end-start)*u,dir*half]);
    margin(u=>[dir<0?start:end,(2*u-1)*half]);
    margin(u=>[dir<0?0:12,u*TAU]);
  }
  surface(start,end,-half,half,1.012,0x50c4bd,{shell:true,order:6});
  for(let i=0;i<3;i++){
    const a=1.459+TAU*i/3;
    put(group,'Taenia coli',patch(166,9,(u,v)=>{
      const s=u*11.16;
      const angle=a+.078*sin(2*s)+.171*(v-.5);
      const p=colonPoint(s,angle,1.012+.032*sin(PI*v));
      return p.toArray();
    }),0xe0a694,'sigmoid',{rough:1.16,shine:.24});
  }
  for(let i=0;i<14;i++){
    const s=.119+i*.746+.116*sin(i),a=1.443+.352*sin(1.7*i)+PI*(i%2);
    if(s>start&&s<end&&a<half+.06)continue;
    const root=colonPoint(s,a,.984),q=colonPoint(s,a,1.20);
    const fat=oval(group,'Appendix epiploica',q.toArray(),[.105,.151+.048*cos(i),.107],
      0xd5a25e,'sigmoid',{rough:1.43,shine:.28});
    fat.rotation.z=sin(i*3);
    put(group,'Epiploic pedicle',tube([root.toArray(),q.toArray()],.057,7),0xc9935a,'sigmoid');
  }
  for(let j=0;j<15;j++){
    const s=j*.744+.25;
    if(s>start-.27&&s<end+.27)continue;
    const track=Array.from({length:28},(_,i)=>colonPoint(s+i*.008+.035*cos(i*.51),1.38-i*.057,1.012).toArray());
    put(group,'Serosal vessels',tube(track,.008,44,6),0x893f61,'sigmoid');
  }
  for(let j=0;j<6;j++){
    const s=3.314+j*.554;
    const points=Array.from({length:32},(_,i)=>colonPoint(s+.026*sin(i*.4),2.467+.054*i,.721).toArray());
    put(group,'Mucosal capillary',tube(points,.0055,38,5),0xa84a59,'polyp');
  }
  const base=colonPoint(5,PI+.187,wall);
  const focus=base.clone().add(new V(0,.058,.305));
  if(affected){
    const dome=patch(84,39,(u,v)=>{
      const a=u*TAU,b=v*PI;
      const r=sin(b)*(1+.067*sin(6*a+3*b)+.043*cos(13*a-4*b));
      return [.277*r*cos(a),.225*r*sin(a)+.038*cos(b),.206*cos(b)+.013*sin(6*a)*r+.11];
    });
    put(group,'Sessile adenoma',dome,0xcc5149,'polyp',{mottled:true,rough:1.06,shine:.79}).position.copy(base);
    for(let i=0;i<9;i++){
      const a=TAU*i/9;
      const p=base.clone().add(new V(.174*cos(a),.143*sin(a)+.024,.208+.015*cos(6*a)));
      oval(group,'Adenomatous lobule',p.toArray(),[.081+.021*sin(i),.074,.059],
        0xd65a49,'polyp',{rough:1.1,shine:.54});
    }
  }
  return {base,focus,update(open){
    for(const m of flaps){
      const rows=Math.round(48*(1-open));
      m.geometry.setDrawRange(0,rows*96*6);
      m.visible=rows>0;
    }
  }};
}
