// Model space: +X anatomical left, +Y superior, +Z anterior. Distances are
// display units. The same ring generates the cut faces, lumen and outer shell.
import * as T from 'three';
import {smooth} from './narrative.js';

const {sin,cos,PI,exp}=Math;
const mix=T.MathUtils.lerp;
export const slice=.115, neck=.72, end=-1.58, apex=-.91;
const v=(x,y,z)=>new T.Vector3(x,y,z);
const bell=(x,w)=>exp(-((x/w)**2));
const profile=[
  [end,.206],[-1.33,.194],[-1.08,.228],[apex,.364],[-.79,.61],[-.59,.817],
  [-.35,.985],[-.08,1.079],[.105,1.09],[.30,1.035],[.46,.90],[.565,.737],[.64,.552],[neck,.325],
];
function radius(y){
  const i=Math.max(1,profile.findIndex(p=>p[0]>=y));
  const [x0,r0]=profile[i-1], [x1,r1]=profile[i];
  const [x2,r2]=profile[Math.min(profile.length-1,i+1)];
  const [xm,rm]=profile[Math.max(0,i-2)];
  const t=(y-x0)/(x1-x0),s=1-t;
  return mix(r0,r1,t*t*(3-2*t))+(x1-x0)*t*s*(s*(r1-rm)/(x1-xm)-t*(r2-r0)/(x2-x0));
}

export function canal(y,g){
  const mid=smooth(y,apex-.05,-.36)*(1-smooth(y,.35,neck));
  const pressure=mid*(.74+.26*bell(y-.105,.26))*g;
  const depth=.139+.041*mid+.032*smooth(y,.44,neck);
  return {
    x:.018*sin(6*y)*mid+.011*pressure,
    z:.135*bell(y+.06,.57)-.079*smooth(y,.20,neck)+.33*(1-smooth(y,end,-.8)),
    rx:(.112+.065*mid+.044*smooth(y,.45,neck))*(1-.819*pressure),
    rz:depth*(1-.125*pressure),
  };
}

export function ring(y,a,g){
  const c=cos(a),s=sin(a),l=canal(y,g);
  const f=smooth(y,apex,-.41)*(1-smooth(y,.32,neck));
  const lining=1+.047*cos(5*a+.6*sin(6*y))+.025*sin(8*a-3*y);
  const inner=v(l.x+l.rx*c*lining,y,l.z+l.rz*s*lining);
  // The base has rounded shoulders, a shallow posterior sulcus and a
  // narrower anterior surface. Growth also displaces the outer gland.
  const r=radius(y);
  const asymmetry=1+f*(.037*sin(3*a+y*2.1)+.024*cos(5*a-.7)+.018*c);
  const expansion=f*(.36+.034*c+.024*sin(a*4))*g;
  const x=(r+expansion)*c*asymmetry*(1-.115*s*f);
  const z=l.z+(r*(1-.19*f)+expansion*.74)*s*asymmetry
    -f*(.221+.075*g)+.102*f*bell(c,.18)*Math.max(0,-s);
  return [inner,v(x,y,z)];
}

// Meridian of the bladder. The neck stays anchored at the proximal urethral
// ring. The dome descends and the mucosa folds as the bladder contracts.
const cavity=new T.CatmullRomCurve3([
  [.16,0],[.33,.124],[.79,.267],[1.22,.516],[1.49,.93],
  [1.56,1.49],[1.39,1.934],[.94,2.22],[.43,2.343],[0,2.368],
].map(([r,y])=>v(r,y,0)));
const meridian=Array.from({length:81},(_,i)=>cavity.getPoint(i/80));
export function bladderRing(row,a,empty){
  const u=row/80,base=ring(neck,a,0);
  if(!row)return base;
  const {x:r,y:h}=meridian[row],s=sin(a),c=cos(a);
  const w=smooth(u,0,.30),d=empty*w;
  const ripple=sin(17*a+sin(6*u+3*a)*1.8)+.47*cos(33*a+6*u+sin(8*a));
  const fold=(.012+.042*empty)*ripple*w*(1-smooth(u,.76,1));
  const rr=r*(1-.405*d)*(1+.03*c*sin(u*6)+.032*sin(3*a+u*4)*w);
  const z=-.07-.106*w+.16*w*u;
  const y=neck+h*(1-.72*empty)+.085*empty*smooth(u,0,.14)+.029*rr*sin(3*a)*w;
  const wall=.125+.076*d;
  const angle=PI*(.18+.32*smooth(u,.09,.46)+.50*smooth(u,.52,1));
  const inside=v(rr*c*(1+fold),y+fold*.19,z+rr*s*(.89+fold));
  const outside=v((rr+wall*sin(angle))*c,y-w*wall*cos(angle),z+(rr*.89+wall*sin(angle))*s);
  const k=smooth(u,0,.14);
  return [inside.lerp(base[0],1-k),outside.lerp(base[1],1-k)];
}

