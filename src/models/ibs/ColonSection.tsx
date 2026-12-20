import { useCallback, useMemo, useRef } from 'react';
import { Color, type MeshStandardMaterial } from 'three';
import { clamp, ease, mix, surface, tau, Tissue, type Point } from './geometry';

const axial = (y:number) => .029*Math.sin(2.9*y+.1);
const top=1.21, cut=-.095;
const mucosa=new Color('#dc9eb0'), shadow=new Color('#60455c');
function radii(y:number,a:number) {
  const haustrum = .5-.5*Math.cos(y*12.9 + .64*Math.cos(3*a+.29*y));
  const round = .007*Math.cos(3*a-.25*y);
  return { inner:.268+.048*haustrum+round, outer:.388+.046*haustrum+round };
}
function wallPoint(y:number,a:number,depth:number): Point {
  const {inner,outer}=radii(y,a);
  const r=mix(inner,outer,depth);
  return [axial(y)+r*Math.cos(a),y,r*Math.sin(a)];
}

// A shallow bevel exposes the tissue strata along both cut margins.
const rimAngle=(depth:number)=>cut+.31*(depth-.5);
export const sensoryOrigin:Point=[-.448,-.26,0];
export const sensoryScale=.73;
const sectionTilt=.115;
const stimulusY=-.04, stimulusSpan=.35, stimulusStrength=.19;

// The extrinsic nerve and local plexus meet the very same moving wall
// as the vertex shader. Depth 0 is the mucosa, 1 the outer coat.
export function sensoryContact(y:number,depth:number,stretch:number,lift=.006):Point {
  const p=wallPoint(y,2*Math.PI+rimAngle(depth),depth);
  const delta=stimulusStrength*stretch*Math.exp(-(((y-stimulusY)/stimulusSpan)**2));
  const z=p[2]*(1+delta)+lift;
  const cs=Math.cos(sectionTilt),sn=Math.sin(sectionTilt);
  return [sensoryOrigin[0]+sensoryScale*(p[0]+delta*(p[0]-axial(y))),
    sensoryOrigin[1]+sensoryScale*(cs*y-sn*z),sensoryScale*(sn*y+cs*z)];
}
function segmentGeometry(sensory:boolean) {
  // The transit specimen ends at a real transverse cut. The packet clears
  // this aperture and remains visible on its distal side at the final stop.
  const bottom=sensory ? -1.42 : -.82;
  const pointAt=(u:number,v:number,depth:number)=>wallPoint(mix(bottom,top,u),mix(Math.PI-rimAngle(depth),2*Math.PI+rimAngle(depth),v),depth);
  const interior=surface(234,90,(u,v)=>pointAt(u,v,0),(u,v)=>{
    const pocket=Math.sin(Math.PI*v)**.72;
    const mottling=.041*Math.sin(u*39+Math.sin(v*16)*1.8)*Math.sin(v*29+u*7)
      +.054*Math.sin(u*341+5*Math.sin(19*v))*Math.sin(v*192+Math.cos(u*33));
    return mucosa.clone().lerp(shadow,clamp(.13+.67*pocket+mottling));
  });
  const outside=surface(130,42,(u,v)=>pointAt(u,v,1),(u,v)=>{
    const grain=.12*Math.sin(Math.PI*u*19+.71*Math.cos(3*tau*v))**2;
    return new Color('#557788').lerp(new Color('#83a69d'),.34+grain);
  });
  // Mucosa, muscularis mucosae, submucosa, inner circular muscle,
  // myenteric plane, outer longitudinal muscle and serosa.
  const layers=[
    {a:0,b:.215,c:'#c57991'}, {a:.215,b:.26,c:'#8d425f'},
    {a:.26,b:.405,c:'#dbc4cf'}, {a:.405,b:.708,c:'#a45167'},
    {a:.708,b:.761,c:'#d5b7b0'}, {a:.761,b:.947,c:'#bf7589'},
    {a:.947,b:1,c:'#a8bfc1'},
  ];
  const rims=[0,1].flatMap(side=>layers.map(({a,b,c},i)=>surface(225,6,
    (u,v)=>pointAt(u,side,mix(a,b,v)), (u,v)=>{
      const fiber=i===3?Math.cos(u*403+v):i===5?Math.cos(v*15+2*Math.sin(14*u)):Math.cos(181*u+5*v);
      return new Color(c).multiplyScalar(.90+.10*fiber+.07*Math.sin(66*u+v*4));
    })));
  const ends=[bottom,top].flatMap(y=>layers.map(({a,b,c})=>surface(92,3,(u,v)=>{
    const depth=mix(a,b,v);
    const angle=y===bottom&&!sensory?tau*u:mix(Math.PI-rimAngle(depth),2*Math.PI+rimAngle(depth),u);
    return wallPoint(y,angle,depth);
  },()=>new Color(c))));
  // Short curved folds follow the constrictions between neighbouring haustra.
  const folds=Array.from({length:sensory?5:4},(_,i)=>surface(60,8,(u,v)=>{
    const arc=i%2===0?[Math.PI-rimAngle(0),Math.PI*1.57+.16*Math.sin(i)]:[Math.PI*1.46+.15*Math.cos(i),2*Math.PI+rimAngle(0)];
    const angle=mix(arc[0],arc[1],u);
    const y=(i-(sensory?2:1))*tau/12.9-.048*Math.cos(3*angle)+(v-.5)*.098*Math.sin(Math.PI*u)**.72;
    const p=wallPoint(y,angle,0);
    const relief=.028*Math.sin(Math.PI*v)*Math.sin(Math.PI*u)**.63;
    return [p[0]-relief*Math.cos(angle),p[1],p[2]-relief*Math.sin(angle)];
  },(u,v)=>new Color('#81536e').lerp(new Color('#d6a1ac'),.68*Math.sin(Math.PI*v)+.10*Math.sin(Math.PI*u))));
  // Small subepithelial vessels follow the haustral relief, including during stretch.
  const branches=Array.from({length:24},(_,i)=>surface(24,2,(u,v)=>{
    const side=i%2===0?1:-1, fork=Math.floor(i/2)%2;
    const t=fork?.43+.57*u:u;
    const d=.018+.92*t+.08*Math.sin(6*t+i%2)+fork*.13*u+(v-.5)*.016;
    const a=side===1?Math.PI-rimAngle(0)+d:2*Math.PI+rimAngle(0)-d;
    const y=mix(bottom+.11,top-.18,Math.floor(i/4)/5)+.038*Math.sin(t*7+i%2)+.10*t-fork*.105*u;
    return wallPoint(y,a,-.006);
  },(u)=>new Color('#92586b').multiplyScalar(.8+.16*u)));
  return {interior,outside,rims,ends,folds,branches};
}
export function packetProgress(phase:number,affected:boolean) {
  if (!affected) return ease((phase-.025)/.66);
  const landmarks=[[0,0],[.24,.13],[.43,.16],[.62,.38],[.74,.45],[1,1]];
  const i=landmarks.findIndex(([t])=>t>=phase);
  if(i<0)return 1;
  if(i===0)return 0;
  const [t0,p0]=landmarks[i-1], [t1,p1]=landmarks[i];
  return mix(p0,p1,ease((phase-t0)/(t1-t0)));
}
const packetY=(progress:number)=>mix(.92,-1.19,progress);

