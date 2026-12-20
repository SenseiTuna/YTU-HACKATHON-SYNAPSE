import { SphereGeometry } from 'three'
import { useEffect, useMemo } from 'react'
import type {} from '@react-three/fiber'
import { BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, TubeGeometry, Vector3 } from 'three'

type Point=[number,number,number]
export interface ModelProps { diseased:boolean; t:number; opacity:number; monochrome:boolean }
export const anchors:{id:string;label:string;labelEn:string;point:Point}[]=[
 {id:'cecum',label:'Caecum (kör bağırsak)',labelEn:'Cecum',point:[-1.45,-1.08,.25]},
 {id:'ascending',label:'Colon ascendens (çıkan kolon)',labelEn:'Ascending colon',point:[-1.48,.10,.32]},
 {id:'transverse',label:'Colon transversum (enine kolon)',labelEn:'Transverse colon',point:[0,1.48,.32]},
 {id:'descending',label:'Colon descendens (inen kolon)',labelEn:'Descending colon',point:[1.48,.15,.32]},
 {id:'rectum',label:'Rectum (rektum)',labelEn:'Rectum',point:[.08,-1.60,.32]},
]
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const smooth=(v:number)=>{const x=clamp(v);return x*x*(3-2*x)}
// Patient's right is at screen left. Continuous from caecum to rectum.
const path=new CatmullRomCurve3([
 [-1.45,-1.08,0],[-1.55,-.67,0],[-1.51,0,0],[-1.50,.70,0],[-1.42,1.26,0],
 [-1.12,1.47,0],[-.55,1.48,0],[0,1.47,0],[.62,1.57,0],[1.23,1.68,0],[1.47,1.40,0],
 [1.48,.65,0],[1.47,0,0],[1.43,-.62,0],[1.29,-1.09,.02],[.99,-1.33,.07],[.60,-1.20,.13],
 [.29,-1.20,.09],[.08,-1.55,0],[.08,-1.91,0]
].map(p=>new Vector3(...p)),false,'centripetal')
const eventsHealthy=[.06,.23,.40,.57,.74], eventsSlow=[.18,.62]
function progress(t:number,diseased:boolean){
 const starts=diseased?eventsSlow:eventsHealthy, width=diseased?.18:.14
 const sum=starts.reduce((a,s)=>a+smooth((t-s)/width),0)
 return sum*(diseased?.245:.169)
}
function pulse(t:number,diseased:boolean){
 const events=diseased?eventsSlow:eventsHealthy, width=diseased?.18:.14
 return events.reduce((a,s)=>a+Math.sin(Math.PI*clamp((t-s)/width))*(t>s && t<s+width?1:0),0)
}
export function mechanics(diseased:boolean,time:number){
 const t=clamp(time), displacement=progress(t,diseased)
 return { positions:[.06+displacement,.14+displacement] as [number,number], pulse:pulse(t,diseased), dryness:diseased?smooth((t-.12)/.88):0 }
}
const rows=220,sides=32
const samples=Array.from({length:rows+1},(_,i)=>({point:path.getPointAt(i/rows), tangent:path.getTangentAt(i/rows)}))
function newSurface(){
 const g=new BufferGeometry(),indices:number[]=[]
 for(let i=0;i<rows;i++)for(let j=0;j<sides;j++){const q=i*(sides+1)+j;indices.push(q,q+1,q+sides+2,q,q+sides+2,q+sides+1)}
 g.setIndex(indices);g.setAttribute('position',new Float32BufferAttribute(new Float32Array((rows+1)*(sides+1)*3),3));return g
}
function updateSurface(geo:BufferGeometry,diseased:boolean,t:number){
 const attr=geo.getAttribute('position'),{positions,pulse:strength}=mechanics(diseased,t)
 for(let i=0;i<=rows;i++){
  const u=i/rows,{point:p,tangent}=samples[i], nx=-tangent.y,ny=tangent.x
  const folds=.88+.12*Math.cos(u*Math.PI*32)
  const band=positions.reduce((total,pos)=>total+Math.exp(-(((u-(pos-.032))/.026)**2)),0)
  const ampulla=1+.30*smooth((u-.89)/.07)*(1-smooth((u-.97)/.03))
  const radius=.235*folds*ampulla*(1-.38*Math.min(1,band)*strength)
  for(let j=0;j<=sides;j++){
   const a=j/sides*Math.PI*2,c=Math.cos(a),z=Math.sin(a)
   attr.setXYZ(i*(sides+1)+j,p.x+nx*radius*c,p.y+ny*radius*c,p.z+radius*z)
  }
 }
 attr.needsUpdate=true;geo.computeVertexNormals()
}
const appendixCurve=new CatmullRomCurve3([new Vector3(-1.55,-1.12,-.02),new Vector3(-1.58,-1.37,-.03),new Vector3(-1.75,-1.53,-.05),new Vector3(-1.84,-1.48,-.05)])
const ileumCurve=new CatmullRomCurve3([new Vector3(-.92,-.95,-.10),new Vector3(-1.16,-1.01,-.10),new Vector3(-1.40,-1.03,-.04)])
// The two states share a mesh. A gradual morph creates rounded joined lobes
// and a smaller volume while preserving the identity of the tracked contents.
function packetGeometry() {
 const sphere = new SphereGeometry(1, 56, 40)
 const compact = sphere.clone()
 const vertices = compact.getAttribute('position')
 const centers = [
  [-.55, .18, .32], [-.44, -.33, -.28], [-.13, -.49, .30],
  [.10, .45, .25], [.47, -.18, .40], [.50, .23, -.22], [0, .05, -.51],
 ]
 for (let i = 0; i < vertices.count; i++) {
  const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i)
  let r = .6
  for (const [a,b,c] of centers) {
   const projection = a*x + b*y + c*z
   const chord = .52**2 - a*a - b*b - c*c + projection**2
   if (chord > 0) r = Math.max(r, projection + Math.sqrt(chord))
  }
  vertices.setXYZ(i, .81*r*x, .86*r*y, .85*r*z)
 }
 compact.computeVertexNormals()
 sphere.morphAttributes.position = [vertices]
 sphere.morphAttributes.normal = [compact.getAttribute('normal')]
 return sphere
}
const packet = packetGeometry()
function Content({u,dryness,monochrome,inset=false}:{u:number;dryness:number;monochrome:boolean;inset?:boolean}){
 const p=path.getPointAt(Math.min(.995,u)), tangent=path.getTangentAt(Math.min(.995,u)), angle=Math.atan2(tangent.y,tangent.x)
 const color=monochrome?'#dbdbdb':`rgb(${Math.round(225-25*dryness)}, ${Math.round(198-38*dryness)}, ${Math.round(146-25*dryness)})`
 return <group position={inset?[0,-.10,.55]:[p.x,p.y,p.z+.035]} rotation={[0,0,inset?0:angle]} scale={inset?2.10:1}>
  <mesh geometry={packet} morphTargetInfluences={[dryness]} scale={[.17,.112,.105]}>
   <meshStandardMaterial color={color} roughness={.30+.65*dryness}/>
  </mesh>
 </group>
}
export default function Model({diseased,t,opacity,monochrome}:ModelProps){
 const stage=clamp(t), geo=useMemo(newSurface,[]);updateSurface(geo,diseased,stage);useEffect(()=>()=>geo.dispose(),[geo])
 const state=mechanics(diseased,stage), trailing=path.getPointAt(state.positions[0])
 const taenia=useMemo(()=>[-1,1].map(side=>new CatmullRomCurve3(samples.map(({point:p,tangent},i)=>{const r=.235*(.88+.12*Math.cos(i/rows*Math.PI*32));return new Vector3(p.x-tangent.y*r*.55*side,p.y+tangent.x*r*.55*side,p.z+r*.84)}))),[])
 const midX=trailing.x/2,midY=(trailing.y-.10)/2,linkLength=Math.hypot(trailing.x,trailing.y+.10)
 return <group>
  <mesh geometry={geo}><meshStandardMaterial color={monochrome?'#b8b8b8':'#77a69d'} transparent opacity={.20+clamp(opacity)*.26} depthWrite={false} side={DoubleSide} roughness={.5}/></mesh>
  <mesh position={[-1.47,-1.08,0]} scale={[.27,.34,.23]}><sphereGeometry args={[1,32,20]}/><meshStandardMaterial color={monochrome?'#b8b8b8':'#77a69d'} transparent opacity={.20+clamp(opacity)*.26} depthWrite={false}/></mesh>
  <mesh><tubeGeometry args={[appendixCurve,24,.075,10,false]}/><meshStandardMaterial color={monochrome?'#b8b8b8':'#77a69d'} transparent opacity={.20+clamp(opacity)*.26}/></mesh>
  <mesh><tubeGeometry args={[ileumCurve,24,.095,10,false]}/><meshStandardMaterial color={monochrome?'#b8b8b8':'#77a69d'} transparent opacity={.20+clamp(opacity)*.26}/></mesh>
  {state.positions.map((u,i)=><Content key={i} u={u} dryness={state.dryness} monochrome={monochrome}/>)}
  {/* Linked magnification uses the identical packet geometry and dryness state. */}
  <mesh position={[midX,midY,.40]} rotation={[0,0,Math.atan2(-trailing.x,trailing.y+.10)]}>
   <cylinderGeometry args={[.009,.009,linkLength,8]}/><meshBasicMaterial color={monochrome?'#aaa9a9':'#8daea7'}/>
  </mesh>
  <mesh position={[0,-.10,.46]}><circleGeometry args={[.50,64]}/><meshBasicMaterial color={monochrome?'#222222':'#12232c'}/></mesh>
  <mesh position={[0,-.10,.47]}><ringGeometry args={[.49,.505,64]}/><meshBasicMaterial color={monochrome?'#aaaaaa':'#83b2ab'} side={DoubleSide}/></mesh>
  <Content u={state.positions[0]} dryness={state.dryness} monochrome={monochrome} inset/>
  {[0,1,2].map(i=>{
   const drift=(stage*3+i/3)%1, angle=.87+i*1.95
   const radius=.23+.23*drift
   const intensity=Math.sin(Math.PI*drift)*(.45+.45*state.dryness)
   return <mesh key={i} position={[Math.cos(angle)*radius,-.10+Math.sin(angle)*radius,.83]} rotation={[0,0,angle]} scale={[.032,.021,.019]}>
    <sphereGeometry args={[1,12,10]}/><meshBasicMaterial color={monochrome?'#dedede':'#95d8e4'} transparent opacity={intensity}/>
   </mesh>
  })}
  {taenia.map((p,i)=><mesh key={'taenia'+i}><tubeGeometry args={[p,180,.009,6,false]}/><meshStandardMaterial color={monochrome?'#d3d3d3':'#a4cdc0'} transparent opacity={.55}/></mesh>)}
 </group>
}
