import { useEffect, useMemo } from 'react'
import { BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, Quaternion, Vector3 } from 'three'
import { getFailureCycle } from './timing'
import { papillaryRoot, vesselLine } from './ventricle'

type Point = [number,number,number]
type Variant = 'healthy' | 'failure'
interface Props {position: number; variant: Variant; monochrome: boolean; particles: boolean}
const vec = (p: Point) => new Vector3(...p)
const curve = (...points: Point[]) => new CatmullRomCurve3(points.map(vec))
const aorta=curve([-.48,.59,.12],[-.48,.80,.12],[-.56,1.19,.09],[-.57,1.50,.04],[-.45,1.69,-.02],[-.17,1.77,-.08],[.12,1.69,-.17],[.30,1.48,-.30])
const leftAtrium=curve([.34,.59,.12],[.34,.80,.12],[.4,1.04,.10],[.39,1.30,.08],[.33,1.51,.05])
const arterialRadius=(t:number)=>.246-.073*t+.03*Math.exp(-((t-.12)**2)/.004)
const atrialRadius=(t:number)=>t<.48 ? .452+.08*Math.sin(t/.48*Math.PI/2) : .532*Math.sqrt(Math.max(.000001,1-((t-.48)/.52)**2))
const base=(t:number)=>new Vector3(-.78+1.62*t,.46,.12-.656*Math.sqrt(Math.max(0,1-(2*t-1)**2)))
const channel=(x:number,left:number,right:number)=> Math.sqrt(Math.max(0,1-((2*x-left-right)/(right-left))**2))*(right-left)/2

function grid(sample:(u:number,v:number)=>Vector3,rows=40,cols=26) {
  const vertices:number[]=[], indices:number[]=[]
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    vertices.push(...sample(i/rows,j/cols).toArray())
    if(i<rows&&j<cols){const a=i*(cols+1)+j,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1)}
  }
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals()
  return g
}

function sweptVessel(path:CatmullRomCurve3,radius:(t:number)=>number,thickness:number){
  function p(u:number,v:number,wall:number) {
    const c=path.getPoint(u),tan=path.getTangent(u)
    const n=new Vector3(-tan.y,tan.x,0).normalize()
    const r=radius(u)+thickness*wall
    return c.addScaledVector(n,r*Math.cos(v*Math.PI)).add(new Vector3(0,0,-r*Math.sin(v*Math.PI)))
  }
  return {outside:grid((u,v)=>p(u,v,1)),inside:grid((u,v)=>p(u,v,0)),
    lips:[0,1].map(edge=>grid((u,v)=>p(u,edge,v),42,3)),
    mouth:grid((u,v)=>p(1,u,v),26,3)}
}

const arterialTree = [
  {path:curve([-.47,1.78,-.33],[-.56,1.93,-.33],[-.64,2.02,-.34]),r:.092},
  {path:curve([-.28,1.87,-.34],[-.29,2.00,-.34],[-.30,2.12,-.34]),r:.072},
  {path:curve([-.08,1.86,-.34],[-.01,2.00,-.34],[.05,2.10,-.34]),r:.072},
]
const pulmonaryVeins=[
  {path:curve([.72,1.22,-.48],[.90,1.30,-.49],[1.01,1.35,-.50]),r:.083},
  {path:curve([.81,1.04,-.46],[.98,1.11,-.47],[1.07,1.12,-.48]),r:.064},
]
const geo = {
  aorta:sweptVessel(aorta,arterialRadius,.057),
  atrium:sweptVessel(leftAtrium,atrialRadius,.047),
  branches:[...arterialTree,...pulmonaryVeins].map(({path,r})=>sweptVessel(path,()=>r,.025)),
  // A common basal vestibule joins the ventricular cavity to two separate orifices.
  vestibule:grid((u,v)=>{
    const x=-.726+1.518*u
    const depth=Math.max(channel(x,-.726,-.234),channel(x,-.112,.792))
    return base(u).lerp(new Vector3(x,.59,.12-depth),v)
  },92,8),
  basalBlood:grid((u,v)=>new Vector3(
    (-.78+1.62*u)*(1-v)+(-.726+1.518*u)*v,
    .46+.135*v, .12-1.62*(.025+.052*Math.pow(Math.sin(Math.PI*u),.65))-.012*v
  ),52,6),
  basalFaces:[[-1.00,-.78,-.783,-.726],[.84,1.06,.792,.839]].map(([b0,b1,t0,t1])=>
    grid((u,v)=>new Vector3(b0+(b1-b0)*u,.46,.12).lerp(new Vector3(t0+(t1-t0)*u,.59,.12),v),12,4)),
  fibrousBridge:grid((u,v)=>new Vector3(-.234+.122*u,.59+.027*Math.sin(Math.PI*u)*v,.12-.04*v),16,6),
}

function Wall({shell,tissue,dark,skin}:{shell:typeof geo.aorta;tissue:string;dark:string;skin:string}){
  return <>
    <mesh geometry={shell.outside}><meshStandardMaterial color={skin} roughness={.62} side={DoubleSide}/></mesh>
    <mesh geometry={shell.inside}><meshStandardMaterial color={dark} roughness={.58} side={DoubleSide}/></mesh>
    {[...shell.lips,shell.mouth].map((g,i)=><mesh key={i} geometry={g}><meshStandardMaterial color={tissue} roughness={.72} side={DoubleSide}/></mesh>)}
  </>
}

