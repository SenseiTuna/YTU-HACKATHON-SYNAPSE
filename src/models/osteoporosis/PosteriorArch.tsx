import { useMemo } from 'react'
import type {} from '@react-three/fiber'
import { BufferGeometry } from 'three'
import { boneDistance, boneSurface } from '../pairedSpecimens/boneSurface'

type P=[number,number,number]
type Capsule={a:P;b:P;r:number}
type Ellipsoid={c:P;r:P}
const capsules:Capsule[]=[]
const ellipsoids:Ellipsoid[]=[]
for(const side of [-1,1]){
 const z=(v:number)=>side*v
 capsules.push(
  {a:[-.08,0,z(.43)],b:[.34,.01,z(.56)],r:.18},
  {a:[.34,.01,z(.56)],b:[.72,0,z(.53)],r:.19},
  {a:[.72,0,z(.53)],b:[1.10,-.04,z(.28)],r:.18},
  {a:[1.10,-.04,z(.28)],b:[1.24,-.08,0],r:.18},
  {a:[.55,-.02,z(.54)],b:[.67,-.04,z(.85)],r:.115},
  {a:[.67,-.04,z(.85)],b:[.70,-.04,z(1.02)],r:.055},
 )
 ellipsoids.push({c:[.47,.18,z(.49)],r:[.19,.24,.18]}, {c:[.54,-.20,z(.49)],r:[.18,.22,.17]})
}
capsules.push({a:[1.15,-.08,0],b:[1.54,-.17,0],r:.18},{a:[1.54,-.17,0],b:[1.76,-.20,0],r:.105})
ellipsoids.push({c:[1.43,-.16,0],r:[.34,.18,.19]})
function makeSurface() {
  return boneSurface({
    cells: [70, 39, 64],
    start: [-.30, -.55, -1.17],
    step: [2.28 / 70, 1.1 / 39, 2.34 / 64],
    distance: boneDistance(capsules, ellipsoids, .09),
    tint: (x, y, z) => .91 + .045 * Math.sin(x * 12 + z * 9) * Math.cos(y * 15),
  });
}
let sharedGeometry:BufferGeometry | undefined
export default function PosteriorArch({monochrome}:{monochrome:boolean}){
 const geometry=useMemo(()=>sharedGeometry ??= makeSurface(),[])
 return <mesh geometry={geometry}><meshStandardMaterial color={monochrome?'#dedede':'#c9d9cb'} vertexColors roughness={.72} side={2}/></mesh>
}