// Morph pairs retain a fixed topology. No geometry is allocated at playback.
export function patch(rows,cols,fn,dynamic=true){
  const g=new T.BufferGeometry();
  const indices=[],uv=[],pos=[[],[]];
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const u=i/rows,w=j/cols;
    uv.push(w,u);
    for(let k=0;k<=(dynamic?1:0);k++){
      const p=fn(u,w,k,i);
      pos[k].push(p.x,p.y,p.z);
    }
    if(i&&j){
      const k=i*(cols+1)+j;
      indices.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
    }
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  for(let k=dynamic?1:0;k>=0;k--){
    const p=new T.Float32BufferAttribute(pos[k],3);
    g.setAttribute('position',p);
    g.computeVertexNormals();
    if(k){
      g.setAttribute('grown',p);
      g.setAttribute('grownNormal',g.attributes.normal.clone());
    }
  }
  if(!dynamic){
    g.setAttribute('grown',g.attributes.position);
    g.setAttribute('grownNormal',g.attributes.normal);
  }
  // Raycaster must accept clicks on the enlarged contour as well.
  g.boundingSphere=new T.Sphere();
  new T.Box3().setFromBufferAttribute(g.attributes.position)
    .union(new T.Box3().setFromBufferAttribute(g.attributes.grown)).getBoundingSphere(g.boundingSphere);
  return g;
}

export function makeGeometry(){
  const data=[];
  function add(name,kind,part,shape,site){
    data.push({name,kind,part,shape,site});
  }
  // Continuous outlet in three sections. The split at slice is exactly the
  // same indexed profile as the transverse face, including at full growth.
  function longitudinal(name,part,rows,surface,site){
    const bladder=part==='bladder';
    for(const side of [0,1]){
      const face=patch(rows,18,(u,w,g,i)=>{
        const [p,q]=surface(u,PI*side,g,i);
        return p.lerp(q,w);
      });
      add(name+' section '+side,bladder?'muscle':'section',part,face,site);
    }
    for(const front of [false,true]){
      const angle=w=>PI*(w+(front?0:1));
      const sheet=index=>patch(rows,64,(u,w,g,i)=>surface(u,angle(w),g,i)[index]);
      add(name+' outer '+front,front?'glass':'coat',part,sheet(1),site);
      if(front&&(bladder||part==='upper'))continue;
      add(name+' lining '+front,bladder?'mucosa':'channel',part,sheet(0),bladder?site:'urethra');
      data.at(-1).front=front;
    }
  }
  const levels=[];
  for(const [name,part,lo,hi,rows,site] of [
    ['Membranous urethra','distal',end,apex,26,'urethra'],
    ['Prostate below section','lower',apex,slice,54,'prostate'],
    ['Prostate above section','upper',slice,neck,42,'prostate'],
  ]){
    longitudinal(name,part,rows,(u,a,g)=>ring(mix(lo,hi,u),a,g),site);
    for(let i=0;i<rows;i++)levels.push(mix(lo,hi,i/rows));
  }
  levels.push(neck);
  longitudinal('Urinary bladder','bladder',80,(_,a,e,i)=>bladderRing(i,a,e),'bladder');
  add('Axial prostate','section','axial',patch(128,46,(u,w,g)=>{
    const [p,q]=ring(slice,2*PI*u,g);
    return p.lerp(q,w);
  }),'transition');
  add('Distal cut','section','distal',patch(64,3,(u,w,g)=>{
    const [p,q]=ring(end,PI*(1+u),g);
    return p.lerp(q,w);
  }),'urethra');
  // The fluid is bounded by the exact same posterior half of the lumen.
  add('Bladder contents','pool','bladder',patch(80,40,(_,w,e,i)=>{
    const p=bladderRing(i,PI,e)[0],q=bladderRing(i,0,e)[0];
    const bow=mix(.02,.042*(q.x-p.x),smooth(i,0,15));
    return p.lerp(q,w).add(v(0,0,-bow*sin(PI*w)));
  }),'bladder');
  add('Flow in the urethra','stream','flow',patch(levels.length-1,40,(_,w,g,i)=>{
    const y=levels[i],[p]=ring(y,PI,g),[q]=ring(y,0,g);
    return p.lerp(q,w).add(v(0,0,-.02*sin(PI*w)));
  }),'urethra');
  // A plane through the actual cut level, not a projected image.
  add('Cut plane','plane','guide',patch(1,1,(u,w)=>v((w-.5)*3.4,slice,(u-.5)*2.25),false));
  add('Leading edge','edge','guide',patch(1,1,(u,w)=>v((w-.5)*3.4,slice+.025*(u-.5),1.125),false));
  return data;
}
