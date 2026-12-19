import { Canvas, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { MathUtils, Matrix4, OrthographicCamera, Quaternion, Vector3 } from 'three';
import { BODY_HEART_CENTER, BODY_HEART_SCALE, buildBody, buildHeartBase } from '../../anatomy/geometry';
import { heartInteriorAnchors } from '../../anatomy/heartInteriorGeometry';
import { AORTIC_ANCHORS, AorticModel } from './AorticModel';
import { leafletLandmark } from './aorticGeometry';

export type SceneOrbit = { yaw: number; pitch: number; zoom: number };
interface ComparisonSceneProps {
  variant: 'healthy' | 'diseased';
  phase: number;
  view: number;
  flow: boolean;
  labels: boolean;
  orbit: SceneOrbit;
  onOrbit: (next: SceneOrbit) => void;
  onFind?: (mineral:boolean)=>void;
}

const up = new Vector3(0, 1, 0);
const xAxis = new Vector3(1, 0, 0);
const origin = new Vector3();
const body = buildBody();
const heart = buildHeartBase(false);
const bodyValve = new Vector3(...heartInteriorAnchors.find(anchor => anchor.id === 'aortic')!.anchor)
  .multiplyScalar(BODY_HEART_SCALE).add(new Vector3(...BODY_HEART_CENTER));
// Anatomical registration with the atlas valve normal and annular radius.
const bodyRotation = new Quaternion().setFromUnitVectors(new Vector3(-0.21, 0.91, -0.34).normalize(), up);
const modelUnit = 0.125 * BODY_HEART_SCALE;
const bodyFocus = new Vector3(0, 0.70, 0).sub(bodyValve).multiplyScalar(1 / modelUnit).applyQuaternion(bodyRotation);
const sectionFocus = new Vector3(0.18, -0.64, 0);
function orientation(x: number, y: number, z: number) {
  return new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(new Vector3(x, y, z), origin, up));
}
const bodyPose = bodyRotation.clone().multiply(orientation(0.04, 0.02, 1));
const facePose = orientation(0, 1, 0.003);
const sidePose = orientation(0.12, 0.58, 1);
const negativeBodyValve = bodyValve.clone().negate();

function LocatorAnatomy({ approach }: { approach: number }) {
  const bodyOpacity = 1 - MathUtils.smoothstep(approach, 0.26, 0.71);
  const heartOpacity = 1 - MathUtils.smoothstep(approach, 0.41, 0.84);
  if (heartOpacity === 0) return null;
  return <group quaternion={bodyRotation} scale={1 / modelUnit}>
    <group position={negativeBodyValve}>
      {bodyOpacity > 0 && <group>
        <lineSegments geometry={body.wire}>
          <lineBasicMaterial vertexColors transparent opacity={0.33 * bodyOpacity} depthWrite={false} />
        </lineSegments>
        <lineSegments geometry={body.contours}>
          <lineBasicMaterial color="#9cd4dc" transparent opacity={0.48 * bodyOpacity} depthWrite={false} />
        </lineSegments>
        <lineSegments geometry={body.arteries}>
          <lineBasicMaterial color="#6cbab9" transparent opacity={0.52 * bodyOpacity} depthWrite={false} />
        </lineSegments>
        <lineSegments geometry={body.veins}>
          <lineBasicMaterial color="#758bbb" transparent opacity={0.37 * bodyOpacity} depthWrite={false} />
        </lineSegments>
      </group>}
      <group position={BODY_HEART_CENTER} scale={BODY_HEART_SCALE}>
        {heart.map(({ geometry }, i) => <mesh key={i} geometry={geometry}>
          <meshStandardMaterial color={i === 5 ? '#adbf98' : i < 5 ? '#867baf' : '#728fbd'}
            transparent opacity={(i === 0 ? 0.72 : 0.88) * heartOpacity} depthWrite={false} roughness={0.67} />
        </mesh>)}
      </group>
      <mesh position={bodyValve} renderOrder={5}>
        <ringGeometry args={[0.17, 0.183, 64]} />
        <meshBasicMaterial color="#b9ffd7" depthTest={false} transparent opacity={bodyOpacity} />
      </mesh>
    </group>
  </group>;
}

