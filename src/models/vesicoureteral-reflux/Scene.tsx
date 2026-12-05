import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { Euler, MathUtils, OrthographicCamera, Vector3 } from 'three';

import { Model, anchorsFor } from './Model';

export type Extent = 'mild' | 'upper';
export interface Frame { progress:number; extent:Extent }
export interface Orbit { yaw:number; pitch:number; zoom:number }
interface Props extends Frame {
  variant:'healthy'|'diseased'; orbit:Orbit; onOrbit:(value:Orbit)=>void; labels:boolean;
}



type Mark = {x:number;y:number;label:string;id:string};

function cameraPose(orbit:Orbit, progress:number) {
  const t = MathUtils.smoothstep(progress, .17, .38) * (1 - MathUtils.smoothstep(progress, .85, .97));
  return new Euler(.04 + .08*t + orbit.pitch, .14*t + orbit.yaw, 0, 'YXZ');
}

function Projection({orbit,labels,annotate,variant,extent,progress}: Pick<Props,'orbit'|'labels'|'variant'|'extent'|'progress'> & {annotate:(marks:Mark[])=>void}) {
  const {camera,size,invalidate} = useThree();
  useLayoutEffect(()=>{
    const lens=camera as OrthographicCamera;
    const span=Math.max(6.1,5.4*size.height/size.width)/orbit.zoom;
    lens.top=span/2; lens.bottom=-span/2;
    lens.right=span*size.width/size.height/2; lens.left=-lens.right;
    lens.updateProjectionMatrix(); lens.updateMatrixWorld(); invalidate();
    if(labels) annotate(anchorsFor({variant,extent,progress}).map(({id,label,position})=>{
      const p=new Vector3(...position).applyEuler(cameraPose(orbit,progress)).project(lens);
      return {id,label,x:(p.x+1)*50,y:(1-p.y)*50};
    }));
  },[camera,size.width,size.height,variant,extent,progress,orbit,labels,annotate,invalidate]);
  return null;
}

export function Scene({variant,extent,progress,labels,orbit,onOrbit}:Props) {
  const node=useRef<HTMLDivElement>(null);
  const live=useRef(orbit);
  live.current=orbit;
  const pointers=useRef(new Map<number,[number,number]>());
  const [marks,setMarks]=useState<Mark[]>([]);
  useEffect(()=>{
    const element=node.current;
    if(!element)return;
    const wheel=(e:WheelEvent)=>{
      e.preventDefault();
      const next={...live.current,zoom:MathUtils.clamp(live.current.zoom*Math.exp(-e.deltaY*.0013),.65,2.2)};
      live.current=next; onOrbit(next);
    };
    element.addEventListener('wheel',wheel,{passive:false});
    return ()=>element.removeEventListener('wheel',wheel);
  },[onOrbit]);
  function move(e:PointerEvent<HTMLDivElement>) {
    const last=pointers.current.get(e.pointerId);
    if(!last)return;
    pointers.current.set(e.pointerId,[e.clientX,e.clientY]);
    const other=[...pointers.current].find(([id])=>id!==e.pointerId)?.[1];
    const current=live.current;
    const next=other?{...current,zoom:MathUtils.clamp(current.zoom*Math.hypot(e.clientX-other[0],e.clientY-other[1])/Math.max(1,Math.hypot(last[0]-other[0],last[1]-other[1])),.65,2.2)}
      :{...current,yaw:current.yaw+(e.clientX-last[0])*.009,pitch:MathUtils.clamp(current.pitch+(e.clientY-last[1])*.006,-.95,.95)};
    live.current=next; onOrbit(next);
  }
  const props={variant,extent,progress};
  return <div ref={node} className="scan-scene" onPointerDown={e=>{
      if(e.button!==0)return;
      e.currentTarget.setPointerCapture(e.pointerId); pointers.current.set(e.pointerId,[e.clientX,e.clientY]);
    }} onPointerMove={move} onLostPointerCapture={e=>pointers.current.delete(e.pointerId)}>
    <Canvas orthographic camera={{position:[0,0,25],manual:true,near:.1,far:150}} frameloop="demand" dpr={[1,1.5]}>
      <Projection orbit={orbit} {...props} labels={labels} annotate={setMarks}/>
      <hemisphereLight args={['#e6fff3','#53567c',1.55]}/>
      <directionalLight position={[-3,4,6]} intensity={2.2} color="#e9fff8"/>
      <directionalLight position={[4,1,-2]} intensity={1.8} color="#b7c7f3"/>
      <group rotation={cameraPose(orbit,progress)}><Model {...props}/></group>
    </Canvas>
    {labels&&<svg className="annotation" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Anatomi etiketleri">
      {marks.map((m,i)=><line key={m.id} x1={m.x} y1={m.y} x2={i%2?65:4} y2={20+i*15} vectorEffect="non-scaling-stroke"/>)}
    </svg>}
    {labels&&marks.map((m,i)=><span className="anchor-name" key={m.id} style={{left:(i%2?63:2)+'%',top:(19+i*15)+'%'}}>{m.label}</span>)}
  </div>;
}
