import { Canvas, useThree } from '@react-three/fiber';
import { Component, useLayoutEffect, useRef, type ReactNode, type PointerEvent } from 'react';
import { OrthographicCamera, Vector3, MathUtils } from 'three';
import { UtiModel, utiFraming, utiLabels } from './UtiModel';

export type View = { detail: number; yaw: number; pitch: number; zoom: number };
export type Site = 'cystitis' | 'pyelonephritis';
type Marker = { style: CSSStyleDeclaration } | null;

function CameraRig({ view, markers, site }: { view: View; markers: Marker[]; site: Site }) {
  const { camera, size, invalidate } = useThree();
  const { detail, yaw, pitch, zoom } = view;
  useLayoutEffect(() => {
    const lens = camera as OrthographicCamera;
    const lower = {target: [0,-1.7,0] as [number,number,number], height: 2.45, yaw: 0};
    const ureter = {target: [.63,-.32,0] as [number,number,number], height: 3.25, yaw: 0};
    const shots = site === 'cystitis' ? [utiFraming.overview, lower, utiFraming.cystitis]
      : [utiFraming.overview, lower, ureter, utiFraming.pyelonephritis];
    const step = MathUtils.clamp(detail, 0, 1) * (shots.length - 1);
    const index = Math.floor(step);
    const a = shots[index], b = shots[Math.min(shots.length - 1, index + 1)];
    const blend = MathUtils.smoothstep(step - index, 0, 1);
    const target = new Vector3(...a.target).lerp(new Vector3(...b.target), blend);
    const aspect = size.width / Math.max(1, size.height);
    const field = a.height * (b.height / a.height) ** blend;
    const height = Math.max(field, field * .54 / aspect) / zoom;
    const azimuth = MathUtils.lerp(a.yaw, b.yaw, blend);
    lens.zoom = 1;
    lens.left = -height * aspect / 2;
    lens.right = -lens.left;
    lens.top = height / 2;
    lens.bottom = -lens.top;
    lens.position.setFromSphericalCoords(18, Math.PI / 2 - pitch, yaw + azimuth).add(target);
    lens.lookAt(target);
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
    utiLabels.forEach(({ position }, i) => {
      const marker = markers[i];
      if (!marker) return;
      const p = new Vector3(...position).project(lens);
      marker.style.left = (50 + p.x * 50) + '%';
      marker.style.top = (50 - p.y * 50) + '%';
      marker.style.visibility = Math.abs(p.x) < .93 && Math.abs(p.y) < .93 ? 'visible' : 'hidden';
    });
    invalidate();
  }, [camera, size.width, size.height, invalidate, detail, yaw, pitch, zoom, markers, site]);
  return null;
}

class RenderBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <div className="render-error">
      <p>3B görünüm bu tarayıcıda açılamadı.</p>
    </div>;
    return this.props.children;
  }
}

interface SpecimenProps {
  variant: 'healthy' | 'uti';
  site: Site;
  time: number;
  view: View;
  labels: boolean;
  particles: boolean;
  onOrbit: (dx: number, dy: number) => void;
  onZoom: (factor: number) => void;
}

export function Specimen({ variant, site, time, view, labels, particles, onOrbit, onZoom }: SpecimenProps) {
  const marks = useRef<Marker[]>([]);
  const field = useRef<HTMLElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const name = variant === 'healthy' ? 'Sağlıklı' : site === 'cystitis' ? 'Sistit' : 'Piyelonefrit';
  useLayoutEffect(() => {
    const node = field.current;
    function wheel(e: WheelEvent) {
      e.preventDefault();
      onZoom(Math.exp(-Math.sign(e.deltaY) * .09));
    }
    node?.addEventListener('wheel', wheel, { passive: false });
    return () => node?.removeEventListener('wheel', wheel);
  }, [onZoom]);
  function move(e: PointerEvent<HTMLElement>) {
    const point = drag.current;
    if (!point || point.id !== e.pointerId) return;
    onOrbit((point.x - e.clientX) * .007, (e.clientY - point.y) * .006);
    point.x = e.clientX;
    point.y = e.clientY;
  }
  return <section ref={field} className="specimen" data-specimen={variant}
    aria-label={name + ' örnek. Ok tuşlarıyla döndürün, artı ve eksiyle yakınlaştırın.'} tabIndex={0}
    onPointerDown={e => {
      if (!e.isPrimary || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    }} onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}
    onKeyDown={e => {
      if (e.key === '+') onZoom(1.12);
      else if (e.key === '-') onZoom(1 / 1.12);
      else if (e.key === 'ArrowLeft') onOrbit(-.1, 0);
      else if (e.key === 'ArrowRight') onOrbit(.1, 0);
      else if (e.key === 'ArrowUp') onOrbit(0, .09);
      else if (e.key === 'ArrowDown') onOrbit(0, -.09);
      else return;
      e.preventDefault();
    }}>
    <RenderBoundary>
      <Canvas orthographic frameloop="demand" dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }}>
        <hemisphereLight args={['#ecfdff', '#443858', 1.45]} />
        <directionalLight position={[-3, 4, 5]} color="#f4fcff" intensity={2.45} />
        <directionalLight position={[3, 1, -2]} color="#9ab6ff" intensity={2.15} />
        <CameraRig view={view} markers={marks.current} site={site} />
        <UtiModel variant={variant} site={site} time={time} particles={particles} detail={view.detail} />
      </Canvas>
    </RenderBoundary>
    <h2 className="specimen-name">{name}</h2>
    {utiLabels.map(({ id, label }, i) => <span key={id} ref={node => { marks.current[i] = node; }}
      title={label} aria-hidden={!labels} className={'anatomy-index' + (labels ? '' : ' off')}>{i + 1}</span>)}
  </section>;
}
