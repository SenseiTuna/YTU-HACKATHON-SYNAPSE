import * as T from 'three';
import {V,TAU,PI,cos,sin,patch,tube} from './surface.js';
import {top,membrane,edge} from './wall.js';
import {smooth} from './narrative.js';

// A longitudinally bisected gland. Each station has a concave glandular
// lumen, paired epithelial banks, basal nuclei and a rounded blind end.
function gland(group,kit,points,width,seed,type,target,z=0){
  const {put,scatter}=kit;
  const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)),false,'catmullrom',.41);
  const atypical=type!=='normal',infiltrating=type==='invasive';
  const steps=Math.ceil(24+path.getLength()*18);
  const rows=Math.ceil(path.getLength()/(atypical?.056:.084));
  const frames=Array.from({length:steps+1},(_,k)=>{
    const t=k/steps,p=path.getPointAt(t),dir=path.getTangentAt(t);
    const radius=width*(1+(atypical?.128:.038)*sin(16*t+seed)+.033*sin(37*t+3*seed));
    const r=radius*(atypical?.298+.132*cos(8*t+seed):.363+.045*sin(seed+6*t));
    return {p,dir,x:-dir.y,y:dir.x,radius,r};
  });
  const at=(f,d,h)=>[f.p.x+f.x*d,f.p.y+f.y*d,z+h];
  const tissue=type==='normal'?0xf2b7a0:infiltrating?0xff9e63:0xe67766;
  const space=type==='normal'?0x703d52:infiltrating?0x67203a:0x7c364a;
  const nucleus=type==='normal'?0x724065:0x482447;
  const strips=[];
  function ribbon(name,across,fn,color,opts){
    const m=put(group,name,patch(across,steps,(u,v)=>fn(u,frames[Math.round(v*steps)],v)),color,target,opts);
    strips.push({mesh:m,across});
  }
  ribbon('Gland lumen',9,(u,f)=>at(f,f.r*cos(PI*u),.008-.083*sin(PI*u)),space,{shine:.24});
  const nuclei=[],mucin=[],cells=[];
  for(const sign of [-1,1]){
    ribbon(atypical?'Crowded glandular epithelium':'Crypt epithelium',12,(u,f,v)=>{
      const relief=.009+.032*sin(PI*u)+.006*sin(rows*TAU*v+sign);
      return at(f,sign*(f.r+(f.radius-f.r)*u),relief);
    },tissue,{shine:.43,rough:.97,light:infiltrating?.42:0});
    ribbon('Apical border',4,(u,f)=>at(f,sign*(f.r+u*.012),.023+.013*sin(u*PI)),
      atypical?0xffcc90:0xffdfbd,{shine:.66});
    for(let j=0;j<rows;j++){
      const s=(j+.5)/rows,f=frames[Math.round(s*steps)];
      const angle=Math.atan2(f.y,f.x)+.174*sin(9*j+seed);
      const radius=f.r+(f.radius-f.r)*(.712+(atypical?.154:.061)*sin(9*j*sign+seed));
      const long=Math.min((f.radius-f.r)*.407,atypical?.049:.033);
      nuclei.push([at(f,radius*sign,.048),[long,atypical?.019:.015,.012],[.09,0,angle],s]);
      if(atypical&&j%3!==1)nuclei.push([at(f,(f.r+.19*(f.radius-f.r))*sign,.047),
        [long*.628,.016,.013],[0,0,angle+.42*sign],s]);
      if(!atypical&&(j+sign+seed)%3!==0){
        mucin.push([at(f,sign*(f.r+.029),.043),[.033,.029,.023],[0,0,angle],s]);
      }
      if(!atypical||j%2===0)cells.push([at(f,sign*.5*(f.r+f.radius),.042),
        [Math.max(.022,(f.radius-f.r)*.47),.0038,.0035],[0,0,angle+.171],s]);
    }
  }
  const instances=[];
  for(const [set,name,color] of [[nuclei,'Basal nuclei',nucleus],[mucin,'Goblet cell mucin',0xffead6],
    [cells,'Cell boundaries',atypical?0xc36765:0xd4928c]]){
    if(!set.length)continue;
    set.sort((a,b)=>a[3]-b[3]);
    const obj=scatter(group,name,new T.SphereGeometry(1,9,6),set,color,target);
    instances.push({obj,set});
  }
  const cap=new T.Group();
  group.add(cap);
  put(cap,'Gland fundus',patch(18,9,(u,v)=>{
    const a=PI*u,r=.29+.71*v;
    return [r*cos(a),-r*sin(a),.028+.024*sin(PI*v)];
  }),tissue,target,{light:infiltrating?.42:0});
  kit.oval(cap,'Terminal lumen',[0,-.03,.008],[.33,.29,.016],space,target);
  for(let i=0;i<5;i++){
    const a=PI*(i+.5)/5;
    kit.oval(cap,'Fundic nucleus',[.72*cos(a),-.72*sin(a),.052],
      [.21,.107,.014],nucleus,target).rotation.z=-a;
  }
  function extend(progress){
    const n=Math.round(progress*steps);
    for(const {mesh,across} of strips)mesh.geometry.setDrawRange(0,6*n*across);
    for(const {obj,set} of instances){
      const k=set.findIndex(item=>item[3]>progress);
      obj.count=k<0?set.length:k;
    }
    const f=frames[n];
    cap.visible=n>0;
    cap.position.set(f.p.x,f.p.y,z);
    cap.rotation.z=Math.atan2(f.y,f.x);
    cap.scale.set(f.radius,f.radius*(infiltrating?.724:.79),1);
    return {x:f.p.x,y:f.p.y,r:f.radius,tip:f.p.y-f.radius*.724};
  }
  extend(1);
  return extend;
}

