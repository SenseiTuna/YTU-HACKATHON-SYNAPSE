import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Component, useRef, type ReactNode, type RefObject } from 'react';
import { MathUtils, OrthographicCamera, Vector3, type Group, type LineBasicMaterial } from 'three';
import { buildBody, BODY_HEART_CENTER } from '../../anatomy/geometry';
import { ArrhythmiaModel, anchors, cameraTarget } from './ArrhythmiaModel';
import type { RhythmVariant } from './rhythm';

export type View = { yaw: number; pitch: number; zoom: number; location: boolean };
type SceneProps = {
  variant: RhythmVariant; time: RefObject<number>; electrical: boolean; view: View;
  anchor: number | null; reduced: boolean; onReady: () => void;
};
const body = buildBody();
// Convert the atlas body's coordinate system to the enlarged heart's local coordinates.
const bodyScale = 4.45;
const bodyOffset = BODY_HEART_CENTER.map(value => -value * bodyScale) as [number, number, number];

function Stage(props: SceneProps & { marker: RefObject<HTMLSpanElement | null> }) {
  const { camera, size } = useThree();
  const rotation = useRef<Group>(null);
  const outline = useRef<LineBasicMaterial>(null);
  const wire = useRef<LineBasicMaterial>(null);
  const torso = useRef<Group>(null);
  const blend = useRef(props.view.location ? 0 : 1);
  const projected = useRef(new Vector3());
  const ready = useRef(false);

  useFrame((_, delta) => {
    if (!ready.current) { ready.current = true; props.onReady(); }
    const { view, anchor } = props;
    const target = view.location ? 0 : 1;
    blend.current = props.reduced ? target : MathUtils.damp(blend.current, target, 4, delta);
    if (Math.abs(blend.current - target) < .002) blend.current = target;
    const fraction = blend.current;
    const orthographic = camera as OrthographicCamera;
    const focal = Math.min(size.width / 2.95, size.height / 3.32);
    orthographic.zoom = focal * (.115 ** (1 - fraction)) * view.zoom;
    orthographic.updateProjectionMatrix();
    if (outline.current) outline.current.opacity = (1 - fraction) * .67;
    if (wire.current) wire.current.opacity = (1 - fraction) * .18;
    if (torso.current) torso.current.visible = fraction < 1;
    if (!rotation.current) return;
    rotation.current.rotation.set(view.pitch * fraction, view.yaw * fraction, 0);
    if (props.marker.current && anchor !== null) {
      rotation.current.updateMatrixWorld();
      projected.current.set(...anchors[anchor].position).applyMatrix4(rotation.current.matrixWorld).project(camera);
      const x = (projected.current.x + 1) * size.width / 2;
      const y = (1 - projected.current.y) * size.height / 2;
      props.marker.current.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)';
    }
  });

  return <>
    <ambientLight intensity={.95} />
    <directionalLight position={[-3, 5, 5]} intensity={2.7} color="#e6fff5" />
    <directionalLight position={[4, -1, 3]} intensity={1.1} color="#abbcff" />
    <group ref={rotation} position={[-cameraTarget[0],-cameraTarget[1],-cameraTarget[2]]}>
      <group ref={torso} scale={bodyScale} position={bodyOffset}>
        <lineSegments geometry={body.wire}><lineBasicMaterial ref={wire} color="#60938c" transparent depthWrite={false} /></lineSegments>
        <lineSegments geometry={body.contours}><lineBasicMaterial ref={outline} color="#aed7d0" transparent depthWrite={false} /></lineSegments>
      </group>
      <ArrhythmiaModel variant={props.variant} time={props.time} electrical={props.electrical} />
    </group>
  </>;
}

class CanvasBoundary extends Component<{children:ReactNode; fallback:ReactNode}, {failed:boolean}> {
  state = {failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function PreviewScene(props: SceneProps) {
  const marker = useRef<HTMLSpanElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const fallback = <div className="static-view"><img alt="Önden açılmış dört kalp boşluğunun sabit görünümü"
    src={props.variant==='healthy' ? './models/arrhythmia/media/healthy.png' : './models/arrhythmia/media/affected.png'} /><p>3B görünüm bu tarayıcıda açılamadı. <a href="./models/arrhythmia/media/walls.mp4">Sessiz kaydı izle</a></p></div>;
  return <div className="scene" ref={frame} data-variant={props.variant}>
    <CanvasBoundary fallback={fallback}>
      <Canvas orthographic dpr={[1,1.5]} camera={{position:[0,0,30],near:.1,far:100}}
        gl={{antialias:true, alpha:false, preserveDrawingBuffer:true}}>
        <color attach="background" args={['#0c171a']} />
        <Stage {...props} marker={marker} onReady={() => { if (frame.current) frame.current.dataset.ready='true'; props.onReady(); }} />
      </Canvas>
    </CanvasBoundary>
    {props.anchor !== null && <span ref={marker} className="pin" aria-hidden="true">+</span>}
  </div>;
}
