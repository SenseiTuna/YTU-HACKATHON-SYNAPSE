import { useEmbeddedSceneControls } from '../../v2/sceneControlsBridge';
import { Canvas, useThree } from '@react-three/fiber';
import { Aperture, ArrowDownToLine, ArrowUpFromLine, Focus, Minus, Pause, Play, Plus, RotateCcw, RotateCw, ScanLine, Tag, Wind } from 'lucide-react';
import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type PointerEvent, type ReactNode, type SetStateAction } from 'react';
import { CatmullRomCurve3, DoubleSide, OrthographicCamera, Quaternion, Vector3 } from 'three';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/space-grotesk/wght.css';
import { organPieces } from '../../v2/organGeometry';
import Model, { anchors } from './Model';
import './preview.css';

type View = 'long' | 'cross';
type Track = 'breath' | 'attack' | 'chronic';
type Frame = Record<Track, number> & { context: number; particles: boolean; view: View };
type Pose = { yaw: number; pitch: number; zoom: number };
type Anchor = { label: string; point: readonly [number, number, number] };
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const initialPose: Pose = { yaw: 0, pitch: 0, zoom: 1 };
const durations = { breath: 6000, attack: 2600, chronic: 4400 };
const phases = [
  { label: 'Nefes alma', value: 0.22, icon: ArrowDownToLine },
  { label: 'Nefes verme', value: 0.7, icon: ArrowUpFromLine },
  { label: 'Nefes sonu', value: 1, icon: null },
];
const parameters = new URLSearchParams(location.search);
const captureValue = parameters.get('capture');
const capture = captureValue === 'healthy' || captureValue === 'diseased' || captureValue === 'pair';
const inline = parameters.get('inline') === '1';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const variants = capture && captureValue !== 'pair' ? [captureValue === 'diseased'] : [false, true];
const specimenName = (diseased: boolean) => diseased ? 'Astımlı' : 'Sağlıklı';
const respiratoryPieces = organPieces.filter(({ id }) => id === 'airways' || id === 'lungs');
const locationScale = 28;
const overviewCenter = new Vector3(0, 1.04, 0);
const sectionCenter = new Vector3(0, -.22, 0);
// Same left inferior lobar centreline as organGeometry's profiledTube.
const branch = new CatmullRomCurve3([
  new Vector3(.46, .75, -.11), new Vector3(.60, .575, -.168), new Vector3(.68, .40, -.15),
]);
const segmentCenter = branch.getPointAt(.67);
const tangent = branch.getTangentAt(.67);
const sectionRotation = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), tangent);
const target = segmentCenter.clone().multiplyScalar(-locationScale);
const pulmonaryBranches = [-1, 1].map(side => new CatmullRomCurve3([
  new Vector3(side * .09, .76, .05), new Vector3(side * .39, .64, .012),
  new Vector3(side * .65, .55, .012), new Vector3(side * .93, .44, .043),
]));
const contextLabels: Anchor[] = [
  { label: 'Trachea (soluk borusu)', point: [0, 1.77, .045] },
  { label: 'Bronchus (bronş)', point: segmentCenter.toArray() },
  { label: 'Arteria pulmonalis (akciğer atardamarı)', point: pulmonaryBranches[1].getPoint(.65).toArray() },
];

function stageColor(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim();
}

