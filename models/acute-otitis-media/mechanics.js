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

// The umbo is tethered to the manubrium. The oblique annulus is shared
// with the cut canal in section.js and never follows the acoustic excursion.
const pivot=[-.413,.883,.071],length=1.082;
const tipDepth=.039;
export function umbo(s){
  const x=-.103-.735*s.pressure-.067*s.effusion+s.vibration;
  const y=pivot[1]-Math.sqrt(length*length-(pivot[0]-x)**2-(pivot[2]-tipDepth)**2);
  return [x,y,tipDepth];
}

export function membrane(u,s,across=0){
  const [tip,y]=umbo(s);
  const t=(superior[1]-y)/(superior[1]-inferior[1]);
  const dy=(u-t)/(u<t?t:1-t);
  const radius=Math.min(1,Math.hypot(dy,across*Math.sqrt(Math.max(0,1-dy*dy))));
  const annulus=mix(superior[0],inferior[0],u);
  const cone=tip-.032-mix(superior[0],inferior[0],t);
  // Fibrous pars tensa is restrained at the umbo and periphery.
  // The interposed sheet bows laterally under the fluid/pressure load.
  const tension=.034+.010*s.effusion+.016*s.pressure;
  const bow=tension*4*radius*(1-radius);
  const x=annulus+cone*(1-radius)*(1+.84*s.pressure*radius)-bow*(.89+.21*u);
  const z=-.78*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.86)*across;
  return [x,mix(superior[1],inferior[1],u),z];
}

export function eardrum(parent,m){
  const sheet=patch(parent,m.drum,'drum',78,36);
  const edge=ribbon(parent,m.rim,'drum',78,.027);
  const inner=ribbon(parent,m.drum,'drum',78,.042);
  const annular=ribbon(parent,m.annulus,'drum',78,.024);
  const spokes=series(15,()=>ribbon(parent,m.radial,'drum',30,.0046));
  const arcs=series(3,()=>ribbon(parent,m.radial,'drum',48,.0048));
  const capillaries=series(7,(_,i)=>ribbon(parent,m.vessel,'drum',24,t=>
    .003+.010*(1-t)*(i%3===0?1:.66)));
  return s=>{
    const outline=series(78,u=>membrane(u,s));
    sheet((u,v)=>membrane(u,s,v));
    inner(outline);
    edge(outline.map(([x,y])=>[x-.023,y,.029]));
    annular(series(78,u=>membrane(u,s,1)));
    // Radial bundles end at the annulus. Circumferential bundles lie
    // beneath the peripheral rim and follow the same pressure field.
    const t=(superior[1]-umbo(s)[1])/(superior[1]-inferior[1]);
    function fibre(a,r){
      const dy=r*Math.cos(a);
      const u=t+dy*(dy<0?t:1-t);
      const v=r*Math.sin(a)/Math.sqrt(Math.max(.00001,1-dy*dy));
      const [x,y,z]=membrane(u,s,v);
      return [x-.005,y,z+.002];
    }
    spokes.forEach((draw,i)=>draw(series(30,q=>fibre(Math.PI*(i+.45)/16,.086+.891*q))));
    arcs.forEach((draw,i)=>draw(series(48,q=>fibre(Math.PI*q,.694+.072*i))));
    capillaries.forEach((draw,i)=>{
      draw(series(24,t=>{
        const d=.086+.112*i+t*.061*Math.sin(7*t+i);
        const u=(i%2===0?.023+t*.41:.978-t*.303);
        const [x,y,z]=membrane(u,s,d);
        return [x-.012,y,z+.003];
      }));
    });
  };
}