type Annotation = { id: string; label: string; x: number; y: number };
type Annotations = { width: number; height: number; entries: Annotation[] };

function Framing({ view, orbit, labels, annotate, variant, phase }: Pick<ComparisonSceneProps, 'view' | 'orbit' | 'labels' | 'variant' | 'phase'> & {
  annotate: (result: Annotations) => void;
}) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    const lens = camera as OrthographicCamera;
    const aspect = size.width / Math.max(1, size.height);
    const approach = MathUtils.smoothstep(view, 0, 1);
    const section = MathUtils.smoothstep(view, 1, 2);
    const focus = bodyFocus.clone().lerp(origin, approach).lerp(sectionFocus, section);
    const pose = bodyPose.clone().slerp(facePose, approach).slerp(sidePose, section);
    pose.premultiply(new Quaternion().setFromAxisAngle(up, orbit.yaw));
    pose.multiply(new Quaternion().setFromAxisAngle(xAxis, orbit.pitch));

    const bodyHeight = Math.max(6.4, 5.0 / aspect) / modelUnit;
    const faceHeight = Math.max(2.91, 2.75 / aspect);
    const sideHeight = Math.max(6.46, 3.75 / aspect);
    const zoomedHeight = bodyHeight * (faceHeight / bodyHeight) ** approach;
    const height = MathUtils.lerp(zoomedHeight, sideHeight, section) / orbit.zoom;
    lens.left = -height * aspect / 2;
    lens.right = height * aspect / 2;
    lens.top = height / 2;
    lens.bottom = -height / 2;
    lens.position.set(0, 0, 170).applyQuaternion(pose).add(focus);
    lens.quaternion.copy(pose);
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld(true);
    invalidate();

    if (labels) {
      const anchors = section>.70 ? AORTIC_ANCHORS : [{
        id:'leaflet', label:variant==='healthy' ? 'Kapak yaprakçığı' : 'Kalsiyum birikimi',
        position:leafletLandmark(variant,phase).toArray(),
      }];
      const entries = anchors
        .map(({ id, label, position }) => {
          const p = new Vector3(...position).project(lens);
          return { id, label, x: (p.x + 1) * size.width / 2, y: (1 - p.y) * size.height / 2 };
        });
      annotate({ width: size.width, height: size.height, entries });
    }
  }, [annotate, camera, invalidate, labels, orbit.yaw, orbit.pitch, orbit.zoom, size.height, size.width, view, variant, phase]);
  return null;
}

function Labels({ width, height, entries }: Annotations) {
  if (!width || !height) return null;
  return <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}
    style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }} aria-label="Anatomi etiketleri">
    {entries.filter(({ x, y }) => x >= 0 && y >= 0 && x <= width && y <= height).map(({ id, label, x, y }) => {
      const right = id !== 'valva-aortae' && id!=='leaflet';
      const tx = right ? width - 9 : 9;
      const ty = id === 'leaflet' ? height-16 : id === 'aorta-ascendens' ? 49 : id === 'ventriculus-sinister' ? height - 31
        : MathUtils.clamp(y - height * 0.26, width < 460 ? 51 : 23, height - 35);
      const [latin, turkish] = label.split(' (');
      return <g key={id}>
        <path d={`M ${x} ${y} L ${right ? tx - 15 : tx + 15} ${id==='leaflet' ? ty-14 : ty + 19} H ${tx}`}
          fill="none" stroke="var(--subtle)" strokeWidth="1" opacity=".78" />
        <circle cx={x} cy={y} r="4.3" fill="var(--mint)" stroke="var(--stage)" strokeWidth="1.8" />
        <text x={tx} y={ty} textAnchor={right ? 'end' : 'start'}
          fontSize={width < 280 ? 11 : 13} fill="var(--ink)" stroke="var(--stage)"
          strokeWidth="3.1" strokeLinejoin="round" paintOrder="stroke">
          <tspan fontStyle={turkish ? 'italic':'normal'}>{latin}</tspan>
          <tspan x={tx} dy="1.15em">{turkish ? '(' + turkish : ''}</tspan>
        </text>
      </g>;
    })}
  </svg>;
}

