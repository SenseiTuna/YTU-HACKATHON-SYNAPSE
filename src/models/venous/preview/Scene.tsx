import { useLayoutEffect, useRef, type RefObject } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Group, OrthographicCamera, Vector3 } from 'three'
import { BodyLocator } from '../BodyLocator'
import { VenousModel, venousAnchors, type VenousSection } from '../VenousModel'

export type SceneMode = VenousSection | 'body'
export interface View { yaw: number; pitch: number; zoom: number }
export const front: View = { yaw: 0, pitch: 0, zoom: 1 }
const targets = { pump:[-.46,-5.34,.26], ankle:[-.54,-7.12,.2] } as const

export const legend = {
  pump: [
    { name:'Vena poplitea (diz arkası toplardamarı)', point:venousAnchors.pump.vein },
    { name:'Valvula venosa (toplardamar kapakçığı)', point:venousAnchors.pump.valve },
    { name:'Musculus gastrocnemius (baldır kası)', point:venousAnchors.pump.muscle },
  ],
  ankle: [{ name:'Subcutis (deri altı doku)', point:venousAnchors.ankle.subcutis }],
}
interface Props {
  mode:SceneMode; position:number; view:View; traces:boolean; labels:boolean
  approach?:number; focus?:VenousSection; onReady?:()=>void
}
function Models({mode,position,view,traces,labels,approach=0,focus='pump',pins}:
  Props & {pins:RefObject<HTMLDivElement|null>}) {
  const {size,camera,invalidate}=useThree()
  const specimen=useRef<Group>(null)
  const aspect=size.width/Math.max(1,size.height)
  const body=mode==='body'
  const height=Math.max(4.85,6.85/aspect)/view.zoom
  const span=height*aspect
  const bodySpan=Math.max(13.1,11.6/aspect)
  const target=targets[focus]
  const zoomedSpan=focus==='pump'?1.9:1.25
  const rigHeight=body ? bodySpan*Math.pow(zoomedSpan/bodySpan,approach) : height
  useLayoutEffect(()=>{
    const lens=camera as OrthographicCamera
    const x=body?target[0]*approach:0
    const y=body?-2+(target[1]+2)*approach:0
    Object.assign(lens,{left:-rigHeight*aspect/2,right:rigHeight*aspect/2,top:rigHeight/2,bottom:-rigHeight/2,zoom:1})
    lens.position.set(x,y,18);lens.lookAt(x,y,0);lens.updateProjectionMatrix();lens.updateMatrixWorld()
    if(labels && mode!=='body' && specimen.current && pins.current){
      specimen.current.updateWorldMatrix(true,false)
      legend[mode].forEach(({point},i)=>{
        const p=new Vector3(...point)
        specimen.current!.localToWorld(p).project(lens)
        const marker=pins.current!.children[i] as HTMLElement
        if(marker){marker.style.left=(p.x+1)*50+'%';marker.style.top=(1-p.y)*50+'%'}
      })
    }
    invalidate()
  },[aspect,rigHeight,body,view,approach,target,span,labels,mode,camera,pins,invalidate])
  return <>
    <ambientLight intensity={.94}/>
    <hemisphereLight args={['#eef7ff','#aea1ad',.74]}/>
    <directionalLight position={[-3.8,4.6,7]} intensity={1.85}/>
    <directionalLight position={[3.5,1,-3]} intensity={1.05}/>
    {body ? <BodyLocator focus={focus}/> : (['healthy','venous'] as const).map((variant,i)=>
      <group key={variant} ref={i===1?specimen:undefined} position={[(i===0?-1:1)*span/4,0,0]} rotation={[view.pitch,view.yaw,0]}>
        {mode==='ankle' ? <VenousModel section="ankle" variant={variant}/> :
          <VenousModel section="pump" variant={variant} position={position} traces={traces}/>}
      </group>)}
  </>
}
export function Scene(props:Props) {
  const pins=useRef<HTMLDivElement>(null)
  return <>
    <Canvas orthographic frameloop="demand" dpr={[1,1.55]} camera={{near:.1,far:60,position:[0,0,18]}}
      gl={{alpha:true,antialias:true,preserveDrawingBuffer:true}} onCreated={props.onReady}
      fallback={<p>3B görünüm WebGL gerektirir. Paketteki sessiz kaydı ve karşılaştırma karelerini açabilirsiniz.</p>}>
      <Models {...props} pins={pins}/>
    </Canvas>
    <div className="pins" ref={pins} aria-hidden="true">{props.labels && props.mode!=='body' &&
      legend[props.mode].map(({name},i)=><b key={name}>{i+1}</b>)}</div>
  </>
}
