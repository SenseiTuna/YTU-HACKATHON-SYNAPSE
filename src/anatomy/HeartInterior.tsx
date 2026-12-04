import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Quaternion,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import type { Group } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point } from './geometry.ts'
import {
  getHeartInteriorSurfaces,
  getHeartLessonGeometry,
  heartInteriorFibers,
  sampleHeartFlow,
} from './heartInteriorGeometry.ts'
import type { HeartFlowPath, HeartLessonFlow, HeartValveGeometry } from './heartInteriorGeometry.ts'

export type { HeartLessonFlow } from './heartInteriorGeometry.ts'

interface HeartInteriorProps {
  lesson?: HeartLessonFlow
  animated?: boolean
}

const chamberVertex = `
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-viewPosition.xyz);
    gl_Position = projectionMatrix * viewPosition;
  }
`

const chamberFragment = `
  uniform vec3 tint;
  uniform float opacity;
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    vec3 normal = normalize(vNormal);
    float facing = abs(dot(normal, normalize(vView)));
    float rim = pow(1.0 - facing, 1.85);
    float glow = max(0.0, dot(normal, normalize(vec3(-0.6, 0.55, 0.3))));
    vec3 light = mix(tint * (0.51 + glow * 0.53), mix(tint, vec3(0.71, 0.87, 1.0), 0.22), rim);
    gl_FragColor = vec4(light, opacity * (0.33 + rim * 0.79));
    #include <colorspace_fragment>
  }
`

function lineFrom(points: Point[]) {
  const positions = []
  for (let index = 1; index < points.length; index += 1) {
    positions.push(...points[index - 1], ...points[index])
  }
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3))
}

function leafletSurface(points: Point[]) {
  const section = points.length / 2
  const triangles = []

  for (let index = 1; index < section; index += 1) {
    const previous = index - 1
    const inner = points.length - 1 - index
    const innerPrevious = inner + 1
    triangles.push(previous, index, inner, previous, inner, innerPrevious)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points.flat(), 3))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  return geometry
}

const chambers = getHeartInteriorSurfaces().map(({ geometry, color, opacity }) => ({
  geometry,
  uniforms: { tint: { value: new Color(color) }, opacity: { value: opacity } },
}))
const fibers = heartInteriorFibers.map(({ points, color, opacity }) => ({ geometry: lineFrom(points), color, opacity }))
const upward = new Vector3(0, 1, 0)
const arrowGeometry = new ConeGeometry(0.029, 0.067, 12)
const dropGeometry = new SphereGeometry(1, 12, 8)
const particleMarks = [0.03, 0.19, 0.35, 0.51, 0.67, 0.83]
const arrowMarks = [0.28, 0.55, 0.82]

function ValveShape({ valve }: { valve: HeartValveGeometry }) {
  const geometries = useMemo(() => ({
    ring: lineFrom(valve.ring),
    surfaces: valve.leaflets.map(leafletSurface),
    margins: valve.leaflets.map((leaflet) => lineFrom(leaflet.slice(leaflet.length / 2))),
  }), [valve])

  useEffect(() => () => {
    geometries.ring.dispose()
    geometries.surfaces.forEach((geometry) => geometry.dispose())
    geometries.margins.forEach((geometry) => geometry.dispose())
  }, [geometries])

  return (
    <group name={`${valve.id}-${valve.state}`}>
      <lineSegments geometry={geometries.ring} renderOrder={3}>
        <lineBasicMaterial color={valve.color} opacity={valve.state === 'neutral' ? 0.49 : 0.95} transparent
          depthWrite={false} depthTest={false} toneMapped={false} />
      </lineSegments>
      {geometries.surfaces.map((geometry) => (
        <mesh key={geometry.uuid} geometry={geometry} renderOrder={3}>
          <meshBasicMaterial color={valve.color} opacity={0.49} transparent depthWrite={false} depthTest={false} side={DoubleSide} toneMapped={false} />
        </mesh>
      ))}
      {geometries.margins.map((geometry) => (
        <lineSegments key={geometry.uuid} geometry={geometry} renderOrder={3}>
          <lineBasicMaterial color={valve.color} opacity={0.92} transparent depthWrite={false} depthTest={false} toneMapped={false} />
        </lineSegments>
      ))}
    </group>
  )
}

