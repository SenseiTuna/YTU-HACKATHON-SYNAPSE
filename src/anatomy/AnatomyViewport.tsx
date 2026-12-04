import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Component, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent, PointerEvent, ReactNode } from 'react'
import { DoubleSide, Group, MathUtils, OrthographicCamera, Vector3 } from 'three'
import AnatomyFallback from './AnatomyFallback'
import { anatomyCamera, beatScale, BODY_HEART_CENTER, BODY_HEART_SCALE, buildBody, buildHeartBase, HEART_MARKER } from './geometry'
import type { AnatomySurface } from './geometry'
import './anatomy.css'

export interface AnatomyViewportProps {
  view: 'body' | 'heart'
  bpm: number | null
  animated: boolean
  azimuth: number
  zoom: number
  resetKey: number
  onSelectHeart: () => void
  onRotate?: (azimuth: number) => void
}

type MarkerUpdate = (x: number, y: number, width: number, height: number) => void

interface SceneProps extends Pick<AnatomyViewportProps, 'view' | 'bpm' | 'azimuth' | 'zoom' | 'animated'> {
  heart: AnatomySurface[]
  phase: { current: number }
  onMark: MarkerUpdate
  onSelect: () => void
}

const body = buildBody()
const preview = buildHeartBase(false)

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

function AnatomyScene({ view, bpm, azimuth, zoom, animated, heart, phase, onMark, onSelect }: SceneProps) {
  const rig = useRef<Group>(null)
  const muscle = useRef<Group>(null)
  const heartAnchor = useRef(new Vector3(...HEART_MARKER))
  const { camera, size, invalidate } = useThree()

  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return
    const framing = anatomyCamera(size.width, size.height, view, zoom)
    const halfWidth = framing.halfHeight * framing.aspect
    camera.left = -halfWidth
    camera.right = halfWidth
    camera.top = framing.halfHeight
    camera.bottom = -framing.halfHeight
    camera.position.copy(framing.position)
    camera.lookAt(framing.target)
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, invalidate, size.width, size.height, view, zoom])

  useFrame((_, elapsed) => {
    if (bpm === null) phase.current = 0
    else if (animated && elapsed < 0.2) phase.current = (phase.current + elapsed * bpm / 60) % 1
    muscle.current?.scale.set(...beatScale(phase.current))

    if (view === 'body' && rig.current) {
      const point = heartAnchor.current.set(...HEART_MARKER)
      rig.current.localToWorld(point)
      point.project(camera)
      onMark((point.x * 0.5 + 0.5) * size.width, (0.5 - point.y * 0.5) * size.height, size.width, size.height)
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
          </>
        )}
        <group position={fullBody ? BODY_HEART_CENTER : [0, 0, 0]} scale={fullBody ? BODY_HEART_SCALE : 1}
          onClick={fullBody ? (event) => {
            if (event.delta > 5) return
            event.stopPropagation()
            onSelect()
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

export default function AnatomyViewport({ view, bpm, animated, azimuth, zoom, resetKey, onSelectHeart, onRotate }: AnatomyViewportProps) {
  const [failed, setFailed] = useState(() => typeof window.WebGL2RenderingContext === 'undefined')
  const [detail, setDetail] = useState<AnatomySurface[] | null>(null)
  const marker = useRef<HTMLButtonElement>(null)
  const markerPosition = useRef({ x: 0, y: 0 })
  const phase = useRef(0)
  const activePointer = useRef<{ id: number; origin: number; azimuth: number; moved: boolean } | null>(null)
  const suppressClickUntil = useRef(0)
  const validBpm = bpm !== null && Number.isFinite(bpm) && bpm > 0 ? bpm : null
  const moving = animated && validBpm !== null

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

  const mark = useCallback<MarkerUpdate>((x, y, width, height) => {
    markerPosition.current = { x, y }
    const label = marker.current
    if (!label) return

    const left = Math.max(8, Math.min(width - 8, x))
    const top = Math.max(9, Math.min(height - 9, y))
    const direction = width - left < 100 ? 'left' : 'right'
    const position = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`
    if (label.style.transform !== position) label.style.transform = position
    if (label.dataset.direction !== direction) label.dataset.direction = direction
    if (label.dataset.positioned !== 'true') label.dataset.positioned = 'true'
  }, [])

  const select = () => {
    if (performance.now() >= suppressClickUntil.current) onSelectHeart()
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

  const handleFallbackSelection = (event: MouseEvent<HTMLDivElement>) => {
    if (!failed || view !== 'body' || !(event.target instanceof HTMLCanvasElement)) return
    const rect = event.currentTarget.getBoundingClientRect()
    const { x, y } = markerPosition.current
    const distance = Math.hypot(event.clientX - rect.left - x + rect.height * 0.022, event.clientY - rect.top - y + rect.height * 0.018)
    if (distance < rect.height * 0.092 * zoom) select()
  }

  const heart = view === 'heart' ? detail ?? preview : preview
  const sceneProps = { view, bpm: validBpm, azimuth, zoom, animated: moving, heart, phase, onMark: mark }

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
            <AnatomyScene {...sceneProps} onSelect={select} />
          </Canvas>
        </CanvasBoundary>
      )}
      {view === 'body' && (
        <button ref={marker} className="anatomy-marker" type="button" aria-label="Kalbi incele"
          onPointerDown={(event) => event.stopPropagation()} onClick={onSelectHeart}>
          <span className="anatomy-marker-line" aria-hidden="true" />
          <span className="anatomy-marker-label">Kalp</span>
        </button>
      )}
    </div>
  )
}
