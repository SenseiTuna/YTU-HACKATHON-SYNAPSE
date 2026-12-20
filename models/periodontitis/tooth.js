import * as T from 'three';
import {curve,thread,patch,section,series,mix,path,add} from './geometry.js';

const depth=y=>T.MathUtils.clamp(-y/2.73,0,1);
export const axis=y=>.093*depth(y)**3;
export function width(y) {
  const d=depth(y);
  return Math.sqrt(1-d*d)*(.685-.217*d-.157*d*d);
}
export const root=(side,y)=>axis(y)+side*width(y);

// Buccolingual section of a single-rooted mandibular premolar.
// Each cusp has its own shoulder, horn and slope into the central fissure.
const right=curve([[.685,0],[.845,.265],[.969,.72],[.934,1.118],[.788,1.469],
  [.585,1.681],[.401,1.575],[.176,1.409],[.045,1.366],[0,1.298]]);
const left=curve([[.685,0],[.827,.262],[.957,.711],[.889,1.127],[.756,1.368],
  [.542,1.509],[.367,1.464],[.182,1.371],[.041,1.348],[0,1.298]]);

export function surface(side,y) {
  if(y<0) return root(side,y);
  const f=side===1?right:left;
  let a=0,b=.25;
  for(let i=0;i<14;i++){
    const m=(a+b)*.5;
    if(f.getPoint(m).y<y) a=m;
    else b=m;
  }
  return side*f.getPoint(a).x;
}

export function tooth(parent,m) {
  const part=new T.Group();
  part.name='premolar';
  parent.add(part);
  const crown=(side,u,v)=>{
    const a=u*Math.PI, c=Math.cos(a), s=Math.sin(a), w=(c+1)*.5;
    const l=left.getPoint(v),r=right.getPoint(v);
    const radius=mix(l.x,r.x,w)*(1-.056*s*s*Math.sin(Math.PI*v));
    const y=mix(l.y,r.y,w)-s*s*.19*Math.sin(Math.PI*v)**2;
    return [radius*c,y,side*.87*radius*s];
  };
  patch(part,m.enamel,'cej',44,90,(u,v)=>crown(-1,u,v));
  patch(part,m.glass,'',44,90,(u,v)=>crown(1,u,v));
  const outline=series(90,t=>crown(-1,1,t)).concat(series(90,t=>crown(-1,0,1-t)).slice(1));
  const inner=path([[-.639,0],[-.704,.251],[-.742,.667],[-.7,.996],[-.555,1.235],
    [-.385,1.153],[-.157,1.059],[.034,1.038],[.256,1.138],[.526,1.329],
    [.672,1.099],[.73,.75],[.701,.365],[.639,0]],115);
  section(part,m.enamel,'cej',outline.concat([...inner].reverse()));
  const perimeter=(side,t,coat)=>{
    const y=-(2.73-coat*.071)*Math.sin(Math.PI*.5*t);
    const w=width(y/(1-coat*.071/2.73))*(1-coat*.046/.685);
    return [axis(y)+side*w,y];
  };
  const edge=coat=>series(85,t=>perimeter(1,t,coat)).concat(series(85,t=>perimeter(-1,1-t,coat)).slice(1));
  section(part,m.dentine,'cej',inner.concat(edge(1).slice(1,-1)));
  section(part,m.cementum,'cementum',edge(0).concat(edge(1).reverse()));
  patch(part,m.cementum,'cementum',46,70,(u,v)=>{
    const y=-2.73*Math.sin(Math.PI*.5*v);
    return [axis(y)+width(y)*Math.cos(u*Math.PI),y,-.87*width(y)*Math.sin(u*Math.PI)];
  });

  for(const side of [-1,1]){
    // The cervical line is anchored in tooth coordinates throughout.
    thread(part,m.junction,'cej',[[side*.60,.005,.009],[side*.65,0,.016],[side*.694,0,.009]],.022,9);
  }
  const chamber=path([[-.039,-2.31],[-.091,-1.85],[-.138,-1.04],[-.205,-.26],
    [-.255,.17],[-.359,.514],[-.447,.843],[-.402,.876],[-.247,.731],[-.045,.683],
    [.172,.724],[.35,.854],[.433,.979],[.465,.916],[.367,.505],[.275,.101],
    [.223,-.467],[.157,-1.416],[.128,-2.044],[.124,-2.487],[.126,-2.746],
    [.065,-2.746],[.042,-2.569],[-.039,-2.31]],164);
  section(part,m.pulp,'cej',chamber.slice(0,-1),.004);
  for(const [mat,offset,r] of [[m.artery,-.034,.019],[m.vein,.031,.022],[m.nerve,0,.009]]) {
    const y0=-3.09;
    const trunk=series(36,t=>{
      const y=mix(y0,.45,t);
      return [axis(y)+offset*(.66+1.8*t*t)+.012*Math.sin(9*y+offset*28),y,.017];
    });
    thread(part,mat,'cej',trunk,r,80);
    for(const s of [-1,1]){
      const [x,y]=trunk.at(-1);
      thread(part,mat,'cej',[[x,y,.017],[s*.167+offset,.56,.017],[s*.29+offset,.645,.017],
        [s*.375+offset*.6,s>0?.833:.781,.017]],r*.66);
    }
  }
  // Irregular cervical biofilm on the case. Remains clear of the CEJ.
  const deposits=new T.Group();
  part.add(deposits);
  const grain=new T.IcosahedronGeometry(1,1);
  for(let i=0;i<44;i++) {
    const y=.06+.39*i/44;
    const p=add(deposits,m.plaque,'gingiva',grain);
    p.position.set(surface(1,y)+.014+.01*Math.cos(i*1.7),y,.005-.04*(i%3));
    p.rotation.set(i*1.2,i*.51,i*.33);
    p.userData.size=.018+.012*(.5+.5*Math.sin(i*.91));
  }
  return plaque=>{
    deposits.visible=plaque>0;
    for(const q of deposits.children) q.scale.setScalar(q.userData.size*plaque);
  };
}