export function ossicles(parent,m){
  const malleus=new T.Group(),handle=new T.Group();
  parent.add(malleus,handle);
  handle.position.set(...pivot);
  loft(handle,m.ivory,'malleus',[[0,.025,0],[-.022,-.078,0],[-.016,-.255,0],
    [.016,-.674,0],[0,-1.015,0],[0,-length,0]],[.082,.113,.077,.048,.062,.019],.82);
  // The short lateral process faces the superior drum. The neck and the
  // exposed manubrium have distinct attachment points on this oblique cut.
  const lateral=ribbon(parent,m.ivory,'malleus',16,t=>.064-.046*t);
  const fold=ribbon(parent,m.rim,'drum',15,.016);
  const manubrialFold=patch(parent,m.radial,'drum',32,8);
  malleus.position.set(...pivot);
  loft(malleus,m.ivory,'malleus',[[-.004,-.086,0],[.042,.059,-.026],[.187,.203,-.042],
    [.309,.418,-.076],[.312,.574,-.061],[.29,.697,-.062]],[.063,.094,.119,.206,.185,.006],.96);
  bead(malleus,m.joint,'malleus',[.482,.48,-.111],[.047,.134,.123]);
  const incus=new T.Group();
  parent.add(incus);
  incus.position.set(.284,1.322,-.124);
  loft(incus,m.ivory,'incus',[[-.188,.041,.059],[-.042,.029,.058],[.111,.009,.024],
    [.297,.034,-.088],[.507,.135,-.258]],[.097,.194,.215,.105,.016],.95);
  // Long crus descends posterior to the manubrium, then bends medially
  // to the lenticular process on the head of the stapes.
  loft(incus,m.ivory,'incus',[[.125,.029,0],[.164,-.151,-.012],[.19,-.405,-.039],
    [.231,-.711,-.053],[.267,-.84,-.037],[.335,-.885,-.017],[.445,-.892,.029]],
    [.14,.126,.082,.056,.044,.037,.029],.88);
  bead(incus,m.joint,'incus',[.443,-.892,.03],[.055,.072,.07]);
  const stapes=new T.Group();
  parent.add(stapes);
  // The anterior and posterior crura have different curvature and depth.
  stapes.position.set(1.369,.43,-.155);
  bead(stapes,m.ivory,'stapes',[0,0,0],[.045,.247,.132]);
  loft(stapes,m.ivory,'stapes',[[-.528,0,.062],[-.431,.095,.107],[-.261,.155,.119],[-.075,.169,.091],[-.006,.182,.044]],
    [.055,.034,.029,.032,.043],.89,24);
  loft(stapes,m.ivory,'stapes',[[-.528,0,.062],[-.415,-.11,.024],[-.291,-.179,-.052],[-.111,-.195,-.079],[-.005,-.176,-.049]],
    [.055,.039,.035,.034,.044],.92,24);
  bead(stapes,m.ivory,'stapes',[-.554,0,.062],[.083,.081,.084]);
  bead(stapes,m.joint,'stapes',[-.602,0,.062],[.033,.066,.067]);
  thread(parent,m.mucosa,'cavity',[[-.064,1.54,.016],[-.139,1.66,-.034],[-.161,1.796,0]],.025,12);
  thread(parent,m.mucosa,'cavity',[[.73,1.435,-.314],[.834,1.51,-.247],[.876,1.582,-.021]],.024,12);
  const down=new T.Vector3(0,-1,0),direction=new T.Vector3();
  return s=>{
    const tip=umbo(s);
    direction.fromArray(tip).sub(handle.position).normalize();
    handle.quaternion.setFromUnitVectors(down,direction);
    const attachment=membrane(.084,s),base=direction.clone().multiplyScalar(.088).add(handle.position);
    lateral(series(16,t=>[mix(base.x,attachment[0]+.021,t),mix(base.y,attachment[1],t)+.028*Math.sin(Math.PI*t),mix(base.z,.024,t)]));
    fold(series(15,t=>membrane(.082*t,s)));
    // The manubrium is covered by a thin mucosal fold continuous with
    // the membrane between the lateral process and the umbo.
    const centreU=(superior[1]-tip[1])/(superior[1]-inferior[1]);
    manubrialFold((u,v)=>{
      const a=mix(.084,centreU,u),[x,y]=membrane(a,s);
      const f=(pivot[1]-y)/(pivot[1]-tip[1]);
      return [mix(x,mix(pivot[0],tip[0],f),v),y,-.006-.026*Math.sin(Math.PI*v)];
    });
    // The amplified acoustic oscillation passes through the incudostapedial
    // joint. Static load can displace the drum more than the footplate.
    malleus.rotation.z=.48*s.vibration-.047*s.pressure;
    incus.rotation.z=.32*s.vibration-.013*s.pressure;
    const theta=incus.rotation.z;
    const dx=.443*(Math.cos(theta)-1)+.892*Math.sin(theta);
    const dy=.443*Math.sin(theta)-.892*(Math.cos(theta)-1);
    stapes.position.x=1.369+dx;
    stapes.rotation.z=-Math.atan2(dy,.602);
  };
}

