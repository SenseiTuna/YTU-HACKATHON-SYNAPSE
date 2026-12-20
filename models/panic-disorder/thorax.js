import * as T from 'three';
import {v,oval,group,mesh,grid,tau,path,rod,tissue,mark} from './forms.js';
import {heart} from './heart.js';
import {smooth} from './narrative.js';

const {sin,cos,exp,sqrt,PI,abs}=Math;
const mix=T.MathUtils.lerp;
const bell=(x,s)=>exp(-((x/s)**2));

// The diaphragmatic lung bases and the two domes share one height function.
// Chest wall attachments move much less than the muscular domes.
export function floorY(x,z,inspiration){
  const radius=(x/2.119)**2+((z+.043)/1.387)**2;
  const seat=.274*bell(x-.159,.618)*bell(z-.206,.88);
  const dome=1.012-.628*radius+.164*bell(abs(x)-1,.644)-seat;
  return -1.964+dome-.091*x-.412*inspiration*(1-smooth(radius,.15,1));
}
export function lungPoint(s,u,a,inspiration){
  const h=smooth(u,0,1);
  const notch=s>0 ? .466*bell(h-.198,.284) : .14*bell(h-.15,.22);
  const width=(.894-.204*h)*Math.pow(Math.max(0,sin((.225+.775*u)*PI)),.49);
  const side=width*cos(a),medial=notch*smooth(-cos(a),-.18,1)*(.72+.31*sin(a));
  const x=s*(1.123-.316*h+side+medial+.046*inspiration*smooth(side,0,.63));
  const z=-.111+(1.326+.066*inspiration)*width*sin(a)-.043*h;
  const bottom=floorY(x,z,inspiration)+.024;
  const y=mix(bottom,1.791+.045*inspiration,h);
  return v(x,y,z);
}