function AtlasAirway({ context }: { context: number }) {
  const fade = clamp((context - .17) / .28);
  const colors = useMemo(() => ({
    airway: stageColor('overview-airway'), lung: stageColor('overview-lung'),
    vessel: stageColor('overview-vessel'), cut: stageColor('cut-marker'),
  }), []);
  return <group scale={locationScale} position={target}>
    {respiratoryPieces.map(({ id, detail, geometry }) => {
      const airway = id === 'airways';
      const opacity = (airway ? .95 : detail ? .56 : .27) * fade;
      return <mesh key={id + detail} geometry={geometry} dispose={null} renderOrder={airway ? 5 : 1}>
        <meshStandardMaterial color={airway ? colors.airway : colors.lung}
          transparent opacity={opacity} depthWrite={false} roughness={.48} />
      </mesh>;
    })}
    {/* The open ends of the shared bronchial tubes meet at an angle.
        Close their small junction gaps behind the airway surfaces. */}
    {[-1,1].map(side => <mesh key={side} position={[side*.46, side<0?.64:.75, -.11]} renderOrder={4}>
      <sphereGeometry args={[.045, 20, 14]} />
      <meshStandardMaterial color={colors.airway} transparent opacity={.95 * fade} depthWrite={false} roughness={.48} />
    </mesh>)}
    {pulmonaryBranches.map((curve, index) => <mesh key={index} renderOrder={4}>
      <tubeGeometry args={[curve, 42, .024, 12, false]} />
      <meshStandardMaterial color={colors.vessel} transparent opacity={.9 * fade} depthWrite={false} roughness={.42} />
    </mesh>)}
    <mesh position={segmentCenter} quaternion={sectionRotation} renderOrder={6}>
      <torusGeometry args={[.05, .005, 10, 56]} />
      <meshBasicMaterial color={colors.cut} side={DoubleSide} transparent opacity={fade} depthWrite={false} />
    </mesh>
    <mesh position={segmentCenter} quaternion={sectionRotation} renderOrder={3}>
      <planeGeometry args={[.13, .13]} />
      <meshBasicMaterial color={colors.cut} side={DoubleSide} transparent opacity={.27 * fade} depthWrite={false} />
    </mesh>
  </group>;
}

type ModelState = Pick<Frame, 'breath' | 'attack' | 'chronic' | 'particles' | 'view'> & { diseased: boolean };
type PinRefs = React.RefObject<(SVGGElement | null)[]>;
function SceneCamera({ pose, context, view, visibleAnchors, pins }:
  { pose: Pose; context: number; view: View; visibleAnchors: Anchor[]; pins: PinRefs }) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    const locating = clamp((context - .20) / .80);
    const focus = sectionCenter.clone().lerp(overviewCenter.clone().sub(segmentCenter).multiplyScalar(locationScale), locating);
    const direction = new Vector3(Math.sin(pose.yaw) * Math.cos(pose.pitch), Math.sin(pose.pitch), Math.cos(pose.yaw) * Math.cos(pose.pitch));
    camera.position.copy(focus).addScaledVector(direction, 96);
    camera.lookAt(focus);
    const fullWidth = view === 'cross' ? 3.55 : 5.6;
    const fullHeight = view === 'cross' ? 3.55 : 3.3;
    const width = fullWidth * (locationScale * 2.6 / fullWidth) ** locating;
    const height = fullHeight * (locationScale * 2.8 / fullHeight) ** locating;
    camera.left = -size.width / 2;
    camera.right = size.width / 2;
    camera.top = size.height / 2;
    camera.bottom = -size.height / 2;
    camera.zoom = Math.min(size.width / width, size.height / height) * pose.zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    visibleAnchors.forEach(({ point }, index) => {
      const pin = pins.current[index];
      if (!pin) return;
      const anchor = new Vector3(...point);
      if (context >= .49) anchor.sub(segmentCenter).multiplyScalar(locationScale);
      const projected = anchor.project(camera);
      const x = (projected.x + 1) * size.width / 2;
      const y = (1 - projected.y) * size.height / 2;
      const dx = index % 2 === 0 ? -16 : 16;
      const dy = index % 3 === 1 ? 20 : -20;
      const relativeX = clamp(x + dx, 10, size.width - 10) - x;
      const relativeY = clamp(y + dy, 10, size.height - 10) - y;
      pin.setAttribute('transform', `translate(${x} ${y})`);
      pin.setAttribute('visibility', Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1 ? 'hidden' : 'visible');
      pin.querySelector('line')?.setAttribute('x2', String(relativeX));
      pin.querySelector('line')?.setAttribute('y2', String(relativeY));
      pin.lastElementChild?.setAttribute('transform', `translate(${relativeX} ${relativeY})`);
    });
    invalidate();
  }, [camera, context, view, pose, size, visibleAnchors, pins, invalidate]);
  return null;
}

class RenderGuard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed
      ? <p className="stage-message" role="alert">3B görünüm açılamadı. WebGL destekleyen bir tarayıcıyla tekrar deneyin.</p>
      : this.props.children;
  }
}

