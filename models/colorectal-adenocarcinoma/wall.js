import * as T from 'three';
import {sin,cos,PI,TAU,exp,patch,tube} from './surface.js';

export const membrane=x=>-.041+.036*sin(x*2.44)+.023*cos(6.1*x);
export const muscle=x=>-1.131+.064*sin(1.67*x)+.022*cos(5.6*x);
export const thickness=.144;
export const edge=2.964;
export function top(x,z,variant){
  const flat=1.004+.03*sin(x*3.7+.57*z)+.032*cos(x*6.4-1.37*z);
  const r=(x/1.051)**2+((z+.192)/1.501)**2;
  return flat+(variant?exp(-r*r)*(.767+.061*cos(11*x+2.83*z)+.041*sin(17*x-7*z)):0);
}
const span=u=>edge*(2*u-1);
const samples=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1)));

export function wall(group,kit,variant){
  const {put,scatter}=kit;
  function layer(name,lo,hi,col,depth,target,grain){
    const at=(x,v,z)=>[x,lo(x)+(hi(x,z)-lo(x))*v,z];
    put(group,name,patch(132,32,(u,v)=>{
      const x=span(u);
      return at(x,v,depth+.009*sin(29*v+3*cos(6*x))+.004*sin(124*v+11*x));
    }),col,target,{rough:grain,shine:.13});
    for(const x of [-edge,edge]){
      put(group,name+' • edge',patch(25,23,(u,v)=>at(x,v,depth-(1.12+depth)*u)),col,target,{rough:grain});
    }
    put(group,name+' • back',patch(94,12,(u,v)=>at(span(u),v,-1.12)),col,target,{rough:grain});
  }
  const surface=(x,z)=>top(x,z,variant);
  const sub=x=>membrane(x)-thickness;
  const centre=x=>muscle(x)-.423+.018*cos(x*4.71);
  const base=x=>muscle(x)-.794+.03*cos(x*2.1);
  layer('Lamina propria',membrane,surface,0xb17a83,-.172,'mucosa',1.63);
  layer('Tela submucosa',muscle,sub,0x577c94,-.043,'submucosa',1.37);
  layer('Muscularis propria • circular',centre,muscle,0x824575,-.028,'propria',1.22);
  layer('Muscularis propria • longitudinal',base,centre,0x633e74,-.025,'propria',1.33);
  layer('Serosa',x=>base(x)-.071,base,0x7792af,0,'propria',.66);
  put(group,'Serosal surface',patch(90,12,(u,v)=>[span(u),base(span(u))-.071,-1.12*v]),
    0x7390ac,'propria',{alpha:.86,order:1});
  put(group,'Luminal epithelium',patch(158,35,(u,v)=>{
    const x=span(u),z=-1.12*v;
    return [x,surface(x,z)+.016*sin(19*x+12*v)*sin(v*PI),z];
  }),0xe9aa92,'mucosa',{rough:1.17,mottled:true,shine:.39});
  // Cut surface above the glands, with en face openings in the next rows.
  const openings=[];
  for(let row=0;row<3;row++)for(let j=0;j<17;j++){
    const x=(j-8)*.345+.047*cos(9*j+row);
    const z=-.264-row*.327+.033*sin(j);
    const a=variant&&Math.abs(x)<1.04?.77+.32*cos(2*j+row):1;
    openings.push([x,z,a]);
  }
  // Conform both lips to the actual mucosal relief. A planar ring lifts
  // away from the tissue on the steep sides of the polyp.
  for(const [cx,cz,a] of openings){
    const lip=(u,r,h)=>{
      const x=cx+a*r*cos(TAU*u),z=cz+r*sin(TAU*u),v=-z/1.12;
      return [x,surface(x,z)+.016*sin(19*x+12*v)*sin(v*PI)+h,z];
    };
    put(group,'Crypt opening',patch(16,3,(u,v)=>lip(u,.067*v,.004+.008*v)),0x75384e,'crypt');
    put(group,'Apical epithelial ring',patch(16,4,(u,v)=>lip(u,.061+.032*v,.01+.016*sin(v*PI)-.012*v)),
      0xf2b39a,'crypt');
  }

  // Two cut margins of the thin muscularis mucosae. Trim only where the
  // invasive glands cross the plane. Other layers remain registered.
  const strips=[];
  const spans=[[-edge,-.11],[-.11,.216],[.216,edge]];
  for(let i=0;i<3;i++){
    const [a,b]=spans[i];
    const mesh=put(group,'Lamina muscularis mucosae',patch(5,196,(v,u)=>{
      const x=a+(b-a)*u;
      return [x,membrane(x)-v*thickness,.051+.021*sin(PI*v)+.004*cos(x*29)];
    }),0x4bc8b4,'muscularis',{rough:1.14,light:.19});
    strips.push({mesh,i,faces:5});
    for(let j=0;j<3;j++){
      const fibre=put(group,'Mucosal muscle fascicle',patch(6,196,(v,u)=>{
        const x=a+(b-a)*u;
        const y=membrane(x)-.024-j*.048+.007*sin(x*12+j);
        return [x,y+.021*cos(v*TAU),.068+.022*sin(v*TAU)];
      }),j===1?0x429b9f:0x9df9cf,'muscularis',{rough:.73,light:.13});
      strips.push({mesh:fibre,i,faces:6});
    }
    const side=put(group,'Mucosal muscle • depth',patch(5,196,(v,u)=>{
      const x=a+(b-a)*u;
      return [x,membrane(x)-thickness*v,-.173+.224*v];
    }),0x53b9a7,'muscularis');
    strips.push({mesh:side,i,faces:5});
  }
  const packed=[],fascicles=[],stromal=[],transverse=[];
  for(let j=0;j<245;j++){
    const x=2.91*sin(2.39*j*j+1.49*j);
    const y=muscle(x)+.073+(.817+.03*sin(j))*(j*.618%1);
    stromal.push([[x,y,-.026],[.041,.012,.012],[0,0,.37*sin(3.17*j)]]);
  }
  scatter(group,'Fibroblast nuclei',new T.SphereGeometry(1,8,6),stromal,0x374465,'submucosa');
  for(let j=0;j<21;j++){
    const points=samples(35,u=>{
      const x=span(u),f=(j+.5)/21,q=sin(PI*f);
      return [x,muscle(x)*(1-f)+sub(x)*f+q*(.072*sin(x*3.6+j)+.041*cos(x*11+j)),-.021];
    });
    put(group,'Collagen bundle',tube(points,j%3?.0055:.009,93,4),0x9cc9d0,'submucosa',{alpha:.34,order:1});
  }
  for(let j=0;j<10;j++){
    const points=samples(58,u=>{
      const x=span(u);
      return [x,muscle(x)-.027-j*.041+.013*sin(x*7+j*.26),0];
    });
    put(group,'Deep circular muscle bundle',tube(points,.023,94,7),j%2?0x9b588d:0xb16a91,'propria');
    for(let i=0;i<10;i++){
      const x=(i-4.6)*.596+.128*sin(7*i+3*j);
      packed.push([[x,muscle(x)-.028-j*.041,.022],[.061,.011,.009],[0,0,.093*sin(j+x)]]);
    }
  }
  for(let i=0;i<56;i++)for(let j=0;j<4;j++){
    const x=-2.908+i*.105+.027*sin(3*j+i),y=centre(x)-.046-.083*j+.014*sin(i*7.3+2*j);
    const angle=.66*sin(i*j);
    fascicles.push([[x,y,.014],[.052+.009*sin(3*i+j),.04+.008*cos(i),.025],[0,0,angle]]);
    if(cos(i*7+j*15)>.22)transverse.push([[x,y,.038],[.018,.014,.006],[0,0,angle]]);
  }
  scatter(group,'Longitudinal muscle in cross section',new T.SphereGeometry(1,12,9),fascicles,0xa45487,'propria',{shine:.12});
  scatter(group,'Longitudinal muscle nuclei',new T.SphereGeometry(1,8,6),transverse,0x522858,'propria');
  scatter(group,'Smooth muscle nuclei',new T.SphereGeometry(1,8,5),packed,0x532f5b,'propria');
  for(const sign of [-1,1]){
    for(const j of [0,1]){
      const x=sign*(1.92+j*.377+.059*sign),y=muscle(x)+.39+.173*j+.091*sign;
      const c=j?0x71475b:0x455889;
      const collar=put(group,'Submucosal vessel wall',new T.TorusGeometry(.126-j*.031,.026,8,42),j?0xce7078:0x769fcd,'submucosa');
      collar.position.set(x,y,.023);
      collar.scale.y=.682+.115*j;
      collar.rotation.z=sign*.32;
      kit.oval(group,'Vascular lumen',[x,y,.003],[.112-j*.024,.076-j*.014,.019],c,'submucosa').rotation.z=sign*.32;
      for(let k=0;k<3;k++){
        const q=cos(k*2.1+sign);
        kit.oval(group,'Intravascular erythrocyte',[x+.045*q,y+.024*sin(k*2.1+sign),.031],
          [.024,.012,.008],0xcc6e7b,'submucosa').rotation.z=q;
      }
    }
  }
  put(group,'Optical section cover',patch(99,12,(u,v)=>{
    const x=span(u);
    return [x,base(x)-.07+(surface(x,0)-base(x)+.07)*v,.276+.215*sin(u*PI)*sin(v*PI)];
  }),0x56d6cb,undefined,{shell:true,order:7});

  return (first,second)=>{
    for(const {mesh,i,faces} of strips){
      const [a,b]=spans[i];
      const from=i===0?0:(i===1?.119*first:.105*second)/(b-a);
      const to=1-(i===2?0:(i===1?.094*second:.125*first)/(b-a));
      const x=Math.round(196*from),y=Math.round(196*to);
      mesh.geometry.setDrawRange(6*faces*x,6*faces*(y-x));
    }
  };
}
