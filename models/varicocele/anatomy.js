import {mesh,tube,patch,curve,vector,mix,junctionCap} from './geometry.js';
import {smooth} from './narrative.js';

const {sin,cos,PI,exp}=Math;
const turn=PI*2;

// Anterior view. +x is the patient's left, +y cranial and +z anterior.
export const junction=[1.29,9.29,.08];
export const origin=[-.88,8.31,-.65];
export const confluence=[.69,2.39,.01];
export const cordArtery=[.49,2.39,.14];

function variegate(geo,material) {
  const values=[],pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const l=.9+.053*sin(14*x+4*y)*cos(17*z-7*y)+.036*sin(39*y+8*z)*cos(26*x-14*z)
      +.042*cos(81*y+27*x+5*sin(6*z))*sin(67*z-18*x)+.032*cos(201*x-123*y+213*z);
    values.push(l,l,l);
  }
  geo.setAttribute('color',new pos.constructor(values,3));
  material.vertexColors=true;
  return geo;
}

function kidney(group,m,side) {
  const cy=side===1?9.39:8.87;
  const surface=(u,v)=>{
    const a=turn*u, b=PI*(v-.5), h=sin(b), w=cos(b);
    // The medial indentation opens into the renal hilum.
    const cut=exp(-8*(h+.04)**2-4*(1+sin(a)));
    const lobes=1+.022*cos(13*h+2*sin(a))+.012*sin(7*a+4*h);
    return vector([side*(3.76+1.38*w*sin(a)*lobes-.35*h+.83*cut),
      cy+2.21*h,-.74+1.04*w*cos(a)*lobes-.2*h]);
  };
  mesh(group,variegate(patch(58,72,surface,null,side<0),m.kidney),m.kidney);
  mesh(group,patch(32,48,surface,null,side<0),m.membrane);
  const key=side===1?'renal':undefined;
  const start=[side*2.38,cy-.08,-.09];
  junctionCap(group,m.renal,key,start,.233);
  for(let k=-1;k<=1;k++) {
    tube(group,m.renal,key,[start,[side*2.81,cy+.36*k,-.18],[side*3.48,cy+.97*k,-.44]],u=>.16-.09*u,14);
    tube(group,m.aorta,null,[[side*2.48,cy+.18,-.6],[side*2.82,cy+.27+.43*k,-.53],
      [side*3.46,cy+.18+1.18*k,-.53]],u=>.12-.07*u,14);
  }
  return start;
}

export function abdomen(group,m) {
  const left=kidney(group,m,1),right=kidney(group,m,-1);
  const bifurcation=[-1.02,5.45,-.79], union=[-1.92,5.01,-1.03];
  tube(group,m.aorta,null,[[-.84,12.35,-.92],[-.93,10.05,-.8],[-.88,8.31,-.78],bifurcation],u=>.46-.12*u,44,20);
  tube(group,m.renal,null,[union,[-1.95,7.26,-.81],[-1.89,9.24,-.59],[-1.99,12.35,-.6]],u=>.4+.12*u,44,20);
  for(const s of [1,-1]) {
    tube(group,m.renal,null,[union,[-1.59+s*.81,4.61,-1.08],[-1.42+s*2.21,3.74,-1.06],
      [-1.39+s*3.09,2.9,-1.23]],u=>.29-.11*u,28,14);
    tube(group,m.aorta,null,[bifurcation,[-1.17+s*1.1,4.72,-.76],[-1.24+s*2.28,4.04,-.83],
      [-1.27+s*3.19,3.02,-1.14]],u=>.255-.1*u,28,14);
    const renalBranch=s===1?
      [[-.91,9.8,-.8],[1.96,9.77,-.89],[2.48,9.57,-.6]]:
      [[-.91,9.32,-.8],[-1.45,9.34,-1.23],[-1.96,9.3,-1.34],[-2.46,9.2,-1.18],[-2.48,9.05,-.6]];
    tube(group,m.aorta,null,renalBranch,.155,36,12);
  }
  tube(group,m.renal,null,[right,[-2.25,8.82,-.29],[-1.87,8.9,-.56]],.24,20,16);
  // The left renal vein passes anterior to the aorta before joining the cava.
  const renal=tube(group,m.renal,'renal',[left,junction,[.08,9.26,.11],[-.92,9.23,.14],[-1.94,9.2,-.54]],
    u=>.238+.078*u,48,18);
  const vein=tube(group,m.vein,'vein',[confluence,[1.15,2.96,.04],[1.88,3.65,.02],[1.94,4.28,-.04],
    [1.46,6.06,-.19],[1.32,7.69,-.11],junction],u=>.099+.012*sin(PI*u),74,14);
  const artery=tube(group,m.artery,'artery',[origin,[-.32,7.98,-.32],[.71,6.38,-.16],[1.58,4.16,.02],
    [1.62,3.62,.12],[.93,2.94,.13],cordArtery],u=>.076-.032*u,78,12);
  return {renal,vein,artery};
}