function Specimen({ model, pose, setPose, context, labels }:
  { model: ModelState; pose: Pose; setPose: Dispatch<SetStateAction<Pose>>; context: number; labels: boolean }) {
  const pins = useRef<(SVGGElement | null)[]>([]);
  const pane = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const light = useMemo(() => ({
    sky: stageColor('light-sky'), floor: stageColor('light-floor'),
    main: stageColor('light-main'), side: stageColor('light-side'), ground: stageColor('field'),
  }), []);
  const visibleAnchors = labels && context < .42 ? anchors(model) : labels && context > .79 ? contextLabels : [];
  useEffect(() => {
    const el = pane.current;
    if (!el || capture) return;
    function wheel(event: WheelEvent) {
      if (!event.cancelable) return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 95 : 1);
      setPose(p => ({ ...p, zoom: clamp(p.zoom * Math.exp(-delta * .0015), .68, 2.4) }));
    }
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [setPose]);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (capture || event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    drag.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    setPose(p => ({
      ...p, yaw: clamp(p.yaw - dx * .007, -1.1, 1.1), pitch: clamp(p.pitch + dy * .006, -.68, .68),
    }));
  }

  return <section className="air-specimen">
    {!capture && <h2>{specimenName(model.diseased)}</h2>}
    <div className="air-canvas" ref={pane} onPointerDown={startDrag} onPointerMove={moveDrag}
      onLostPointerCapture={() => { drag.current = null; }} role="img"
      aria-label={specimenName(model.diseased) + (context > .42 ? ' solunum yolu' : ' bronş kesiti')}>
      <RenderGuard>
        <Canvas orthographic frameloop="demand" dpr={[1, 1.7]} camera={{ near: .1, far: 230, position: [0, 0, 96] }}
          gl={{ antialias: true, alpha: false, preserveDrawingBuffer: capture }}
          onCreated={({ gl }) => { gl.setClearColor(light.ground); }}>
          <hemisphereLight args={[light.sky, light.floor, 1.45]} />
          <directionalLight position={[-3, 5, 9]} color={light.main} intensity={2.15} />
          <directionalLight position={[4, 2, -4]} color={light.side} intensity={1.55} />
          <SceneCamera {...{ pose, context, view: model.view, visibleAnchors, pins }} />
          {context > .17 && <AtlasAirway context={context} />}
          {context <= .28 && <Model {...model} />}
        </Canvas>
      </RenderGuard>
      {visibleAnchors.length > 0 && <svg aria-hidden="true" className="air-anchors">
        {visibleAnchors.map(({ label }, index) => <g key={label} visibility="hidden"
          ref={el => { pins.current[index] = el; }}>
          <line />
          <circle r="1.8" />
          <g><circle r="8.5" /><text y=".4">{index + 1}</text></g>
        </g>)}
      </svg>}
    </div>
  </section>;
}

function Control({ label, onClick, children, disabled }: {
  label: string; onClick: () => void; children: ReactNode; disabled?: boolean;
}) {
  return <button type="button" className="air-icon" disabled={disabled} aria-label={label} title={label} onClick={onClick}>
    {children}
  </button>;
}

