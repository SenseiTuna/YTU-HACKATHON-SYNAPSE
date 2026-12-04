import { useEffect, useMemo } from 'react'
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Vector3 } from 'three'

type Point = [number, number, number]
export type Variant = 'healthy' | 'diseased'
export type View = 'long' | 'cross'
export interface ModelProps {
  variant: Variant
  stage: number
  slice: number
  flow: number
  particles: boolean
  mono: boolean
  opening: number
  view: View
}

const length = 5.4
const tau = Math.PI * 2
const bound = (t: number) => Math.min(1, Math.max(0, t))
const xAt = (slice: number) => (bound(slice) - .5) * length
const smooth = (t: number) => bound(t) ** 2 * (3 - 2 * bound(t))
const lumen = (x: number) => .90 - .022 * x
const centre = (x: number) => .045 * Math.sin(x * .94)
const layers = ['tunica-adventitia', 'tunica-media', 'tunica-intima', 'lipid-core', 'fibrous-cap']
const hues = ['#568e91', '#826e9d', '#73a59c', '#c2a282', '#d3dfc4', '#274e58', '#3e747d']
const gray = ['#777777', '#777777', '#aaaaaa', '#666666', '#dddddd', '#393939', '#555555']

// All views sample these same layer interfaces. The two lesion interfaces
// collapse onto the intima at the shoulders and at each longitudinal end.
function radii(x: number, a: number, growth: number) {
  const base = lumen(x)
  const span = 1.05 + .69 * growth
  const axial = smooth(1 - (x / span) ** 2)
  const angularWidth = 1.60
  const polarDistance = Math.acos(Math.max(-1, Math.min(1, -Math.cos(a))))
  const thickness = growth * .62 * axial * smooth(1 - (polarDistance / angularWidth) ** 2)
  return [base + .248, base + .196, base + .064, base - thickness * .10,
    base - thickness * .82, base - thickness]
}
function radial(x: number, a: number, r: number): Point {
  return [x, centre(x) + Math.cos(a) * r, Math.sin(a) * r]
}
function toCross(p: Point, x: number): Point {
  return [p[2], p[1], x - p[0]]
}

