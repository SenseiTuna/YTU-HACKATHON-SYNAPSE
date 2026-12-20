import { Cancellous } from './Cancellous'
import { VertebralBody, compressedY } from './VertebralBody'
import PosteriorArch from './PosteriorArch'
type Point=[number,number,number]
export interface ModelProps {diseased:boolean;t:number;opacity:number;monochrome:boolean;fracture:boolean}
export const anchors:{id:string;label:string;labelEn:string;point:Point}[]=[
 {id:'body',label:'Corpus vertebrae (omur gövdesi)',labelEn:'Vertebral body',point:[-.80,.63,.39]},
 {id:'compact',label:'Substantia compacta (kompakt kemik)',labelEn:'Compact bone',point:[-1.384,.03,.333]},
 {id:'spongiosa',label:'Substantia spongiosa (süngerimsi kemik)',labelEn:'Spongy bone',point:[-.65,.10,.44]},
 {id:'trabeculae',label:'Trabeculae osseae (kemik kirişçikleri)',labelEn:'Bone trabeculae',point:[-.58,-.18,.50]},
 {id:'process',label:'Processus spinosus (diken çıkıntı)',labelEn:'Spinous process',point:[1.63,-.31,.12]},
]
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const smooth=(v:number)=>{const x=clamp(v);return x*x*(3-2*x)}
function warp(p:Point,c:number):Point {return [p[0],compressedY(p[0],p[1],c),p[2]]}
export function posedAnchors(props:ModelProps){const c=props.diseased&&props.fracture?smooth((clamp(props.t)-.84)/.10):0;return anchors.map(a=>({...a,point:a.id==='process'?a.point:warp(a.point,c)}))}
export default function Model({diseased,t,opacity,monochrome,fracture}:ModelProps){
 const phase=clamp(t),open=smooth((phase-.18)/.07)*(1-smooth((phase-.58)/.08)), compression=diseased&&fracture?smooth((phase-.84)/.10):0
 return <group>
  <group>
   <VertebralBody diseased={diseased} open={open} compression={compression} monochrome={monochrome} opacity={opacity}/>
   <Cancellous diseased={diseased} phase={phase} monochrome={monochrome} visibility={open}/>
  </group>
  <PosteriorArch monochrome={monochrome}/>
  {phase>=.68 && <group position={[-.68,1.23-.39*smooth((phase-.68)/.15)-.30*compression,.15]}>
   <mesh position={[0,.22,0]}><cylinderGeometry args={[.025,.025,.40,12]}/><meshBasicMaterial color={monochrome?'#eeeeee':'#9be7ce'}/></mesh>
   <mesh position={[0,-.04,0]} rotation={[0,0,Math.PI]}><coneGeometry args={[.11,.18,12]}/><meshBasicMaterial color={monochrome?'#eeeeee':'#9be7ce'}/></mesh>
  </group>}
 </group>
}