export function ComparisonScene({ variant, phase, view, flow, labels, orbit, onOrbit, onFind }: ComparisonSceneProps) {
  const surface = useRef<HTMLDivElement>(null);
  const liveOrbit = useRef(orbit);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const [annotations, setAnnotations] = useState<Annotations>({ width: 0, height: 0, entries: [] });
  liveOrbit.current = orbit;
  const updateOrbit = useCallback((next: SceneOrbit) => {
    liveOrbit.current = next;
    onOrbit(next);
  }, [onOrbit]);
  useEffect(() => {
    const element = surface.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const current = liveOrbit.current;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1);
      updateOrbit({ ...current, zoom: MathUtils.clamp(current.zoom * Math.exp(-delta * 0.0015), 0.55, 2.7) });
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, [updateOrbit]);
  function move(event: PointerEvent<HTMLDivElement>) {
    const positions = pointers.current;
    const last = positions.get(event.pointerId);
    if (!last) return;
    const next = { x: event.clientX, y: event.clientY };
    positions.set(event.pointerId, next);
    const current = liveOrbit.current;
    if (positions.size === 2) {
      const other = [...positions.entries()].find(([id]) => id !== event.pointerId)![1];
      const before = Math.hypot(other.x - last.x, other.y - last.y);
      const after = Math.hypot(other.x - next.x, other.y - next.y);
      if (before > 1) updateOrbit({ ...current, zoom: MathUtils.clamp(current.zoom * after / before, 0.55, 2.7) });
    } else if (positions.size === 1) {
      updateOrbit({
        ...current, yaw: current.yaw - (next.x - last.x) * 0.008,
        pitch: MathUtils.clamp(current.pitch - (next.y - last.y) * 0.006, -1.05, 1.05),
      });
    }
  }
  return <div ref={surface} style={{ position: 'relative', width: '100%', height: '100%', touchAction: 'none', cursor: onFind?'crosshair':'grab' }}
    onPointerDown={event => {
      if (event.button !== 0) return;
      // Keep the click target inside R3F's event surface while the orbit handler
      // still receives the captured pointer through normal event bubbling.
      if (event.target instanceof Element) event.target.setPointerCapture(event.pointerId);
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }}
    onPointerMove={move} onLostPointerCapture={event => pointers.current.delete(event.pointerId)}
    onPointerUp={event => pointers.current.delete(event.pointerId)} onPointerCancel={event => pointers.current.delete(event.pointerId)}>
    <Canvas orthographic frameloop="demand" dpr={[1, 1.6]} gl={{ antialias: true, alpha: true }}
      camera={{ manual: true, near: 0.1, far: 400, position: [0, 0, 170] }}>
      <Framing view={view} orbit={orbit} labels={labels} annotate={setAnnotations} variant={variant}
        phase={labels && view<1.7 ? phase : 0} />
      <hemisphereLight args={['#eff9ff', '#444363', 1.05]} />
      <directionalLight position={[-3.4, 6.4, 4.1]} color="#fff7ee" intensity={2.0} />
      <directionalLight position={[4, 3, -2]} color="#c5cdfa" intensity={1.35} />
      <directionalLight position={[-1, -1.8, 3]} color="#a4d3dc" intensity={0.36} />
      <LocatorAnatomy approach={MathUtils.smoothstep(view, 0, 1)} />
      <AorticModel variant={variant} phase={phase} flow={flow} section={MathUtils.smoothstep(view, 1, 2)} onFind={onFind} />
    </Canvas>
    {labels && <Labels {...annotations} />}
  </div>;
}
