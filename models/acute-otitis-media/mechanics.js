import * as T from 'three';
import {patch,series,thread,mix,ribbon,loft,bead} from './mesh.js';
import {bounds,inferior,superior} from './section.js';
import {ease} from './narrative.js';

export const stimulus=time=>Math.sin((time*1.42+.09)*2*Math.PI);
const response=(effusion,pressure)=>(1-.64*effusion)*(1-.72*pressure);
export function mechanics(view,affected){
  const obstruction=affected?view.obstruction:0, inflammation=affected?view.inflammation:0;
  const effusion=affected?view.effusion:0,pressure=affected?view.pressure:0;
  return {
    obstruction,inflammation,effusion,pressure,ventilation:view.swallow*(1-obstruction),
    vibration:.108*stimulus(view.time)*response(effusion,pressure),
    level:mix(-1.168,.247,effusion), time:view.time,
  };
}

// Parameter u follows the annulus from superior to inferior. The edge stays
// attached and the centre is displaced laterally as pressure rises.
export function membrane(u,s,across=0){
  const bell=Math.pow(Math.max(0,Math.sin(u*Math.PI)),.86);
  const cone=1-.49*Math.abs(2*u-1.09);
  const offset=.304*cone-.769*s.pressure-.084*s.effusion+s.vibration;
  return [mix(superior[0],inferior[0],u)+bell*offset*(1-across*across),
    mix(superior[1],inferior[1],u),-.78*bell*across];
}

export function eardrum(parent,m){
  const sheet=patch(parent,m.drum,'drum',58,20);
  const edge=ribbon(parent,m.rim,'drum',58,.037);
  const inner=ribbon(parent,m.drum,'drum',58,.058);
  const capillaries=series(6,(_,i)=>ribbon(parent,m.vessel,'drum',18,t=>
    .003+.012*(1-t)*(i%3===0?1:.66)));
  return s=>{
    const outline=series(58,u=>membrane(u,s));
    sheet((u,v)=>membrane(u,s,v));
    inner(outline);
    edge(outline.map(([x,y])=>[x-.026,y,.044]));
    for(const [i,draw] of capillaries.entries()){
      draw(series(18,t=>{
        const d=.079+.11*i+t*.064*Math.sin(7*t+i);
        const u=(i%2===0?.023+t*.39:.978-t*.283);
        const [x,y,z]=membrane(u,s,d);
        return [x-.012,y,z];
      }));
    }
  };
}

const pivot=[-.235,.935,.103],length=1.082;
export function umbo(s){
  let a=.27,b=.79;
  for(let k=0;k<18;k++){
    const u=(a+b)/2, [x,y]=membrane(u,s);
    if(Math.hypot(x+.042-pivot[0],y-pivot[1])>length)b=u;
    else a=u;
  }
  const [x,y]=membrane((a+b)/2,s);
  return [x+.042,y,.108];
}

export function ossicles(parent,m){
  // Head, neck, lateral process and manubrium. Maintain the length of the
  // manubrium as its distal end follows the moving membrane.
  const malleus=new T.Group(),handle=new T.Group();
  parent.add(malleus,handle);
  handle.position.set(...pivot);
  loft(handle,m.ivory,'malleus',[[0,.049,0],[-.028,-.064,0],[-.03,-.236,.003],
    [.001,-.641,0],[0,-.987,.001],[0,-length,.005]],[.081,.123,.085,.056,.068,.008],.84);
  loft(handle,m.ivory,'malleus',[[-.03,-.059,0],[-.155,-.079,.007],[-.309,-.103,.015]],
    [.11,.064,.009],.82,18);
  malleus.position.set(...pivot);
  loft(malleus,m.ivory,'malleus',[[-.004,-.086,0],[0,.064,0],[.052,.216,0],
    [.128,.367,.017],[.121,.518,.012],[.111,.629,.006]],[.06,.096,.115,.208,.188,.008],.91);
  const incus=new T.Group();
  parent.add(incus);
  incus.position.set(.284,1.322,.042);
  loft(incus,m.ivory,'incus',[[-.173,.011,.044],[-.056,.028,.039],[.123,.022,.014],
    [.304,.048,-.064],[.513,.123,-.168]],[.112,.198,.209,.107,.012],.94);
  loft(incus,m.ivory,'incus',[[.133,.029,0],[.189,-.133,.006],[.22,-.428,.008],
    [.285,-.786,.019],[.34,-.877,.039],[.456,-.897,.04]],[.139,.129,.085,.048,.058,.041],.94);
  bead(incus,m.joint,'incus',[.444,-.891,.04],[.065,.064,.061]);
  const stapes=new T.Group();
  parent.add(stapes);
  stapes.position.set(1.364,.43,.048);
  bead(stapes,m.ivory,'stapes',[0,0,-.047],[.058,.268,.121]);
  for(const sign of [-1,1]){
    const d=sign>0?.164:-.186;
    loft(stapes,m.ivory,'stapes',[[-.516,0,.034],[-.399,d*.52,.023],[-.196,d,.002],[0,d*1.094,-.028]],
      [.06,.044,.033,.038],.84,23);
  }
  bead(stapes,m.ivory,'stapes',[-.539,0,.036],[.101,.081,.092]);
  thread(parent,m.mucosa,'cavity',[[-.064,1.54,.071],[-.133,1.663,.031],[-.161,1.796,0]],.026,12);
  thread(parent,m.mucosa,'cavity',[[.728,1.456,-.146],[.834,1.522,-.083],[.876,1.582,-.021]],.023,12);
  return s=>{
    const [x,y]=umbo(s);
    handle.rotation.z=Math.atan2(x-pivot[0],pivot[1]-y);
    malleus.rotation.z=.56*s.vibration-.07*s.pressure;
    incus.rotation.z=.36*s.vibration;
    stapes.position.x=1.364+.194*s.vibration;
  };
}

