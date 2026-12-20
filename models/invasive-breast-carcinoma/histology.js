import * as T from 'three';
import {mesh,v,tau,tube,oval,batch} from './forms.js';
import {smooth} from './narrative.js';

export const cx=-.443;
export const breach=-.291;
export const halfGap=.388;
export const basement=1.473;
const {cos,sin,PI}=Math;

// Use one mildly lobulated polar coordinate system for the lumen, cells,
// lamina and invasion. The same gap is cut through ALL layers of the wall.
export function radial(a,r,z=.184) {
  const f=1+.029*cos(3*a+.32)+.022*sin(5*a-.183);
  return [cx+r*cos(a)*f,.96*r*sin(a)*f,z];
}

function arc(inner,outer,start,end,z,depth,bevel,n) {
  const shape=new T.Shape();
  for(let i=0;i<=n;i++){
    const p=radial(start+(end-start)*i/n,outer);
    if(i)shape.lineTo(p[0],p[1]);else shape.moveTo(p[0],p[1]);
  }
  for(let i=n;i>=0;i--){
    const p=radial(start+(end-start)*i/n,inner);
    shape.lineTo(p[0],p[1]);
  }
  shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSize:bevel,
    bevelThickness:bevel*1.35,bevelSegments:3});
  geo.translate(0,0,z-depth);
  return geo;
}

function ductWall(group,m,invasive) {
  const gap=invasive?halfGap:0;
  const begin=breach+gap, stop=breach+tau-gap;
  const patch=new T.Group();
  group.add(patch);
  const layer=(mat,key,inner,outer,z)=>mesh(group,arc(inner,outer,begin,stop,z,.556,0,138),mat,key);
  layer(m.nucleus,'epithelium',.914,1.221,.038);
  layer(m.myoNucleus,'myo',1.222,1.424,.032);
  layer(m.lamina,'membrane',1.424,1.512,.104);
  layer(m.membrane,'membrane',1.444,1.503,.188);
  for(const r of [1.437,1.507]){
    const pts=Array.from({length:97},(_,i)=>radial(begin+(stop-begin)*i/96,r,.189));
    tube(group,m.membrane,'membrane',pts,.009,168,7);
  }
  for(const outer of [false,true]){
    const nuclei=[[],[]],specks=[[],[]];
    const key=outer?'myo':'epithelium';
    const count=outer?invasive?16:18:invasive?26:30;
    const step=(stop-begin)/count;
    for(let i=0;i<count;i++){
      const jitter=k=>k===0||k===count?0:.014*sin(18.47*k);
      const theta=begin+i*step+jitter(i);
      const end=begin+(i+1)*step+jitter(i+1);
      const a=(theta+end)/2, fluctuation=.017*sin(11*i);
      const altered=!outer&&abnormalSector(a,invasive);
      const cells=altered?patch:group;
      const r=outer?1.323:1.084+fluctuation;
      const mat=outer?m.myo:i%3?m.lining:m.cytoplasm;
      const geo=arc(outer?1.248:.923+fluctuation,outer?1.392:1.186,
        theta+.022,end-.022,.164+fluctuation,.396,.017,6);
      mesh(cells,geo,mat,key);
      const p=radial(a,r,.194+fluctuation);
      const scale=outer?[.043,.14+fluctuation,.041]:[.094+.37*fluctuation,.075,.059];
      nuclei[+altered].push([p,scale,a+sin(i*3)*.043]);
      if(!outer)specks[+altered].push([[p[0]-.019,p[1]+.021,p[2]+.055],[.014,.013,.009]]);
    }
    [group,patch].forEach((g,i)=>{
      if(nuclei[i].length)batch(g,outer?m.myoNucleus:m.nucleus,key,nuclei[i]);
      if(specks[i].length)batch(g,m.lining,key,specks[i]);
    });
  }
  // Dark bore recedes behind the section. No obscuring disc in front of the layer.
  oval(group,m.lumen,'epithelium',[cx,0,-.43],[1.196,1.119,.045]);
  return patch;
}

// Atypia occupies a contiguous part of the luminal lining rather than
// presenting as a detached bolus in an otherwise normal duct.
function abnormalSector(a,invasive){
  return invasive?cos(a-breach)>.03:cos(a-2.433)>-.31;
}

function distance(x,y,x0,y0){return Math.hypot(x-x0,y-y0);}

