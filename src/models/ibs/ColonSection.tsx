import { useCallback, useMemo, useRef } from 'react';
import { Color, type MeshStandardMaterial } from 'three';
import { clamp, ease, mix, surface, tau, Tissue, type Point } from './geometry';

const axial = (y:number) => .029*Math.sin(2.9*y+.1);
const top=1.21, cut=-.095;
const mucosa=new Color('#998ba7'), shadow=new Color('#35435f');
function radii(y:number,a:number) {
  const haustrum = .5-.5*Math.cos(y*12.9 + .64*Math.cos(3*a+.29*y));
  const round = .007*Math.cos(3*a-.25*y);
  return { inner:.298+.017*haustrum+round, outer:.374+.031*haustrum+round };
}
function wallPoint(y:number,a:number,depth:number): Point {
  const {inner,outer}=radii(y,a);
  const r=mix(inner,outer,depth);
  return [axial(y)+r*Math.cos(a),y,r*Math.sin(a)];
}

function segmentGeometry(sensory:boolean) {
  // The transit specimen ends at a real transverse cut. The packet clears
  // this aperture and remains visible on its distal side at the final stop.
  const bottom=sensory ? -1.42 : -.82;
  const pointAt=(u:number,v:number,depth:number)=>wallPoint(mix(bottom,top,u),mix(Math.PI-cut,2*Math.PI+cut,v),depth);
  const interior=surface(138,56,(u,v)=>pointAt(u,v,0),(u,v)=>{
    const pocket=Math.sin(Math.PI*v)**.72;
    const mottling=.022*Math.sin(u*39+Math.sin(v*16)*1.8)*Math.sin(v*29+u*7);
    return mucosa.clone().lerp(shadow,clamp(.27+.66*pocket+mottling));
  });
  const outside=surface(130,42,(u,v)=>pointAt(u,v,1),(u,v)=>{
    const grain=.12*Math.sin(Math.PI*u*19+.71*Math.cos(3*tau*v))**2;
    return new Color('#557788').lerp(new Color('#83a69d'),.34+grain);
  });
  const layers=[
    {a:0,b:.23,c:'#bcabbc'}, {a:.23,b:.35,c:'#8796a7'},
    {a:.35,b:.83,c:'#9783a0'}, {a:.83,b:.93,c:'#778c9e'}, {a:.93,b:1,c:'#9aafa8'},
  ];
  const rims=[0,1].flatMap(side=>layers.map(({a,b,c})=>surface(130,4,
    (u,v)=>pointAt(u,side,mix(a,b,v)), (u,v)=>new Color(c).multiplyScalar(.89+.10*Math.sin(u*95+v*4)**2))));
  const ends=[bottom,top].map(y=>surface(74,8,(u,v)=>wallPoint(y,y===bottom && !sensory ? tau*u : mix(Math.PI-cut,2*Math.PI+cut,u),v),
    (_u,v)=>new Color('#a9a4b1').lerp(new Color('#79a69d'),v)));
  // Low semilunar folds arise from the continuous wall and terminate before they span the lumen.
  const folds=Array.from({length:6},(_,i)=>surface(48,5,(u,v)=>{
    const arc=i%2===0?[Math.PI+.08,Math.PI*1.59]:[Math.PI*1.43,2*Math.PI-.08];
    const angle=mix(arc[0],arc[1],u);
    const y=mix(bottom+.18,top-.24,i/5)+.049*Math.cos(2*angle+i*.45)+(v-.5)*.028*Math.sin(Math.PI*u)**.72;
    const p=wallPoint(y,angle,0);
    const relief=.013*Math.sin(Math.PI*v)*Math.sin(Math.PI*u)**1.2;
    return [p[0]-relief*Math.cos(angle),p[1],p[2]-relief*Math.sin(angle)];
  },(u,v)=>new Color('#666880').lerp(new Color('#90889e'),.30*Math.sin(Math.PI*v)+.12*Math.sin(Math.PI*u))));
  return {interior,outside,rims,ends,folds};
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
  const center=sensory?-.04:packetY(progress)+.245;
  const wake=Math.sin(Math.PI*progress)**.47;
  const amplitude=sensory?.19*stretch:-.205*wake;
  const uniforms=useRef({sectionY:{value:center},strength:{value:amplitude},span:{value:sensory?.35:.15}});
  uniforms.current.sectionY.value=center;
  uniforms.current.strength.value=amplitude;
  uniforms.current.span.value=sensory?.35:.15;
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
  return <group name="colon:patent-longitudinal-section" rotation={[.115,0,0]}>
    <Tissue geometry={geometry.interior} shader={deform}/>
    <Tissue geometry={geometry.outside} shader={deform}/>
    {geometry.folds.map((g,i)=><Tissue key={'fold'+i} geometry={g} shader={deform}/>)}
    {geometry.rims.map((g,i)=><Tissue key={'rim'+i} geometry={g} shader={deform}/>)}
    {geometry.ends.map((g,i)=><Tissue key={'end'+i} geometry={g} shader={deform}/>)}
    {!sensory && <FoodPacket progress={progress}/>}
    <group name="anchor:lumen" position={[0,.34,-.20]}/>
    <group name="anchor:muscle" position={[.365,.53,-.04]}/>
  </group>;
}
