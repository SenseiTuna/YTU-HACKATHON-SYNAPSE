import * as T from 'three';
import {axis,root,surface,width} from './tooth.js';
import {patch,path,mix,section,border,series,thread} from './geometry.js';
import {smooth} from './narrative.js';

const bottom=-3.09;
export function periodontalState(view,affected) {
  const edema=affected?view.edema:0, loss=affected?view.detachment:0, defect=affected?view.resorption:0;
  return {
    edema,loss,defect,margin:.245+.307*edema-.43*defect,
    base:-.023-.28*loss-1.01*defect,crest:-.518-1.139*defect,
    gap:.103+.043*edema+.104*loss+.112*defect,
  };
}

function socket(side,y){
  const radius=y< -2.53 ? .064+(width(-2.53)+.107)*Math.sqrt(Math.max(0,1-((y+2.53)/.36)**2)) : width(y)+.171;
  return axis(y)+side*radius;
}
const outer=(side,y)=>side*(2.037+.029*Math.sin(3*y+side)-.105*smooth(-y,2.67,3.18));

function bonePoint(side,s,u,v){
  const crest=s.crest+.057*Math.sin(5*u)-.296*u*u+.801*s.defect*smooth(u,.025,.976);
  const y=mix(crest,bottom,v);
  return [mix(socket(side,y),outer(side,y),u),y,0];
}

function profiles(side,s){
  const {margin,base,gap,edema,defect,crest}=s;
  const wall=series(30,t=>{
    const y=mix(base,margin-.039,t);
    return [surface(side,y)+side*gap*(.86*Math.sqrt(t)+.14*Math.sin(t*Math.PI)+.14*t),y,0];
  });
  const lip=wall.at(-1)[0];
  const end=bonePoint(side,s,1,0);
  const cut=path([wall.at(-1),[lip+side*.044,margin],[lip+side*(.122+.066*edema),margin-.018],
    [lip+side*(.217+.11*edema),margin-.138],
    [side*(1.553+.337*edema),mix(margin,end[1],.52)],
    [side*(1.965+.116*edema),mix(margin,end[1],.82)],end],50);
  const ridge=series(48,t=>bonePoint(side,s,t,0));
  const contact=series(22,t=>{
    const y=mix(crest,base,t);
    return [root(side,y),y,0];
  });
  return {wall,cut,ridge,contact};
}

// The section edges are connected by posterior surfaces. Severity is local,
// fading around the tooth towards the intact opposite wall.
function volume(parent,m){
  function sweep(key,mat,name,n) {
    const shape=patch(parent,mat,key,n,40);
    return (l,r)=>shape((u,v,i)=>{
      const a=Math.PI*v,x=Math.cos(a),s=Math.sin(a);
      const [lx,ly]=l[name][i], [rx,ry]=r[name][i];
      const w=smooth(x,-.07,1);
      const y=mix(ly,ry,w);
      const radius=mix(axis(ly)-lx,rx-axis(ry),w);
      return [axis(y)+x*radius,y,-.87*radius*s];
    });
  }
  const shapes=[sweep('gingiva',m.tissue,'cut',50),sweep('sulcus',m.cuff,'wall',30),
    sweep('bone',m.crest,'ridge',48)];
  const shell=patch(parent,m.cortex,'bone',28,38);
  return (l,r)=>{
    for(const update of shapes) update(l,r);
    shell((u,v)=>{
      const c=Math.cos(Math.PI*v),w=smooth(c,-.07,1);
      const y=mix(mix(l.ridge.at(-1)[1],r.ridge.at(-1)[1],w),bottom,u);
      const radius=mix(axis(y)-outer(-1,y),outer(1,y)-axis(y),w);
      return [axis(y)+c*radius,y,-.87*radius*Math.sin(Math.PI*v)];
    });
  };
}

function bundles(parent,m,side){
  const groups=[];
  for(let i=0;i<30;i++){
    const y=-.588-.073*i, dy=.121*smooth(-y,.62,1.13)-.033-.17*smooth(-y,2.36,2.73);
    const yEnd=y+dy;
    const a=root(side,y), b=socket(side,yEnd);
    const fibres=new T.Group();
    fibres.name='bundle';
    parent.add(fibres);
    for(const k of [-1,1]){
      const coords=series(5,t=>[mix(a,b,t),mix(y,yEnd,t)+.011*k-.012*Math.sin(5*t+i),.01]);
      thread(fibres,k===1?m.bundle:m.fibre,'ligament',coords,k===1?.007:.009,7);
    }
    groups.push({yEnd,fibres});
  }
  return crest=>{
    for(const {yEnd,fibres} of groups) fibres.visible=yEnd<=crest-.024;
  };
}

