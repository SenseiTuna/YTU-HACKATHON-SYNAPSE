import * as T from 'three';
import {globeX,globeRadius,retinaRadius,limbus,corneaFront,corneaBack,
  lensFront,lensBack,aperture,equator,waist,nucleusX,nuclearDepth,nuclearRadius} from './optics.js';
import {put,combine,grid,strip,sweep,tube} from './surface.js';

const pi=Math.PI;
const polar=(r,a)=>[globeX+r*Math.cos(a),r*Math.sin(a)];
const limit=pi-Math.asin(limbus/globeRadius);
const opticDisc=-.278;

function coats(root,paint) {
  const boundary=(offset,end)=>u=>polar(globeRadius-offset,u*end);
  const layers=[
    [0,.54,limit,0xffecdb],
    [.54,.79,2.393,0x954455],
    [.79,.98,2.075,0xffaa70],
  ];
  for(const [outer,inner,end,color] of layers){
    const a=boundary(outer,end),b=boundary(inner,end);
    const edges=[strip(a,b,1)];
    // The nasal interruption leaves an exit for the nerve at the disc.
    for(const [x,y] of [[0,.196],[.36,end]]) {
      const segment=curve=>u=>curve((x+u*(y-x))/end);
      edges.push(strip(segment(a),segment(b),-1));
    }
    put(root,combine(edges),paint(color),inner===.98?'retina':undefined);
  }
  put(root,sweep(boundary(0,limit)),paint(0xede3d5));
  put(root,sweep(boundary(.98,2.15)),paint(0x9f4846,'CUP'),'retina');
  put(root,sweep(boundary(.3,limit),true),paint(0x6abccf,'VITREOUS',.50),null,14);
}

function nerve(root,paint) {
  const [x,y]=polar(retinaRadius,opticDisc);
  const path=[[x-.06,y,-.54],[x+.93,y-.32,-.51],[x+2.5,y-.75,-.67],
    [x+4.22,y-1.48,-.89],[x+5.54,y-2.37,-1.35]];
  put(root,tube(path,1.16),paint(0xd9b18c));
  const fascicles=[];
  for(let j=-4;j<=4;j++) {
    const v=j*.215;
    fascicles.push(tube(path.map(([a,b,z],i)=>[a+.18*v,b+v+.044*Math.sin(i+j),
      z+Math.sqrt(1.16**2-v*v)-.082]),.11,18));
  }
  put(root,combine(fascicles),paint(0xffddb0));
  const head=new T.SphereGeometry(1,32,22);
  head.scale(.47,1.01,.84);
  head.translate(x,y,-.14);
  put(root,head,paint(0xffce86),'retina');

  // Vascular arcades lie on the concave retinal surface. They skirt the optical axis.
  const branches=[[],[]];
  for(let sign of [-1,1]) for(let j=0;j<2;j++){
    const onRetina=(theta,depth)=>{
      const R=retinaRadius-.056;
      return [globeX+R*Math.cos(theta)*Math.cos(depth),R*Math.sin(theta),-R*Math.cos(theta)*Math.sin(depth)];
    };
    const arch=sign===1?.90:.49;
    const arc=(u,extra=0)=>onRetina(opticDisc+sign*(arch*Math.sin(2.42*u)+.067*u+.018*j+
      .018*Math.sin(32*u)+extra),.076+1.88*u+.023*j-.032*Math.cos(u*9));
    const main=Array.from({length:41},(_,k)=>arc(k/40));
    branches[j].push(tube(main,j?.055:.069,76));
    for(let k=0;k<7;k++){
      const s=.076+.124*k;
      const path=Array.from({length:13},(_,m)=>arc(s+.16*m/12,(k%2?1:-1)*m*.021+.009*Math.sin(m)));
      branches[j].push(tube(path,.032,24));
      if(!j){
        const branch=Array.from({length:9},(_,m)=>arc(s+.08+.017*m,(k%2?1:-1)*(.124+.005*m)+.014*Math.sin(m)));
        branches[j].push(tube(branch,.018,15));
      }
    }
  }
  for (let i=0;i<2;i++) put(root,combine(branches[i]),paint(i?0x864056:0xd85d4c),'retina');
}

