import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { anchors, branches, inlet, open, seatFraction, shell, target, territory, vessel } from './geometry'
export { anchors }
export const lodgingPhase = .55

export interface StrokeModelProps {
  diseased: boolean
  /** Normalized time in the embolic event, with impaction at .55. */
  phase: number
  particles?: boolean
}
const wallMaterial=new T.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:false,side:T.FrontSide,
  vertexShader:'varying float rim; void main(){vec4 v=modelViewMatrix*vec4(position,1.);rim=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz))),1.4);gl_Position=projectionMatrix*v;}',
  fragmentShader:'varying float rim;void main(){gl_FragColor=vec4(mix(vec3(.52,.12,.092),vec3(.97,.54,.38),rim),.61+.37*rim);}',
})
const vesselData=[
  {name:'Arteria carotis interna – arteria cerebri media',path:inlet,a:.103,b:.069},
  {name:'Ramus corticalis superior',path:target,a:.072,b:.021},
  {name:'Ramus corticalis vicinus',path:open,a:.067,b:.025},
  ...branches.map(({path,fine},i)=>({name:'Ramulus corticalis '+(i+1),path,a:fine?.017:.031,b:fine?.007:.013})),
].map(({name,path,a,b})=>({name,path,geometry:vessel(path,a,b)}))
const bead=new T.SphereGeometry(1,12,9)
const blood=new T.MeshBasicMaterial({color:'#ffdfae',toneMapped:false,depthTest:false,transparent:true,depthWrite:false})
const beadMatrices=new T.Object3D()
const axis=new T.Vector3(0,1,0)
function Traces({path,phase,count,size,stop=1,drain=0}:{path:T.CatmullRomCurve3;phase:number;count:number;size:number;stop?:number;drain?:number}){
 const ref=useRef<T.InstancedMesh>(null)
 useLayoutEffect(()=>{
  const mesh=ref.current
  if(!mesh)return
  for(let i=0;i<count;i++){
   const t=(i/count+phase*1.6)%1
   const r=t>stop && (t-stop)/(1-stop+1e-6)<drain?0:size
   beadMatrices.position.copy(path.getPointAt(t))
   beadMatrices.quaternion.setFromUnitVectors(axis,path.getTangentAt(t))
   beadMatrices.scale.set(r,r*1.85,r)
   beadMatrices.updateMatrix();mesh.setMatrixAt(i,beadMatrices.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
 },[path,phase,count,size,stop,drain])
 return <instancedMesh ref={ref} args={[bead,blood,count]} frustumCulled={false} renderOrder={3}/>
}
const embolus=new T.IcosahedronGeometry(1,2)
for(let i=0;i<embolus.attributes.position.count;i++){
 const p=new T.Vector3().fromBufferAttribute(embolus.attributes.position,i)
 p.multiplyScalar(1+.09*Math.sin(5*p.x+3*p.z)*Math.cos(7*p.y))
 embolus.attributes.position.setXYZ(i,p.x,p.y,p.z)
}
embolus.computeVertexNormals()
const perfused=new T.Color('#c69d8a'),reduced=new T.Color('#665879'),edge=new T.Color('#99889c')
const baseColors=shell.attributes.color
const weights=Array.from({length:baseColors.count},(_,i)=>{
 const p=shell.attributes.position
 return p.getZ(i)>.03?territory(p.getX(i),p.getY(i),p.getZ(i)):0
})
function Cortex({loss}:{loss:number}){
 const g=useMemo(()=>shell.clone(),[])
 useLayoutEffect(()=>{
 const c=g.attributes.color,tmp=new T.Color()
 for(let i=0;i<c.count;i++){
   tmp.fromBufferAttribute(baseColors,i)
   const w=weights[i]
   tmp.lerp(perfused,w*.2*(1-loss)).lerp(edge,Math.sqrt(w)*.62*loss).lerp(reduced,w*.91*loss*loss)
   c.setXYZ(i,tmp.r,tmp.g,tmp.b)
 }
 c.needsUpdate=true
 },[g,loss])
 return <mesh name="Cortex cerebri sinister" geometry={g} renderOrder={0}><meshStandardMaterial vertexColors roughness={.87}/></mesh>
}
export default function StrokeModel({diseased,phase,particles=true}:StrokeModelProps){
 // The lateral projection exposes M1 through the opercula. Restore depth
 // testing when the specimen is turned towards the medial surface.
 const clot=useRef<T.MeshStandardMaterial>(null)
 useFrame(({camera})=>{
   const occlude=camera.position.z<4
   wallMaterial.depthTest=blood.depthTest=occlude
   if(clot.current)clot.current.depthTest=occlude
 })
 const time=T.MathUtils.clamp(phase,0,1),seated=diseased && time>=lodgingPhase
 const drain=seated?T.MathUtils.clamp((time-lodgingPhase)/.043,0,1):0
 const loss=diseased?T.MathUtils.smoothstep(time,.555,.74):0
 const travel=T.MathUtils.clamp(time/lodgingPhase,0,1)*(inlet.getLength()+seatFraction*target.getLength())
 const inTrunk=travel<=inlet.getLength()
 const curve=inTrunk?inlet:target
 const t=T.MathUtils.clamp(inTrunk?travel/inlet.getLength():(travel-inlet.getLength())/target.getLength(),0,1)
 const clotPoint=curve.getPointAt(t),q=new T.Quaternion().setFromUnitVectors(axis,curve.getTangentAt(t))
 return <group name="stroke">
  <Cortex loss={loss}/>
  {vesselData.map(({name,geometry})=><mesh key={name} name={name} geometry={geometry} material={wallMaterial} renderOrder={2}/>)}
  {diseased && <mesh name="Embolus" geometry={embolus} position={clotPoint} quaternion={q} scale={[.065,.107,.065]} renderOrder={4}>
    <meshStandardMaterial ref={clot} transparent depthTest={false} opacity={1} color="#742142" emissive="#531127" emissiveIntensity={.43} roughness={.7} flatShading/>
  </mesh>}
  {particles && <group name="Fluxus sanguinis">
   <Traces path={inlet} phase={time} count={12} size={.023}/>
   <Traces path={open} phase={time} count={11} size={.02}/>
   <Traces path={target} phase={time} count={9} size={.019} stop={seated?seatFraction-.05:1} drain={drain}/>
   {branches.map(({path,affected,fine},i)=><Traces key={i} path={path} phase={time} count={5} size={fine?.006:.01} stop={affected&&seated?-.001:1} drain={drain}/>)}
  </group>}
 </group>
}
