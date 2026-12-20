import { useCallback, useMemo, useRef } from 'react';
import { Color, Float32BufferAttribute, type MeshStandardMaterial } from 'three';
import { clamp, mix, surface, tau, Tissue, type Point } from './geometry';
import { frameAt, outerRadius, pinch, point, radius, stations, travel, type Variant } from './anatomy';

const facetColor=new Color('#d29eab'), shadow=new Color('#61485f');
function wall(variant:Variant) {
  const pieces=[];
  function strip(cols:number,rows:number,tAt:(u:number,v:number)=>number,angleAt:(u:number,v:number)=>number,
    thickness:(u:number,v:number)=>number,tint:(u:number,v:number)=>Color){
    const centers:number[]=[],parameters:number[]=[],growth:number[]=[];
    const geometry=surface(cols,rows,(u,v)=>{
      const t=tAt(u,v),a=angleAt(u,v),r=radius(t,variant,0)+thickness(u,v);
      const c=frameAt(t,variant).c;
      centers.push(...c);parameters.push(t);
      growth.push((radius(t,variant,1)-radius(t,variant,0))/Math.max(.0001,r));
      return point(t,variant,a,r);
    },tint);
    geometry.setAttribute('bowelCenter',new Float32BufferAttribute(centers,3));
    geometry.setAttribute('tract',new Float32BufferAttribute(parameters,1));
    geometry.setAttribute('growth',new Float32BufferAttribute(growth,1));
    return geometry;
  }
  const along=(u:number)=>u, angle=(_u:number,v:number)=>Math.PI+Math.PI*v;
  // Every circular fold and vessel uses the wall's longitudinal coordinate;
  // transverse compression and luminal expansion cannot detach the lining.
  pieces.push(strip(stations,48,along,angle,()=>0,(u,v)=>{
    const grain=.058*Math.sin(357*u+23*v)*Math.cos(81*v-9*u)+.04*Math.sin(117*u+32*v);
    return facetColor.clone().lerp(shadow,.10+.73*Math.sin(Math.PI*v)**.78+grain);
  }));
  pieces.push(strip(stations,28,along,angle,()=>.034,(u,v)=>new Color('#6c8a94').lerp(new Color('#9db4a3'),.23+.08*Math.sin(u*97+v*14))));
  const layers=[{start:0,end:.008,tone:'#d691a8'},{start:.008,end:.014,tone:'#dcc8d3'},
    {start:.014,end:.023,tone:'#994e68'},{start:.023,end:.030,tone:'#c78091'},
    {start:.030,end:.034,tone:'#a5bcba'}];
  for(const a of [Math.PI,2*Math.PI])for(const layer of layers){
    pieces.push(strip(stations,3,along,()=>a,(_u,v)=>mix(layer.start,layer.end,v),(u,v)=>new Color(layer.tone).multiplyScalar(.92+.1*Math.cos(u*460+v*1.3))));
  }
  for(const end of [0,1])pieces.push(strip(48,3,()=>end,(u)=>u*tau,(_u,v)=>.034*v,()=>new Color('#a5aeac')));
  // Low, interrupted circumferential plicae; stretching effaces their relief.
  const foldLight=new Color('#d697a8'),foldShadow=new Color('#855466');
  for(let k=0;k<37;k++){
    const start=(k+.6+.12*Math.sin(k*4))/37;
    if(variant==='mechanical' && Math.abs(start-pinch)<.047)continue;
    const side=Math.PI+.065+.16*(1+Math.sin(5*k));
    const span=Math.PI-.16-.49*(1+Math.sin(k*2.53));
    const height=(variant==='ileus'?.009:.020)*(.76+.23*Math.cos(11*k));
    pieces.push(strip(30,6,(u,v)=>start+.007*Math.sin(Math.PI*u)+.003*Math.sin(7*u+k)
        +.007*(v-.5)*Math.sin(Math.PI*u),
      u=>side+u*Math.min(span,2*Math.PI-side-.05),
      (u,v)=>-height*Math.sin(Math.PI*u)**.57*Math.sin(Math.PI*v),
      (u,v)=>foldShadow.clone().lerp(foldLight,.16+.59*Math.sin(Math.PI*v)+.08*Math.sin(k+17*u))));
  }
  return pieces;
}
export function CutWall({variant,phase,accumulation}:{variant:Variant;phase:number;accumulation:number}) {
  const pieces=useMemo(()=>wall(variant),[variant]);
  const shared=useRef({amount:{value:0},packet:{value:0},tide:{value:0},ileus:{value:0},timing:{value:0}});
  shared.current.amount.value=variant==='mechanical'?accumulation:0;
  shared.current.packet.value=travel(phase,variant)-.028;
  shared.current.tide.value=-.325*Math.sin(Math.PI*clamp(variant==='mechanical'?phase/.61:phase/.94))**.5;
  shared.current.ileus.value=variant==='ileus'?1:0;
  shared.current.timing.value=phase;
  const displace=useCallback<MeshStandardMaterial['onBeforeCompile']>(shader=>{
    Object.assign(shader.uniforms,shared.current);
    shader.vertexShader='attribute vec3 bowelCenter; attribute float tract; attribute float growth; uniform float amount; uniform float packet; uniform float tide; uniform float ileus; uniform float timing;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
      '#include <begin_vertex>',
      'float delta=(tract-packet)/.029;',
      'float propulsive=tide*(exp(-delta*delta)-.22*exp(-pow(abs(delta-2.12),2.0)));',
      // Residual local tone fluctuates in place without a travelling contraction.
      'float atonic=.009*sin(timing*6.283)*sin(tract*23.0)+.005*cos(timing*12.566)*cos(tract*37.0);',
      'float wave=mix(propulsive,atonic,ileus);',
      'transformed += (position-bowelCenter)*(amount*growth+wave);',
    ].join('\n'));
  },[]);
  return <group name="intestinum-tenue:open-section">
    {pieces.map((g,i)=><Tissue key={i} geometry={g} shader={displace}/>)}
    <group name="anchor:lumen" position={frameAt(.26,variant).c}/>
    <group name="anchor:proximal" position={point(.31,variant,Math.PI,outerRadius(.31,variant,accumulation))}/>
    <group name="anchor:distal" position={point(.83,variant,Math.PI,outerRadius(.83,variant,accumulation))}/>
  </group>;
}
