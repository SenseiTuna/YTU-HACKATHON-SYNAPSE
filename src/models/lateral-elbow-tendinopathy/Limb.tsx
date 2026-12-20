import { useEffect, useMemo } from 'react'
import type {} from '@react-three/fiber'
import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three'
import BoneJoint from './BoneJoint'

type Point=[number,number,number]
export interface LimbProps {angle:number;opacity:number;monochrome:boolean}
export const wristPivot:Point=[1.30,0,0]
// Palm-local footprint just inside the dorsal base of the middle metacarpal.
// Both the hand and the distal tendon use this same attachment as the wrist turns.
export const thirdMetacarpalInsertion:Point=[.205,-.017,.117]
// Roll the dorsum toward the viewer. Extension swings about the transverse
// carpal axis in that frame, keeping the thumb on the radial side.
const roll=-.83
export function dorsalPoint(p:Point,angle:number):Point {
 const [x,y,z]=p, c=Math.cos(angle), s=Math.sin(angle), depth=x*s+z*c
 return [wristPivot[0]+x*c-z*s, y*Math.cos(roll)-depth*Math.sin(roll), y*Math.sin(roll)+depth*Math.cos(roll)]
}
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
/** Smooth connected organic sweep with a softly changing elliptical section. */
function organic(points:Point[], widths:number[], depths:number[], segments=64, rings=24){
 const path=new CatmullRomCurve3(points.map(p=>new Vector3(...p))),v:number[]=[],idx:number[]=[]
 for(let i=0;i<=segments;i++){
  const u=i/segments,p=path.getPointAt(u),tan=path.getTangentAt(u),length=Math.hypot(tan.x,tan.y)||1,nx=-tan.y/length,ny=tan.x/length
  const sample=u*(widths.length-1),k=Math.min(widths.length-2,Math.floor(sample)),f=sample-k,w=widths[k]*(1-f)+widths[k+1]*f,d=depths[k]*(1-f)+depths[k+1]*f
  for(let j=0;j<=rings;j++){const a=j/rings*Math.PI*2,c=Math.cos(a),s=Math.sin(a);v.push(p.x+nx*w*c,p.y+ny*w*c,p.z+d*s);if(i<segments&&j<rings){const q=i*(rings+1)+j;idx.push(q,q+1,q+rings+2,q,q+rings+2,q+rings+1)}}
 }
 const start=v.length/3;v.push(...points[0]);const end=v.length/3;v.push(...points[points.length-1]);for(let j=0;j<rings;j++){idx.push(start,j+1,j);const q=segments*(rings+1)+j;idx.push(end,q,q+1)}
 const g=new BufferGeometry();g.setIndex(idx);g.setAttribute('position',new Float32BufferAttribute(v,3));g.computeVertexNormals();return g
}
function Sweep({points,widths,depths,color,opacity=1}:{points:Point[];widths:number[];depths:number[];color:string;opacity?:number}){
 const signature=JSON.stringify([points,widths,depths]);const g=useMemo(()=>organic(points,widths,depths),[signature]);useEffect(()=>()=>g.dispose(),[g])
 return <mesh geometry={g}><meshStandardMaterial color={color} transparent={opacity<1} opacity={opacity} depthWrite={opacity>=1} roughness={.55}/></mesh>
}
function Ball({p,s,color,opacity=1}:{p:Point;s:Point;color:string;opacity?:number}){return <mesh position={p} scale={s}><sphereGeometry args={[1,32,24]}/><meshStandardMaterial color={color} transparent={opacity<1} opacity={opacity} depthWrite={opacity>=1} roughness={.52}/></mesh>}
const upperArm:Point[]=[[-2.28,1.76,0],[-2.06,1.26,0],[-1.82,.64,0],[-1.55,.03,0]]
const forearm:Point[]=[[-1.58,.04,0],[-1.22,-.02,0],[-.57,-.06,0],[.35,-.04,0],[1.30,0,0]]
const palm:Point[]=[[0,0,0],[.20,.015,0],[.50,.035,0],[.70,.045,0]]
const digits=[
 {y:.13,z:-.07,len:.43}, {y:.055,z:.09,len:.53}, {y:-.025,z:.15,len:.56}, {y:-.105,z:.07,len:.46},
]
const thumb:Point[]=[[.28,-.08,.02],[.43,-.23,.04],[.58,-.30,.04],[.70,-.31,.04]]
const boneColor=(m:boolean)=>m?'#dadada':'#d0ddd3'
const skinColor=(m:boolean)=>m?'#b5b5b5':'#84b8ad'
export default function Limb({angle,opacity,monochrome}:LimbProps){
 const bone=boneColor(monochrome),skin=skinColor(monochrome),glass=.12+.18*clamp(opacity)
 return <group>
  {/* Continuous forearm and upper arm establish the slightly flexed right elbow. */}
  <Sweep points={upperArm} widths={[.32,.32,.30,.29]} depths={[.29,.29,.27,.26]} color={skin} opacity={glass}/>
  <Sweep points={forearm} widths={[.28,.34,.32,.25,.17]} depths={[.26,.30,.27,.21,.15]} color={skin} opacity={glass}/>
  <BoneJoint kind={0} monochrome={monochrome}/>
  {/* The flared distal humerus and lateral epicondyle share one continuous surface. */}
  <BoneJoint kind={1} monochrome={monochrome}/>
  <BoneJoint kind={2} monochrome={monochrome}/>
  <Sweep points={[[-1.16,-.11,-.12],[-.72,-.18,-.12],[-.18,-.14,-.11],[.48,-.10,-.09],[.95,-.06,-.07]]} widths={[.05,.12,.11,.06,.02]} depths={[.035,.10,.09,.045,.015]} color={monochrome?'#777777':'#718c88'} opacity={.22}/>
  <Sweep points={[[-1.18,.05,-.08],[-.77,.12,-.10],[-.25,.11,-.09],[.32,.08,-.07],[.84,.05,-.06]]} widths={[.04,.09,.09,.05,.015]} depths={[.03,.08,.07,.04,.012]} color={monochrome?'#777777':'#668e83'} opacity={.18}/>
  {/* Extensor retinaculum over the second dorsal tendon compartment. */}
  {[0,.026,.052,.078].map((dx,i)=><Sweep key={i}
    points={[[1.166+dx,.165,-.044],[1.164+dx,.218,.087],[1.16+dx,.191,.223],[1.158+dx,.063,.239]]}
    widths={[.017,.016,.016,.016]} depths={[.011,.012,.012,.011]}
    color={monochrome?'#ababab':'#abaca5'} opacity={.56}/>)}
  <group position={wristPivot} rotation={[roll,0,0]}><group rotation={[0,-angle,0]}>
   {/* Carpal cluster and third metacarpal move with the hand. */}
   {[[-.02,.06,.04],[.05,-.04,.03],[.10,.07,-.04],[.14,-.02,-.05]].map((p,i)=><Ball key={i} p={p as Point} s={[.09,.075,.075]} color={bone}/>)}
   <Sweep points={palm} widths={[.17,.20,.22,.17]} depths={[.14,.16,.15,.12]} color={skin} opacity={glass}/>
   {digits.map((finger,i)=>{
     const start=.49, end=start+finger.len, y=finger.y,z=finger.z
     const mid1=start+finger.len*.42,mid2=start+finger.len*.73
     const knuckles:Point[]=[[start,y,z],[mid1,y-.018,z],[mid2,y-.038,z],[end,y-.065,z-.012]]
     const metacarpal:Point[]=[[.13,y*.45,z*.55],[.28,y*.68,z*.75],[.40,y*.90,z*.90],knuckles[0]]
     const flesh:Point[]=[[.20,y*.5,z*.5],[.40,y*.9,z*.9],...knuckles]
     return <group key={i}>
      <Sweep points={metacarpal} widths={[.036,.039,.042,.045]} depths={[.033,.035,.037,.038]} color={bone}/>
      {knuckles.slice(0,3).map((pt,j)=>{const next=knuckles[j+1],p1:Point=[pt[0]+(next[0]-pt[0])*.18,pt[1]+(next[1]-pt[1])*.18,pt[2]],p2:Point=[next[0]-(next[0]-pt[0])*.14,next[1]-(next[1]-pt[1])*.14,next[2]];return <group key={j}>
       <Sweep points={[pt,p1,p2,next]} widths={[.037-j*.004,.032-j*.004,.029-j*.004,.027-j*.004]} depths={[.034-j*.004,.030-j*.004,.027-j*.004,.024-j*.004]} color={bone}/>
       <Ball p={pt} s={[.042-j*.004,.040-j*.004,.038-j*.004]} color={bone}/>
      </group>})}
      <Sweep points={flesh} widths={[.073,.072,.074,.066,.054,.035]} depths={[.060,.058,.060,.054,.043,.029]} color={skin} opacity={glass}/>
      <Ball p={knuckles[3]} s={[.038,.035,.03]} color={skin} opacity={glass}/>
     </group>
   })}
   <Sweep points={thumb} widths={[.085,.075,.055,.035]} depths={[.07,.065,.047,.03]} color={skin} opacity={glass}/>
   <Sweep points={[thumb[0],thumb[1]]} widths={[.037,.032]} depths={[.034,.030]} color={bone}/>
   <Sweep points={[thumb[1],thumb[2],thumb[3]]} widths={[.032,.025,.014]} depths={[.030,.022,.013]} color={bone}/>
   <Ball p={thumb[1]} s={[.037,.034,.033]} color={bone}/><Ball p={thumb[3]} s={[.036,.035,.03]} color={skin} opacity={glass}/>

  </group></group>
 </group>
}
