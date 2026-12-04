import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { phaseAt, phaseProgress } from '../../atlas/cardiacCycle'
import { anatomy, aortic, pulmonary, curve, type Point } from './geometry'
export { anchors } from './geometry'

export interface CongenitalModelProps {
  diseased: boolean
  /** Reference cardiac cycle, from the beginning of systole to end of diastole. */
  phase: number
  particles?: boolean
}

const shunt = curve([[.71,-.71,.11],[.46,-.65,.074],[.14,-.545,.032],[-.17,-.53,.017],[-.52,-.50,.027],[-.73,-.31,.112],[-.71,-.055,.19],...pulmonary])
const systemic = curve([[.76,-.73,.08],[.67,-.45,.13],[.52,-.08,.15],...aortic.slice(0,4)])
const lung = curve([[-.82,-.55,.077],[-.78,-.31,.14],[-.64,-.02,.20],...pulmonary])
const filling = [
  curve([[-.62,.85,-.148],[-.62,.55,-.1],[-.65,.28,-.08],[-.74,-.2,-.07],[-.6,-.69,.02]]),
  curve([[.58,.82,-.15],[.64,.51,-.10],[.66,.27,-.08],[.63,-.21,-.03],[.52,-.99,.042]])
]
const yAxis = new THREE.Vector3(0,1,0)
const tail = new THREE.SphereGeometry(1,10,8)
const tip = new THREE.ConeGeometry(1,1,10)
function Stream({path, progress, color, count, strong=false}:{path:THREE.CatmullRomCurve3;progress:number;color:string;count:number;strong?:boolean}) {
  const tails=useRef<THREE.InstancedMesh>(null)
  const heads=useRef<THREE.InstancedMesh>(null)
  const scratch=useMemo(()=>({p:new THREE.Vector3(), direction:new THREE.Vector3(), pose:new THREE.Object3D()}),[])
  useLayoutEffect(()=>{
    const {p,direction,pose}=scratch
    for(let i=0;i<count;i++){
      const t=(progress+i/count)%1
      path.getPointAt(t,p);path.getTangentAt(t,direction)
      const taper=Math.min(1,t*44,(1-t)*44)
      const radius=(strong?.025:.017)*taper
      const length=(strong?.09:.068)*taper
      pose.position.copy(p)
      pose.quaternion.setFromUnitVectors(yAxis,direction)
      pose.scale.set(radius*.68,length*.55,radius*.68)
      pose.updateMatrix()
      tails.current!.setMatrixAt(i,pose.matrix)
      pose.position.addScaledVector(direction,length*.53)
      pose.scale.set(radius,length*.58,radius)
      pose.updateMatrix()
      heads.current!.setMatrixAt(i,pose.matrix)
    }
    tails.current!.instanceMatrix.needsUpdate=true
    heads.current!.instanceMatrix.needsUpdate=true
  },[path,progress,count,strong,scratch])
  return <group>
    <instancedMesh ref={tails} args={[tail,undefined,count]} frustumCulled={false}>
      <meshBasicMaterial color={color} toneMapped={false}/>
    </instancedMesh>
    <instancedMesh ref={heads} args={[tip,undefined,count]} frustumCulled={false}>
      <meshBasicMaterial color={color} toneMapped={false}/>
    </instancedMesh>
  </group>
}
function leaflet(side:number,outer:boolean,opened:boolean){
  const p:number[]=[],ind:number[]=[]
  const cx=side>0?.69:-.69
  for(let j=0;j<=7;j++) for(let i=0;i<=24;i++){
    const u=i/24,v=j/7, arch=Math.sin(u*Math.PI)
    const spread=.265*arch,sign=outer?1:-1
    p.push(cx+sign*spread*(1-v*(opened?.32:1)),
      .32-.016*Math.cos(2*Math.PI*u)-arch*(opened?.235:.049)*v,
      -.35+u*.43)
    if(i<24 && j<7){const a=j*25+i; ind.push(a,a+1,a+25,a+1,a+26,a+25)}
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ind);g.computeVertexNormals()
  return g
}
function Valves({open}:{open:boolean}){
  const parts=useMemo(()=>[-1,1].flatMap(side=>[true,false].map(outer=>leaflet(side,outer,open))),[open])
  useEffect(()=>()=>parts.forEach(g=>g.dispose()),[parts])
  return <group>{parts.map((g,i)=><mesh key={i} name={i<2?'valva-tricuspidalis':'valva-mitralis'} geometry={g}>
    <meshStandardMaterial color="#9baaa5" side={THREE.DoubleSide} roughness={.74}/>
  </mesh>)}</group>
}

export default function CongenitalModel({diseased,phase,particles=true}:CongenitalModelProps){
  const surfaces=useMemo(()=>anatomy(diseased),[diseased])
  const material=useMemo(()=>new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.69,metalness:.08}),[])
  useEffect(()=>()=>surfaces.forEach(p=>p.geom.dispose()),[surfaces])
  useEffect(()=>()=>material.dispose(),[material])
  const position = phase === 1 ? 1 : THREE.MathUtils.euclideanModulo(phase, 1)
  const state = phaseAt(position)
  const progress=phaseProgress(position,state), pumping=state==='pumping'
  // Mild shortening keeps the tunnel, tissue, and moving marks registered.
  const tension=pumping?Math.sin(progress*Math.PI*.5):Math.cos(progress*Math.PI*.5)
  return <group name="congenital" scale={[1-.025*tension,1-.035*tension,1-.029*tension]}>
    {surfaces.map((p,i)=><mesh key={i} name={p.name} geometry={p.geom} material={material}/>)}
    <Valves open={!pumping}/>
    {particles && (pumping ? <group>
      <Stream path={systemic} progress={progress} count={15} color="#9ef2db"/>
      <Stream path={lung} progress={progress} count={9} color="#98b9db"/>
      {diseased && <Stream path={shunt} progress={progress} count={16} strong color="#ffe2a9"/>}
    </group> : filling.map((path,i)=><Stream key={i} path={path} progress={progress} count={6} color={i?'#9ef2db':'#98b9db'}/>))}
  </group>
}