// Curved leaflets have an annular hinge and a free edge that meets its mate in closure.
function cusp(x:number,edge:number,tip:number,y:number,open:number,aortic:boolean){
  const direction=Math.sign(edge-x),travel=Math.abs(edge-x)
  const tipX=x+direction*travel*open*.83
  const tipY=tip+open*(aortic?.17:-.28)
  return grid((u,v)=>new Vector3(
    edge+(tipX-edge)*u,
    y+(tipY-y)*u+(aortic?-.05:.045)*Math.sin(Math.PI*u)
      + .08*Math.sin(Math.PI*v)*(.32+.68*Math.sin(Math.PI*u)) + .038*v,
    .14-.21*v+.04*Math.sin(Math.PI*u)*(1-v)
  ),14,5)
}
const outflow=curve([-.10,-.42,-.22],[-.30,.14,-.17],[-.48,.58,-.02],[-.49,.88,.005],[-.57,1.38,-.02],[-.42,1.68,-.05],[-.12,1.77,-.10],[.23,1.56,-.21])
const inflow=curve([.46,1.20,-.16],[.40,.92,-.13],[.34,.60,-.03],[.31,.22,-.06],[.25,-.44,-.16])
const yAxis=new Vector3(0,1,0)
function Trace({track,t,color}:{track:CatmullRomCurve3;t:number;color:string}){
  const head=track.getPoint(t),tail=track.getPoint(Math.max(0,t-.048))
  const delta=head.clone().sub(tail), length=delta.length()
  const q=new Quaternion().setFromUnitVectors(yAxis,delta.normalize())
  return <group><mesh position={head}><sphereGeometry args={[.026,10,8]}/><meshBasicMaterial color={color}/></mesh>
    {length>.001 && <mesh position={head.clone().lerp(tail,.5)} quaternion={q} scale={[.010,length,.010]}>
      <cylinderGeometry args={[1,.32,1,8]}/><meshBasicMaterial color={color}/></mesh>}</group>
}
export function BasalStructures({position,variant,monochrome,particles}:Props){
  const s=getFailureCycle(position)
  const tissue=monochrome?'#acacac':'#af89a0',skin=monochrome?'#777777':'#795d77',dark=monochrome?'#383838':'#224451'
  const palette={tissue,dark,skin}
  const leaves=useMemo(()=>[
    cusp(-.48,-.726,.56,.60,s.aorticAperture,true),cusp(-.48,-.234,.56,.60,s.aorticAperture,true),
    cusp(.34,-.112,.48,.60,s.mitralAperture,false),cusp(.34,.792,.48,.60,s.mitralAperture,false),
  ],[s.aorticAperture,s.mitralAperture])
  const amount=s.contraction*(variant==='healthy'?1:.34)
  const muscles=useMemo(()=>[-1,1].map(sign=>{
    const root=papillaryRoot(sign,amount)
    const tip=new Vector3(.18+sign*(.25-.09*amount),-.32+.1*amount,-.22+.11*amount)
    const axis=tip.clone().sub(root)
    const pose=new Quaternion().setFromUnitVectors(yAxis,axis.clone().normalize())
    return {tip,pose,center:root.lerp(tip,.45),radius:axis.length()*.55}
  }),[amount])
  const chordae=useMemo(()=>muscles.flatMap(({tip},index)=>leaves.slice(2).map(leaf=>{
    // Sample the two moving free margins in the same commissural sector.
    const vertex=leaf.getAttribute('position')
    const end=new Vector3().fromBufferAttribute(vertex,vertex.count-(index===0?2:5))
    return vesselLine([end,tip.clone().lerp(end,.5),tip],.008,15)
  })),[leaves,muscles])
  useEffect(()=>()=>leaves.forEach(g=>g.dispose()),[leaves])
  useEffect(()=>()=>chordae.forEach(g=>g.dispose()),[chordae])
  const eject=s.aorticAperture>.05, fill=s.mitralAperture>.05
  const count=eject && variant==='failure'?3:6
  return <group name="basis-cordis">
    <group name="aorta"><Wall shell={geo.aorta} {...palette}/></group>
    <group name="atrium-sinistrum"><Wall shell={geo.atrium} {...palette}/></group>
    {geo.branches.map((g,i)=><Wall key={i} shell={g} {...palette}/>)}
    <mesh geometry={geo.vestibule}><meshStandardMaterial color={dark} side={DoubleSide}/></mesh>
    <mesh name="basal-blood-pool" geometry={geo.basalBlood} renderOrder={2}>
      <meshPhysicalMaterial color={monochrome?'#b7b7b7':'#529398'} transparent opacity={.63} depthWrite={false}
        roughness={.27} clearcoat={.45} side={DoubleSide}/></mesh>
    {[...geo.basalFaces,geo.fibrousBridge].map((g,i)=><mesh key={i} geometry={g}><meshStandardMaterial side={DoubleSide} color={tissue}/></mesh>)}
    {leaves.map((g,i)=><mesh key={i} name={i<2?'valva-aortae':'valva-mitralis'} geometry={g}>
      <meshStandardMaterial color={monochrome?'#cecece':'#ceb6ba'} roughness={.54} side={DoubleSide}/></mesh>)}
    {chordae.map((g,i)=><mesh key={i} geometry={g} name="chordae-tendineae">
      <meshStandardMaterial color={monochrome?'#828282':'#938090'}/></mesh>)}
    {muscles.map(({center,pose,radius},i)=><mesh key={i} name="musculus-papillaris"
      position={center} quaternion={pose} scale={[.065,radius,.075]}>
      <sphereGeometry args={[1,16,16]}/><meshStandardMaterial color={dark} roughness={.68}/>
    </mesh>)}
    {particles && (eject||fill) && Array.from({length:count},(_,i)=><Trace key={i} track={eject?outflow:inflow} t={((eject?s.ejection:s.filling)+i/count)%1}
      color={monochrome?'#ededed':'#b7f3db'}/>)}
  </group>
}
