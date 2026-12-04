import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Component, useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { Group, MathUtils, OrthographicCamera, Vector3 } from 'three';
import { BODY_HEART_CENTER, BODY_HEART_SCALE, buildBody } from '../../anatomy/geometry';
import { HypertensionModel, type HypertensionModelProps } from './Model';

export type View = 'body' | 'overview' | 'section';
export type Pose = { yaw: number; pitch: number; zoom: number };
export const homePose: Pose = { yaw: 0, pitch: 0, zoom: 1 };
export const sectionTransitionMs = 780;
export type Structure = 'ventriculus-sinister' | 'myocardium' | 'aorta';
export const structures: Record<Structure, string> = {
  'ventriculus-sinister': 'Ventriculus sinister (sol karıncık)',
  myocardium: 'Myocardium (kalp kası)',
  aorta: 'Aorta (ana atardamar)',
};

let bodyGeometry: ReturnType<typeof buildBody> | undefined;
function BodyLandmarks() {
  const body = useMemo(() => bodyGeometry ??= buildBody(), []);
  return <group scale={1 / BODY_HEART_SCALE} dispose={null}>
    <group position={[-BODY_HEART_CENTER[0], -BODY_HEART_CENTER[1], -BODY_HEART_CENTER[2]]}>
      <lineSegments geometry={body.wire}><lineBasicMaterial color="#65afa8" transparent opacity={0.13} depthWrite={false} /></lineSegments>
      <lineSegments geometry={body.contours}><lineBasicMaterial color="#94bfbf" transparent opacity={0.35} depthWrite={false} /></lineSegments>
      <lineSegments geometry={body.arteries}><lineBasicMaterial color="#479ab6" transparent opacity={0.33} depthWrite={false} /></lineSegments>
    </group>
  </group>;
}

type SceneProps = Omit<HypertensionModelProps, 'view'> & {
  view: View; pose: Pose; instant: boolean; selected: Structure | null; sectionStart: number | null; sectionProgress?: number;
  marker: RefObject<HTMLSpanElement | null>;
};

function Scene({ view, pose, instant, selected, sectionStart, sectionProgress, marker, ...model }: SceneProps) {
  const { size, camera, invalidate } = useThree();
  const modelRoot = useRef<Group>(null);
  const rig = useRef<Group>(null);
  const placed = useRef(false);
  const projection = useMemo(() => new Vector3(), []);
  useFrame((_, delta) => {
    const lens = camera as OrthographicCamera;
    const span = view === 'body' ? [7.5, 9.7] : view === 'overview' ? [2.5, 3.25] : [2.96, 2.58];
    const zoom = Math.min(size.width / span[0], size.height / span[1]) * pose.zoom;
    const centerY = view === 'body' ? 0.78 : 0;
    const mix = instant || view === 'section' || !placed.current ? 1 : 1 - Math.exp(-Math.min(delta, 0.09) * 9);
    // Both sections unfold from the same oblique midventricular plane on a shared clock.
    const manualTilt = sectionProgress === undefined && sectionStart !== null;
    const progress = view === 'section' && !instant
      ? sectionProgress ?? (sectionStart === null ? 1 : MathUtils.clamp((performance.now() - sectionStart) / sectionTransitionMs, 0, 1)) : 1;
    const tilt = 1 - MathUtils.smoothstep(progress, 0, 1);
    lens.zoom = MathUtils.lerp(lens.zoom, zoom, mix);
    lens.position.y = MathUtils.lerp(lens.position.y, centerY, mix);
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
    placed.current = true;
    if (rig.current) {
      rig.current.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ');
      if (modelRoot.current) {
        modelRoot.current.rotation.set(-1.285 * tilt, 0, -0.105 * tilt, 'ZXY');
        modelRoot.current.position.y = -0.25 * tilt;
        modelRoot.current.scale.setScalar(1 - 0.39 * tilt);
      }
      if (marker.current && selected) {
        const anchor = rig.current.getObjectByName('anchor:' + selected);
        marker.current.hidden = !anchor;
        if (anchor) {
          anchor.getWorldPosition(projection).project(lens);
          const x = (projection.x + 1) * size.width / 2;
          const y = (1 - projection.y) * size.height / 2;
          marker.current.style.transform = 'translate(' + x + 'px,' + y + 'px)';
          marker.current.dataset.side = x > size.width / 2 ? 'left' : 'right';
        }
      }
    }
    if (Math.abs(lens.zoom - zoom) > 0.04 || Math.abs(centerY - lens.position.y) > 0.002 || (manualTilt && tilt > 0)) invalidate();
  });
  return <>
    <ambientLight intensity={0.65} />
    <hemisphereLight args={['#e2fffb', '#44426e', 1.2]} />
    <directionalLight position={[-3, 4, 5]} color="#e1fff7" intensity={2.1} />
    <directionalLight position={[3, -1, 1]} color="#a3b7ff" intensity={0.85} />
    <group ref={rig}>
      {view === 'body' && <BodyLandmarks />}
      <group ref={modelRoot}><HypertensionModel view={view === 'body' ? 'overview' : view} {...model} /></group>
    </group>
  </>;
}