// Sectioned effusion. Its lateral face follows the back of the intact
// drum, even when the surface becomes convex. At depth the fluid wraps
// around the promontory rather than extending through the medial wall.
export function liquidPosition(s,u,v,depth=0){
  const h=s.level+1.173;
  const ripple=.010*Math.sin(9*u+s.time*3.5)+.011*Math.cos(4*u+s.time*2.7);
  const lip=.038*(1-Math.sin(Math.PI*u)**.39);
  const load=ease(h,0,.41);
  const y=-1.173+v*(h+load*(lip+.018*depth**2+ripple*Math.sin(Math.PI*u)*(1-s.pressure*.64)));
  const [floor,wall]=bounds(y);
  const a=(superior[1]-y)/(superior[1]-inferior[1]);
  const posterior=depth*ease(y,-1.173,-.862);
  const [x,,z]=membrane(Math.min(1,a),s,.68*posterior);
  const left=y>=inferior[1]?x+.016:floor;
  const pole=Math.exp(-(((y+.135)/.485)**2));
  const medial=wall-pole*.589*ease(posterior,.23,.92);
  const lateralZ=y>=inferior[1]?z:-.11*posterior;
  return [mix(left,medial,u),y,.018+mix(lateralZ,-.46*posterior,u)-.11*posterior*Math.sin(Math.PI*u)];
}

export function effusion(parent,m){
  const fluid=new T.Group();
  parent.add(fluid);
  const face=patch(fluid,m.fluid,'fluid',64,46);
  const back=patch(fluid,m.deep,'fluid',44,23);
  const sides=[0,1].map(()=>patch(fluid,m.deep,'fluid',36,12));
  const surface=patch(fluid,m.surface,'fluid',64,16);
  const meniscus=ribbon(fluid,m.surface,'fluid',64,.014);
  const flecks=series(34,(_,i)=>{
    const r=.007+.022*(.5+.5*Math.sin(487*i));
    return bead(fluid,m.suspended,'fluid',[0,0,0],[r,r*.84,r]);
  });
  const bubbles=series(4,(_,i)=>{
    const size=.026+.018*(.5+.5*Math.sin(3*i+2));
    return bead(fluid,m.surface,'fluid',[0,0,0],[size,size,size]);
  });
  return s=>{
    fluid.visible=s.effusion>.00001;
    if(!fluid.visible)return;
    const fill=ease(s.effusion,0,.058);
    const point=(u,v,w)=>liquidPosition(s,u,v,w);
    face((u,v)=>point(u,v,0));
    back((u,v)=>point(u,v,1));
    sides.forEach((draw,i)=>draw((u,v)=>point(i,u,v)));
    surface((u,v)=>point(u,1,v));
    meniscus(series(64,t=>point(t,1,0)));
    flecks.forEach((f,i)=>{
      const u=.096+.804*((i*.618)%1)+.015*Math.sin(s.time*1.5+i);
      const v=.128+.724*((i*.321)%1)+.037*Math.cos(s.time*1.91+3*i);
      const [x,y]=point(u,v);
      f.position.set(x,y,.026);
      f.visible=fill>.35;
    });
    bubbles.forEach((f,i)=>{
      const [x,y]=point(.155+i*.145,.939-.021*Math.sin(s.time+i));
      f.position.set(x,y,.024);
      f.visible=s.effusion>.16;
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