function animateShape(g,next){
  g.morphAttributes.position=[next.attributes.position];
  g.morphAttributes.normal=[next.attributes.normal];
  return g;
}
function membrane(parent,parts,mat,r,c,point){
  const shape=i=>grid(r,c,(a,b)=>point(a,b,i));
  const m=mesh(parent,animateShape(shape(0),shape(1)),mat,0,0,0);
  parts.push(m);
  return m;
}
function line(parent,parts,mat,r,count,fn){
  const shape=i=>new T.TubeGeometry(new T.CatmullRomCurve3(
    Array.from({length:count},(_,j)=>fn(j/(count-1),i))),2*count,r,7,false);
  const m=mesh(parent,animateShape(shape(0),shape(1)),mat,0,0,0);
  parts.push(m);
  return m;
}
function diaphragm(parent,parts){
  const dome=group(parent),muscle=tissue(0x7655b7),pale=tissue(0xd7c3ef),fibre=tissue(0xb69be9);
  muscle.defines={...muscle.defines,FASCIA:1};
  const sample=(r,a,i)=>{
    const x=r*2.119*cos(a),z=r*1.387*sin(a)-.043;
    return v(x,floorY(x,z,i),z);
  };
  membrane(dome,parts,muscle,44,144,(r,w,i)=>sample(r,w*tau,i));
  membrane(dome,parts,pale,18,104,(r,w,i)=>{
    const p=sample(r*(.35+.053*cos(w*3*tau)),w*tau,i);
    p.y+=.017;return p;
  });
  for(let j=0;j<92;j++){
    const a=tau*j/92;
    line(dome,parts,j%4?fibre:pale,j%4 ? .006 : .011,12,(u,i)=>{
      const p=sample(.376+.621*u,a+.054*sin(PI*u),i);
      p.y+=.002;return p;
    });
  }
  line(dome,parts,pale,.023,125,(u,i)=>sample(1,u*tau,i));
  mark(dome,'diaphragm');
}
function lungs(parent,parts){
  const lobes=group(parent);
  const lung=tissue(0x35a69c,{transparent:true,opacity:.72,depthWrite:false,roughness:.48});
  lung.defines={...lung.defines,PULMONARY:1};
  const edge=tissue(0x8df7de,{transparent:true,opacity:.7,depthWrite:false});
  const fissure=tissue(0x17657a,{transparent:true,opacity:.92,depthWrite:false});
  const bronchi=tissue(0xb9ded3);
  const branch=tissue(0x90cac1);
  rod(lobes,bronchi,[0,.653,-.311],[0,2.166,-.337],.149);
  const ring=new T.TorusGeometry(.149,.016,7,32);
  for(let i=0;i<14;i++)mesh(lobes,ring,tissue(0x659697),0,.72+.101*i,-.312-i*.0018).rotation.x=PI/2;
  for(const s of [-1,1]){
    membrane(lobes,parts,lung,62,94,(u,w,i)=>lungPoint(s,u,w*tau,i)).renderOrder=2;
    membrane(lobes,parts,lung,10,88,(r,w,i)=>{
      const p=lungPoint(s,0,w*tau,i);
      p.x=mix(s*1.16,p.x,r);p.z=mix(-.122,p.z,r);p.y=floorY(p.x,p.z,i)+.024;
      return p;
    });
    line(lobes,parts,edge,.013,89,(u,i)=>lungPoint(s,.021,u*tau,i)).renderOrder=3;
    // Only the part of the oblique fissure visible from the front is
    // highlighted. The posterior seam would project through the upper lobe.
    line(lobes,parts,fissure,.017,52,(u,i)=>{
      const a=PI*u;
      return lungPoint(s,.447-.344*smooth(u,0,.796),a,i);
    }).renderOrder=3;
    if(s<0)line(lobes,parts,fissure,.021,42,(u,i)=>lungPoint(s,.448-.036*u,.001+u*PI,i)).renderOrder=3;
    // Anterior view. The shorter, wider right main bronchus gives off
    // the upper lobar bronchus before continuing as bronchus intermedius.
    const right=s<0, carina=[0,.714,-.319];
    const upper=right?[-.327,.296,-.397]:[.777,.345,-.372];
    const lower=right?[-.677,-.072,-.376]:upper;
    path(lobes,bronchi,right?.112:.093,[carina,[s*(right?.162:.391),.522,-.366],upper]);
    if(right)path(lobes,bronchi,.079,[upper,[-.502,.068,-.386],lower]);
    for(const y of [.939,.391,-.339,-.748]){
      const x=s*(1.25+.273*cos(y*3));
      const start=y>0?upper:lower;
      path(lobes,branch,.034,[start,[s*1.046,.171+.188*y,-.321],[x,y,-.177]]);
      for(const k of [-1,1]){
        const end=[x+.129*k,y+.19,.22*k];
        rod(lobes,branch,[x,y,-.177],end,.029,.014);
        for(const j of [-1,1])rod(lobes,branch,end,[x+.157*k+.127*j,y+.276,.324*k],.014,.003);
      }
    }
  }
  // The translucent lungs must not intercept picks for the heart or diaphragm.
  return view=>{
    lung.opacity=(.604+.283*view.glass)*(1-.56*view.nerve);
    fissure.opacity=.692-.421*view.nerve;
  };
}

