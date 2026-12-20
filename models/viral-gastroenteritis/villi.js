import * as T from 'three';
import {put,grid,combine,instances,orb,fract,tube,tau} from './tissue.js';

const base=-1.135;
const heights=[1.66,1.83,1.97,1.79,1.63];
const spacing=1.145;
const theta=Math.PI;

function villus(parent,paint,index,cutaway) {
  const group=new T.Group();
  const x=(index-2)*spacing;
  const h=heights[index],r=.285+.014*Math.cos(index*1.7);
  group.position.set(x,base,0);
  parent.add(group);
  const lean=(index===2?-.031:.084*Math.cos(1.21*index));
  const axis=y=>lean*(y/h)**1.6+.025*Math.sin(4*y+index)*y/h;
  const width=y=>r*(1+.028*Math.cos(7*y+index)+.095*Math.exp(-7*y));
  const radius=y=>width(y)*Math.sqrt(1-Math.min(1,Math.max(0,(y-h+r)/r))**2);
  const contour=(u,a,z=1)=>{
    const y=h*(1-(1-u)**1.39),w=radius(y);
    return [axis(y)+w*Math.cos(a),y,w*Math.sin(a)*z];
  };
  if(!cutaway){
    const g=grid(43,24,(u,v)=>{
      const [X,Y,Z]=contour(u,tau*v);
      return [X*1.45,Y+.055*u-.128*(1-u)**4,Z*1.5];
    });
    put(group,g,paint(0xd38d79,'EPITHELIUM'),'villi');
    return group;
  }

  // Open three villi along their long axes. The cut exposes lamina propria
  // between a single epithelial layer and the capillary network.
  const back=grid(60,24,(u,v)=>contour(u,-theta*v));
  const core=grid(68,10,(u,v)=>{
    const y=h*(1-(1-u)**1.42);
    return [axis(y)+(2*v-1)*radius(y),y,.022*Math.sin(theta*v)];
  });
  put(group,combine([back,core]),paint(0xd49986,'VILLUS'),'villi');
  const pathPoints=[];
  for(let i=0;i<=134;i++){
    const a=theta*(1-i/134);
    const y=h*Math.sin(a);
    pathPoints.push(new T.Vector3(axis(y)+(i<67?-1:1)*radius(y),y,.042));
  }
  const line=new T.CatmullRomCurve3(pathPoints);
  const n=Math.round(line.getLength()/.083);
  const cellBody=new T.CylinderGeometry(1,.91,2,9,1);
  const cells=instances(group,cellBody,n,paint(0xf6bc96),'enterocyte');
  const goblets=instances(group,orb,n,paint(0xaeebe1,'SHINE'),'enterocyte');
  const nuclei=instances(group,orb,n,paint(0x744477),'enterocyte');
  const border=instances(group,cellBody,3*n,paint(0xffe4af),'enterocyte');
  const loose=instances(group,orb,44,paint(0x8e5070),'villi');
  const edge=[];
  for(let i=0;i<n;i++){
    const q=(i+.5)/n;
    const p=line.getPointAt(q),t=line.getTangentAt(q);
    const a=Math.atan2(t.y,t.x),nx=-t.y,ny=t.x;
    const secretory=(i+4*index)%11===2;
    const halfLength=.082+.005*Math.sin(i*1.8);
    const pos=d=>[p.x+nx*d,p.y+ny*d];
    cells.set(...pos(halfLength*.84),.039,.045,halfLength,.076,a);
    nuclei.set(...pos(.035),.115,.024,.037,.027,a);
    if(secretory)goblets.set(...pos(.108),.108,.043,.069,.039,a);
    edge.push([...pos(.148),.092]);
    for(let k=-1;k<=1;k++){
      const [a1,b1]=pos(.168);
      border.set(a1+t.x*.027*k,b1+t.y*.027*k,.082,.009,.022+.005*Math.sin(i+k),.035,a);
    }
  }
  for(let i=0;i<44;i++){
    const y=.069+fract(i*.636)*h*.88;
    loose.set(axis(y)+radius(y)*Math.sin(21*i)*.86,y,.039,.018,.026,.016,i);
  }
  for(const batch of [cells,nuclei,border,goblets,loose])batch.finish();
  put(group,tube(edge,.019,125),paint(0xffdb9e),'enterocyte');
  // The red and blue limbs are continuous near the apex. Neither enters the lumen.
  const plexus=[];
  for(const side of [-1,1]){
    const start=-.21-.061*side+.032*Math.sin(8*(x+side*.184)+side);
    const points=Array.from({length:33},(_,n)=>{
      const v=n/32;
      const y=start+(h-.095-start)*v;
      const offset=(.184+.019*Math.sin(11*y+index))*Math.sqrt(1-v**12);
      return [axis(Math.max(0,y))+side*offset,y,.081+.018*Math.sin(8*y*side)];
    });
    put(group,tube(points,.032,68),paint(side<0?0xc74c5c:0x4b6996,'SHINE'),'capillary');
    for(let i=0;i<5;i++){
      const y=.16+.306*i;
      plexus.push(tube([[axis(y)+side*.18,y,.066],[axis(y)+side*.22,y+.09,.071],
        [axis(y)+side*.117,y+.20,.081],[axis(y)+side*.174,y+.29,.079]],.012,14));
    }
  }
  put(group,combine(plexus),paint(0xbd5f75),'capillary');
  const lymph=Array.from({length:20},(_,i)=>{const y=i*h*.04;return [axis(y),y,.04];});
  put(group,tube(lymph,.048,38),paint(0xdec692),'villi');
  const tip=put(group,orb,paint(0xe2c694),'villi');
  tip.position.fromArray(lymph.at(-1));tip.scale.set(.048,.078,.048);
  return group;
}