export function cellsFor(invasive) {
  const cells=[];
  const gap=invasive?halfGap:0,count=invasive?26:30;
  for(let i=0;i<count;i++){
    const a=breach+gap+(i+.5)*(tau-2*gap)/count;
    if(!abnormalSector(a,invasive))continue;
    const [x,y]=radial(a,1.058+.014*cos(3*i));
    cells.push({x,y,z:.185,r:.145,seed:17*i,edge:1.064,basal:true});
  }
  const voids=[[-.283,.257,.206],[.337,.174,.146],[.112,-.312,.15]];
  for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
    const seed=11*i+47*j+(invasive?35:0);
    const x=(i+.5*(j&1))*.202+.019*cos(7*seed);
    const y=j*.174+.019*sin(11*seed);
    const r=Math.hypot(x,y);
    const angle=Math.atan2(y/.96,x);
    const nearPatch=abnormalSector(angle,invasive)&&(!invasive||cos(angle-breach)<.9);
    if(r>(nearPatch?.915:.856))continue;
    if(!invasive&&voids.some(([a,b,d])=>distance(x,y,a,b)<d))continue;
    if(invasive&&x<-.22 &&(y>.35||y<-.45||distance(x,y,-.344,-.03)<.193))continue;
    cells.push({x:cx+x,y,z:.174+.026*cos(seed),r:.113+.013*cos(37*seed),seed,edge:r});
  }
  if(invasive){
    // Polygonal cords across the discontinuity and irregular nests amongst
    // the collagen fibres. Secondary islands are intentionally off the duct axis.
    const rows=[
      [.875,[-.459,-.272,-.075]],
      [1.034,[-.574,-.386,-.183,.018]],
      [1.214,[-.615,-.444,-.232,-.053]],
      [1.401,[-.69,-.51,-.302,-.116]],
      [1.584,[-.727,-.523,-.325,-.133]],
      [1.759,[-.842,-.644,-.454,-.24]],
      [1.948,[-.853,-.664,-.286,-.096]],
      [2.127,[-.945,-.751,-.337,-.16]],
      [2.297,[-.866,-.232]],
    ];
    for(const [dx,ys] of rows)for(const y of ys){
      const seed=cells.length*23.57;
      const x=cx+dx+.017*sin(seed);
      const r=.112+.021*sin(3.94*seed);
      cells.push({x,y:y+.023*cos(seed),z:.191+.03*sin(8*seed),r,seed,edge:Math.hypot(dx,y)});
    }
    for(const [dx,y] of [[1.371,-1.045],[1.508,-1.155],[1.331,-1.238],[1.632,-1.033],
      [2.428,-.596],[2.503,-.409],[2.402,-.307]]){
      cells.push({x:cx+dx,y,z:.17,r:.097,seed:cells.length*19,edge:Math.hypot(dx,y)});
    }
  }
  return cells;
}

function lesion(group,m,invasive) {
  const cells=cellsFor(invasive);
  const key=invasive?'invasion':'dcis';
  const body=new T.SphereGeometry(1,15,10);
  const pos=body.attributes.position;
  const swell=x=>Math.sign(x)*Math.abs(x)**.782;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    pos.setXYZ(i,swell(x)+.057*y*cos(z*3),swell(y),swell(z));
  }
  body.computeVertexNormals();
  const pools=[m.atypia,m.pallor,m.chromatin,m.nucleolus].map((mat,j)=>{
    const o=new T.InstancedMesh(j<2?body:new T.SphereGeometry(1,12,9),mat,cells.length);
    o.userData.structure=key;
    o.frustumCulled=false;
    group.add(o);
    return o;
  });
  const obj=new T.Object3D();
  function stamp(index,x,y,z,sx,sy,sz,rot){
    const o=pools[index];
    obj.position.set(x,y,z);obj.rotation.z=rot;
    obj.scale.set(sx,sy,sz);
    obj.updateMatrix();
    o.setMatrixAt(o.count++,obj.matrix);
  }
  let previous=-1;
  return view=>{
    const amount=invasive?view.spread:view.proliferation;
    if(previous===amount)return;
    previous=amount;
    for(const o of pools)o.count=0;
    for(const c of cells){
      const {seed,edge}=c;
      const start=invasive?(edge-1.5)*.62:c.basal?0:(.915-edge)*.8+.073;
      const growth=smooth(amount,start,start+.221);
      if(growth<.022)continue;
      const drive=invasive?-.117:.061;
      const x=c.x+(1-growth)*drive*(c.x-cx);
      const y=c.y+(1-growth)*drive*c.y;
      const r=c.r*growth,z=c.z;
      const a=seed*.52,w=.87+.141*sin(seed*11),n=r*(.569+.134*sin(seed*9));
      stamp(cos(seed)>.63?1:0,x,y,z,r,r*w,r*.832,a);
      stamp(2,x+.008,y+.008,z+r*.779,n,n*w,n*.63,a+.234);
      stamp(3,x+.017,y+.019,z+r*.779+n*.6,.012*growth,.015*growth,.008*growth,a);
    }
    for(const o of pools)o.instanceMatrix.needsUpdate=true;
  };
}

export function sample(group,m,pattern) {
  const invasive=pattern==='invasive';
  const patch=ductWall(group,m,invasive);
  const update=pattern==='healthy'?()=>{}:lesion(group,m,invasive);
  return {group,update(view){
    patch.visible=pattern==='healthy'||(!invasive&&view.proliferation<.17);
    update(view);
  }};
}