function anteriorChamber(root,paint) {
  const front=u=>[corneaFront(limbus*u),limbus*u];
  const back=u=>[corneaBack(5.32*u),5.32*u];
  const cornealRim=combine([-1,1].map(s=>strip(front,back,s)));
  put(root,cornealRim,paint(0x6dc6d8,null,.65),'cornea',6);
  put(root,sweep(front),paint(0x57c4e0,'CLEAR',.44),'cornea',4);
  put(root,sweep(front,true),paint(0x9ceaf6,'CLEAR',.32),null,15);
  const edge=[];
  for(const sign of [-1,1])for(const curve of [back,front]){
    edge.push(tube(Array.from({length:41},(_,k)=>{
      const [x,r]=curve(k/40);
      return [x,sign*r,.052];
    }),curve===front?.065:.035,48));
  }
  put(root,combine(edge),paint(0xa1ecf0),'cornea');

  const iris=u=>[-8.766+.051*Math.sin(4*pi*u)-.085*Math.sin(pi*u),aperture+u*(5.45-aperture)];
  const rear=u=>[iris(u)[0]+.195+.13*u,iris(u)[1]];
  put(root,sweep(iris),paint(0x31897d,'IRIS'),'iris');
  put(root,sweep(rear),paint(0x3c3946),'iris');
  const margins=[],folds=[],fibres=[],ciliary=[];
  for(const sign of [-1,1]){
    margins.push(strip(iris,rear,sign));
    const pupil=new T.SphereGeometry(.202,18,12);
    pupil.translate(-8.672,sign*aperture,0);
    margins.push(pupil);
    const profile=[[-8.99,5.31],[-8.53,6.19],[-7.38,7.09],[-5.54,8.75],[-4.24,9.76]];
    const muscle=[[-8.74,5.28],[-8.22,5.18],[-7.48,5.66],[-5.87,8.09],[-4.24,9.76]];
    const track=points=>{
      const c=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,0)));
      return u=>c.getPoint(u).toArray();
    };
    const outer=track(profile),inner=track(muscle);
    ciliary.push(strip(outer,inner,sign));
    if(sign===1)ciliary.push(sweep(inner));
    for(let k=0;k<11;k++){
      const u=k/10, x=-8.37+1.95*u,y=5.19+1.91*u*u;
      const target=waist-.72+u*1.41;
      fibres.push(tube([[x,sign*y,0],[target,sign*(equator-.43*Math.abs(2*u-1)),0]],.021,5));
    }
  }
  for(let k=0;k<=64;k++){
    const a=k*pi/64;
    const points=[[-8.33,5.29],[-7.97,4.985+.07*Math.sin(k)],[-7.57,5.21],[-6.63,6.68],[-6.04,7.99]];
    folds.push(tube(points.map(([x,r])=>[x,r*Math.cos(a),-r*Math.sin(a)]),.115,14));
  }
  put(root,combine(margins),paint(0x54b296),'iris');
  put(root,combine(ciliary),paint(0x873c52));
  put(root,combine(folds),paint(0x984e52));
  put(root,combine(fibres),paint(0xffedcd),'capsule');
}

function crystallineLens(root,paint) {
  const profile=u=>{
    const a=pi*u,r=equator*Math.sin(a);
    return [u<.5?lensFront(r):lensBack(r),r];
  };
  const lens=grid(112,28,(u,v)=>{
    const y=equator*Math.cos(pi*u),r=Math.abs(y);
    return [(1-v)*lensFront(r)+v*lensBack(r),y,.065+.10*Math.sin(pi*v)*Math.sin(pi*u)];
  });
  put(root,lens,paint(0x7acee0,'LENS',.76),'lens',5);
  put(root,sweep(profile),paint(0x68c5df,'CLEAR',.65),'lens',3);
  put(root,sweep(profile,true),paint(0xbff9fe,'CLEAR',.245),'capsule',11);
  const rim=[];
  for(let sign of [-1,1]){
    const path=Array.from({length:69},(_,i)=>{
      const [x,r]=profile(i/68);
      return [x,sign*r,.107];
    });
    rim.push(tube(path,.078,86));
  }
  put(root,combine(rim),paint(0xc5ffff),'capsule');
  const nucleus=grid(58,64,(u,v)=>{
    const x=2*u-1,y=2*v-1,z=Math.sqrt(Math.max(0,1-x*x-y*y));
    return [nucleusX+nuclearDepth*x,nuclearRadius*y,.174+.89*z];
  });
  put(root,nucleus,paint(0xffdfa6,'NUCLEUS',.95),'nucleus',9);
}

export function eye(root,palette) {
  coats(root,palette.paint);
  nerve(root,palette.paint);
  anteriorChamber(root,palette.paint);
  crystallineLens(root,palette.paint);
}