function sideSupport(parent,m,side) {
  const bony=patch(parent,m.socket,'bone',48,62);
  const pdl=patch(parent,m.ligament,'ligament',4,62);
  const ridge=border(parent,m.crest,'bone',48,.022);
  const neck=border(parent,m.rim,'gingiva',50,.019);
  const lining=border(parent,m.vessel,'gingiva',30,.018);
  const seal=border(parent,m.seal,'attachment',12,.026,.018);
  const fibres=bundles(parent,m,side);
  const fan=series(10,()=>border(parent,m.seal,'attachment',14,.005));
  const vessels=series(3,(_,i)=>({
    trunk:border(parent,m.vessel,'gingiva',22,t=>(.010+.0015*i)*(1-.82*t)),
    forks:series(2,()=>border(parent,m.vessel,'gingiva',12,t=>.006*(1-.84*t))),
  }));
  let gingiva;
  return (s,p)=>{
    const {base,crest,edema}=s;
    bony((u,v)=>bonePoint(side,s,u,v));
    pdl((u,v)=>{
      const y=mix(crest,-2.89,v);
      const x=mix(root(side,y),socket(side,y),u);
      return [x,y,-.003];
    });
    fibres(crest);
    const outline=p.wall.concat(p.cut.slice(1),p.ridge.slice(0,-1).reverse(),p.contact.slice(0,-1));
    if(gingiva){
      parent.remove(gingiva);
      gingiva.geometry.dispose();
    }
    gingiva=section(parent,m.tissue,'gingiva',outline);
    ridge(p.ridge);
    neck(p.cut);
    lining(p.wall);
    seal(series(12,t=>{
      const y=base-.112*t;
      return [root(side,y)+side*(.017+.015*Math.sin(t*Math.PI)),y];
    }));
    fan.forEach((draw,i)=>draw(series(14,t=>{
      const a=(i+1)/12, y=mix(crest,base-.108,a);
      const x=root(side,y);
      const endY=mix(crest+.01,base+.178,a);
      return [x+side*t*(.39-.11*a),mix(y,endY,t)-.049*Math.sin(Math.PI*t)*a];
    })));
    function inside(x,y){
      const a=p.cut.findIndex(v=>v[1]<y);
      if(a<1) return [x,y];
      const [x0,y0]=p.cut[a-1],[x1,y1]=p.cut[a];
      const limit=side*mix(x0,x1,(y-y0)/(y1-y0))-.046;
      return [side*Math.min(side*x,limit),y];
    }
    vessels.forEach(({trunk,forks},i)=>{
      const [x0,y0]=p.ridge[12+8*i], [x1,y1]=p.cut[9+8*i];
      function capillary(t){
        const y=mix(y0+.02,y1-.059,t);
        const offset=.033*Math.sin(t*(11+i)+i+side)+.012*Math.sin(t*28+4*i);
        const min=side*(y<base?root(side,y):surface(side,y))+(y<base?.036:s.gap+.028);
        const x=Math.max(min,side*mix(x0,x1,t)+offset+.037*edema*Math.sin(7*t+i));
        return inside(side*x,y);
      }
      trunk(series(22,capillary));
      forks.forEach((draw,j)=>{
        const a=.14+.19*j, dir=((j+i)%2||i===0)?1:-1;
        const [x,y]=capillary(a);
        draw(series(12,t=>inside(x+side*dir*(.098*t+.015*Math.sin(13*t)),y+t*(y1-y)*.39)));
      });
    });
  };
}

export function support(parent,m,affected) {
  const group=new T.Group();
  parent.add(group);
  group.name='periodontium';
  const left=sideSupport(group,m,-1),right=sideSupport(group,m,1);
  const rear=volume(group,m);
  const healthy=periodontalState({},false);
  const l=profiles(-1,healthy);
  left(healthy,l);
  let previous;
  return view=>{
    const s=periodontalState(view,affected);
    if(previous && previous.edema===s.edema && previous.loss===s.loss && previous.defect===s.defect)
      return previous;
    const r=profiles(1,s);
    right(s,r);
    rear(l,r);
    previous=s;
    return s;
  };
}

export function landmarks(s){
  const {base,crest,margin}=s;
  const mid=mix(base,margin,.57);
  const gap=[surface(1,mid)+.42*s.gap,mid,.01];
  return {
    cej:[.681,0,.03], sulcus:gap, gingiva:[surface(1,margin)+s.gap+.166,margin-.075,.012],
    attachment:[root(1,base)+.029,base,.02], cementum:[root(1,-.164)-.022,-.164,.01],
    pocket:gap,ligament:[root(1,crest-.21)+.087,crest-.21,.018],bone:bonePoint(1,s,.103,0),
  };
}