class RenderBoundary extends Component<{children: ReactNode; fallback: ReactNode}, {failed: boolean}> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

type ViewportProps = Omit<SceneProps, 'marker'> & {
  setPose: (change: (pose: Pose) => Pose) => void;
  caption?: string;
};
export function Viewport({ setPose, caption, ...scene }: ViewportProps) {
  const host = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const zoomBy = (factor: number) => setPose(p => ({ ...p, zoom: MathUtils.clamp(p.zoom * factor, 0.68, 2.5) }));
  useEffect(() => {
    const element = host.current;
    function wheel(event: WheelEvent) {
      event.preventDefault();
      setPose(p => ({ ...p, zoom: MathUtils.clamp(p.zoom * Math.exp(-event.deltaY * 0.0015), 0.68, 2.5) }));
    }
    element?.addEventListener('wheel', wheel, { passive: false });
    return () => element?.removeEventListener('wheel', wheel);
  }, [setPose]);
  const fallback = <div className="render-fallback"><img alt="Diyastol sonu kesiti" src={'./evidence/hypertension/' + scene.variant + '.png'} /><p>3B görünüm açılamadı. Diyastol sonu kesiti gösteriliyor.</p></div>;
  return <div ref={host} className="viewport" tabIndex={0} aria-label={(caption ?? 'Model') + ', üç boyutlu görünüm'} data-sample={scene.variant}
    onPointerDown={e => { drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
    onLostPointerCapture={() => { drag.current = null; }}
    onPointerMove={e => {
      const start = drag.current;
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      setPose(p => ({ ...p, yaw: p.yaw + dx * 0.008, pitch: MathUtils.clamp(p.pitch + dy * 0.008, -1.4, 1.4) }));
    }}
    onPointerUp={() => { drag.current = null; }}
    onKeyDown={e => {
      if (e.key === '+' || e.key === '=') zoomBy(1.1);
      else if (e.key === '-') zoomBy(1 / 1.1);
      else if (e.key === 'Home') setPose(() => homePose);
      else if (e.key.startsWith('Arrow')) {
        const horizontal = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
        const vertical = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
        setPose(p => ({ ...p, yaw: p.yaw + horizontal * 0.12, pitch: MathUtils.clamp(p.pitch + vertical * 0.12, -1.4, 1.4) }));
      } else return;
      e.preventDefault();
    }}>
    <RenderBoundary fallback={fallback}>
      <Canvas orthographic frameloop="demand" dpr={[1, 1.5]} camera={{ position: [0, 0, 16], near: 0.1, far: 60 }} gl={{ alpha: true, antialias: true }} fallback={fallback}>
        <Scene {...scene} marker={marker} />
      </Canvas>
    </RenderBoundary>
    {caption && <span className="sample-caption">{caption}</span>}
    {scene.selected && <span ref={marker} className="marker" aria-hidden="true"><span>{structures[scene.selected]}</span></span>}
  </div>;
}
