import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  ConeGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, Mesh, Object3D,
  SphereGeometry, TubeGeometry, Vector3,
} from 'three'
import type { Point } from '../../anatomy/geometry'
import {
  annulus, aorticCusps, chordTip, ink, leafletParts, mitralTarget, posteriorAnchor, shorten,
  stateAt, streams, supports, trabeculae, walls,
} from './geometry'
import type { MitralVariant } from './geometry'

export { mitralTarget }
export type { MitralVariant }
export interface MitralModelProps {
  variant: MitralVariant
  /** Normalized project cardiac cycle; ventricular systole occupies [0, .42). */
  position: number
  particles?: boolean
}
export function mitralAnchors(variant: MitralVariant, position: number): { id: string; label: string; point: Point }[] {
  return [
    { id: 'left-atrium', label: 'Atrium sinistrum (sol kulakçık)', point: [.57, .84, -.24] },
    { id: 'left-ventricle', label: 'Ventriculus sinister (sol karıncık)', point: shorten([.03, -.69, -.19], stateAt(position).squeeze) },
    { id: 'mitral', label: 'Valva mitralis (mitral kapak)', point: [-.27, .14, .10] },
    { id: 'posterior-leaflet', label: 'Cuspis posterior (arka yaprakçık)', point: posteriorAnchor(variant, position) },
  ]
}
// All model assets are generated locally and shared between the comparison panels.
const leaflets = { healthy: leafletParts('healthy'), diseased: leafletParts('diseased') }
const tailGeometry = new SphereGeometry(1, 9, 8)
const headGeometry = new ConeGeometry(1, 1, 12)
const chordGeometry = new CylinderGeometry(1, 1, 1, 7)
const guideGeometry = Object.fromEntries(Object.entries(streams).map(([key, path]) =>
  [key, new TubeGeometry(path, 64, .008, 6, false)]))
const up = new Vector3(0, 1, 0)

function Tendon({ from, to, radius }: { from: Point; to: Point; radius: number }) {
  const base = new Vector3(...from), tip = new Vector3(...to)
  const axis = tip.clone().sub(base)
  const obj = new Object3D()
  obj.position.copy(base).lerp(tip, .5)
  obj.scale.set(radius, axis.length(), radius)
  obj.quaternion.setFromUnitVectors(up, axis.normalize())
  return <mesh geometry={chordGeometry} position={obj.position} quaternion={obj.quaternion} scale={obj.scale}>
    <meshStandardMaterial color={ink.cords} roughness={.68} />
  </mesh>
}
function PapillaryApparatus({ variant, squeeze, closed }: { variant: MitralVariant; squeeze: number; closed: number }) {
  return <group name="musculi-papillares-et-chordae-tendineae">
    {supports.map(({ base, tip, q }, index) => {
      const start = shorten([...base], squeeze), end = shorten([...tip], squeeze)
      const axis = new Vector3(...end).sub(new Vector3(...start))
      const obj = new Object3D()
      obj.position.set(...start).lerp(new Vector3(...end), .34)
      obj.scale.set(.097, axis.length() * .66, .086)
      obj.quaternion.setFromUnitVectors(up, axis.normalize())
      return <group key={index} name={'papillary-' + index}>
        <mesh geometry={tailGeometry} position={obj.position} quaternion={obj.quaternion} scale={obj.scale}>
          <meshStandardMaterial color={ink.papilla} roughness={.69} />
        </mesh>
        {(['anterior', 'posterior'] as const).flatMap(side => q.map(offset =>
          <Tendon key={side + offset} from={end} to={chordTip(side, offset, closed, variant)} radius={.006} />))}
      </group>
    })}
  </group>
}
type StreamName = keyof typeof streams
/** Tails taper into arrowheads so a frozen frame retains the direction.
 * Every particle is a deterministic function of the host's cycle position. */