type Surface = (u: number, v: number) => Point
type Piece = { name: string; geometry: BufferGeometry; shade: number }
function surface(name: string, shade: number, nu: number, nv: number, sample: Surface): Piece {
  const vertices: number[] = [], indices: number[] = [], tones: number[] = []
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const point = sample(i / nu, j / nv)
      vertices.push(...point)
      const [x, y, z] = point
      const ripple = shade === 1 ? Math.cos(130 * Math.hypot(y, z) + 2 * Math.sin(x)) :
        shade === 3 ? Math.sin(72*x+31*y)*Math.cos(44*y+49*z) : Math.sin(28*x + 19*y + 9*z)
      const tone = .91 + (shade === 3 ? .085 : .055) * ripple
      tones.push(tone, tone, tone)
      if (j < nv && i < nu) {
        const k = j*(nu+1) + i
        indices.push(k,k+1,k+nu+2,k,k+nu+2,k+nu+1)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new Float32BufferAttribute(tones,3))
  geometry.computeVertexNormals()
  return { name, geometry, shade }
}
function build(growth: number, opening: number, view: View, level: number) {
  const cross = view === 'cross', pieces: Piece[] = []
  const start = Math.PI / 2 * (1 + opening)
  const span = tau - Math.PI * opening
  const angle = (u: number) => cross ? u*tau : start + span*u
  const startX = cross ? level : -length/2
  const endX = cross ? level + .13 : length/2
  const station = (t: number) => startX + t * (endX - startX)
  const point = (x: number, a: number, r: number) => {
    const p = radial(x,a,r)
    return cross ? toCross(p,level) : p
  }
  for (const boundary of [0,5]) {
    pieces.push(surface(boundary === 0 ? 'outer-surface' : 'endothelium',boundary===0?6:5,64,cross?2:72,(u,v)=>{
      const x = station(v), a = angle(u)
      return point(x,a,radii(x,a,growth)[boundary])
    }))
  }
  for (let layer = 0; layer < layers.length; layer++) {
    if (growth === 0 && layer >= 3) continue
    const face = (x: number, a: number, through: number) => {
      const r = radii(x,a,growth)
      return point(x,a,r[layer] + through * (r[layer+1] - r[layer]))
    }
    for (const x of [startX,endX]) {
      pieces.push(surface(layers[layer]+'-section-'+x,layer,96,8,(u,v)=>face(x,angle(u),v)))
    }
    if (!cross && opening > .001) {
      for (const a of [angle(0),angle(1)]) {
        pieces.push(surface(layers[layer]+'-margin-'+a,layer,112,10,(u,v)=>face(station(u),a,v)))
      }
    }
  }
  // Leave short intact collars around both ends of the longitudinal window.
  // They expose a complete vessel mouth and preserve the external wall silhouette.
  if (!cross && opening > .001) {
    const removedAngle = (u: number) => start - Math.PI * opening * u
    for (const side of [-1, 1]) {
      const mouth = side * length/2, shoulder = mouth - side*.24
      for (const boundary of [0,5]) {
        pieces.push(surface('collar-'+side+'-surface-'+boundary,boundary===0?6:5,44,4,(u,v)=>{
          const a = removedAngle(u), x = mouth + (shoulder-mouth)*v
          return point(x,a,radii(x,a,growth)[boundary])
        }))
      }
      for (const x of [mouth,shoulder]) {
        for (let layer=0; layer<3; layer++) {
          pieces.push(surface('collar-'+x+'-'+layer,layer,44,5,(u,v)=>{
            const a = removedAngle(u), r = radii(x,a,growth)
            return point(x,a,r[layer]+v*(r[layer+1]-r[layer]))
          }))
        }
      }
    }
  }
  return pieces
}
function Vessel({growth,opening,level,view,mono}: {growth:number; opening:number;level:number;view:View;mono:boolean}) {
  const pieces = useMemo(()=>build(growth,opening,view,level),[growth,opening,view,level])
  useEffect(()=>()=>pieces.forEach(p=>p.geometry.dispose()),[pieces])
  return <group name={view+'-section'}>{pieces.map(({geometry,name,shade})=>
    <mesh key={name} name={name} geometry={geometry}>
      <meshStandardMaterial vertexColors color={(mono?gray:hues)[shade]} side={DoubleSide}
        metalness={shade===6?.22:.015} roughness={shade===6?.36:.72} />
    </mesh>)}</group>
}
function lineGeometry(points: Point[]) {
  return new BufferGeometry().setFromPoints(points.map(p=>new Vector3(...p)))
}
function Trace({points,color}: {points:Point[];color:string}) {
  const geometry = useMemo(()=>lineGeometry(points),[points])
  useEffect(()=>()=>geometry.dispose(),[geometry])
  return <lineSegments geometry={geometry}><lineBasicMaterial color={color} /></lineSegments>
}
function segments(points: Point[]) {
  return points.slice(1).flatMap((p,i)=>[points[i],p])
}
function flowPoint(x: number, growth: number, lane: number): Point {
  const bottom = -radii(x,Math.PI,growth)[5]
  return [x, centre(x) + bottom + (lumen(x)-bottom)*(.12+.28*lane), -.015]
}
function Blood({growth,flow,mono}: {growth:number;flow:number;mono:boolean}) {
  const guide = useMemo(()=>segments(Array.from({length:73},(_,i)=>flowPoint(xAt(i/72),growth,0))),[growth])
  const color = mono?'#eeeeee':'#8ce5ce'
  return <group name="blood-flow">
    <Trace points={guide} color={mono?'#aaaaaa':'#71a99f'}/>
    {[0,1,2].flatMap(lane=>Array.from({length:7},(_,i)=>{
      const t = ((flow+(i+lane*.39)/7)%1+1)%1
      const x = xAt(t), p = flowPoint(x,growth,lane), ahead = flowPoint(x+.01,growth,lane)
      const rotation = Math.atan2(ahead[1]-p[1],.01)-Math.PI/2
      return <mesh key={lane+'-'+i} position={p} rotation={[0,0,rotation]}>
        <coneGeometry args={[.028,.115,8]}/><meshBasicMaterial color={color}/>
      </mesh>
    }))}
  </group>
}
function SliceMarker({level,mono}: {level:number;mono:boolean}) {
  const points = useMemo(()=>segments(Array.from({length:65},(_,i)=>{
    const a = Math.PI + i*Math.PI/64
    return radial(level,a,lumen(level)+.27)
  })).concat([[level,centre(level)-lumen(level)-.40,.04],[level,centre(level)-lumen(level)-.24,.04],
              [level,centre(level)+lumen(level)+.24,.04],[level,centre(level)+lumen(level)+.40,.04]]),[level])
  return <Trace points={points} color={mono?'#e5e5e5':'#cab7e1'}/>
}
export function anchors(variant: Variant, stage:number, slice:number, view:View): {id:string;label:string;point:Point}[] {
  const x = xAt(slice), a = Math.PI, r = radii(x,a,variant==='diseased'?bound(stage):0)
  const convert = (p:Point) => view==='cross'?toCross(p,x):p
  return [
    {id:'aorta-abdominalis',label:'Aorta abdominalis (karın aortu)',point:convert(radial(x,0,r[0]))},
    {id:'tunica-intima',label:'Tunica intima (damarın en iç tabakası)',point:convert(radial(x,a,(r[2]+r[3])/2))},
    {id:'tunica-media',label:'Tunica media (orta tabaka)',point:convert(radial(x,a,(r[1]+r[2])/2))},
    {id:'lumen',label:'Lumen (iç boşluk)',point:convert([x,centre(x)+.39,0])}
  ]
}
export default function Model({variant,stage,slice,flow,particles,mono,opening,view}:ModelProps) {
  const growth = variant==='diseased'?bound(stage):0, level=xAt(slice)
  return <group name={'atherosclerosis-'+variant}>
    <Vessel growth={growth} opening={view==='cross'?1:bound(opening)} level={view==='cross'?level:0} view={view} mono={mono}/>
    {view==='long' && <>
      <SliceMarker level={level} mono={mono}/>
      {particles && <Blood growth={growth} flow={flow} mono={mono}/>}
    </>}
  </group>
}
