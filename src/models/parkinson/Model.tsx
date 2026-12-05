import { BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Quaternion, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { organPieces } from '../../v2/organGeometry'

type Point = [number, number, number]
export interface ModelProps { diseased: boolean; loss: number; phase: number; view: 'overview' | 'pathway' | 'terminal'; particles: boolean }
export const cameraTargets: Record<ModelProps['view'], Point> = { overview: [0,0,0], pathway: [-.70,-.15,.34], terminal: [-1.14,.57,.48] }
const point = (x:number,y:number,z:number):Point => [x,y,z]
const vector = (p:Point) => new Vector3(...p)
const curve = (...points:Point[]) => new CatmullRomCurve3(points.map(vector))
const sphere = new SphereGeometry(1,24,16)
const dot = new SphereGeometry(1,10,8)
const arrowHead = new ConeGeometry(.043,.092,10)
const arrowTrail = new CylinderGeometry(.017,.006,.11,8)
const vertical = new Vector3(0,1,0)

// Native atlas coordinates. Split each intersected triangle at the coronal plane
// to retain the posterior shell and the true cortical intersection as a contour.
const atlasBrain = organPieces.find(p=>p.id==='brain' && !p.detail)!.geometry
function cutBrain() {
  const surface = atlasBrain.index ? atlasBrain.toNonIndexed() : atlasBrain
  const pos = surface.attributes.position, tone = surface.attributes.color
  const vertices:number[]=[], colors:number[]=[], boundary:number[]=[]
  for(let i=0;i<pos.count;i+=3){
    const face = [0,1,2].map(j=>({p:new Vector3().fromBufferAttribute(pos,i+j),c:tone ? tone.getX(i+j) : 1}))
    const clipped:typeof face=[], edge:Vector3[]=[]
    for(let j=0;j<3;j++){
      const a=face[j], b=face[(j+1)%3]
      if(a.p.z<=0) clipped.push(a)
      if((a.p.z<=0)!==(b.p.z<=0)){
        const t=-a.p.z/(b.p.z-a.p.z), p=a.p.clone().lerp(b.p,t)
        clipped.push({p,c:a.c+(b.c-a.c)*t}); edge.push(p)
      }
    }
    for(let j=1;j+1<clipped.length;j++) for(const v of [clipped[0],clipped[j],clipped[j+1]]){
      vertices.push(v.p.x,v.p.y,v.p.z); colors.push(v.c,v.c,v.c)
    }
    if(edge.length===2) for(const p of edge) boundary.push(p.x,p.y,p.z)
  }
  const shell=new BufferGeometry(), rim=new BufferGeometry()
  shell.setAttribute('position',new Float32BufferAttribute(vertices,3))
  shell.setAttribute('color',new Float32BufferAttribute(colors,3)); shell.computeVertexNormals()
  rim.setAttribute('position',new Float32BufferAttribute(boundary,3))
  if(surface!==atlasBrain) surface.dispose()
  return {shell,rim}
}
const section=cutBrain()
function Tissue({at,size,color,alpha=1,tilt=0}:{at:Point;size:Point;color:string;alpha?:number;tilt?:number}){
  return <mesh geometry={sphere} position={at} scale={size} rotation={[0,0,tilt]}>
    <meshStandardMaterial color={color} transparent={alpha<1} opacity={alpha} depthWrite={alpha===1} roughness={.68}/>
  </mesh>
}
function Brain({view}:{view:ModelProps['view']}){
  const overview=view==='overview'
  return <group>
    <group position={[0,-14.1,-.10]} scale={[4.9,4.9,4]}>
      <mesh geometry={overview?atlasBrain:section.shell}><meshStandardMaterial color="#867fa8" vertexColors transparent opacity={overview?.27:.16} side={DoubleSide} depthWrite={false}/></mesh>
      <lineSegments geometry={section.rim}><lineBasicMaterial color="#aea6c8" transparent opacity={overview?.52:.37}/></lineSegments>
    </group>
    {overview && <mesh position={[0,.52,-.10]}><planeGeometry args={[4.45,3.65]}/><meshBasicMaterial color="#97b4bd" transparent opacity={.052} side={DoubleSide} depthWrite={false}/></mesh>}
    <Tissue at={[0,-1.29,-.24]} size={[.44,.53,.34]} color="#5d617e" alpha={.45}/>
    {[-1,1].map(s=><group key={s} scale={[s,1,1]}>
      <Tissue at={[-.32,-.91,-.03]} size={[.39,.44,.32]} color="#80718c" alpha={.55} tilt={-.22}/>
      <Tissue at={[-.45,-.96,.25]} size={[.37,.105,.14]} color="#605372" alpha={.90} tilt={-.26}/>
      <Tissue at={[-1.13,.54,.32]} size={[.35,.49,.22]} color="#6b94a3" alpha={.47} tilt={-.32}/>
      <Tissue at={[-.62,.81,.00]} size={[.20,.32,.20]} color="#6b94a3" alpha={.30} tilt={-.26}/>
    </group>)}
  </group>
}

const tracks=Array.from({length:7},(_,i)=>{
  const u=i/6
  const soma=point(-.71+.54*u,-.90-.19*u+.022*Math.sin(i*2),.49+.016*(i%3))
  const terminal=point(-1.40+.51*u,.44+.28*u+.052*Math.sin(i*2.3),.50+.018*(i%3))
  const axon=curve(soma,point(soma[0]-.04,-.64,.47),point(-.80+.36*u,-.25,.38+.055*u),point(-1.18+.53*u,.16,.45),terminal)
  const collaterals=[-1,1].map((side,j)=>{
    const tip=point(terminal[0]+side*(.044+.018*u),terminal[1]+.082+.015*j,terminal[2]+.014*side)
    return {tip,geo:new TubeGeometry(curve(terminal,point(terminal[0]+side*.045,terminal[1]+.033,tip[2]),tip),9,.011,6,false)}
  })
  const dendrites=[-1,1].map(side=>{
    const end=point(soma[0]+side*(.064+.03*u),soma[1]-.115-.014*(i%2),soma[2]+side*.018)
    return new TubeGeometry(curve(soma,point(soma[0]+side*.029,soma[1]-.055,soma[2]),end),8,.010,6,false)
  })
  return {soma,terminal,axon,shaft:new TubeGeometry(axon,48,.014,8,false),collaterals,dendrites}
})
const dropout=[1,4,0,5,3]
function Pathway({diseased,loss,phase,particles}:ModelProps){
  const removed=new Set(diseased?dropout.slice(0,Math.floor(Math.min(1,Math.max(0,loss))*dropout.length+.00001)):[])
  const t=Math.min(1,Math.max(0,phase))
  const travelling=t<.70, release=Math.min(1,Math.max(0,(t-.70)/.30))
  return <group>{tracks.map(({soma,axon,shaft,collaterals,dendrites},i)=>{
    if(removed.has(i))return null
    const progress=Math.min(1,t/.70)
    const impulse=axon.getPointAt(progress)
    const direction=new Quaternion().setFromUnitVectors(vertical,axon.getTangentAt(progress))
    return <group key={i}>
      <mesh geometry={shaft}><meshStandardMaterial color="#75d3bf" roughness={.52}/></mesh>
      {dendrites.map((g,j)=><mesh geometry={g} key={j}><meshStandardMaterial color="#d09770"/></mesh>)}
      <Tissue at={soma} size={[.047,.058,.047]} color="#e6a275" tilt={-.3}/>
      <mesh geometry={dot} position={[soma[0],soma[1],soma[2]+.041]} scale={.019}><meshBasicMaterial color="#653f40"/></mesh>
      {particles && travelling && (progress<.025 ?
        <mesh position={[soma[0],soma[1],soma[2]+.04]} geometry={dot} scale={.032}><meshBasicMaterial color="#fff9d5"/></mesh> :
        <group position={impulse} quaternion={direction}>
          <mesh position={[0,-.07,.02]} geometry={arrowTrail}><meshBasicMaterial color="#a4dadb"/></mesh>
          <mesh position={[0,.008,.02]} geometry={arrowHead}><meshBasicMaterial color="#f3ffef"/></mesh>
        </group>)}
      {collaterals.map(({tip,geo},j)=><group key={j}>
        <mesh geometry={geo}><meshStandardMaterial color="#8ce5cb"/></mesh>
        <Tissue at={tip} size={[.026,.030,.024]} color="#a5e9c5"/>
        {particles && !travelling && [0,1,2].map((k)=>{
          const a=.26+k*1.22+j*.65+i*.13, distance=.028+.14*release
          return <mesh key={k} geometry={dot} position={[tip[0]+distance*Math.cos(a),tip[1]+distance*Math.sin(a),tip[2]+.012+.034*release]} scale={.020+.005*Math.sin(Math.PI*release)}>
            <meshBasicMaterial color="#ffd175" transparent opacity={1-.40*release}/>
          </mesh>
        })}
      </group>)}
    </group>
  })}</group>
}
export function anchors({view}:ModelProps):{label:string;point:Point}[] {
  const cortex={label:'Cortex cerebri (beyin kabuğu)',point:point(-1.63,1.47,-.10)}
  const midbrain={label:'Mesencephalon (orta beyin)',point:point(.29,-1.06,.22)}
  const source={label:'Substantia nigra pars compacta (kara cevherin kompakt kısmı)',point:tracks[2].soma}
  const target={label:'Striatum (çizgili cisim)',point:point(-.62,.89,.16)}
  const putamen={label:'Putamen (putamen)',point:point(-1.40,.56,.43)}
  const tips={label:'Nigrostriatal akson uçları',point:tracks[2].collaterals[0].tip}
  if(view==='terminal')return [putamen,tips]
  return view==='overview'?[cortex,midbrain,source,target,putamen]:[source,putamen,tips]
}
export default function Model(props:ModelProps){return <group><Brain view={props.view}/><Pathway {...props}/></group>}