export function liquidPosition(s,u,v){
  const h=s.level+1.173;
  const ripple=.016*Math.sin(9*u+s.time*3.5)+.018*Math.cos(4*u+s.time*2.7);
  const lip=.038*(1-Math.sin(Math.PI*u)**.39);
  const y=-1.173+v*(h+ease(h,0,.41)*(lip+ripple*Math.sin(Math.PI*u)));
  const [floor,wall]=bounds(y);
  const a=(superior[1]-y)/(superior[1]-inferior[1]);
  const left=y>=inferior[1]?membrane(a,s)[0]+.016:floor;
  return [mix(left,wall,u),y,.018];
}

export function effusion(parent,m){
  const fluid=new T.Group();
  parent.add(fluid);
  const face=patch(fluid,m.fluid,'fluid',64,37);
  const surface=patch(fluid,m.surface,'fluid',64,9);
  const meniscus=ribbon(fluid,m.surface,'fluid',64,.018);
  // Small suspended flecks remain between the membrane and the medial wall.
  const flecks=series(34,(_,i)=>{
    const r=.007+.022*(.5+.5*Math.sin(487*i));
    return bead(fluid,m.suspended,'fluid',[0,0,0],[r,r*.84,r]);
  });
  const bubbles=series(4,(_,i)=>{
    const size=.027+.021*(.5+.5*Math.sin(3*i+2));
    const p=bead(fluid,m.surface,'fluid',[0,0,0],[size,size,size]);
    return p;
  });
  return s=>{
    fluid.visible=s.effusion>.00001;
    if(!fluid.visible)return;
    const fill=ease(s.effusion,0,.058);
    const point=(u,v)=>liquidPosition(s,u,v);
    face(point);
    surface((u,v)=>{
      const [x,y]=point(u,1);
      return [x,y-.004-.105*v*v,.021-.36*v];
    });
    meniscus(series(64,t=>point(t,1)));
    flecks.forEach((f,i)=>{
      const u=.096+.804*((i*.618)%1)+.015*Math.sin(s.time*1.5+i);
      const v=.128+.724*((i*.321)%1)+.037*Math.cos(s.time*1.91+3*i);
      const [x,y]=point(u,v);
      f.position.set(x,y,.028);
      f.visible=fill>.35;
    });
    bubbles.forEach((f,i)=>{
      const [x,y]=point(.135+i*.145,.946-.025*Math.sin(s.time+i));
      f.position.set(x,y,.024);
      f.visible=s.effusion>.13;
    });
  };
}

// Symbolic sound wavefronts and a history of actual displacement about
// equilibrium. Both are meshes in the same WebGL canvas as the section.
export function signal(parent,m,affected){
  const arcs=series(3,()=>ribbon(parent,m.pulse,'canal',26,.014));
  const x0=-3.386,y0=-1.971;
  thread(parent,m.quiet,'motion',[[x0,y0,0],[-2.05,y0,0],[-.675,y0,0]],.009,12);
  const trace=ribbon(parent,m.trace,'motion',96,.018);
  const tip=bead(parent,m.glow,'motion',[0,0,0],[.055,.055,.055]);
  return s=>{
    arcs.forEach((draw,i)=>{
      const phase=(s.time*1.42+i)%4/4;
      const x=mix(-3.48,-1.076,phase);
      const bell=.384*Math.sin(Math.PI*phase)**.56;
      draw(series(26,t=>[x+.152*Math.sin(t*Math.PI)*Math.sin(phase*Math.PI),
        .024+.054*Math.cos(4*x)+(2*t-1)*bell,.014]));
    });
    const points=series(96,t=>{
      const time=s.time-1.89*(1-t), u=time/18;
      const amp=affected?response(ease(u,.50,.844),ease(u,.71,.90)):1;
      return [mix(x0,-.675,t),y0+.244*stimulus(time)*amp,.016];
    });
    trace(points);
    tip.position.set(...points.at(-1));
  };
}
