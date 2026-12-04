import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Component, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent, PointerEvent, ReactNode } from 'react'
import { DoubleSide, Group, MathUtils, Matrix4, Mesh, OrthographicCamera, Raycaster, Vector2, Vector3 } from 'three'
import AnatomyFallback from './AnatomyFallback'
import { advanceBeat, beatScale, BODY_HEART_CENTER, BODY_HEART_SCALE, buildBody, buildHeartBase, frameAnatomy } from './geometry'
import type { AnatomySurface, BeatClock } from './geometry'
import { organLayers, organMarkers, systems } from './organGeometry'
import type { AnatomySystem, OrganLayer, OrganSystem, SecondarySystem } from './organGeometry'
import './anatomy.css'

export interface AnatomyViewportProps {
  view: 'body' | 'heart'
  bpm: number | null
  animated: boolean
  azimuth: number
  zoom: number
  resetKey: number
  system?: AnatomySystem
  onSelectHeart: () => void
  onSelectOrgan?: (system: SecondarySystem) => void
  onRotate?: (azimuth: number) => void
}

type MarkerUpdate = (system: OrganSystem, x: number, y: number, width: number, height: number) => void

interface SceneProps extends Pick<AnatomyViewportProps, 'view' | 'bpm' | 'azimuth' | 'zoom' | 'animated'> {
  heart: AnatomySurface[]
  visible: OrganSystem[]
  organs: OrganLayer[]
  beat: BeatClock
  onMark: MarkerUpdate
  onSelect: (system: OrganSystem) => void
}

const body = buildBody()
const preview = buildHeartBase(false)
const opposingMarkers: Partial<Record<OrganSystem, OrganSystem>> = {
  circulatory: 'respiratory',
  respiratory: 'circulatory',
  digestive: 'urinary',
  urinary: 'digestive',
}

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

