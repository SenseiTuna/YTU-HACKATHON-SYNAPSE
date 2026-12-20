import * as T from 'three';
import {V,PI,sin,cos,exp,patch,tube} from './surface.js';

// Anterior view. The patient's right is on screen left.
// Each transverse station describes x, dome, inferior margin and depth.
const profile=[
  [-2.31,-.12,-.12,0],[-2.16,.62,-.92,.53],[-1.85,1.04,-1.25,.84],
  [-1.37,1.34,-1.36,.998],[-.76,1.43,-1.16,1.054],[-.23,1.34,-.87,1.003],
  [.24,1.18,-.61,.872],[.59,1.02,-.648,.753],[1.11,.91,-.48,.652],
  [1.69,.79,-.21,.46],[2.14,.71,.166,.257],[2.28,.51,.51,0]
];
const stations=[0,1,2,3].map(i=>new T.CatmullRomCurve3(
  profile.map((row,j)=>new V(j,row[i],0)),false,'catmullrom',.39));

export function hepaticPoint(u,v){
  const [x,top,base,d]=stations.map(s=>s.getPoint(u).y);
  const a=PI*v,b=cos(a);
  const fissure=exp(-(((u-.563+.016*b)/.015)**2));
  const h=.5+.5*b;
  const z=d*sin(a)*(1+.28*b)-.114*fissure*sin(a);
  return [x+.122*b*sin(PI*u),base+(top-base)*h+.164*fissure*(1-h)**4,z];
}

export function organ(group,{put,oval}){
  const tissue=patch(126,66,(u,v)=>hepaticPoint(u,2*v));
  put(group,'Hepar',tissue,0x9e4550,'liver',{liver:true,rough:1.15,shine:.39});
  const capsule=put(group,'Capsula fibrosa',tissue,0x62dcca,undefined,{shell:true,order:3});
  capsule.scale.set(1.018,1.021,1.024);
  put(group,'Ligamentum falciforme',patch(54,12,(u,v)=>{
    const b=.047+u*.918;
    const p=hepaticPoint(.563-.016*cos(PI*b)+.013*(v-.5),b);
    p[2]+=.016+.089*sin(PI*v);
    return p;
  }),0xefd4b4,'liver',{alpha:.82,order:1});
  const edge=Array.from({length:21},(_,i)=>{
    const p=hepaticPoint(.565-.016*cos(PI*i/20),i/20);
    p[2]+=.054;
    return p;
  });
  put(group,'Free margin',tube(edge,.026,58),0xd99d8e,'liver');
  oval(group,'Vesica biliaris',[-.392,-.926,-.124],[.215,.366,.206],0x418873,'liver').rotation.z=-.23;
  // A short superior vena caval segment behind the diaphragmatic surface.
  put(group,'Vena cava inferior',tube([[.052,.62,-.81],[.09,1.164,-.718],[.08,1.486,-.66]],.177),0x496a99,'liver');
  return new V(...hepaticPoint(.351,.401));
}
