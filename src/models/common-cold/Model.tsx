import { useMemo } from 'react'
import { CatmullRomCurve3, Vector3 } from 'three'
import { Sagittal, Coronal } from './Airway'

type Point = [number, number, number]
export type View = 'sagittal' | 'coronal' | 'mucosa'
export interface ModelProps {diseased:boolean; swelling:number; breath:number; clearance:number; view:View; opacity:number; monochrome:boolean; particles:boolean}
export const cameraTargets:Record<View,Point>={sagittal:[0,0,0],coronal:[0,0,0],mucosa:[0,0,0]}
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const fract=(v:number)=>((v%1)+1)%1
const ciliumAngle=(clearance:number,i:number,j:number)=>.24+.34*Math.sin(clearance*6*Math.PI+i*.46+j*.12)
export function anchors({view, swelling, diseased, clearance}:ModelProps):{id:string;label:string;labelEn:string;point:Point}[]{
 // Track the middle cilium on the first ciliated cell after goblet cell 9.
 const angle=ciliumAngle(clearance,10,1)
 if(view==='mucosa')return [
  {id:'epithelium',label:'Solunum epiteli',labelEn:'Respiratory epithelium',point:[-.9,.15,.26]},
  {id:'cilia',label:'Silyalar',labelEn:'Cilia',point:[.32+.14*Math.sin(angle),.32+.14*Math.cos(angle)+(diseased?clamp(swelling)*.13:0),.21]},
  {id:'vessels',label:'Mukoza altı damar ağı',labelEn:'Submucosal vessels',point:[.60,-.33,.25]},
 ]
 if(view==='coronal')return [
  {id:'cavity',label:'Cavitas nasi (burun boşluğu)',labelEn:'Nasal cavity',point:[-.24,.12,.32]},
  {id:'septum',label:'Septum nasi (burun bölmesi)',labelEn:'Nasal septum',point:[0,0,.32]},
  {id:'turbinate',label:'Concha nasalis inferior (alt burun konkası)',labelEn:'Inferior nasal concha',point:[-.72,-.28,.31]},
 ]
 return [
  {id:'nose',label:'Cavitas nasi (burun boşluğu)',labelEn:'Nasal cavity',point:[-.6,.70,.3]},
  {id:'turbinate',label:'Concha nasalis inferior (alt burun konkası)',labelEn:'Inferior nasal concha',point:[-.20,.03,.35]},
  {id:'pharynx',label:'Pars nasalis pharyngis (nazofarinks)',labelEn:'Nasopharynx',point:[1.28,.05,.3]},
  {id:'palate',label:'Palatum durum (sert damak)',labelEn:'Hard palate',point:[-.22,-.53,.09]},
 ]
}
const route=(points:Point[])=>new CatmullRomCurve3(points.map(p=>new Vector3(...p)))
function Tube({path,radius,color}: {path:CatmullRomCurve3;radius:number;color:string}){
 return <mesh><tubeGeometry args={[path,60,radius,12,false]}/><meshStandardMaterial color={color} roughness={.5}/></mesh>
}
function Mucosa({swelling,clearance,monochrome,particles}:ModelProps){
 const m=monochrome, sub=m?'#777777':'#796c82', epi=m?'#bababa':'#ba9daf', cilia=m?'#eeeeee':'#bde3d1', fluid=m?'#eeeeee':'#e3ca90'
 const vessels=useMemo(()=>[
  route([[-1.85,-.65,.25],[-1.3,-.77,.25],[-.7,-.60,.25],[0,-.72,.25],[.65,-.58,.25],[1.25,-.73,.25],[1.85,-.58,.25]]),
  route([[-1.35,-.76,.25],[-1.3,-.52,.25],[-1.22,-.39,.25],[-1.11,-.52,.25],[-1.06,-.68,.25]]),
  route([[-.48,-.64,.25],[-.43,-.42,.25],[-.34,-.34,.25],[-.23,-.44,.25],[-.18,-.68,.25]]),
  route([[.45,-.61,.25],[.5,-.42,.25],[.60,-.33,.25],[.69,-.45,.25],[.74,-.62,.25]]),
  route([[1.2,-.71,.25],[1.25,-.51,.25],[1.34,-.38,.25],[1.43,-.5,.25],[1.48,-.68,.25]])
 ],[])
 const shift=swelling*.13, top=.32+shift
 return <group>
  {/* Lamina propria stays connected to the epithelial basement membrane. */}
  <mesh position={[0,-.60+shift/2,0]}><boxGeometry args={[3.8,1.05+shift,.4]}/><meshStandardMaterial color={sub}/></mesh>
  {vessels.map((p,i)=><Tube key={i} path={p} radius={(i===0?.065:.038)*(1+swelling*.45)} color={m?'#dddddd':'#b57181'}/>)}
  <mesh position={[0,-.0375+shift,.03]}><boxGeometry args={[3.8,.075,.42]}/><meshStandardMaterial color={m?'#dedede':'#d5c0c1'}/></mesh>
  {Array.from({length:18},(_,i)=>{const x=-1.78+i*.21, goblet=i%6===3;return <group key={i}>
   <mesh position={[x,.16+shift,.02]}><boxGeometry args={[.195,.32,.38]}/><meshStandardMaterial color={goblet?(m?'#dedede':'#d4bdc3'):epi}/></mesh>
   <mesh position={[x,.08+shift,.22]} scale={[.044,.07,.015]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={m?'#777777':'#726179'}/></mesh>
   {!goblet && [-.05,0,.05].map((dx,j)=><group key={j} position={[x+dx,top,.21]}
     rotation={[0,0,-ciliumAngle(clearance,i,j)]}>
     <mesh position={[0,.105,0]}><cylinderGeometry args={[.008,.011,.21,6]}/><meshStandardMaterial color={cilia}/></mesh>
   </group>)}
   {goblet && <mesh position={[x,top-.05,.22]} scale={[.068,.09,.015]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={fluid}/></mesh>}
  </group>})}
  <mesh position={[0,top+.24,.12]}><boxGeometry args={[3.7,.055+swelling*.10,.24]}/><meshStandardMaterial color={fluid} transparent opacity={.7}/></mesh>
  {particles && [0,1,2,3].map(i=><mesh key={i} position={[-1.7+fract(clearance+i/4)*3.4,top+.30+swelling*.05,.28]} scale={[.11,.027,.025]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={fluid}/></mesh>)}
 </group>
}
export default function Model(props:ModelProps){const p={...props,swelling:props.diseased?clamp(props.swelling):0};return props.view==='sagittal'?<Sagittal {...p}/>:props.view==='coronal'?<Coronal {...p}/>:<Mucosa {...p}/>}