function AnatomyScene({ view, bpm, azimuth, zoom, animated, heart, visible, organs, beat, onMark, onSelect }: SceneProps) {
  const rig = useRef<Group>(null)
  const muscle = useRef<Group>(null)
  const anchor = useRef(new Vector3())
  const { camera, size, invalidate } = useThree()

  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return
    frameAnatomy(camera, size.width, size.height, view, zoom)
    invalidate()
  }, [camera, invalidate, size.width, size.height, view, zoom])

  useFrame(() => {
    const phase = advanceBeat(beat, performance.now(), bpm, animated && !document.hidden)
    muscle.current?.scale.set(...beatScale(phase))

    if (rig.current) {
      for (const system of visible) {
        const point = anchor.current.set(...organMarkers[system].anchor)
        rig.current.localToWorld(point).project(camera)
        onMark(system, (point.x * 0.5 + 0.5) * size.width, (0.5 - point.y * 0.5) * size.height, size.width, size.height)
      }
    }
  })

  const fullBody = view === 'body'

  return (
    <>
      <ambientLight intensity={0.95} />
      <hemisphereLight args={['#fff0e4', '#71557c', 1.12]} />
      <directionalLight position={[-3.6, 4.3, 6.1]} intensity={2} color="#ffe0ce" />
      <directionalLight position={[4.8, 1.1, -3.5]} intensity={1.32} color="#ed9aa4" />
      <group ref={rig} rotation-y={MathUtils.degToRad(azimuth)}>
        {fullBody && (
          <>
            {body.surfaces.map((geometry) => (
              <mesh key={geometry.uuid} geometry={geometry} renderOrder={3}>
                <meshBasicMaterial color="#146d76" opacity={0.072} transparent depthWrite={false} side={DoubleSide} />
              </mesh>
            ))}
            <lineSegments geometry={body.wire} renderOrder={4}>
              <lineBasicMaterial transparent depthWrite={false} vertexColors toneMapped={false} />
            </lineSegments>
            <lineSegments geometry={body.contours} renderOrder={5}>
              <lineBasicMaterial transparent depthWrite={false} vertexColors toneMapped={false} />
            </lineSegments>
            {organs.map(({ system, parts }) => (
              <group key={system} onClick={(event) => {
                if (event.delta > 5) return
                event.stopPropagation()
                onSelect(system)
              }}>
                {parts.map(({ geometry, color, opacity }) => (
                  <mesh key={geometry.uuid} geometry={geometry} renderOrder={2}>
                    <meshStandardMaterial color={color} roughness={0.79} metalness={0.01}
                      transparent depthWrite={false} opacity={visible.length === 1 ? Math.min(0.96, opacity + 0.19) : opacity} />
                  </mesh>
                ))}
              </group>
            ))}
          </>
        )}
        <group position={fullBody ? BODY_HEART_CENTER : [0, 0, 0]} scale={fullBody ? BODY_HEART_SCALE : 1}
          onClick={fullBody ? (event) => {
            if (event.delta > 5) return
            event.stopPropagation()
            onSelect('circulatory')
          } : undefined}>
          <group ref={muscle}>
            {heart.map(({ geometry, color }) => (
              <mesh key={geometry.uuid} geometry={geometry}>
                <meshStandardMaterial color={color} roughness={0.52} metalness={0.03} vertexColors={geometry.hasAttribute('color')} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </>
  )
}

export default function AnatomyViewport({ view, bpm, animated, azimuth, zoom, resetKey, system = 'circulatory', onSelectHeart, onSelectOrgan, onRotate }: AnatomyViewportProps) {
  const [failed, setFailed] = useState(() => typeof window.WebGL2RenderingContext === 'undefined')
  const [detail, setDetail] = useState<AnatomySurface[] | null>(null)
  const markers = useRef<Partial<Record<OrganSystem, HTMLButtonElement>>>({})
  const beat = useRef<BeatClock>({ phase: 0, previousTime: null, previousBpm: null }).current
  const activePointer = useRef<{ id: number; origin: number; azimuth: number; moved: boolean } | null>(null)
  const suppressClickUntil = useRef(0)
  const validBpm = bpm !== null && Number.isFinite(bpm) && bpm > 0 ? bpm : null
  const visible = useMemo<OrganSystem[]>(() => view === 'heart' ? [] : system === 'all' ? systems : [system], [view, system])
  const organs = useMemo(() => organLayers(visible), [visible])
  const hasHeart = view === 'heart' || visible.includes('circulatory')
  const moving = hasHeart && animated && validBpm !== null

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
    const label = markers.current[system]
    if (!label) return

    const left = Math.max(8, Math.min(width - 8, x))
    const top = Math.max(15, Math.min(height - 15, y))
    const longLabel = system === 'respiratory' || system === 'urinary'
    const needed = (longLabel ? 76 : 50) + MathUtils.clamp(window.innerWidth * 0.032, 20, 42) + 3
    const angle = MathUtils.degToRad(azimuth)
    const other = opposingMarkers[system]
    let preferred = organMarkers[system].side
    if (other) {
      const [ax, , az] = organMarkers[system].anchor
      const [bx, , bz] = organMarkers[other].anchor
      const delta = (ax - bx) * Math.cos(angle) + (az - bz) * Math.sin(angle)
      preferred = delta >= 0 ? 'right' : 'left'
    }
    const direction = left < needed ? 'right' : width - left < needed ? 'left' : preferred
    const position = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`
    if (label.style.transform !== position) label.style.transform = position
    if (label.dataset.direction !== direction) label.dataset.direction = direction
    if (label.dataset.positioned !== 'true') label.dataset.positioned = 'true'
  }, [azimuth])

  const select = (system: OrganSystem) => {
    if (system === 'circulatory') onSelectHeart()
    else onSelectOrgan?.(system)
  }

  const selectFromCanvas = (system: OrganSystem) => {
    if (performance.now() >= suppressClickUntil.current) select(system)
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

  const heart = view === 'heart' ? detail ?? preview : hasHeart ? preview : []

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
    for (const layer of organs) intersect(layer.system, layer.parts, rotation)
    intersect('circulatory', heart, heartPosition)
    if (picked) selectFromCanvas(picked)
  }

  const sceneProps = { view, bpm: validBpm, azimuth, zoom, animated: moving, heart, visible, organs, beat, onMark: mark }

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
        const marker = organMarkers[system]
        return (
          <button key={system} ref={(element) => {
            if (element) markers.current[system] = element
            else delete markers.current[system]
          }} className="anatomy-marker" type="button" aria-label={marker.accessibleName} data-system={system}
            style={{ '--anatomy-marker-tone': marker.color } as CSSProperties}
            onPointerDown={(event) => event.stopPropagation()} onClick={() => select(system)}>
            <span className="anatomy-marker-line" aria-hidden="true" />
            <span className="anatomy-marker-label">{marker.label}</span>
          </button>
        )
      })}
    </div>
  )
}