function Preview() {
  const autoplay = inline && !capture && !reducedMotion.matches;
  const [frame, setFrame] = useState<Frame>({
    context: capture ? Number(parameters.get('context') === '1') : inline ? 0 : 1,
    breath: capture ? 1 : 0,
    attack: autoplay ? 0 : 1, chronic: 0, particles: parameters.get('particles') !== '0',
    view: parameters.get('view') === 'cross' ? 'cross' : 'long',
  });
  const [intro, setIntro] = useState(!inline && !capture && !reducedMotion.matches);
  const [track, setTrack] = useState<Track | null>(autoplay ? 'attack' : null);
  const [pose, setPose] = useState<Pose>(initialPose);
  const [labels, setLabels] = useState(!capture && parameters.get('labels') !== '0');
  const atContext = frame.context > .42;
  const breathLabel = frame.breath === 1 ? 'Nefes sonu' : frame.breath < .42 ? 'Nefes alma' : 'Nefes verme';

  useEffect(() => {
    if (!intro) return;
    const start = performance.now();
    let id = 0;
    function advance(now: number) {
      const t = clamp((now - start - 1050) / 1450);
      const context = 1 - t * t * (3 - 2 * t);
      setFrame(f => f.context === context ? f : { ...f, context });
      if (t === 1) setIntro(false);
      else id = requestAnimationFrame(advance);
    }
    id = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(id);
  }, [intro]);

  useEffect(() => {
    if (!track) return;
    const activeTrack = track;
    let previous: number | undefined;
    let id = 0;
    function advance(now: number) {
      if (previous !== undefined && !document.hidden) {
        const elapsed = now - previous;
        setFrame(f => f[activeTrack] === 1 ? f : ({
          ...f, [activeTrack]: clamp(f[activeTrack] + elapsed / durations[activeTrack]),
        }));
      }
      previous = now;
      id = requestAnimationFrame(advance);
    }
    const resetClock = () => { previous = undefined; };
    id = requestAnimationFrame(advance);
    document.addEventListener('visibilitychange', resetClock);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener('visibilitychange', resetClock);
    };
  }, [track]);

  useEffect(() => {
    if (track && frame[track] === 1) setTrack(null);
  }, [track, frame]);

  useEffect(() => {
    function preference(event: MediaQueryListEvent) {
      if (!event.matches) return;
      setIntro(false);
      setTrack(null);
    }
    function setCapture(event: Event) {
      const detail: Partial<Frame> = (event as CustomEvent<Partial<Frame>>).detail ?? {};
      setFrame(f => {
        const next = { ...f };
        for (const key of ['context', 'breath', 'attack', 'chronic'] as const) {
          const value = detail[key];
          if (typeof value === 'number' && Number.isFinite(value)) next[key] = clamp(value);
        }
        if (typeof detail.particles === 'boolean') next.particles = detail.particles;
        if (detail.view === 'long' || detail.view === 'cross') next.view = detail.view;
        return next;
      });
    }
    if (capture) window.addEventListener('air-frame', setCapture);
    reducedMotion.addEventListener('change', preference);
    return () => {
      window.removeEventListener('air-frame', setCapture);
      reducedMotion.removeEventListener('change', preference);
    };
  }, []);

  function locate(showContext: boolean, view = frame.view) {
    setIntro(false);
    setTrack(null);
    setPose(initialPose);
    setFrame(f => ({ ...f, context: Number(showContext), view }));
  }

  function seek(nextTrack: Track, value: number) {
    setIntro(false);
    setTrack(null);
    setFrame(f => ({ ...f, context: 0, [nextTrack]: value }));
  }

  function togglePlayback(nextTrack: Track) {
    setIntro(false);
    if (track === nextTrack) {
      setTrack(null);
      return;
    }
    setFrame(f => ({ ...f, context: 0, [nextTrack]: f[nextTrack] === 1 ? 0 : f[nextTrack] }));
    setTrack(nextTrack);
  }

  function timeline(name: string, field: Track, valueText: string) {
    return <input type="range" name={field} aria-label={name} aria-valuetext={valueText}
      min="0" max="1000" step="1" value={Math.round(frame[field] * 1000)}
      onChange={event => seek(field, Number(event.currentTarget.value) / 1000)} />;
  }

  useEmbeddedSceneControls(inline && !capture, 'asthma', command => {
    if (command === 'zoom-in') {
      setPose(p => ({ ...p, zoom: clamp(p.zoom * 1.18, .68, 2.4) }));
    } else {
      setIntro(false);
      setTrack(null);
      if (command === 'compare') setFrame(current => ({ ...current, context: 0, view: 'cross', attack: 1 }));
    }
  });

  const specimenGrid = <div className="air-specimens" data-zoom={pose.zoom} data-view={frame.view} data-attack={frame.attack} data-playing={Boolean(track || intro)} data-pair={variants.length === 2}>
    {variants.map(diseased => <Specimen key={String(diseased)}
      model={{ diseased, breath: frame.breath, attack: frame.attack, chronic: frame.chronic, particles: frame.particles, view: frame.view }}
      {...{ pose, setPose, context: frame.context, labels }} />)}
  </div>;

  if (capture) return <main className="air-capture" aria-label="Bronş kesiti">{specimenGrid}</main>;

  const legend = atContext ? contextLabels : anchors({
    diseased: true, breath: frame.breath, attack: frame.attack, chronic: frame.chronic, particles: frame.particles, view: frame.view,
  });
  return <main className={inline ? 'air-workspace air-inline' : 'air-workspace'}>
    {!inline && <header className="air-header">
      <h1>Astım</h1>
      <p>Bronş duvarındaki hangi değişim özellikle nefes vermeyi güçleştiriyor?</p>
    </header>}
    <section className="air-instrument" aria-label="Bronş karşılaştırması">
      <div className="air-toolbar">
        <div className="air-view-select" role="group" aria-label="Kesit görünümü">
          <button type="button" aria-pressed={!atContext && frame.view === 'long'} onClick={() => locate(false, 'long')}><ScanLine size={16} />Yandan kesit</button>
          <button type="button" aria-pressed={!atContext && frame.view === 'cross'} onClick={() => locate(false, 'cross')}><Aperture size={16} />Enine kesit</button>
        </div>
        <div className="air-layer-select" role="group" aria-label="Görsel katmanlar">
          <button type="button" aria-pressed={labels} onClick={() => setLabels(value => !value)}><Tag size={15} />Etiketler</button>
          <button type="button" aria-pressed={frame.particles} onClick={() => setFrame(f => ({ ...f, particles: !f.particles }))}><Wind size={16} />Parçacıklar</button>
        </div>
      </div>
      {specimenGrid}
      <div className="air-camera">
        <button type="button" onClick={() => locate(!atContext)}><Focus size={16} />{atContext ? 'Bronş kesitine geç' : 'Trakeada göster'}</button>
        <span className="air-gesture">Sürükleyerek döndürün</span>
        <div className="air-camera-buttons" role="group" aria-label="Eşlenmiş kamera">
          <Control label="Sola döndür" onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw - .18, -1.1, 1.1) }))}><RotateCcw size={16} /></Control>
          <Control label="Sağa döndür" onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw + .18, -1.1, 1.1) }))}><RotateCw size={16} /></Control>
          <Control label="Uzaklaştır" disabled={pose.zoom <= .68} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom / 1.18, .68, 2.4) }))}><Minus size={16} /></Control>
          <Control label="Yakınlaştır" disabled={pose.zoom >= 2.4} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom * 1.18, .68, 2.4) }))}><Plus size={16} /></Control>
          <Control label="Kamerayı sıfırla" onClick={() => setPose(initialPose)}><Focus size={16} /></Control>
        </div>
      </div>
      {labels && <ol className="air-legend" aria-label="Anatomik etiketler">
        {legend.map(({ label }, i) => <li key={label}><span aria-hidden="true">{i + 1}</span>{label}</li>)}
      </ol>}
    </section>
    <section className="air-breath" aria-label="Nefes zaman çizelgesi">
      <div className="air-run">
        <button type="button" className="air-play" onClick={() => togglePlayback('breath')}>
          {track === 'breath' ? <Pause size={16} /> : <Play size={16} />}{track === 'breath' ? 'Duraklat' : 'Oynat'}
        </button>
        <Control label="Yeniden başlat" onClick={() => seek('breath', 0)}><RotateCcw size={16} /></Control>
      </div>
      <label className="air-slider"><span>{breathLabel}</span>{timeline('Nefes evresi', 'breath', breathLabel)}</label>
      <div className="air-phase-select" role="group" aria-label="Nefes evreleri">
        {phases.map(({ label, value, icon: Icon }) => <button key={value} type="button" aria-pressed={breathLabel === label}
          onClick={() => seek('breath', value)}>{Icon && <Icon size={14} />}{label}</button>)}
      </div>
    </section>
    <section className="air-wall" aria-label="Bronş duvarı zaman çizelgeleri">
      <div className="air-wall-track">
        <label className="air-slider"><span>Atak</span>{timeline('Atak', 'attack', frame.attack === 0 ? 'Atak öncesi' : frame.attack === 1 ? 'Atak' : 'Kasılma ilerliyor')}</label>
        <Control label={track === 'attack' ? 'Atağı duraklat' : 'Atağı oynat'} onClick={() => togglePlayback('attack')}>
          {track === 'attack' ? <Pause size={16} /> : <Play size={16} />}
        </Control>
      </div>
      <div className="air-wall-track">
        <label className="air-slider"><span>Uzun süreli değişim</span>{timeline('Uzun süreli değişim', 'chronic', frame.chronic === 0 ? 'Başlangıç' : frame.chronic === 1 ? 'Uzun süreli değişim' : 'Değişim ilerliyor')}</label>
        <Control label={track === 'chronic' ? 'Uzun süreli değişimi duraklat' : 'Uzun süreli değişimi oynat'} onClick={() => togglePlayback('chronic')}>
          {track === 'chronic' ? <Pause size={16} /> : <Play size={16} />}
        </Control>
      </div>
    </section>
  </main>;
}

if (capture) document.title = 'Kesit';
createRoot(document.getElementById('root')!).render(<Preview />);