function pole(a,b,offset=0) {
  const s=sin(b), c=cos(b);
  const form=1-.082*s+.024*cos(3*a+.51)*c+.024*sin(4*b+2*a)*c;
  return vector([-.34+.161*s+(.684*form+offset)*c*sin(a),
    -1.1+(.938+offset)*s,.045+.103*s+(.76*form+offset)*c*cos(a)]);
}

function vascularTree(group,m) {
  // Subcapsular vessels curve around the gonad from its posterior border.
  function twig(fn,mat,r,steps=16) {
    const nodes=Array.from({length:steps},(_,i)=>fn(i/(steps-1)).toArray());
    tube(group,mat,'testis',nodes,u=>r*(1-.83*u),steps*2,6);
  }
  for(const sign of [-1,1]) for(let i=0;i<7;i++) {
    const base=1.18-.356*i, length=2.6+.49*cos(i*4+sign);
    const mat=i%3===1?m.twig:m.fine;
    function track(t,delta=0) {
      const a=sign*(PI-length*t+.059*sin(18*t+base*8)+.025*sin(42*t+i));
      const b=base-.245*t+.112*sin(5*t+2*i)+.023*cos(21*t+i)+delta;
      return pole(a,b,.004);
    }
    twig(t=>track(t),mat,.021,26);
    for(let k=0;k<3;k++){
      const at=.38+.175*k+.03*cos(i+k);
      twig(t=>track(at+t*.21,(k===1?1:-1)*(.154*t+.012*sin(11*t))),mat,.01,10);
    }
  }
}

function epididymis(group,m) {
  const route=[[.02,-.205,-.116],[.218,-.284,-.014],[.336,-.48,-.024],[.391,-.824,-.101],
    [.366,-1.22,-.2],[.188,-1.62,-.157],[-.057,-1.858,-.12],[-.14,-1.91,-.187]];
  const size=u=>.099+.092*exp(-23*(u-.105)**2)+.051*exp(-66*(u-.905)**2);
  const body=curve(route);
  const frames=body.computeFrenetFrames(128,false);
  function surface(a,u,j) {
    const theta=turn*a;
    const r=size(u)*(.95+.068*sin(46*PI*u+2*sin(theta))+.026*cos(theta*8-u*144))
      *Math.sqrt(Math.min(1,u*13,(1-u)*19));
    return body.getPointAt(u).addScaledVector(frames.normals[j],r*sin(theta))
      .addScaledVector(frames.binormals[j],r*cos(theta));
  }
  mesh(group,patch(128,32,surface,null,true),m.stroma,'testis');
  // A coiled epididymal duct continues behind the cord as the ductus deferens.
  const coil=Array.from({length:257},(_,i)=>surface(i/9,i/256,Math.round(i/2)).toArray());
  tube(group,m.duct,'testis',coil,.012,540,6);
  tube(group,m.duct,'cord',[route.at(-1),[-.165,-1.92,-.33],[.137,-1.63,-.484],[.36,-1.21,-.54],
    [.37,-.77,-.406],[.28,-.24,-.285],[.259,.23,-.27],[.303,.88,-.273],[.297,1.4,-.271],
    [.488,2.01,-.197],[.84,2.59,-.148],[1.65,3.47,-.227],[1.79,3.67,-.409],[1.106,3.48,-.76],
    [.25,2.88,-1.09]],u=>.035+.014*sin(u*PI),140,10);
}

export function gonad(group,m) {
  const outside=(a,b)=>pole(a*turn,PI*(b-.5));
  const capsule=(a,b)=>pole(a*turn,PI*(b-.5),.027);
  mesh(group,variegate(patch(94,124,outside),m.organ),m.organ,'testis');
  mesh(group,patch(54,68,capsule),m.membrane,'testis');
  vascularTree(group,m);
  epididymis(group,m);
}

// Local central axis of the funiculus, from the superior pole to the canal.
export function cordX(y) {
  return -.131+.111*y+.561*smooth(y,1.09,2.65)+.051*sin(3.16*y);
}

export function covering(group,m) {
  function skin(full,front=false) {
    return (u,v)=>{
      const y=mix(-.345,2.63,v),x=cordX(y);
      const arc=1.22+.115*sin(PI*v);
      const a=front?arc*(u*2-1):arc+(turn-arc*2)*u;
      const envelope=sin(v*PI)**.61;
      const r=.318+(.154+.398*full)*envelope+.023*sin(15*v+3*a)*envelope;
      return vector([x+r*sin(a),y,-.054+r*.72*cos(a)]);
    };
  }
  const wall=skin(0), distended=skin(1);
  mesh(group,patch(60,48,wall,distended),m.sleeve,'cord');
  mesh(group,patch(42,28,skin(0,true),skin(1,true)),m.window,'cord');
  const border=[];
  for(let i=0;i<=14;i++) {
    function line(fn) {
      return Array.from({length:20},(_,j)=>{
        const v=j/19;
        return fn(i/14+(i&&i<14?.025*sin(6*v+i):0),v).toArray();
      });
    }
    const edge=i===0||i===14;
    const radius=edge?.012:.005;
    const fibre=tube(group,edge?m.fascia:m.sleeve,'cord',line(wall),radius,42,6,
      {points:line(distended),radius});
    if(edge)border.push(fibre);
  }
  return border;
}
