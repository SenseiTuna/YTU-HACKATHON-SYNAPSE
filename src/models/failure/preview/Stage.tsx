import { useLayoutEffect, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Group, OrthographicCamera, Vector3 } from 'three'
import type { RefObject } from 'react'
import { FailureModel, failureAnchors } from '../FailureModel'
import BodyLocator from '../BodyLocator'
import { BODY_HEART_CENTER } from '../../../anatomy/geometry'

export interface View { yaw: number; pitch: number; zoom: number }
export const front: View = { yaw: 0, pitch: 0, zoom: 1 }
export const labels = [
  { key: 'ventriculusSinister', text: 'Ventriculus sinister (sol karıncık)' },
  { key: 'myocardium', text: 'Myocardium (kalp kası)' },
  { key: 'valvaAortae', text: 'Valva aortae (aort kapağı)' },
] as const

interface Props {
  position: number
  view: View
  /** -1 is the cutaway; 0–1 moves from body to chest in anterior orientation. */
  approach: number
  particles: boolean
  monochrome: boolean
  markers: boolean
  onReady: () => void
}

function Specimens({ position, view, approach, particles, monochrome, markers, pins }: Props & { pins: RefObject<HTMLDivElement | null> }) {
  const { size, camera, invalidate } = useThree()
  const copy = useRef<Group>(null)
  const overview = approach >= 0
  const aspect = size.width / Math.max(size.height, 1)
  const height = Math.max(4.55, 6.45 / aspect) / view.zoom
  const span = height * aspect
  // Each specimen stays on its own optical axis as the shared camera zoom changes.
  const offset = span / 4
  useLayoutEffect(() => {
    const lens = camera as OrthographicCamera
    Object.assign(lens, { left: -span / 2, right: span / 2, top: height / 2, bottom: -height / 2, zoom: 1 })
    lens.position.set(0, 0, 14)
    lens.lookAt(0, 0, 0)
    lens.updateProjectionMatrix()
    lens.updateMatrixWorld()
    copy.current?.updateWorldMatrix(true, false)
    if (markers && pins.current && copy.current) {
      labels.forEach(({key}, i) => {
        const pt = new Vector3(...failureAnchors[key])
        copy.current!.localToWorld(pt).project(lens)
        const marker = pins.current!.children[i] as HTMLElement
        if (marker) {
          marker.style.left = ((pt.x + 1) * 50) + '%'
          marker.style.top = ((1 - pt.y) * 50) + '%'
        }
      })
    }
    invalidate()
  }, [camera, height, span, markers, overview, view, pins, invalidate, size.width, size.height])
  const fullScale = Math.min(height / 13.4, span / 24)
  const bodyScale = fullScale * Math.pow(2.35 / fullScale, Math.max(0, approach))
  const t = Math.max(0, approach)
  return <>
    <ambientLight intensity={0.85} />
    <hemisphereLight args={[monochrome ? '#eeeeee' : '#ebf6ff', monochrome ? '#858585' : '#928492', .85]} />
    <directionalLight position={[-3, 5, 7]} intensity={2.15} />
    <directionalLight position={[3, 1, -2]} intensity={1.5} />
    {(['healthy','failure'] as const).map((variant, i) => <group key={variant} position={[i === 0 ? -offset : offset, 0, 0]}>
      {overview ? <group scale={bodyScale}>
        <group position={[-BODY_HEART_CENTER[0] * t, 2.02 * (1-t) - BODY_HEART_CENTER[1] * t, -BODY_HEART_CENTER[2] * t]}>
          <BodyLocator />
        </group>
      </group> : <group ref={i === 1 ? copy : undefined} rotation={[view.pitch,view.yaw,0]}>
        <FailureModel {...{ position, variant, particles, monochrome }} />
      </group>}
    </group>)}
  </>
}

export default function Stage(props: Props) {
  const pins = useRef<HTMLDivElement>(null)
  return <>
    <Canvas orthographic frameloop="demand" dpr={[1, 1.6]} camera={{ position: [0,0,14], near: .1, far: 60 }}
      gl={{alpha: true, antialias: true, preserveDrawingBuffer: true}}
      onCreated={props.onReady} fallback={<p>Bu tarayıcı WebGL görüntüleyicisini açamadı. Paketteki sessiz kayıt aynı kesitleri gösterir.</p>}>
      <Specimens {...props} pins={pins}/>
    </Canvas>
    <div className="pins" ref={pins} aria-hidden="true">{props.markers && props.approach < 0 && labels.map(({key}, i) => <span key={key}>{i+1}</span>)}</div>
  </>
}