function Stream({ name, progress, strength }: { name: StreamName; progress: number; strength: number }) {
  const tails = useRef<InstancedMesh>(null), heads = useRef<InstancedMesh>(null)
  const scratch = useMemo(() => ({ obj: new Object3D(), p: new Vector3(), dir: new Vector3() }), [])
  const count = name === 'jet' ? 7 : 10
  const path = streams[name], color = name === 'jet' ? ink.jet : ink.forward
  useLayoutEffect(() => {
    if (!tails.current || !heads.current || strength <= .002) return
    const { obj, p, dir } = scratch
    for (let i = 0; i < count; i++) {
      const t = (i / count + progress * (name === 'jet' ? 1.23 : .94)) % 1
      path.getPointAt(t, p)
      path.getTangentAt(t, dir)
      const envelope = Math.min(1, t / .035, (1 - t) / .055) * strength
      const spread = name === 'jet' ? .018 + .035 * t : .040
      // A narrow envelope at the gap keeps the regurgitant jet rooted there.
      p.x += spread * Math.sin(i * 4.16) * Math.min(1, Math.abs(t - .27) * 5)
      p.z += spread * .55 * Math.cos(i * 3.8)
      obj.quaternion.setFromUnitVectors(up, dir)
      obj.position.copy(p).addScaledVector(dir, -.038 * envelope)
      obj.scale.set(.014 * envelope, .059 * envelope, .014 * envelope)
      obj.updateMatrix()
      tails.current.setMatrixAt(i, obj.matrix)
      obj.position.copy(p).addScaledVector(dir, .026 * envelope)
      obj.scale.set(.032 * envelope, .081 * envelope, .032 * envelope)
      obj.updateMatrix()
      heads.current.setMatrixAt(i, obj.matrix)
    }
    tails.current.instanceMatrix.needsUpdate = true
    heads.current.instanceMatrix.needsUpdate = true
  }, [count, name, path, progress, scratch, strength])
  return <group name={name + '-flow'} visible={strength > .002}>
    <mesh geometry={guideGeometry[name]}>
      <meshBasicMaterial color={color} transparent opacity={.43 * strength} depthWrite={false} />
    </mesh>
    <instancedMesh ref={tails} args={[tailGeometry, undefined, count]} frustumCulled={false}>
      <meshBasicMaterial color={color} toneMapped={false} />
    </instancedMesh>
    <instancedMesh ref={heads} args={[headGeometry, undefined, count]} frustumCulled={false}>
      <meshBasicMaterial color={color} toneMapped={false} />
    </instancedMesh>
  </group>
}
function setMorph(group: Group | null, value: number) {
  if (!group) return
  for (const mesh of group.children as Mesh[]) {
    if (mesh.morphTargetInfluences) mesh.morphTargetInfluences[0] = value
  }
}
export default function MitralModel({ variant, position, particles = true }: MitralModelProps) {
  const myocardium = useRef<Group>(null), valve = useRef<Group>(null), outlet = useRef<Group>(null)
  const { closed, squeeze, ejection, filling, p } = stateAt(position)
  useLayoutEffect(() => {
    setMorph(myocardium.current, squeeze)
    setMorph(valve.current, closed)
    setMorph(outlet.current, ejection)
  }, [closed, ejection, squeeze, variant])
  return <group name={'mitral-' + variant}>
    <group ref={myocardium} name="left-heart-long-axis">
      {walls.map(({ name, geometry, color, shine }) => <mesh key={name} name={name} args={[geometry]}>
        <meshStandardMaterial color={color} vertexColors side={DoubleSide} roughness={shine ? .24 : .74} metalness={shine ? .24 : .025} />
      </mesh>)}
    </group>
    <group name="trabeculae-carneae" scale={[1 - .085 * squeeze, 1 - .082 * squeeze, 1 - .075 * squeeze]}
      position={[.24 * .085 * squeeze, .14 * .082 * squeeze, 0]}>
      {trabeculae.map((geo, i) => <mesh key={i} geometry={geo}>
        <meshStandardMaterial color={ink.fibers} roughness={.79} />
      </mesh>)}
    </group>
    <group name="valva-mitralis">
      {annulus.map((g, i) => <mesh key={i} geometry={g}>
        <meshStandardMaterial color={ink.annulus} roughness={.45} />
      </mesh>)}
      <group ref={valve}>
        {leaflets[variant].map(({ name, geometry, color }) => <mesh key={name} args={[geometry]} name={name}>
          <meshStandardMaterial color={color} vertexColors={!!geometry.attributes.color} side={DoubleSide} roughness={.51} />
        </mesh>)}
      </group>
    </group>
    <group ref={outlet} name="valva-aortae">
      {aorticCusps.map((g, i) => <mesh key={i} args={[g]}><meshStandardMaterial color={ink.cusp} side={DoubleSide} roughness={.54} /></mesh>)}
    </group>
    <PapillaryApparatus variant={variant} closed={closed} squeeze={squeeze} />
    {particles && <group name="directional-flow">
      <Stream name="filling" strength={filling} progress={p} />
      <Stream name="ejection" strength={ejection} progress={p} />
      {variant === 'diseased' && <Stream name="jet" strength={ejection} progress={p} />}
    </group>}
  </group>
}
