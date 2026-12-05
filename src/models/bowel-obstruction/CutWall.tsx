import { useCallback, useMemo, useRef } from 'react';
import { Color, Float32BufferAttribute, type MeshStandardMaterial } from 'three';
import { clamp, mix, surface, tau, Tissue, type Point } from './geometry';
import { frameAt, outerRadius, pinch, point, radius, stations, travel, type Variant } from './anatomy';

const facetColor=new Color('#aa9bb1'), shadow=new Color('#46546b');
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
  pieces.push(strip(stations,34,along,angle,()=>0,(u,v)=>facetColor.clone().lerp(shadow,
    .28+.65*Math.sin(Math.PI*v)**.78+.022*Math.sin(64*u+7*v)*Math.cos(v*37))));
  pieces.push(strip(stations,28,along,angle,()=>.034,(u,v)=>new Color('#6c8a94').lerp(new Color('#9db4a3'),.23+.08*Math.sin(u*97+v*14))));
  const layers=[{start:0,end:.009,tone:'#b7a8b6'},{start:.009,end:.014,tone:'#93a8a8'},
    {start:.014,end:.03,tone:'#998aa4'},{start:.03,end:.034,tone:'#b0bbae'}];
  for(const a of [Math.PI,2*Math.PI])for(const layer of layers){
    pieces.push(strip(stations,3,along,()=>a,(_u,v)=>mix(layer.start,layer.end,v),()=>new Color(layer.tone)));
  }
  for(const end of [0,1])pieces.push(strip(48,3,()=>end,(u)=>u*tau,(_u,v)=>.034*v,()=>new Color('#a5aeac')));
  // Fine plicae circulares remain attached to the posterior mucosa; their free edges do not obstruct the lumen.
  for(let k=0;k<24;k++){
    const start=(k+.55)/24;
    if(variant==='mechanical' && Math.abs(start-pinch)<.042)continue;
    const side=k%2===0?Math.PI+.055:Math.PI*1.47;
    pieces.push(strip(20,3,(u,v)=>start+.004*Math.sin(Math.PI*u)+.0031*(v-.5)*Math.sin(Math.PI*u),
      u=>side+u*Math.PI*.47,(u,v)=>-.007*Math.sin(Math.PI*u)*Math.sin(Math.PI*v),
      (u,v)=>new Color('#827e97').lerp(new Color('#a298ab'),.22+.22*Math.sin(Math.PI*u)*Math.sin(Math.PI*v))));
  }
  return pieces;
}
export function CutWall({variant,phase,accumulation}:{variant:Variant;phase:number;accumulation:number}) {
  const pieces=useMemo(()=>wall(variant),[variant]);
  const shared=useRef({amount:{value:0},packet:{value:0},tide:{value:0},ileus:{value:0},timing:{value:0}});
  shared.current.amount.value=variant==='mechanical'?accumulation:0;
  shared.current.packet.value=travel(phase,variant)-.028;
  shared.current.tide.value=-.235*Math.sin(Math.PI*clamp(variant==='mechanical'?phase/.61:phase/.94))**.5;
  shared.current.ileus.value=variant==='ileus'?1:0;
  shared.current.timing.value=phase;
  const displace=useCallback<MeshStandardMaterial['onBeforeCompile']>(shader=>{
    Object.assign(shader.uniforms,shared.current);
    shader.vertexShader='attribute vec3 bowelCenter; attribute float tract; attribute float growth; uniform float amount; uniform float packet; uniform float tide; uniform float ileus; uniform float timing;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
      '#include <begin_vertex>',
      'float delta=(tract-packet)/.029;',
      'float wave=mix(tide*exp(-delta*delta),.013*sin(timing*6.283+tract*19.0)*sin(tract*18.0),ileus);',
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
