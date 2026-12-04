import { Component, useLayoutEffect, useMemo, useRef, type PointerEvent, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrthographicCamera, Vector3 } from 'three';
import { BODY_HEART_CENTER, buildBody } from '../../anatomy/geometry';
import MitralModel, { mitralAnchors, mitralTarget } from './MitralModel';

export type Variant = 'healthy' | 'diseased';
export type CameraPose = { yaw: number; pitch: number; zoom: number };
export const initialPose: CameraPose = { yaw: 0.0143, pitch: 0.0357, zoom: 1 };
export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

type Props = {
  variant: Variant;
  position: number;
  particles: boolean;
  labels: boolean;
  approach: number;
  pose: CameraPose;
  onPose: (fn: (pose: CameraPose) => CameraPose) => void;
  capture: boolean;
};

// At the opening scale, model space and the existing patient mesh share the same heart centre.
const bodyScale = 3.6;
const bodyOffset = BODY_HEART_CENTER.map(value => -value * bodyScale) as [number, number, number];
let torso: ReturnType<typeof getTorso> | undefined;
function getTorso() {
  const body = buildBody();
  for (const surface of body.surfaces) surface.dispose();
  body.arteries.dispose();
  body.veins.dispose();
  return { wire: body.wire, contours: body.contours };
}

function Thorax({ approach }: { approach: number }) {
  const { wire, contours } = (torso ??= getTorso());
  const opacity = 1 - clamp((approach - 0.25) / 0.52, 0, 1);
  return <group position={bodyOffset} scale={bodyScale} dispose={null}>
    <lineSegments geometry={wire}>
      <lineBasicMaterial transparent vertexColors depthWrite={false} opacity={0.19 * opacity} />
    </lineSegments>
    <lineSegments geometry={contours}>
      <lineBasicMaterial transparent vertexColors depthWrite={false} opacity={0.83 * opacity} />
    </lineSegments>
  </group>;
}

type CameraProps = Pick<Props, 'variant' | 'position' | 'approach' | 'pose' | 'labels'> & {
  pins: React.RefObject<(HTMLSpanElement | null)[]>;
};
function ViewCamera({ pose, approach, pins, labels, variant, position }: CameraProps) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    const target = new Vector3(...mitralTarget);
    target.x += (bodyOffset[0] - target.x) * (1 - approach);
    target.y += (2.3 - target.y) * (1 - approach);
    const direction = new Vector3(Math.sin(pose.yaw) * Math.cos(pose.pitch), Math.sin(pose.pitch), Math.cos(pose.yaw) * Math.cos(pose.pitch));
    camera.position.copy(target).addScaledVector(direction, 36);
    camera.lookAt(target);
    const height = 4.45 * (22 / 4.45) ** (1 - approach);
    const width = 3.64 * (13.8 / 3.64) ** (1 - approach);
    camera.left = -size.width / 2;
    camera.right = size.width / 2;
    camera.top = size.height / 2;
    camera.bottom = -size.height / 2;
    camera.zoom = Math.min(size.width / width, size.height / height) * pose.zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (labels) mitralAnchors(variant, position).forEach(({ point }, i) => {
      const el = pins.current[i];
      if (!el) return;
      const projected = new Vector3(...point).project(camera);
      el.style.left = `${(projected.x + 1) * 50}%`;
      el.style.top = `${(1 - projected.y) * 50}%`;
    });
    invalidate();
  }, [pose, approach, position, variant, size, camera, labels, pins, invalidate]);
  return null;
}

class RenderGuard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <p className="render-message" role="alert">3B görünüm açılamadı. WebGL destekleyen bir tarayıcıyla tekrar deneyin.</p> : this.props.children;
  }
}

export default function Viewport(props: Props) {
  const { variant, pose, onPose, particles, labels, position, approach, capture } = props;
  const box = useRef<HTMLDivElement>(null);
  const pins = useRef<(HTMLSpanElement | null)[]>([]);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const clear = useMemo(() => getComputedStyle(document.documentElement).getPropertyValue('--stage').trim(), []);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || capture) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      onPose(prev => ({ ...prev, zoom: clamp(prev.zoom * Math.exp(-event.deltaY * 0.0015), 0.72, 2.1) }));
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [onPose, capture]);

  function move(event: PointerEvent) {
    if (!drag.current || drag.current.id !== event.pointerId) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    drag.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    onPose(prev => ({ ...prev, yaw: clamp(prev.yaw - dx * 0.007, -1.2, 1.2), pitch: clamp(prev.pitch + dy * 0.006, -0.68, 0.68) }));
  }

  return <div className="viewport" ref={box} aria-label={variant === 'healthy' ? 'Sağlıklı model' : 'Hastalıklı model'}
    onPointerDown={e => {
      if (capture || e.button !== 0) return;
      drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      e.currentTarget.setPointerCapture(e.pointerId);
    }}
    onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}>
    <RenderGuard><Canvas orthographic frameloop="demand" dpr={[1, 1.6]}
      camera={{ near: 0.1, far: 80 }} gl={{ antialias: true, alpha: false, preserveDrawingBuffer: capture }}
      onCreated={({ gl }) => { gl.setClearColor(clear); }}>
      <hemisphereLight args={['#eef8ff', '#39586d', 1.28]} />
      <directionalLight position={[-3, 4, 5]} intensity={2.05} color="#fbfff4" />
      <directionalLight position={[3, 1, -1]} intensity={1.6} color="#a9cafa" />
      <ViewCamera {...{ pose, approach, pins, labels, variant, position }} />
      {approach < 0.8 && <Thorax approach={approach} />}
      <MitralModel variant={variant} position={position} particles={particles} />
    </Canvas></RenderGuard>
    {labels && mitralAnchors(variant, position).map(({ id, label }, i) =>
      <span key={id} aria-label={label} className="anchor-pin" ref={el => { pins.current[i] = el; }}>{i + 1}</span>)}
  </div>;
}
