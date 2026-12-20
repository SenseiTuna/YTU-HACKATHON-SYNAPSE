import { useMemo } from 'react'
import { BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, TubeGeometry, Vector3 } from 'three'
import { organPieces } from '../../v2/organGeometry'

export type Scale = 'organ' | 'lobule' | 'cell'
export interface ModelProps { diseased: boolean; stage: number; scale: Scale; marked: boolean }
type Point = [number, number, number]
const clamp = (n: number) => Math.max(0, Math.min(1, n))

/** Labels are anchored in the same world coordinates as the geometry. */
export function anchors({ scale, diseased, stage }: ModelProps): { label: string; point: Point }[] {
  if (scale === 'organ') return [
    { label: 'Hepar (karaciğer)', point: [-.55, .55, .65] },
    { label: 'Vesica biliaris (safra kesesi)', point: [-.10125, -.5805, .431] },
    { label: 'Lobulus hepatis (karaciğer lobülü)', point: [-.72, .15, .695] },
  ]
  if (scale === 'lobule') return [
    { label: 'Lobulus hepatis (karaciğer lobülü)', point: [-1.55, 1.15, .1] },
    { label: 'Sinüzoid', point: [.66, .66, .035] },
    { label: 'Hepatocytus (karaciğer hücresi)', point: [.94, 0, .16] },
    { label: 'Santral ven', point: [0, 0, .32] },
  ]
  const g = diseased ? clamp(stage) : 0
  return [
    { label: 'Hepatocytus (karaciğer hücresi)', point: [-1.48, .8, .2] },
    { label: 'Hücre çekirdeği', point: [-.45 - .65 * g, -.12 - .18 * g, .11] },
    ...(g > .02 ? [{ label: 'Hücre içi lipid damlası', point: [.22, .12, -.07+.44*g] as Point }] : []),
  ]
}