function foundation(parent,paint) {
  const path=Array.from({length:140},(_,k)=>{
    const x=k/139*5.72-2.86;
    return [x,base+.026*Math.cos(tau*x/spacing),0];
  });
  for(const [top,bottom,hex] of [[0,.37,0xcf8b81],[.37,.49,0xa14f72],[.49,.695,0xdfa28e]]){
    const wall=grid(160,14,(u,v)=>{
      const x=u*5.72-2.86;
      return [x,base-top-(bottom-top)*v+.032*Math.cos(tau*x/spacing),-.046];
    });
    put(parent,wall,paint(hex,'FIBRE'),'villi');
  }
  for(const s of [-1,1]) {
    const cap=path.map(([x,y])=>[x,y-.21-.061*s+.032*Math.sin(8*x+s),.056]);
    put(parent,tube(cap,.046,170),paint(s<0?0xb43f55:0x536993,'SHINE'),'capillary');
  }
  // Indented crypt epithelium between neighbouring villi.
  const crypts=[];
  for(const x of [-1.5,-.5,.5,1.5]){
    const pts=Array.from({length:32},(_,k)=>{
      const a=theta*k/31;
      return [x*spacing+.108*Math.cos(a),base+.055-.28*Math.sin(a),.12];
    });
    crypts.push(tube(pts,.045,34));
  }
  put(parent,combine(crypts),paint(0xf2b38d),'enterocyte');
}

export function villi(parent,paint) {
  foundation(parent,paint);
  const row=heights.map((_,i)=>villus(parent,paint,i,i>0&&i<4));
  for(let i=0;i<6;i++){
    const unit=villus(parent,paint,i%5,false);
    unit.position.set((i-2.5)*1.03,base,-.69);
    unit.scale.set(.86,.76+.08*Math.sin(i*3.2),.9);
  }
  return state=>{
    for(const [i,unit] of row.entries()){
      const reduction=[.02,.16,.237,.084,.015][i]*state.impaired;
      unit.scale.set(1+.26*reduction,1-reduction,1);
      unit.position.y=base-.19*reduction;
    }
    return {
      apex:row[2].position.y+(heights[2]+.182)*row[2].scale.y,
      left:row[1].position.y+(heights[1]+.176)*row[1].scale.y,
      right:row[3].position.y+(heights[3]+.176)*row[3].scale.y,
    };
  };
}
