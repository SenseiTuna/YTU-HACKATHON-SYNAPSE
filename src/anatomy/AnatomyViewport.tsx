import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent, PointerEvent, ReactNode } from 'react'
import { BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh, MathUtils, Matrix4, Mesh, OrthographicCamera, Quaternion, Raycaster, Vector2, Vector3 } from 'three'
import type { CardiacCycleClock } from '../atlas/cardiacCycle'
import type { SubscribeCardiacCycle } from '../atlas/useCardiacCycle'
import AnatomyFallback from './AnatomyFallback'
import type { HeartLessonFlow } from './HeartInterior'
const HeartInterior = lazy(() => import('./HeartInterior'))
import { heartInteriorAnchors, lessonHeartScale } from './heartInteriorGeometry'
import { advanceBeat, beatScale, BODY_HEART_CENTER, BODY_HEART_SCALE, HEART_MARKER, buildBody, buildHeartBase, frameAnatomy } from './geometry'
import type { AnatomySurface, BeatClock } from './geometry'
type OrganSystem = 'circulatory' | 'aorta' | 'left-atrium' | 'left-ventricle'
const heartMarker = { anchor: HEART_MARKER, accessibleName: 'Kalbi incele', label: 'Kalp', color: '#79e4dd' }
const detailMarkers = heartInteriorAnchors.filter((anchor) =>
  anchor.id === 'aorta' || anchor.id === 'left-atrium' || anchor.id === 'left-ventricle',
)
const markerData = (id: OrganSystem) => id === 'circulatory'
  ? heartMarker
  : { ...detailMarkers.find((marker) => marker.id === id)!, color: '#9ae0dd' }

import './anatomy.css'

export interface AnatomyViewportProps {
  view: 'body' | 'heart'
  bpm: number | null
  animated: boolean
  azimuth: number
  zoom: number
  resetKey: number
  lessonFlow?: HeartLessonFlow
  cycleClock?: CardiacCycleClock
  subscribeCycle?: SubscribeCardiacCycle
  onSelectHeart: () => void
  onRotate?: (azimuth: number) => void
}

type MarkerUpdate = (system: OrganSystem, x: number, y: number, width: number, height: number) => void

interface SceneProps extends Pick<AnatomyViewportProps, 'view' | 'bpm' | 'azimuth' | 'zoom' | 'animated' | 'lessonFlow' | 'cycleClock' | 'subscribeCycle'> {
  heart: AnatomySurface[]
  visible: OrganSystem[]
  beat: BeatClock
  onMark: MarkerUpdate
  onSelect: (system: OrganSystem) => void
}

const body = buildBody()
const preview = buildHeartBase(false)


const tubeGeometry = new CylinderGeometry(1, 1, 1, 5)
const tubeUp = new Vector3(0, 1, 0)

function BodyVessels({ geometry, color }: { geometry: BufferGeometry; color: string }) {
  const mesh = useRef<InstancedMesh>(null)
  const positions = geometry.getAttribute('position')
  const count = positions.count / 2
  useLayoutEffect(() => {
    if (!mesh.current) return
    const start = new Vector3()
    const end = new Vector3()
    const direction = new Vector3()
    const rotation = new Quaternion()
    const matrix = new Matrix4()
    const scale = new Vector3()
    for (let index = 0; index < count; index += 1) {
      start.fromBufferAttribute(positions, index * 2)
      end.fromBufferAttribute(positions, index * 2 + 1)
      direction.subVectors(end, start)
      rotation.setFromUnitVectors(tubeUp, direction.clone().normalize())
      scale.set(0.018, direction.length(), 0.018)
      matrix.compose(start.add(end).multiplyScalar(0.5), rotation, scale)
      mesh.current.setMatrixAt(index, matrix)
    }
    mesh.current.instanceMatrix.needsUpdate = true
  }, [count, positions])
  return <instancedMesh ref={mesh} args={[tubeGeometry, undefined, count]} renderOrder={6}>
    <meshBasicMaterial color={color} transparent opacity={0.86} depthWrite={false} depthTest={false} toneMapped={false} />
  </instancedMesh>
}

const heartGlassVertex = `varying vec3 vNormal; varying vec3 vView;
  void main() {
    vec4 p = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-p.xyz);
    gl_Position = projectionMatrix * p;
  }`
const heartGlassFragment = `varying vec3 vNormal; varying vec3 vView;
  uniform vec3 tint;
  void main() {
    vec3 n = normalize(vNormal);
    float facing = abs(dot(n, normalize(vView)));
    float edge = pow(1.0 - facing, 2.7);
    float highlight = pow(max(dot(n, normalize(vec3(-0.45, 0.72, 0.52))), 0.0), 18.0);
    vec3 color = tint * 0.40 + edge * tint * 0.68 + highlight * vec3(0.40, 0.52, 0.60);
    gl_FragColor = vec4(color, 0.017 + edge * 0.26 + highlight * 0.08);
    #include <colorspace_fragment>
  }`

class CanvasBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFailure()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

function AnatomyScene({ view, bpm, azimuth, zoom, animated, heart, visible, beat, onMark, onSelect, lessonFlow, cycleClock, subscribeCycle }: SceneProps) {
  const rig = useRef<Group>(null)
  const muscle = useRef<Group>(null)
  const anchor = useRef(new Vector3())
  const { camera, size, invalidate } = useThree()

  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return
    frameAnatomy(camera, size.width, size.height, view, zoom)
    invalidate()
  }, [camera, invalidate, size.width, size.height, view, zoom])

  useEffect(() => subscribeCycle?.(() => invalidate()), [subscribeCycle, invalidate])

  useFrame(() => {
    const scale = lessonFlow
      ? lessonHeartScale(lessonFlow, cycleClock)
      : beatScale(advanceBeat(beat, performance.now(), bpm, animated && !document.hidden))
    muscle.current?.scale.set(...scale)

    if (rig.current) {
      for (const system of visible) {
        const point = anchor.current.set(...markerData(system).anchor)
        if (view === 'heart' && muscle.current) muscle.current.localToWorld(point)
        else rig.current.localToWorld(point)
        point.project(camera)
        onMark(system, (point.x * 0.5 + 0.5) * size.width, (0.5 - point.y * 0.5) * size.height, size.width, size.height)
      }
    }
  })

  const fullBody = view === 'body'

  return (
    <>
      <ambientLight intensity={0.95} />
      <hemisphereLight args={['#b8fff4', '#40346f', 1.05]} />
      <directionalLight position={[-3.6, 4.3, 6.1]} intensity={1.8} color="#8fffee" />
      <directionalLight position={[4.8, 1.1, -3.5]} intensity={1.2} color="#a8a4ff" />
      <group ref={rig} rotation-y={MathUtils.degToRad(azimuth)}>
        {fullBody && (
          <>
            {body.surfaces.map((geometry) => (
              <mesh key={geometry.uuid} geometry={geometry} renderOrder={3}>
                <shaderMaterial transparent depthWrite={false} side={DoubleSide}
                  vertexShader={`varying vec3 vNormal; varying vec3 vView;
                    void main() {
                      vec4 positionInView = modelViewMatrix * vec4(position, 1.0);
                      vNormal = normalize(normalMatrix * normal);
                      vView = normalize(-positionInView.xyz);
                      gl_Position = projectionMatrix * positionInView;
                    }`}
                  fragmentShader={`varying vec3 vNormal; varying vec3 vView;
                    void main() {
                      float edge = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.4);
                      gl_FragColor = vec4(mix(vec3(0.025, 0.32, 0.34), vec3(0.22, 0.78, 0.74), edge), 0.045 + edge * 0.12);
                    }`} />
              </mesh>
            ))}
            <BodyVessels geometry={body.arteries} color="#76e3b3" />
            <BodyVessels geometry={body.veins} color="#b398ed" />
            <lineSegments geometry={body.wire} renderOrder={4}>
              <lineBasicMaterial transparent opacity={0.23} depthWrite={false} vertexColors toneMapped={false} />
            </lineSegments>
            <lineSegments geometry={body.contours} renderOrder={5}>
              <lineBasicMaterial transparent opacity={0.42} depthWrite={false} vertexColors toneMapped={false} />
            </lineSegments>

          </>
        )}
        <group position={fullBody ? BODY_HEART_CENTER : [0, 0, 0]} scale={fullBody ? BODY_HEART_SCALE : 1}
          onClick={fullBody ? (event) => {
            if (event.delta > 5) return
            event.stopPropagation()
            onSelect('circulatory')
          } : undefined}>
          <group ref={muscle}>
            {!fullBody && <Suspense fallback={null}><HeartInterior lesson={lessonFlow} cycleClock={cycleClock} /></Suspense>}
            {heart.map(({ geometry, color, coronary, glassTint = '#70cdd2' }) => {
              return <mesh key={geometry.uuid} geometry={geometry} renderOrder={coronary ? 3 : 2}>
                {fullBody ? <meshStandardMaterial color="#69d9c6" emissive="#157f79" emissiveIntensity={0.5} roughness={0.3} />
                  : coronary ? <meshBasicMaterial color={color} transparent opacity={lessonFlow?.revealed ? 0.30 : 0.62} depthWrite={false} />
                    : <shaderMaterial transparent depthWrite={false} side={DoubleSide}
                        uniforms={{ tint: { value: new Color(glassTint) } }} vertexShader={heartGlassVertex} fragmentShader={heartGlassFragment} />}
              </mesh>
            })}
          </group>
        </group>
      </group>
    </>
  )
}

