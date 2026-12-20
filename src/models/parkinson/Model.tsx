import { BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Quaternion, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { dissect, tone } from '../epilepsy/atlas'
import nuclei from './nuclei.json'

type Point = [number, number, number]
export interface ModelProps { diseased: boolean; loss: number; phase: number; view: 'overview' | 'pathway' | 'terminal'; particles: boolean }
export const cameraTargets: Record<ModelProps['view'], Point> = { overview: [0,0,0], pathway: [-.90,-.24,.18], terminal: [-1.29,.24,.39] }
const point = (x:number,y:number,z:number):Point => [x,y,z]
const vector = (p:Point) => new Vector3(...p)
const curve = (...points:Point[]) => new CatmullRomCurve3(points.map(vector))
const sphere = new SphereGeometry(1,24,16)
const dot = new SphereGeometry(1,10,8)
const arrowHead = new ConeGeometry(.031,.072,10)
const arrowTrail = new CylinderGeometry(.011,.004,.079,8)
const vertical = new Vector3(0,1,0)

// Native atlas coordinates. Split each intersected triangle at the coronal plane
// to retain the posterior shell and the true cortical intersection as a contour.
const world=(x:number,y:number,z:number):Point=>[x*.05,y*.05,z*.05]
const select=dissect(nuclei,world)
const atlasBrain=tone(select(id=>id>=133&&id<=174||id>=266&&id<=307),()=>'#dcd0c6',()=>1)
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
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={.23} transparent={alpha<1} opacity={alpha} depthWrite={alpha===1} roughness={.68}/>
  </mesh>
}
// Real bilateral HRA nuclei in the same anterior view (+X patient left).
const layers=[
  ['Corpus callosum',[120,253],'#d4c4a5',.195],
  ['Thalamus',[97,232],'#968198',.26],
  ['Mesencephalon',[177,311,312,342,345,347,183,184,318,319],'#9c8291',.22],
  ['Nucleus ruber',[309,346],'#be7a65',.32],
  ['Crus cerebri',[178,313],'#c7b39a',.16],
  ['Nucleus subthalamicus',[340,349],'#d19e6b',.33],
  ['Pallidum internum',[82,217],'#daba83',.33],
  ['Pallidum externum',[81,216],'#bba284',.38],
  ['Nucleus caudatus',[76,77,78,211,212,213],'#71a3b0',.46],
  ['Nucleus accumbens',[80,215],'#6fa499',.43],
  ['Putamen',[79,214],'#569e98',.40],
  ['Substantia nigra',[176,310],'#87503c',.32],
] as const
const anatomy=layers.map(([name,ids,color,opacity])=>{
  const set=new Set<number>(ids)
  return {name,opacity,geometry:tone(select(id=>set.has(id)),()=>color,()=>1)}
})
function Brain({view}:{view:ModelProps['view']}){
  const overview=view==='overview'
  return <group>
    <group name="Sectio coronalis">
      <mesh geometry={section.shell} renderOrder={-20}>
        <meshStandardMaterial color="#8e888b" vertexColors transparent opacity={overview?.31:.071} side={DoubleSide} depthWrite={false}/>
      </mesh>
      <lineSegments geometry={section.rim} renderOrder={-19}><lineBasicMaterial color="#beb8ad" transparent opacity={overview?.5:.16} depthWrite={false}/></lineSegments>
    </group>
    {anatomy.map(({geometry,name,opacity},i)=>
      <mesh key={name} name={name} geometry={geometry} renderOrder={-15+i}>
        <meshStandardMaterial vertexColors transparent opacity={opacity} roughness={.76} depthWrite={false}/>
      </mesh>)}
  </group>
}