function FoodPacket({progress}: {progress:number}) {
  const geometry=useMemo(()=>surface(60,40,(u,v)=>{
    const a=tau*u, lat=Math.PI*(v-.5), c=Math.cos(lat), y=Math.sin(lat);
    const irregular=1+.084*c*Math.sin(3*a+2*y)+.046*Math.cos(7*a-3*y)*c+.041*Math.sin(3*lat);
    return [.17*c*Math.cos(a)*irregular+.019*y,.225*y,.153*c*Math.sin(a)*irregular];
  },(u,v)=>{
    const fleck=.32+.17*Math.sin(54*u+2*Math.sin(19*v))*Math.cos(41*v)+.065*Math.sin(u*130+v*124);
    return new Color('#a38963').lerp(new Color('#d0bd8b'),fleck);
  }),[]);
  const y=packetY(progress);
  return <group name="luminal-content" position={[axial(y),y,-.035]} rotation={[.04,progress*.8,.11*Math.sin(progress*tau)]}>
    <Tissue geometry={geometry}/>
  </group>;
}

export const stretchAt=(phase:number) => ease(phase/.22);
export function Segment({phase,affected,sensory}: {phase:number;affected:boolean;sensory:boolean}) {
  const geometry=useMemo(()=>segmentGeometry(sensory),[sensory]);
  const progress=packetProgress(phase,affected);
  const stretch=stretchAt(phase);
  const center=sensory?stimulusY:packetY(progress)+.245;
  const wake=Math.sin(Math.PI*progress)**.47;
  const amplitude=sensory?stimulusStrength*stretch:-.205*wake;
  const uniforms=useRef({sectionY:{value:center},strength:{value:amplitude},span:{value:sensory?stimulusSpan:.15}});
  uniforms.current.sectionY.value=center;
  uniforms.current.strength.value=amplitude;
  uniforms.current.span.value=sensory?stimulusSpan:.15;
  const deform=useCallback<MeshStandardMaterial['onBeforeCompile']>(shader=>{
    Object.assign(shader.uniforms,uniforms.current);
    shader.vertexShader='uniform float sectionY; uniform float strength; uniform float span;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',[
        '#include <begin_vertex>',
        'float d= (position.y-sectionY)/span;',
        'float delta = strength*exp(-d*d);',
        'float axisX = .029*sin(2.9*position.y+.1);',
        'transformed.x += delta*(position.x-axisX);',
        'transformed.z += delta*position.z;',
      ].join('\n'));
  },[]);
  return <group name="colon:patent-longitudinal-section" rotation={[sectionTilt,0,0]}>
    <Tissue geometry={geometry.interior} shader={deform}/>
    <Tissue geometry={geometry.outside} shader={deform}/>
    {geometry.branches.map((g,i)=><Tissue key={'vessel'+i} geometry={g} opacity={.51} shader={deform}/>)}
    {geometry.folds.map((g,i)=><Tissue key={'fold'+i} geometry={g} shader={deform}/>)}
    {geometry.rims.map((g,i)=><Tissue key={'rim'+i} geometry={g} shader={deform}/>)}
    {geometry.ends.map((g,i)=><Tissue key={'end'+i} geometry={g} shader={deform}/>)}
    {!sensory && <FoodPacket progress={progress}/>}
    <group name="anchor:lumen" position={[0,.34,-.20]}/>
    <group name="anchor:muscle" position={wallPoint(.53,2*Math.PI+rimAngle(.58),.58)}/>
  </group>;
}