export default function AnatomyViewport({ view, bpm, animated, azimuth, zoom, resetKey, onSelectHeart, onRotate, lessonFlow, cycleClock, subscribeCycle }: AnatomyViewportProps) {
  const [failed, setFailed] = useState(() => typeof window.WebGL2RenderingContext === 'undefined')
  const [detail, setDetail] = useState<AnatomySurface[] | null>(null)
  const markers = useRef<Partial<Record<OrganSystem, HTMLButtonElement>>>({})
  const markerPositions = useRef<Partial<Record<OrganSystem, { x: number; y: number; width: number; height: number }>>>({})
  const beat = useRef<BeatClock>({ phase: 0, previousTime: null, previousBpm: null }).current
  const activePointer = useRef<{ id: number; origin: number; azimuth: number; moved: boolean } | null>(null)
  const suppressClickUntil = useRef(0)
  const validBpm = bpm !== null && Number.isFinite(bpm) && bpm > 0 ? bpm : null
  const visible = useMemo<OrganSystem[]>(() => view === 'heart' ? ['aorta', 'left-atrium', 'left-ventricle'] : ['circulatory'], [view])
  const moving = animated && (lessonFlow ? view === 'heart' && lessonFlow.revealed && Boolean(cycleClock) : validBpm !== null)

  useEffect(() => {
    if (view !== 'heart') return
    let stale = false

    void import('./heartDetailGeometry').then(({ getDetailedHeart }) => {
      if (!stale) setDetail(getDetailedHeart(failed))
    }).catch(() => {
      if (!stale) setDetail(null)
    })

    return () => { stale = true }
  }, [view, failed])

  useEffect(() => {
    activePointer.current = null
  }, [resetKey])

  useLayoutEffect(() => {
    if (!moving) beat.previousTime = null
  }, [beat, moving])

  useEffect(() => {
    const resetBeatTime = () => { beat.previousTime = null }
    document.addEventListener('visibilitychange', resetBeatTime)
    return () => document.removeEventListener('visibilitychange', resetBeatTime)
  }, [beat])

  const mark = useCallback<MarkerUpdate>((system, x, y, width, height) => {
    markerPositions.current[system] = { x, y, width, height }
    // Lay labels out as a group so a narrow screen or a zoomed view cannot
    // place two touch targets on top of one another.
    const entries = visible.flatMap((id) => {
      const point = markerPositions.current[id]
      return point && markers.current[id] ? [{ id, ...point }] : []
    }).sort((a, b) => a.y - b.y)
    const gap = 44
    const tops: number[] = []
    entries.forEach((point, index) => {
      tops[index] = Math.max(22, point.y, index ? tops[index - 1] + gap : 22)
    })
    if (tops.length && tops[tops.length - 1] > height - 22) {
      tops[tops.length - 1] = height - 22
      for (let index = tops.length - 2; index >= 0; index -= 1) {
        tops[index] = Math.min(tops[index], tops[index + 1] - gap)
      }
    }
    entries.forEach((point, index) => {
      const label = markers.current[point.id]!
      const left = Math.max(8, Math.min(width - 8, point.x))
      const top = Math.max(22, tops[index])
      const detail = point.id !== 'circulatory'
      const labelWidth = point.id === 'left-atrium' || point.id === 'left-ventricle' ? 96 : 50
      const preferredLeft = point.id === 'aorta' || point.id === 'left-ventricle'
      const direction = detail
        ? (preferredLeft ? 'left' : 'right')
        : (width - left < labelWidth + 45 ? 'left' : 'right')
      // Anchor the detail labels at the scene edges; their thin leaders reach
      // inward to the projected anatomy without covering the heart itself.
      const edge = direction === 'left' ? 8 + labelWidth : width - 8 - labelWidth
      const anchoredX = detail
        ? (direction === 'left' ? Math.max(edge + 5, left) : Math.min(edge - 5, left))
        : left
      const leader = detail ? Math.max(5, Math.abs(edge - anchoredX)) : MathUtils.clamp(window.innerWidth * 0.032, 20, 42)
      label.style.setProperty('--anatomy-marker-leader', `${leader.toFixed(1)}px`)
      label.style.transform = `translate3d(${anchoredX.toFixed(1)}px, ${top.toFixed(1)}px, 0)`
      const projectedY = Math.max(8, Math.min(height - 8, point.y))
      const offset = projectedY - top
      label.style.setProperty('--anatomy-line-length', `${Math.hypot(leader, offset).toFixed(1)}px`)
      label.style.setProperty('--anatomy-line-angle', `${Math.atan2(direction === 'left' ? offset : -offset, leader)}rad`)
      label.dataset.direction = direction
      label.dataset.positioned = 'true'
    })
  }, [visible])

  const select = () => onSelectHeart()

  const selectFromCanvas = (system: OrganSystem) => {
    if (system === 'circulatory' && performance.now() >= suppressClickUntil.current) select()
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!onRotate || event.button !== 0 || !event.isPrimary) return
    suppressClickUntil.current = 0
    activePointer.current = { id: event.pointerId, origin: event.clientX, azimuth, moved: false }
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const pointer = activePointer.current
    if (!pointer || pointer.id !== event.pointerId || !onRotate) return

    const movement = event.clientX - pointer.origin
    if (!pointer.moved && Math.abs(movement) <= 4) return
    if (!pointer.moved) {
      pointer.moved = true
      event.currentTarget.dataset.dragging = 'true'
      event.currentTarget.setPointerCapture(event.pointerId)
    }

    suppressClickUntil.current = performance.now() + 180
    onRotate(Math.round((pointer.azimuth + movement * 0.64) * 10) / 10)
  }

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (activePointer.current?.id !== event.pointerId) return
    if (activePointer.current.moved) suppressClickUntil.current = performance.now() + 180
    activePointer.current = null
    delete event.currentTarget.dataset.dragging
  }

  const heart = view === 'heart' ? detail ?? preview : preview

  const handleFallbackSelection = (event: MouseEvent<HTMLDivElement>) => {
    if (!failed || view !== 'body' || !(event.target instanceof HTMLCanvasElement)) return
    const rect = event.currentTarget.getBoundingClientRect()
    const camera = new OrthographicCamera()
    frameAnatomy(camera, rect.width, rect.height, view, zoom)
    const ray = new Raycaster()
    ray.setFromCamera(new Vector2(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height), camera)
    const rotation = new Matrix4().makeRotationY(MathUtils.degToRad(azimuth))
    const mesh = new Mesh()
    const [sx, sy, sz] = beatScale(beat.phase)
    const heartPosition = new Matrix4().makeScale(sx * BODY_HEART_SCALE, sy * BODY_HEART_SCALE, sz * BODY_HEART_SCALE)
    heartPosition.setPosition(...BODY_HEART_CENTER).premultiply(rotation)
    let closest = Infinity
    let picked: OrganSystem | undefined

    const intersect = (system: OrganSystem, parts: AnatomySurface[], position: Matrix4) => {
      mesh.matrixWorld.copy(position)
      for (const { geometry } of parts) {
        mesh.geometry = geometry
        const hit = ray.intersectObject(mesh, false)[0]
        if (!hit || hit.distance >= closest) continue
        closest = hit.distance
        picked = system
      }
    }
    intersect('circulatory', heart, heartPosition)
    if (picked) selectFromCanvas(picked)
  }

  const sceneProps = { view, bpm: validBpm, azimuth, zoom, animated: moving, heart, visible, beat, lessonFlow, cycleClock, subscribeCycle, onMark: mark }

  return (
    <div className="anatomy-viewport" data-atlas-renderer={failed ? 'canvas' : 'webgl'}
      onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onClick={handleFallbackSelection}
      onPointerUp={handlePointerEnd} onPointerCancel={handlePointerEnd} onLostPointerCapture={handlePointerEnd}
      onPointerLeave={(event) => { if (!activePointer.current?.moved) handlePointerEnd(event) }}>
      {failed ? (
        <AnatomyFallback {...sceneProps} body={body} />
      ) : (
        <CanvasBoundary onFailure={() => setFailed(true)}>
          <Canvas orthographic dpr={[1, 1.5]} frameloop={moving ? 'always' : 'demand'}
            gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
            onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', () => setFailed(true), { once: true })}
            aria-hidden="true">
            <AnatomyScene {...sceneProps} onSelect={selectFromCanvas} />
          </Canvas>
        </CanvasBoundary>
      )}
      {visible.map((system) => {
        const marker = markerData(system)
        const Tag = system === 'circulatory' ? 'button' : 'span'
        return (
          <Tag key={system} ref={(element) => {
            if (element) markers.current[system] = element
            else delete markers.current[system]
          }} className="anatomy-marker" aria-label={system === 'circulatory' ? heartMarker.accessibleName : marker.label} data-system={system}
            style={{ '--anatomy-marker-tone': marker.color } as CSSProperties}
            onPointerDown={(event) => event.stopPropagation()} onClick={() => { if (system === 'circulatory') select() }}>
            <span className="anatomy-marker-line" aria-hidden="true" />
            <span className="anatomy-marker-label">{marker.label}</span>
          </Tag>
        )
      })}
    </div>
  )
}