function Ball({ position, scale, color, opacity = 1 }: { position: Point; scale: Point; color: string; opacity?: number }) {
  return <mesh position={position} scale={scale}><sphereGeometry args={[1, 40, 28]} /><meshStandardMaterial color={color} transparent={opacity < 1} opacity={opacity} roughness={.45} /></mesh>
}
function Organ({ marked }: { marked: boolean }) {
  return <group>
    {/* The atlas geometry keeps the liver and its neighbours in their anatomical positions. */}
    <group scale={2.25} position={[.9, 1.35, -.1]}>
      {organPieces.filter(piece => ['liver', 'stomach', 'gallbladder'].includes(piece.id)).map((piece, i) => <mesh key={i} geometry={piece.geometry}>
        <meshStandardMaterial color={piece.id === 'liver' ? '#9b6877' : piece.id === 'stomach' ? '#75678c' : '#7cab79'} roughness={.6} side={DoubleSide} />
      </mesh>)}
    </group>
    <mesh position={[-.72, .15, .69]}><ringGeometry args={[.19, .24, 6]} /><meshBasicMaterial color={marked ? '#b7f2d0' : '#72c7ad'} side={DoubleSide} /></mesh>
    <mesh position={[-.72, .15, .695]}><circleGeometry args={[.19, 6]} /><meshBasicMaterial color="#70bca8" transparent opacity={.38} /></mesh>
  </group>
}
const sinusoidChannels = Array.from({length:12}, (_,i) => {
  const angle=(i+.5)*Math.PI/6
  const points=[.24,.52,.9,1.25,1.68].map((radius,j)=>{
    const a=angle+.035*Math.sin(j*Math.PI/2+i)
    return new Vector3(radius*Math.cos(a), radius*Math.sin(a),.005)
  })
  return new TubeGeometry(new CatmullRomCurve3(points),24,.053,10,false)
})
function Lobule({ diseased, stage, marked }: ModelProps) {
  const g = diseased ? clamp(stage) : 0
  const cells = useMemo(() => Array.from({ length: 12 }, (_, row) => Array.from({ length: 4 }, (_, j) => {
    const a = row * Math.PI / 6, r = .58 + j * .36
    return { x: Math.cos(a)*r, y: Math.sin(a)*r, a, row, j }
  })).flat(), [])
  return <group>
    <mesh position={[0, 0, -.18]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[1.95, 1.95, .3, 6]} /><meshStandardMaterial color="#385f62" transparent opacity={.6} /></mesh>
    {/* Radial hepatocyte plates leave visibly open sinusoidal channels. */}
    {sinusoidChannels.map((geo,i)=><mesh key={i} geometry={geo}><meshStandardMaterial color="#569799" roughness={.61}/></mesh>)}
    {cells.map(({x,y,a,row,j}) => <group key={`${row}-${j}`} position={[x,y,0]} rotation={[0,0,a]}>
      <Ball position={[0,0,0]} scale={[.193,.10+j*.029,.14]} color="#a9879d" opacity={.56} />
      <Ball position={[-.036-.075*g,-.012,.07]} scale={[.032,.031,.028]} color="#9187c4"/>
      {g > .01 && <Ball position={[.025,.01,.02]} scale={[.095*g,.085*g,.078*g]} color="#f4ce76" />}
    </group>)}
    <mesh position={[0,0,.16]}><ringGeometry args={[.21,.31,48]} /><meshStandardMaterial color="#7296a0" side={DoubleSide} /></mesh><mesh position={[0,0,.14]}><circleGeometry args={[.21,48]} /><meshBasicMaterial color="#203e51" /></mesh>
    {marked && <mesh position={[.94,0,.18]}><ringGeometry args={[.24,.28,48]} /><meshBasicMaterial color="#c7ffd7" side={DoubleSide} /></mesh>}
  </group>
}
// The open face is an equatorial section. The small radial variations give
// the cut hepatocyte a rounded polygonal boundary shared by wall and margin.
function cellSurface(rim: boolean) {
  const vertex: number[] = [], shade: number[] = [], index: number[] = []
  const rows = rim ? 5 : 32, columns = 96
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
    const a = 2 * Math.PI * i / columns, t = j / rows
    const contour = 1 + .035 * Math.cos(5*a+.4) + .024 * Math.sin(3*a)
    const r = contour * (rim ? .955 + .045*t : .955*Math.sin(t*Math.PI/2))
    vertex.push(1.65*r*Math.cos(a),1.38*r*Math.sin(a),rim ? .012*Math.sin(Math.PI*t) : -.75*Math.cos(t*Math.PI/2))
    const k = .86 + .063*Math.sin(23*a+19*t)*Math.sin(31*t-7*a) + .046*Math.cos(57*a+63*t)
    shade.push(k,k,k)
    const n=j*(columns+1)+i
    if (j<rows && i<columns) index.push(n,n+1,n+columns+2,n,n+columns+2,n+columns+1)
  }
  const geo=new BufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position',new Float32BufferAttribute(vertex,3))
  geo.setAttribute('color',new Float32BufferAttribute(shade,3))
  geo.computeVertexNormals()
  return geo
}
const cytoplasm=cellSurface(false), cutRim=cellSurface(true)
function Cell({ diseased, stage, marked }: ModelProps) {
  const g = diseased ? clamp(stage) : 0
  return <group>
    <mesh geometry={cytoplasm}><meshStandardMaterial color="#76637b" roughness={.84} vertexColors side={DoubleSide}/></mesh>
    <mesh geometry={cutRim}><meshStandardMaterial color={marked?'#abdbc7':'#c5b1bd'} vertexColors side={DoubleSide}/></mesh>
    <Ball position={[-.45-.65*g,-.12-.18*g,-.13]} scale={[.29,.30,.24]} color="#8b81c6" />
    <Ball position={[-.49-.65*g,-.1-.18*g,.083]} scale={[.095,.085,.05]} color="#ddd0ed" />
    {g > .001 && <Ball position={[.22,.12,-.15]} scale={[.08+.95*g,.08+.87*g,.08+.44*g]} color="#e9cb81" />}
    {Array.from({length: 3}, (_, i) => g>.001 && <Ball key={i} position={[[.95,-.62,-.18],[-.72,.78,-.18],[.77,.90,-.13]][i] as Point}
      scale={[.12*g,.12*g,.10*g]} color="#daba76" />)}
  </group>
}
export default function Model(props: ModelProps) {
  return props.scale === 'organ' ? <Organ marked={props.marked} /> : props.scale === 'lobule' ? <Lobule {...props} /> : <Cell {...props} />
}