function skeleton(parent){
  const ribs=group(parent),back=tissue(0x588192),anterior=tissue(0xa4d9e3,{transparent:true,opacity:.18,depthWrite:false});
  const cartilage=tissue(0x93f7ee,{transparent:true,opacity:.145,depthWrite:false});
  for(let i=0;i<12;i++){
    const y=1.854-i*.31;
    oval(ribs,back,0,y,-1.158,.238,.149,.204);
    oval(ribs,back,0,y,-1.278,.516,.099,.159);
  }
  for(const s of [-1,1]){
    for(let j=0;j<10;j++){
      const y=1.897-j*.289;
      const w=1.11+.942*smooth(j,0,5)-.055*Math.max(0,j-8);
      const endX=.121+Math.max(0,j-5)*.291;
      const shape=[[.116*s,y,-1.147],[w*.673*s,y-.028,-1.108],
        [w*s,y-.279,-.132],[w*.87*s,y-.52,.786],[w*.707*s,y-.67,1.047]];
      const rib=path(ribs,anterior,.057,shape);
      rib.renderOrder=4;
      path(ribs,cartilage,.044,[shape.at(-1),[w*.51*s,y-.673,1.189],
        [s*endX,y-.472,1.306]]).renderOrder=4;
    }
    path(ribs,anterior,.079,[[0,1.604,.764],[s*.686,1.716,.674],[s*1.486,1.694,.531],[s*1.983,1.528,.188]]);
  }
  path(ribs,cartilage,.119,[[0,1.572,1.228],[0,.507,1.297],[0,-.518,1.276]]);
  const shell=tissue(0x42afd7,{transparent:true,opacity:.09,depthWrite:false,roughness:.34});
  shell.defines={...shell.defines,OUTER:1};
  const outline=tissue(0x64efe1,{transparent:true,opacity:.68,depthWrite:false});
  const profile=new T.CatmullRomCurve3([[2.087,-2.13,1.402],[2.244,-.881,1.553],[2.312,.561,1.616],
    [2.586,1.214,1.384],[2.441,1.646,.99],[1.471,1.933,.772],[.831,2.128,.656],[.69,2.411,.582]].map(p=>v(...p)));
  const shellPoint=(u,a)=>{
    const p=profile.getPoint(u);return v(p.x*cos(a),p.y,p.z*sin(a));
  };
  mesh(parent,grid(54,88,(u,w)=>shellPoint(u,w*tau)),shell,0,0,0).renderOrder=5;
  for(const a of [0,PI]){
    path(parent,outline,.019,Array.from({length:43},(_,j)=>shellPoint(j/42,a).toArray()));
  }
  for(const u of [0,1])path(parent,outline,.014,Array.from({length:89},(_,j)=>shellPoint(u,tau*j/88).toArray()));
  return view=>{
    anterior.opacity=(.055+.318*view.glass)*(1-.527*view.nerve);
    cartilage.opacity=.69*anterior.opacity;
    shell.opacity=.137*view.glass;
    outline.opacity=.22+.541*view.glass;
    ribs.scale.set(1+.032*view.inhale,1,1+.024*view.inhale);
    ribs.position.y=.111*view.inhale;
  };
}

function autonomic(parent){
  // Didactic overlay follows the paravertebral trunks and cardiac plexus.
  // It is deliberately distinct from the somatic motor supply of the diaphragm.
  const nerves=group(parent),mat=new T.MeshBasicMaterial({color:0xffce79,transparent:true,depthWrite:false,depthTest:false});
  for(const s of [-1,1]){
    const points=[];
    for(let j=0;j<8;j++){
      const pt=[s*(.538+.066*sin(j*.51)),1.963-.291*j,-.961];
      points.push(pt);
      oval(nerves,mat,...pt,.048,.084,.049);
    }
    path(nerves,mat,.023,points);
    for(let j=1;j<=5;j++){
      const p=points[j];
      path(nerves,mat,.013,[p,[s*.445,p[1]-.112,-.699],[s*.256,.822-.056*j,-.127],[s*.109,.492,.087],[.094,.263,.226]]);
    }
    path(nerves,mat,.016,[[s*.46,2.18,-.111],[s*.389,1.283,-.064],[s*.314,.761,.024],[.092,.366,.176]]);
  }
  mark(nerves,'autonomic');
  nerves.traverse(o=>{o.renderOrder=6;});
  return view=>{
    nerves.visible=view.nerve>.02;
    mat.opacity=view.nerve*(.76+.217*view.atria);
  };
}

export function thorax(parent){
  const parts=[];
  const actions=[skeleton(parent),lungs(parent,parts),heart(parent),autonomic(parent)];
  diaphragm(parent,parts);
  return view=>{
    actions.forEach(fn=>fn(view));
    for(const m of parts)m.morphTargetInfluences[0]=view.inhale;
  };
}