export function crypts(group,kit,variant){
  const step=edge*2/15;
  const surface=x=>top(x,0,variant);
  for(let j=-7;j<=7;j++){
    const x=j*step,y=surface(x),base=membrane(x)+.196;
    const abnormal=variant&&Math.abs(j)<=2;
    const points=Array.from({length:8},(_,i)=>{
      const u=i/7,wave=.012*sin(2*i+j)+.013*cos(8*x+i);
      const offset=abnormal?.059*sin(7*u+2*j)+.037*cos(10*u-3*j):0;
      return [x+(offset+wave)*sin(PI*u),y+(base-y)*u,0];
    });
    gland(group,kit,points,abnormal?.171:.152,8+j,abnormal?'adenoma':'normal',abnormal?'adenoma':'crypt');
    if(abnormal){
      const dir=j%2?1:-1;
      const branch=[[x,.543+.061*cos(j)],[x+dir*.119,.659],[x+dir*.183,.826],
        [x+dir*.156,1.015+.106*cos(j)]];
      gland(group,kit,branch,.091,j,'adenoma','adenoma',.058);
    }
    const left=x-step*.5,right=x+step*.5;
    for(const sign of [-1,1]){
      const a=x+sign*(abnormal?.057:.056),b=sign<0?left:right;
      kit.put(group,'Surface epithelium',patch(12,7,(u,v)=>{
        const q=a+(b-a)*u;
        return [q,surface(q)-v*.084,.016+.034*sin(PI*v)];
      }),abnormal?0xf49573:0xf6c1a3,abnormal?'adenoma':'mucosa');
    }
  }
}

function crossSection(parent,kit,x,y,r,angle,seed){
  const island=new T.Group();
  parent.add(island);
  island.position.set(x,y,.124);
  island.rotation.z=angle;
  const polar=(a,d)=>r*d*(1+.112*cos(3*a+seed)+.115*sin(a*5));
  kit.put(island,'Invasive gland in cross section',patch(42,12,(u,v)=>{
    const a=TAU*u,d=polar(a,.295+.705*v);
    return [d*cos(a),.714*d*sin(a),.017*sin(v*PI)];
  }),0xffa063,'invasion',{light:.46,rough:.98});
  kit.oval(island,'Angulated gland lumen',[0,0,-.006],[r*.389,r*.25,.013],0x551e42,'invasion');
  const ns=Array.from({length:13},(_,i)=>{
    const a=TAU*i/13,d=polar(a,.72+.08*cos(7*a));
    return [[d*cos(a),.714*d*sin(a),.021],[r*.172,.011,.009],[0,0,a+.29*cos(i)]];
  });
  kit.scatter(island,'Atypical nuclei',new T.SphereGeometry(1,8,6),ns,0x512042,'invasion');
  return island;
}

export function invasiveFront(group,kit){
  // Two gland profiles cross at distinct sites. Their submucosal branches
  // appear after continuity with the parent profile is established.
  const paths=[
    {a:.619,b:.836,r:.126,p:[[.024,.421],[-.093,.239],[-.107,.032],[-.102,-.211],[-.192,-.354],[-.426,-.497],[-.416,-.699]]},
    {a:.694,b:.892,r:.103,p:[[.355,.341],[.237,.231],[.214,.051],[.211,-.171],[.346,-.294],[.513,-.356],[.627,-.547]]},
    {a:.81,b:.927,r:.104,p:[[-.211,-.348],[-.112,-.49],[.076,-.606],[.083,-.812]]},
    {a:.818,b:.938,r:.092,p:[[-.392,-.483],[-.585,-.449],[-.803,-.51],[-.916,-.402]]},
    {a:.856,b:.962,r:.091,p:[[.477,-.329],[.38,-.52],[.388,-.695],[.534,-.776]]}
  ];
  paths.forEach(({p,r},i)=>{
    paths[i].draw=gland(group,kit,p,r,43+i,'invasive','invasion',.109+.011*i);
  });
  const islands=[[-.711,-.74,.123,.51],[-1.062,-.634,.127,-.34],[.867,-.46,.119,.352],
    [.866,-.749,.103,-.43],[-.196,-.921,.094,.223],[.252,-.539,.072,-.42]];
  const sections=islands.map(([x,y,r,angle],i)=>crossSection(group,kit,x,y,r,angle,i));
  const reaction=new T.Group();
  group.add(reaction);
  reaction.position.set(0,-.575,.028);
  // Irregular stromal response, confined above the deep muscle layer.
  const fibroblasts=[];
  for(let j=0;j<67;j++){
    const x=2.01*((j*.618)%1)-1,y=.28*sin(j*4.483)*cos(x*1.24);
    const slope=.54*cos(7*j)-.26*x;
    const nodes=Array.from({length:8},(_,i)=>{
      const d=(i-3.5)*(.058+.024*sin(2*j));
      return [x+d,y+slope*d+.033*cos(.918*i+j),-.011];
    });
    kit.put(reaction,'Desmoplastic stroma',tube(nodes,.012+.004*sin(j),13,5),
      0xe8b099,'invasion',{alpha:.63,order:2});
    fibroblasts.push([[x,y,.002],[.061,.013,.009],[0,0,slope]]);
  }
  kit.scatter(reaction,'Reactive spindle cells',new T.SphereGeometry(1,8,5),fibroblasts,0x733250,'invasion');
  return t=>{
    const tips=paths.map(({draw,a,b})=>draw(smooth(t,a,b)));
    for(const [i,obj] of sections.entries()){
      const growth=smooth(t,.854+.011*i,.903+.011*i);
      obj.visible=growth>0;
      obj.scale.setScalar(growth);
    }
    const response=smooth(t,.766,.945);
    reaction.visible=response>0;
    reaction.scale.setScalar(response);
    return tips;
  };
}
