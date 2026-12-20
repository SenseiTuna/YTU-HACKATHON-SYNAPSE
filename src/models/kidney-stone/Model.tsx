import { useEffect, useMemo } from 'react'
import { CatmullRomCurve3, DoubleSide, ExtrudeGeometry, Shape, BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'

type Point = [number, number, number]
export interface ModelProps { diseased: boolean; movement: number; dilation: number; flow: number; view: 'overview' | 'section'; particles: boolean }
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const curve = (points: Point[]) => new CatmullRomCurve3(points.map(p => new Vector3(...p)))
// Left on screen is the patient's right kidney. Each spline joins exactly at its endpoints.
const upper: Point[] = [[-1.65,1.53,.32],[-1.5,1.39,.32],[-1.3,1.13,.32],[-1.09,.96,.32]]
const middle: Point[] = [[-1.76,.82,.32],[-1.5,.86,.32],[-1.3,.9,.32],[-1.09,.96,.32]]
const lower: Point[] = [[-1.62,.21,.32],[-1.42,.39,.32],[-1.25,.69,.32],[-1.09,.96,.32]]
const outlet: Point[] = [[-1.09,.96,.32],[-.91,.75,.32],[-.82,.49,.32],[-.77,.19,.32],[-.7,-.38,.32],[-.56,-1.08,.24],[-.51,-1.58,.072],[-.39,-1.91,.038],[-.24,-2.075,.011]]
const cUpper = curve(upper), cOutlet = curve(outlet)
// Cancel the higher left kidney's vertical offset distally. Both ureters
// approach the posteroinferior bladder wall and terminate at the trigone.
const cLeftOutlet = curve(outlet.map(([x,y,z],i):Point=>[x,y-.10*clamp((i-2)/4),z]))
const tracts = [upper,middle,lower]
const cTracts = tracts.map(curve)
const kidneyShape = (() => {
 const s = new Shape(); s.moveTo(-1.03,1.64); s.bezierCurveTo(-1.24,2.16,-2.06,2.13,-2.21,1.5); s.bezierCurveTo(-2.4,.8,-2.15,.08,-1.73,-.03); s.bezierCurveTo(-1.38,-.13,-1.03,.13,-.99,.53); s.bezierCurveTo(-1.34,.69,-1.34,1.15,-1.03,1.64); return s
})()
const impact = .26
const smooth = (n:number) => clamp(n)**2*(3-2*clamp(n))
function stoneLocation(movement:number) {
  const m=clamp(movement)
  return m < .52 ? cUpper.getPointAt(.07+.93*m/.52) : cOutlet.getPointAt(impact*(m-.52)/.48)
}
export function anchors({diseased,movement,view}:ModelProps): {label:string;point:Point}[] {
  const p=stoneLocation(movement)
  const all:{label:string;point:Point}[]=[
    {label:'Ren dexter (sağ böbrek)',point:[-2.05,1.58,view==='overview'?.52:.15]},
    {label:'Ureter (üreter)',point:[-.65,-.58,.32]},
    {label:'Vesica urinaria (mesane)',point:[0,-1.94,.46]},
  ]
  if(view==='section')all.splice(1,0,
    {label:'Calices renales (böbrek kaliksleri)',point:[-1.61,1.5,.35]},
    {label:'Pelvis renalis (böbrek havuzcuğu)',point:[-1.06,.94,.35]})
  if(diseased && view==='section')all.push({label:'Taş',point:[p.x,p.y,p.z+.085]})
  return all
}

// Where the calyces meet the pelvis, blend the cut rims into a shared
// posterior floor. Separate bright walls across this junction would falsely
// suggest septa between the stone and the ureter.
function confluence(swelling:number) {
  const [x,y,z]=outlet[0], r=.225+.213*swelling
  const floor=(px:number,py:number)=>{
    const d=((px-x)/r)**2+((py-y)/(r*1.06))**2
    return smooth((1.22-d)/.6)
  }
  const vertices:number[]=[], colors:number[]=[], indices:number[]=[]
  const n=48
  vertices.push(x,y,z-.139)
  colors.push(.045,.19,.24)
  for(let j=1;j<=8;j++){
    const t=j/8
    for(let i=0;i<n;i++){
      const a=2*Math.PI*i/n, k=1+(j-1)*n+i, next=1+(j-1)*n+(i+1)%n
      vertices.push(x+r*t*Math.cos(a),y+1.06*r*t*Math.sin(a),z-.139+.057*t*t)
      colors.push(.045+.04*t*t,.19+.121*t*t,.24+.095*t*t)
      if(j===1)indices.push(0,k,next)
      else indices.push(k-n,k,next,next,next-n,k-n)
    }
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.setIndex(indices); geometry.computeVertexNormals()
  return {floor,geometry}
}

function channel(path:CatmullRomCurve3, outletPath:boolean, swelling:number, obstructed:boolean, floor:(x:number,y:number)=>number) {
  const vertices:number[]=[], colors:number[]=[], indices:number[]=[]
  const slices=48, sectors=24, stride=sectors+3
  for(let j=0;j<=slices;j++){
    const t=j/slices,p=path.getPointAt(t),dir=path.getTangentAt(t)
    const base=outletPath
      ? .078+.138*(1-smooth(t/.24))
      : .079+.105*Math.exp(-((t/.23)**2))+.04*t
    const expansion=outletPath ? .21*(1-smooth(t/impact)) : .11+.095*(1-smooth(t/.47))
    const inner=base+swelling*expansion
    for(let k=0;k<stride;k++){
      const lip=k===0 || k===stride-1
      const a=Math.PI*clamp((k-1)/sectors)
      const radius=inner+(lip?.025:0)
      const x=p.x-dir.y*Math.cos(a)*radius,y=p.y+dir.x*Math.cos(a)*radius
      const merge=floor(x,y)
      const d=Math.sin(a)*Math.min(.16,inner*.82)
      vertices.push(x,y,p.z-d-(.152-d)*merge)
      // Keep the empty distal lumen visible, with a muted wall below the impacted stone.
      const empty=obstructed && t>impact
      if(lip&&merge<.02)colors.push(...(empty?[.25,.30,.31]:[.56,.65,.57]))
      else if(empty)colors.push(.036,.056,.072)
      else {
        const depth=Math.max(Math.sin(a),.82*merge)
        colors.push(.105-.06*depth,.40-.21*depth,.39-.15*depth)
      }
      if(j<slices && k<stride-1){
        const i=j*stride+k
        indices.push(i,i+1,i+stride,i+1,i+stride+1,i+stride)
      }
    }
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.setIndex(indices); geometry.computeVertexNormals()
  return geometry
}
function Channels({swelling,section,lodged,mirror}:{swelling:number;section:boolean;lodged:boolean;mirror:boolean}){
  const pieces=useMemo(()=>{
    const {floor,geometry}=confluence(swelling)
    return [...cTracts.map(p=>channel(p,false,swelling,false,floor)),
      channel(mirror?cLeftOutlet:cOutlet,true,swelling,lodged,section?floor:()=>0),geometry]
  },[swelling,lodged,mirror,section])
  useEffect(()=>()=>pieces.forEach(g=>g.dispose()),[pieces])
  return <group>{pieces.map((g,i)=>(section||i===3)&&<mesh key={i} geometry={g}>
    <meshStandardMaterial vertexColors roughness={.63} side={DoubleSide}/>
  </mesh>)}</group>
}
const cutKidney=new ExtrudeGeometry(kidneyShape,{depth:.21,bevelEnabled:true,bevelSegments:5,steps:1,bevelSize:.075,bevelThickness:.08,curveSegments:32})
function Kidney({mirror,swelling,section,lodged=false}:{mirror:boolean;swelling:number;section:boolean;lodged?:boolean}){
  return <group position={[0,mirror?.10:0,0]} scale={[mirror?-1:1,1,1]}>
    <mesh geometry={cutKidney} position={[0,0,-.17]}><meshStandardMaterial color={mirror?'#856877':'#aa7986'} roughness={.8}/></mesh>
    {section && [[-1.95,1.68,-1.65,1.53],[-2.07,.82,-1.76,.82],[-1.90,.14,-1.62,.21]].map(([x,y,tx,ty],i)=>
      <mesh key={i} position={[(x+tx)/2,(y+ty)/2,.165]} rotation={[0,0,Math.atan2(ty-y,tx-x)-Math.PI/2]} scale={[.15,Math.hypot(tx-x,ty-y)*.5,.075]}>
        <coneGeometry args={[1,2,18]}/><meshStandardMaterial color="#d4a5a4" roughness={.7}/>
      </mesh>)}
    <Channels swelling={swelling} section={section} lodged={lodged} mirror={mirror}/>
    {!section && <mesh position={[-1.64,1.01,.22]} scale={[.65,1.02,.45]} rotation={[0,0,-.13]}>
      <sphereGeometry args={[1,48,32]}/><meshStandardMaterial color={mirror?'#816578':'#996577'} roughness={.55}/>
    </mesh>}
  </group>
}
function Parcels({phase,mirror,lodged,section}:{phase:number;mirror:boolean;lodged:boolean;section:boolean}){
  return <group position={[0,mirror?.10:0,0]} scale={[mirror?-1:1,1,1]}>{Array.from({length:9},(_,i)=>{
    const t=(phase+i/9)%1
    const branch=t<.31,path=branch?cTracts[i%3]:mirror?cLeftOutlet:cOutlet
    if(branch&&!section)return null
    const station=branch?t/.31:(t-.31)/.69*(lodged?impact-.032:1)
    const p=path.getPointAt(station),dir=path.getTangentAt(station)
    // Taper to the leading end, leaving direction readable when the frame holds.
    const size=.85+.15*Math.sin(Math.PI*t)
    return <group key={i} position={[p.x,p.y,p.z+.027]} rotation={[0,0,Math.atan2(dir.y,dir.x)-Math.PI/2]} scale={size}>
      <mesh><coneGeometry args={[.040,.12,10]}/><meshBasicMaterial color="#b0f9df"/></mesh>
      <mesh position={[0,-.051,0]} scale={[.023,.039,.023]}><sphereGeometry args={[1,10,8]}/><meshBasicMaterial color="#8ee6ce"/></mesh>
    </group>
  })}</group>
}
export default function Model({diseased,movement,dilation,flow,view,particles}:ModelProps){
  const section=view==='section',lodged=diseased&&movement>=1
  const stone=stoneLocation(movement),phase=((flow%1)+1)%1
  return <group name="urinary-tract">
    <Kidney mirror={false} swelling={lodged?clamp(dilation):0} section={section} lodged={lodged}/>
    <Kidney mirror swelling={0} section={section}/>
    {!section && <mesh name="coronal-plane" position={[-1.59,1.0,.17]}>
      <planeGeometry args={[1.68,2.36]}/>
      <meshBasicMaterial color="#99d8cf" side={DoubleSide} transparent opacity={.15} depthWrite={false}/>
    </mesh>}
    <mesh name="vesica-urinaria" position={[0,-1.97,.18]} scale={[.51,.45,.26]}>
      <sphereGeometry args={[1,48,28]}/><meshPhysicalMaterial color="#77aaa9" transparent opacity={.62} roughness={.39} depthWrite={false}/>
    </mesh>
    <mesh position={[0,-2.44,.16]}><cylinderGeometry args={[.087,.055,.23,18]}/><meshStandardMaterial color="#82a9a5"/></mesh>
    {diseased&&section&&<mesh name="calculus" position={[stone.x,stone.y,stone.z+.027]} rotation={[.41,.24,.35]} scale={[1,.86,1]}>
      <icosahedronGeometry args={[.137,0]}/><meshStandardMaterial color="#ffc46b" roughness={.86} flatShading/>
    </mesh>}
    {particles&&<><Parcels phase={phase} mirror={false} lodged={lodged} section={section}/><Parcels phase={phase+.045} mirror lodged={false} section={section}/></>}
  </group>
}