function buildFlowTube(flow: HeartFlowPath, radius: number) {
  const makeTube = (points: Point[]) => new TubeGeometry(
    new CatmullRomCurve3(points.map((point) => new Vector3(...point))),
    Math.max(points.length - 1, 7),
    radius,
    7,
    false,
  )

  if (!flow.dashed) return makeTube(flow.samples)

  const dashes = []
  for (let index = 0; index < flow.samples.length - 1; index += 6) {
    dashes.push(makeTube(flow.samples.slice(index, index + 4)))
  }

  const tube = mergeGeometries(dashes)
  dashes.forEach((geometry) => geometry.dispose())
  return tube
}

function FlowGuide({ flow, animated }: { flow: HeartFlowPath; animated: boolean }) {
  const particles = useRef<Group>(null)
  const clock = useRef<{ lastTime: number | null; elapsed: number }>({ lastTime: null, elapsed: 0 })
  const invalidate = useThree((state) => state.invalidate)
  const stroke = useMemo(() => buildFlowTube(flow, flow.width / 2), [flow])
  const glow = useMemo(() => buildFlowTube(flow, flow.width / 2 + 0.024), [flow])
  const arrows = useMemo(() => arrowMarks.map((mark) => {
    const { point, direction } = sampleHeartFlow(flow, mark)
    return { point, quaternion: new Quaternion().setFromUnitVectors(upward, new Vector3(...direction)) }
  }), [flow])

  useEffect(() => () => {
    stroke.dispose()
    glow.dispose()
  }, [stroke, glow])

  useEffect(() => {
    function resetFrame() {
      clock.current.lastTime = null
      invalidate()
    }

    resetFrame()
    document.addEventListener('visibilitychange', resetFrame)
    return () => document.removeEventListener('visibilitychange', resetFrame)
  }, [animated, flow, invalidate])

  useFrame(() => {
    if (!animated || document.hidden || !particles.current) return
    const now = performance.now()
    const time = clock.current
    if (time.lastTime !== null) time.elapsed += (now - time.lastTime) / 1000
    time.lastTime = now
    const ticks = time.elapsed / (flow.dashed ? 3 : 3.6)

    particles.current.children.forEach((particle, index) => {
      const progress = (ticks + particleMarks[index]) % 1
      const { point } = sampleHeartFlow(flow, progress)
      particle.position.set(...point)
    })

    invalidate()
  })

  return (
    <group name={flow.id}>
      <mesh geometry={glow} renderOrder={4}>
        <meshBasicMaterial color={flow.color} opacity={0.12} transparent depthWrite={false} depthTest={false} toneMapped={false} />
      </mesh>
      <mesh geometry={stroke} renderOrder={4}>
        <meshBasicMaterial color={flow.color} opacity={0.78} transparent depthWrite={false} depthTest={false} toneMapped={false} />
      </mesh>
      {arrows.map(({ point, quaternion }, index) => (
        <mesh geometry={arrowGeometry} key={arrowMarks[index]} position={point} quaternion={quaternion} renderOrder={5}>
          <meshBasicMaterial color={flow.color} transparent depthWrite={false} depthTest={false} toneMapped={false} />
        </mesh>
      ))}
      <group ref={particles} visible={animated}>
        {particleMarks.map((mark) => (
          <group key={mark} position={sampleHeartFlow(flow, mark).point}>
            <mesh geometry={dropGeometry} renderOrder={5} scale={0.041}>
              <meshBasicMaterial color={flow.color} opacity={0.28} transparent depthWrite={false} depthTest={false} toneMapped={false} />
            </mesh>
            <mesh geometry={dropGeometry} renderOrder={6} scale={0.017}>
              <meshBasicMaterial color="#edffff" transparent depthWrite={false} depthTest={false} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

export default function HeartInterior({ lesson, animated = false }: HeartInteriorProps) {
  const { valves, flows } = getHeartLessonGeometry(lesson)

  return (
    <group name="heart-interior">
      {chambers.map(({ geometry, uniforms }) => (
        <mesh key={geometry.uuid} geometry={geometry} renderOrder={0}>
          <shaderMaterial uniforms={uniforms} vertexShader={chamberVertex} fragmentShader={chamberFragment}
            transparent depthWrite={false} side={DoubleSide} />
        </mesh>
      ))}
      {fibers.map(({ geometry, color, opacity }) => (
        <lineSegments key={geometry.uuid} geometry={geometry} renderOrder={1}>
          <lineBasicMaterial color={color} opacity={opacity} transparent depthWrite={false} toneMapped={false} />
        </lineSegments>
      ))}
      {valves.map((valve) => <ValveShape key={valve.id} valve={valve} />)}
      {flows.map((flow) => <FlowGuide key={flow.id} flow={flow} animated={animated} />)}
    </group>
  )
}