// Interior samples in millimetres, checked against the right nigra and
// putamen with anterior/posterior ray intersections. SNpc is represented
// by the dorsal row of neurons, not a separately segmented HRA subregion.
const origin:Point[]=[[-13,-15,-0.2],[-12,-15.8,-1.5],[-11,-16.3,-0.6],[-10,-17.2,1],[-9,-17.7,1.6],[-8,-18.6,2.4],[-6.9,-19.2,3.5]]
const destination:Point[]=[[-30,1.8,4],[-28.7,3.4,1.2],[-27,1.3,4.8],[-26,4.9,6.2],[-24.5,2.8,8.8],[-23.1,5.2,12],[-21.6,3.1,17]]
const tracks=origin.map((start,i)=>{
  const u=i/6,soma=world(...start),terminal=world(...destination[i])
  const axon=curve(soma,world(start[0]-.5,-13.7+u,4+5*u),
    world(-14.6+6*u,-10.4+u,9+7*u),world(-19.3+6.2*u,-7.6,10+11*u),
    world(-25+6.6*u,-4.9,7+14*u),world(destination[i][0]+1.5,-2.42,4+14*u),terminal)
  const collaterals=[-1,1].map(side=>{
    const tip=point(terminal[0]+side*.0415,terminal[1]+.056,terminal[2])
    const fork=point(terminal[0]+side*.026,terminal[1]+.028,terminal[2]-.014)
    const branch=curve(terminal,fork,tip)
    const varicosities=[.28,.65].map(t=>branch.getPointAt(t))
    return {tip,geo:new TubeGeometry(branch,12,.006,6,false),varicosities}
  })
  const dendrites=[-1,1].flatMap(side=>{
    const node=point(soma[0]+side*.026,soma[1]-.047,soma[2]-.018)
    return [new TubeGeometry(curve(soma,point(soma[0]+side*.013,soma[1]-.019,soma[2]+.008),node),8,.006,6,false),
      ...[-1,1].map(dir=>new TubeGeometry(curve(node,point(node[0]+side*.012,node[1]-.021,node[2]+dir*.016),
        point(node[0]+side*.023+dir*.017,node[1]-.037,node[2]+dir*.028)),7,.0036,5,false))]
  })
  return {soma,terminal,axon,shaft:new TubeGeometry(axon,72,.009,8,false),collaterals,dendrites}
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
      <mesh geometry={shaft}><meshStandardMaterial color="#79d3c7" emissive="#185045" roughness={.52}/></mesh>
      {dendrites.map((g,j)=><mesh geometry={g} key={j}><meshStandardMaterial color="#d09770"/></mesh>)}
      <Tissue at={soma} size={[.027,.036,.026]} color="#e6a275" tilt={-.3}/>
      <mesh geometry={dot} position={[soma[0],soma[1],soma[2]+.024]} scale={.011}><meshBasicMaterial color="#653f40"/></mesh>
      {particles && travelling && (progress<.025 ?
        <mesh position={[soma[0],soma[1],soma[2]+.04]} geometry={dot} scale={.021}><meshBasicMaterial color="#fff9d5"/></mesh> :
        <group position={impulse} quaternion={direction}>
          <mesh position={[0,-.07,.02]} geometry={arrowTrail}><meshBasicMaterial color="#a4dadb"/></mesh>
          <mesh position={[0,.008,.02]} geometry={arrowHead}><meshBasicMaterial color="#f3ffef"/></mesh>
        </group>)}
      {collaterals.map(({tip,geo,varicosities},j)=><group key={j}>
        <mesh geometry={geo}><meshStandardMaterial color="#8ce5cb"/></mesh>
        {varicosities.map((v,k)=><Tissue key={k} at={v.toArray()} size={[.011,.012,.01]} color="#a5e9c5"/>)}
        <Tissue at={tip} size={[.017,.02,.017]} color="#a5e9c5"/>
        {particles && !travelling && [0,1,2].map((k)=>{
          const a=.26+k*1.22+j*.65+i*.13, distance=.019+.071*release
          return <mesh key={k} geometry={dot} position={[tip[0]+distance*Math.cos(a),tip[1]+distance*Math.sin(a),tip[2]+.012+.034*release]} scale={.013+.004*Math.sin(Math.PI*release)}>
            <meshBasicMaterial color="#ffd175" transparent opacity={1-.40*release}/>
          </mesh>
        })}
      </group>)}
    </group>
  })}</group>
}
export function anchors({view}:ModelProps):{label:string;point:Point}[] {
  const cortex={label:'Cortex cerebri (beyin kabuğu)',point:world(-50,38,0)}
  const midbrain={label:'Mesencephalon (orta beyin)',point:world(6,-16,-6)}
  const source={label:'Substantia nigra pars compacta (kara cevherin kompakt kısmı)',point:tracks[2].soma}
  const target={label:'Striatum (çizgili cisim)',point:world(-13,12,26)}
  const putamen={label:'Putamen (putamen)',point:world(-28,7,10)}
  const tips={label:'Nigrostriatal akson uçları',point:tracks[2].collaterals[0].tip}
  if(view==='terminal')return [putamen,tips]
  return view==='overview'?[cortex,midbrain,source,target,putamen]:[source,putamen,tips]
}
export default function Model(props:ModelProps){return <group><Brain view={props.view}/><Pathway {...props}/></group>}
