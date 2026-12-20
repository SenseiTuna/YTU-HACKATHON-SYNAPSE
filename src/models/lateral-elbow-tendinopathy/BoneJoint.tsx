import { useMemo } from 'react'
import type {} from '@react-three/fiber'
import { BufferGeometry, DoubleSide } from 'three'
import { boneDistance, boneSurface } from '../pairedSpecimens/boneSurface'
type P=[number,number,number]
type L={a:P;b:P;r:number;endRadius?:number}
type E={c:P;r:P}
const joints:{lines:L[];ellipses:E[]}[]=[
 {lines:[{a:[-2.23,1.68,0],b:[-1.98,1.10,0],r:.099,endRadius:.115},{a:[-1.98,1.10,.0],b:[-1.70,.39,.08],r:.115,endRadius:.142},{a:[-1.70,.39,.08],b:[-1.55,.10,.16],r:.17}],ellipses:[{c:[-1.55,.10,.20],r:[.20,.21,.17]},{c:[-1.55,.10,.32],r:[.12,.14,.11]},{c:[-1.42,-.015,.12],r:[.14,.14,.13]},{c:[-1.51,-.015,-.07],r:[.15,.13,.13]}]},
 {lines:[
  {a:[-1.30,-.22,-.05],b:[-.55,-.23,-.055],r:.112,endRadius:.075},
  {a:[-.55,-.23,-.055],b:[.54,-.14,-.075],r:.075,endRadius:.054},
  {a:[.54,-.14,-.075],b:[1.20,-.098,-.07],r:.054,endRadius:.065},
  {a:[-1.62,-.23,-.05],b:[-1.28,-.22,-.05],r:.13},{a:[-1.62,-.23,-.05],b:[-1.70,-.10,-.05],r:.13},{a:[-1.70,-.10,-.05],b:[-1.63,.02,-.05],r:.11}],ellipses:[{c:[-1.67,-.18,-.05],r:[.13,.16,.13]}]},
 {lines:[
  {a:[-1.13,.095,.08],b:[-.38,.019,.085],r:.064,endRadius:.063},
  {a:[-.38,.019,.085],b:[.53,.037,.096],r:.063,endRadius:.076},
  {a:[.53,.037,.096],b:[1.18,.073,.098],r:.076,endRadius:.118},
  {a:[-1.32,.13,.08],b:[-1.12,.095,.08],r:.09}],ellipses:[{c:[-1.32,.13,.09],r:[.145,.09,.12]}]}
]
// The tendon footprint is sampled on the same lateral epicondylar surface
// as the bone renderer, not on a freestanding disc in front of it.
const humerusDistance=boneDistance(joints[0].lines,joints[0].ellipses,.10)
export function enthesisDepth(x:number,y:number){
  let lo=.24,hi=.5
  for(let k=0;k<12;k++){
    const mid=(lo+hi)/2
    if(humerusDistance(x,y,mid)>0) hi=mid
    else lo=mid
  }
  return (lo+hi)/2
}
function surface(kind: number) {
  // Each entire bone is one contour, including the shaft-to-joint transition.
  const [nx, ny, nz] = kind === 0 ? [68, 98, 44] : [128, 33, 34];
  const x0 = kind === 0 ? -2.37 : -1.96;
  const y0 = kind === 0 ? -.25 : -.42;
  return boneSurface({
    cells: [nx, ny, nz],
    start: [x0, y0, -.28],
    step: [((kind === 0 ? -1.15 : 1.37) - x0) / nx, ((kind === 0 ? 1.80 : .38) - y0) / ny, .81 / nz],
    distance: boneDistance(joints[kind].lines, joints[kind].ellipses, .10),
    tint: (x, y, z) => .95 + .025 * Math.sin(x * 45 + y * 21) * Math.cos(z * 39),
  });
}
const cache:(BufferGeometry|undefined)[]=[]
export default function BoneJoint({kind,monochrome}:{kind:0|1|2;monochrome:boolean}){const geometry=useMemo(()=>cache[kind]??=surface(kind),[kind]);return <mesh geometry={geometry}><meshStandardMaterial color={monochrome?'#dadada':'#d0ddd3'} vertexColors roughness={.62} side={DoubleSide}/></mesh>}
