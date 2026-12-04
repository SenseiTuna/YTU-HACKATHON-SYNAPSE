import { useLayoutEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import {
  ConeGeometry, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, Object3D, SphereGeometry, Vector3,
} from 'three'
import type { BufferGeometry, Group, InstancedMesh, Mesh } from 'three'
import {
  antegradePoint, calfLeaflets, calfMuscles, calfVeins, clamp, pumpState, refluxGuide, refluxPoint,
} from './calfGeometry'
import type { CalfVariant, Point } from './calfGeometry'

export type { CalfVariant }

export interface CalfPumpProps {
  variant: CalfVariant
  /** One step, with contraction in the first half and relaxation in the second. */
  position: number
  traces: boolean
}

export const pumpAnchors = {
  vein: [.19, 1.66, .26],
  valve: [.05, .63, .31],
  muscle: [-.96, -.44, .27],
} satisfies Record<string, Point>

const muscleMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: .79, side: DoubleSide })
const wallMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: .68, side: DoubleSide })
const liningMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: .42, side: DoubleSide })
const valveMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: .56, side: DoubleSide })
const marginMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: .46, side: DoubleSide })

const arrowHead = new ConeGeometry(1, 1, 14)
const arrowTrail = new SphereGeometry(1, 10, 8)
const forwardLight = new MeshBasicMaterial({ color: '#a7f7cf', toneMapped: false })
const forwardTrail = new MeshBasicMaterial({ color: '#65ae9c', toneMapped: false })
const refluxLight = new MeshBasicMaterial({ color: '#e5ffc1', toneMapped: false })
const refluxTrail = new MeshBasicMaterial({ color: '#9fbd75', toneMapped: false })
const up = new Vector3(0, 1, 0)

interface Transit {
  launch: number
  duration: number
  lane: number
  branch?: boolean
}

const forwardTransit: Transit[] = [
  { launch: .012, duration: .38, lane: .017 },
  { launch: .061, duration: .36, lane: -.028, branch: true },
  { launch: .113, duration: .34, lane: .018 },
  { launch: .162, duration: .33, lane: -.025, branch: true },
  { launch: .211, duration: .32, lane: .024 },
  { launch: .254, duration: .31, lane: -.028, branch: true },
  { launch: .298, duration: .30, lane: .021 },
]

const refluxTransit: Transit[] = [
  { launch: .566, duration: .35, lane: -.026 },
  { launch: .624, duration: .34, lane: .014 },
  { launch: .686, duration: .30, lane: .029 },
]

function Flow({ phase, backwards = false }: { phase: number; backwards?: boolean }) {
  const heads = useRef<InstancedMesh>(null)
  const tails = useRef<InstancedMesh>(null)
  const scratch = useMemo(() => ({ arrow: new Object3D(), direction: new Vector3() }), [])
  const transit = backwards ? refluxTransit : forwardTransit
  const guideOpacity = .44 * clamp((phase - .578) / .10) * clamp((.97 - phase) / .09)

  useLayoutEffect(() => {
    if (!heads.current || !tails.current) return
    const { arrow, direction } = scratch
    const advance = backwards ? -1 : 1
    for (const [i, run] of transit.entries()) {
      const progress = clamp((phase - run.launch) / run.duration)
      const amplitude = Math.min(1, progress / .10, (1 - progress) / .08)
      const y = backwards ? 1.66 - 3.24 * progress : -2.02 + 4.06 * progress
      const path = backwards
        ? (height: number) => refluxPoint(height, run.lane)
        : (height: number) => antegradePoint(height, run.lane, run.branch ?? false)
      const point = path(y)
      direction.copy(path(y + .02 * advance)).sub(point).normalize()
      arrow.quaternion.setFromUnitVectors(up, direction)
      arrow.position.copy(point).addScaledVector(direction, .041 * amplitude)
      arrow.scale.set(.046 * amplitude, .123 * amplitude, .041 * amplitude)
      arrow.updateMatrix()
      heads.current.setMatrixAt(i, arrow.matrix)
      arrow.position.copy(point).addScaledVector(direction, -.080 * amplitude)
      arrow.scale.set(.014 * amplitude, .122 * amplitude, .014 * amplitude)
      arrow.updateMatrix()
      tails.current.setMatrixAt(i, arrow.matrix)
    }
    heads.current.instanceMatrix.needsUpdate = true
    tails.current.instanceMatrix.needsUpdate = true
  }, [backwards, phase, scratch, transit])

  return <group name={backwards ? 'retrograde-transvalvular-flow' : 'proximal-calf-vein-flow'}>
    {backwards && <mesh geometry={refluxGuide} visible={guideOpacity > 0}>
      <meshBasicMaterial color="#b8d894" toneMapped={false} transparent opacity={guideOpacity} depthWrite={false} />
    </mesh>}
    <instancedMesh ref={tails} args={[arrowTrail, backwards ? refluxTrail : forwardTrail, transit.length]} frustumCulled={false} />
    <instancedMesh ref={heads} args={[arrowHead, backwards ? refluxLight : forwardLight, transit.length]} frustumCulled={false} />
  </group>
}

function Vein({ name, parts }: { name: string; parts: Record<string, BufferGeometry> }) {
  return <group name={name}>
    {Object.entries(parts).map(([section, geometry]) => <mesh key={section} name={section}
      args={[geometry, section === 'lumen' ? liningMaterial : wallMaterial]} />)}
  </group>
}

function morph(group: Group | null, value: number) {
  group?.traverse((object) => {
    const influences = (object as Mesh).morphTargetInfluences
    if (influences) influences[0] = value
  })
}

export function CalfPump({ variant, position, traces }: CalfPumpProps) {
  const muscle = useRef<Group>(null)
  const veins = useRef<Group>(null)
  const valve = useRef<Group>(null)
  const { phase, squeeze, closure } = pumpState(position)
  const invalidate = useThree((state) => state.invalidate)

  useLayoutEffect(() => {
    morph(muscle.current, squeeze)
    morph(veins.current, squeeze)
  }, [squeeze])
  useLayoutEffect(() => morph(valve.current, closure), [closure, variant])
  // Instance matrices and morph influences are updated imperatively. Demand-driven
  // hosts need a new frame even when the React mesh props themselves stay equal.
  useLayoutEffect(() => { invalidate() }, [invalidate, phase, traces, variant])

  return <group name={`posterior-calf-pump-${variant}`}>
    <group ref={muscle} name="musculus-gastrocnemius" dispose={null}>
      <mesh name="caput-mediale" args={[calfMuscles.medial, muscleMaterial]} />
      <mesh name="caput-laterale" args={[calfMuscles.lateral, muscleMaterial]} />
      <mesh name="musculus-soleus" args={[calfMuscles.soleus, muscleMaterial]} />
    </group>
    <group ref={veins} name="deep-calf-venous-outflow" dispose={null}>
      <Vein name="vena-tibialis-posterior" parts={calfVeins.tributary} />
      <Vein name="deep-vein-to-vena-poplitea" parts={calfVeins.popliteal} />
    </group>
    <group ref={valve} name="valvula-venosa" dispose={null}>
      {calfLeaflets[variant].map(({ surface, edge }, i) => <group key={i} name={i === 0 ? 'left-pocket-leaflet' : 'right-pocket-leaflet'}>
        <mesh name="leaflet-pocket" args={[surface, valveMaterial]} />
        <mesh name="free-coapting-edge" args={[edge, marginMaterial]} />
      </group>)}
    </group>
    {traces && <Flow phase={phase} />}
    {traces && variant === 'venous' && <Flow phase={phase} backwards />}
  </group>
}

export default CalfPump
