import { useEmbeddedSceneControls } from '../../v2/sceneControlsBridge';
import { Canvas, useThree } from '@react-three/fiber';
import { Focus, Minus, Pause, Play, Plus, RotateCcw, RotateCw } from 'lucide-react';
import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type PointerEvent, type ReactNode, type RefObject, type SetStateAction } from 'react';
import { createRoot } from 'react-dom/client';
import { PerspectiveCamera, Vector3 } from 'three';
import '@fontsource-variable/space-grotesk/wght.css';
import Model, { anchors, cameraTargets, type ModelProps } from './Model';
import './preview.css';

type Frame = Omit<ModelProps, 'diseased'>;
type CaptureFrame = Partial<Frame> & { timeMs?: number };
type Pose = { yaw: number; pitch: number; zoom: number };
type Anchor = { label: string; point: readonly [number, number, number] };
type Shot = { focus: readonly [number, number, number]; distance: number };

const initialFrame: Frame = { loss: 0, phase: 0, view: 'overview', particles: true };
const initialPose: Pose = { yaw: 0, pitch: 0, zoom: 1 };
const releasePhase = .90;
const releaseStart = .70;
const endTime = 15000;
const impulseDuration = 3100;
const manualStops = [1300, 2200, 3350, 5750, 8400, 10100, 11250, endTime];
const stages = [
  { label: 'Kaynak', phase: 0, view: 'pathway' },
  { label: 'İletim', phase: .42, view: 'pathway' },
  { label: 'Salınım', phase: releasePhase, view: 'terminal' },
] as const;
const viewNames = [
  { label: 'Koronal görünüm', view: 'overview' },
  { label: 'Sinir yolu', view: 'pathway' },
  { label: 'Sinir ucu', view: 'terminal' },
] as const;
const params = new URLSearchParams(location.search);
const captureValue = params.get('capture');
const capture = captureValue === 'pair' || captureValue === 'healthy' || captureValue === 'diseased';
const variants = capture && captureValue !== 'pair' ? [captureValue === 'diseased'] : [false, true];
const inline = params.get('inline') === '1';
const pathwayPreset = inline && params.get('scene') === 'pathway';
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(value, high));
const lightColor = (name: string) => getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim();
const source = [-.50, -.85, .08] as const;
const distances = { overview: 10.85, pathway: 4.85, terminal: 2.25 };

function storyFrame(time: number): Pick<Frame, 'view' | 'loss' | 'phase'> {
  if (time < 1300) return { view: 'overview', loss: 0, phase: 0 };
  if (time < 4500) return { view: 'pathway', loss: 0, phase: releaseStart * clamp((time - 2200) / 2300) };
  if (time < 6700) return { view: 'terminal', loss: 0, phase: releaseStart + (releasePhase - releaseStart) * clamp((time - 4500) / 1250) };
  if (time < 12400) return { view: 'pathway', loss: clamp((time - 6700) / 3400), phase: releaseStart * clamp((time - 10100) / 2300) };
  return { view: 'terminal', loss: 1, phase: releaseStart + (releasePhase - releaseStart) * clamp((time - 12400) / 1250) };
}

function cameraShot(view: Frame['view'], story: boolean, time: number): Shot {
  const standard = { focus: cameraTargets[view], distance: distances[view] };
  if (!story || view !== 'pathway' || (time >= 6700 && time < 10100)) return standard;
  const progress = clamp((time - (time >= 10100 ? 10100 : 2200)) / 2300);
  const approach = time < 2200 ? clamp((time - 1300) / 900) : time >= 10100 ? clamp(progress * 5) : 1;
  const follow = progress * progress * (3 - 2 * progress);
  const focus = new Vector3(...cameraTargets.pathway).lerp(new Vector3(...source), approach);
  focus.lerp(new Vector3(...cameraTargets.terminal), follow);
  return { focus: focus.toArray(), distance: standard.distance - approach * .9 - follow * .95 };
}

type ScreenPoint = { x: number; y: number };

// A numbered disk has a 9 px radius. Keep a 4 px gap between disks and
// leave every anatomical anchor visible, even at the edge of the viewport.
function placePin(origin: ScreenPoint, dx: number, dy: number, width: number, height: number,
  anchors: ScreenPoint[], occupied: ScreenPoint[]) {
  const directions = [[dx, dy], [dx, -dy], [-dx, dy], [-dx, -dy],
    [dx * 1.3, 0], [0, dy * 1.5], [-dx * 1.3, 0], [0, -dy * 1.5]];
  for (const scale of [1, 1.6, 2.4, 3.2]) {
    for (const [ax, ay] of directions) {
      const x = clamp(origin.x + ax * scale, 11, width - 11);
      const y = clamp(origin.y + ay * scale, 11, height - 11);
      if (x < 112 && y < 48) continue; // Specimen title.
      if (occupied.some(p => Math.hypot(x - p.x, y - p.y) < 22)) continue;
      if (anchors.some(p => Math.hypot(x - p.x, y - p.y) < 13)) continue;
      return { x, y };
    }
  }
  return null;
}

function SceneCamera({ pose, shot, visibleAnchors, pins }: {
  pose: Pose; shot: Shot; visibleAnchors: Anchor[]; pins: RefObject<(SVGGElement | null)[]>;
}) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera) || size.width === 0 || size.height === 0) return;
    const focus = new Vector3(...shot.focus);
    const distance = shot.distance / Math.min(size.width / size.height, 1);
    const cosPitch = Math.cos(pose.pitch);
    camera.position.set(Math.sin(pose.yaw) * cosPitch, Math.sin(pose.pitch), Math.cos(pose.yaw) * cosPitch)
      .multiplyScalar(distance).add(focus);
    camera.lookAt(focus);
    camera.zoom = pose.zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    const projected = visibleAnchors.map(({ point }) => {
      const p = new Vector3(...point).project(camera);
      return { x: (p.x + 1) * size.width / 2, y: (1 - p.y) * size.height / 2,
        visible: Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && Math.abs(p.z) <= 1 };
    });
    const onScreen = projected.filter(p => p.visible);
    const occupied: ScreenPoint[] = [];
    visibleAnchors.forEach(({ point }, index) => {
      const pin = pins.current[index];
      if (!pin) return;
      const origin = projected[index];
      const dx = point[0] <= 0 ? -23 : 23;
      const dy = index % 2 === 0 ? -20 : 20;
      const center = origin.visible && placePin(origin, dx, dy, size.width, size.height, onScreen, occupied);
      pin.setAttribute('visibility', center ? 'visible' : 'hidden');
      if (!center) return;
      occupied.push(center);
      pin.setAttribute('transform', `translate(${origin.x} ${origin.y})`);
      const offsetX = center.x - origin.x;
      const offsetY = center.y - origin.y;
      pin.querySelector('line')?.setAttribute('x2', String(offsetX));
      pin.querySelector('line')?.setAttribute('y2', String(offsetY));
      pin.lastElementChild?.setAttribute('transform', `translate(${offsetX} ${offsetY})`);
    });
    invalidate();
  }, [camera, invalidate, pins, pose, shot, size, visibleAnchors]);
  return null;
}

class RenderGuard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed
      ? <p className="parkinson-render-message" role="alert">3B görünüm açılamadı. WebGL destekleyen bir tarayıcıyla tekrar deneyin.</p>
      : this.props.children;
  }
}

function Specimen({ model, pose, shot, setPose, labels }: {
  model: ModelProps; pose: Pose; shot: Shot; setPose: Dispatch<SetStateAction<Pose>>; labels: boolean;
}) {
  const pins = useRef<(SVGGElement | null)[]>([]);
  const pane = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const light = useMemo(() => ({
    sky: lightColor('light-sky'), floor: lightColor('light-floor'),
    main: lightColor('light-main'), side: lightColor('light-side'), field: lightColor('field'),
  }), []);
  const visibleAnchors = labels ? anchors(model) : [];
  const name = model.diseased ? 'Parkinson' : 'Sağlıklı';

  useEffect(() => {
    const element = pane.current;
    if (!element || capture) return;
    function wheel(event: WheelEvent) {
      if (!event.cancelable) return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 95 : 1);
      setPose(current => ({ ...current, zoom: clamp(current.zoom * Math.exp(-delta * .0015), .72, 2.15) }));
    }
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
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
    setPose(current => ({ ...current,
      yaw: clamp(current.yaw - dx * .007, -.78, .78),
      pitch: clamp(current.pitch + dy * .006, -.48, .48),
    }));
  }

  return <section className="parkinson-specimen">
    {!capture && <h2>{name}</h2>}
    <div className="parkinson-canvas" ref={pane} role="img" aria-label={capture ? '3B görünüm' : `${name} nigrostriatal yol`}
      onPointerDown={startDrag} onPointerMove={moveDrag} onLostPointerCapture={() => { drag.current = null; }}>
      <RenderGuard>
        <Canvas frameloop="demand" dpr={[1, 1.6]} camera={{ fov: 40, near: .1, far: 100, position: [0, 0, 7.8] }}
          gl={{ antialias: true, alpha: false, preserveDrawingBuffer: capture }}
          onCreated={({ gl }) => { gl.setClearColor(light.field); }}>
          <hemisphereLight args={[light.sky, light.floor, 1.5]} />
          <directionalLight position={[-3, 5, 9]} color={light.main} intensity={2.05} />
          <directionalLight position={[4, 2, -4]} color={light.side} intensity={1.5} />
          <SceneCamera {...{ pose, shot, visibleAnchors, pins }} />
          <Model {...model} />
        </Canvas>
      </RenderGuard>
      {visibleAnchors.length > 0 && <svg className="parkinson-anchors" aria-hidden="true">
        {visibleAnchors.map(({ label }, index) => <g key={label} visibility="hidden" ref={element => { pins.current[index] = element; }}>
          <line /><circle r="2" /><g><circle r="9" /><text y=".5">{index + 1}</text></g>
        </g>)}
      </svg>}
    </div>
  </section>;
}

function Control({ label, onClick, children, disabled }: {
  label: string; onClick: () => void; children: ReactNode; disabled?: boolean;
}) {
  return <button type="button" className="parkinson-icon" disabled={disabled} aria-label={label} title={label} onClick={onClick}>
    {children}
  </button>;
}

function Range({ label, value, onChange, valueText }: {
  label: string; value: number; onChange: (next: number) => void; valueText?: string;
}) {
  return <label className="parkinson-slider"><span>{label}</span>
    <input type="range" min="0" max="1000" step="1" value={Math.round(value * 1000)} aria-valuetext={valueText}
      onChange={event => onChange(Number(event.currentTarget.value) / 1000)} />
  </label>;
}

function Preview() {
  const [frame, setFrame] = useState<Frame>(() => pathwayPreset ? { ...initialFrame, view: 'pathway', loss: 1, phase: .42 } : initialFrame);
  const [story, setStory] = useState(() => inline && !pathwayPreset && !motionPreference.matches);
  const [playing, setPlaying] = useState(() => inline && !pathwayPreset && !motionPreference.matches);
  const [impulsing, setImpulsing] = useState(pathwayPreset && params.get('guided') === '1' && !motionPreference.matches);
  const [reduced, setReduced] = useState(motionPreference.matches);
  const [pose, setPose] = useState<Pose>(initialPose);
  const [labels, setLabels] = useState(!capture && params.get('labels') !== '0');
  const clock = useRef(0);
  const shot = cameraShot(frame.view, story, clock.current);
  const activeStage = frame.phase < .04 ? stages[0] : frame.phase < releaseStart ? stages[1] : stages[2];

  useEffect(() => {
    function preference(event: MediaQueryListEvent) {
      setReduced(event.matches);
      if (event.matches) {
        setPlaying(false);
        setImpulsing(false);
      }
    }
    function applyCapture(event: Event) {
      const detail = (event as CustomEvent<CaptureFrame>).detail ?? {};
      const sampleTime = typeof detail.timeMs === 'number' && Number.isFinite(detail.timeMs) ? clamp(detail.timeMs, 0, endTime) : null;
      clock.current = sampleTime ?? 0;
      setStory(sampleTime !== null);
      setFrame(current => {
        const particles = typeof detail.particles === 'boolean' ? detail.particles : current.particles;
        if (sampleTime !== null) return { ...storyFrame(sampleTime), particles };
        return {
          loss: typeof detail.loss === 'number' && Number.isFinite(detail.loss) ? clamp(detail.loss) : current.loss,
          phase: typeof detail.phase === 'number' && Number.isFinite(detail.phase) ? clamp(detail.phase) : current.phase,
          view: detail.view === 'overview' || detail.view === 'pathway' || detail.view === 'terminal' ? detail.view : current.view,
          particles,
        };
      });
    }
    motionPreference.addEventListener('change', preference);
    if (capture) window.addEventListener('parkinson-frame', applyCapture);
    return () => {
      motionPreference.removeEventListener('change', preference);
      if (capture) window.removeEventListener('parkinson-frame', applyCapture);
    };
  }, []);

  useEffect(() => {
    if (!playing && !impulsing) return;
    let previous: number | undefined;
    let id = 0;
    function advance(now: number) {
      if (previous !== undefined && !document.hidden) {
        const delta = now - previous;
        if (playing) {
          clock.current = Math.min(endTime, clock.current + delta);
          const next = storyFrame(clock.current);
          setFrame(current => ({ ...current, ...next }));
          if (clock.current === endTime) setPlaying(false);
        } else {
          setFrame(current => ({ ...current, phase: (current.phase + delta / impulseDuration) % 1 }));
        }
      }
      previous = now;
      id = requestAnimationFrame(advance);
    }
    const resetClock = () => { previous = undefined; };
    id = requestAnimationFrame(advance);
    document.addEventListener('visibilitychange', resetClock);
    return () => {
      document.removeEventListener('visibilitychange', resetClock);
      cancelAnimationFrame(id);
    };
  }, [impulsing, playing]);

  function selectView(view: Frame['view']) {
    setPlaying(false);
    setStory(false);
    setPose(initialPose);
    setFrame(current => ({ ...current, view }));
  }

  function seekImpulse(phase: number, view = frame.view === 'overview' ? 'pathway' : frame.view) {
    setPlaying(false);
    setImpulsing(false);
    setStory(false);
    if (view !== frame.view) setPose(initialPose);
    setFrame(current => ({ ...current, phase, view }));
  }

  function seekLoss(loss: number) {
    setPlaying(false);
    setStory(false);
    setFrame(current => ({ ...current, loss, view: current.view === 'overview' ? 'pathway' : current.view }));
  }

  function toggleImpulse() {
    setPlaying(false);
    setStory(false);
    if (reduced) {
      const next = stages.find(stage => stage.phase > frame.phase);
      seekImpulse(next?.phase ?? 0);
      return;
    }
    if (!impulsing && frame.view === 'overview') setFrame(current => ({ ...current, view: 'pathway' }));
    setImpulsing(active => !active);
  }

  function restart() {
    clock.current = 0;
    setPlaying(false);
    setImpulsing(false);
    setStory(false);
    setPose(initialPose);
    setFrame(current => ({ ...initialFrame, particles: current.particles }));
  }

  function togglePlayback() {
    if (playing) {
      setPlaying(false);
      return;
    }
    setImpulsing(false);
    if (!story) {
      clock.current = 0;
      setPose(initialPose);
    }
    setStory(true);
    if (reduced) {
      const next = manualStops.find(stop => stop > clock.current) ?? 0;
      clock.current = next;
      setFrame(current => ({ ...current, ...storyFrame(next) }));
      return;
    }
    if (!story || clock.current === endTime) {
      clock.current = 0;
      setFrame(current => ({ ...current, ...storyFrame(0) }));
    }
    setPlaying(true);
  }

  useEmbeddedSceneControls(inline && !capture, 'parkinson', command => {
    if (command === 'zoom-in') {
      setPose(p => ({ ...p, zoom: clamp(p.zoom * 1.18, .72, 2.15) }));
    } else {
      setPlaying(false);
      setImpulsing(false);
      if (command === 'compare') {
        setStory(false);
        setFrame(current => ({ ...current, view: 'pathway', loss: 1 }));
      }
    }
  });

  const grid = <div className="parkinson-specimens" data-zoom={pose.zoom} data-pair={variants.length === 2} data-view={frame.view}
    data-loss={frame.loss} data-phase={frame.phase} data-particles={frame.particles} data-playing={playing}
    data-impulsing={impulsing} data-time-ms={story ? clock.current : undefined}>
    {variants.map(diseased => <Specimen key={String(diseased)} model={{ ...frame, loss: diseased ? frame.loss : 0, diseased }}
      {...{ pose, shot, setPose, labels }} />)}
  </div>;
  if (capture) return <main className="parkinson-capture" aria-label="3B karşılaştırma">{grid}</main>;

  return <main className={inline ? 'parkinson-workspace parkinson-inline' : 'parkinson-workspace'}>
    {!inline && <header className="parkinson-header">
      <h1>Parkinson hastalığı</h1>
      <p>Orta beyindeki hücre kaybı striatuma giden dopaminerjik girdiyi nasıl değiştiriyor?</p>
    </header>}
    <section className="parkinson-instrument" aria-label="Nigrostriatal yol karşılaştırması">
      <div className="parkinson-toolbar">
        <div className="parkinson-control-group" role="group" aria-label="Görünüm">
          {viewNames.map(({ label, view }) => <button type="button" key={view} aria-pressed={frame.view === view}
            onClick={() => selectView(view)}>{label}</button>)}
        </div>
        <div className="parkinson-control-group" role="group" aria-label="Görsel katmanlar">
          <button type="button" aria-pressed={labels} onClick={() => setLabels(value => !value)}>Etiketler</button>
          <button type="button" aria-pressed={frame.particles} onClick={() => setFrame(current => ({ ...current, particles: !current.particles }))}>Parçacıklar</button>
        </div>
      </div>
      <div className="parkinson-transport">
        <div className="parkinson-control-group">
          <button type="button" className="parkinson-play" onClick={togglePlayback} title={reduced ? 'Evreleri adım adım oynat' : 'Karşılaştırma sırasını oynat'}>
            {playing ? <Pause size={16} /> : <Play size={16} />}{playing ? 'Duraklat' : 'Oynat'}
          </button>
          <Control label="Yeniden başlat" onClick={restart}><RotateCcw size={16} /></Control>
        </div>
        <div className="parkinson-control-group parkinson-phases" role="group" aria-label="İmpuls evreleri">
          {stages.map(stage => <button key={stage.label} type="button" aria-pressed={activeStage === stage}
            onClick={() => seekImpulse(stage.phase, stage.view)}>{stage.label}</button>)}
        </div>
      </div>
      {grid}
      <div className="parkinson-camera">
        <div className="parkinson-control-group" role="group" aria-label="Eşlenmiş kamera">
          <Control label="Sola döndür" onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw - .16, -.78, .78) }))}><RotateCcw size={16} /></Control>
          <Control label="Sağa döndür" onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw + .16, -.78, .78) }))}><RotateCw size={16} /></Control>
          <Control label="Uzaklaştır" disabled={pose.zoom <= .72} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom / 1.18, .72, 2.15) }))}><Minus size={16} /></Control>
          <Control label="Yakınlaştır" disabled={pose.zoom >= 2.15} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom * 1.18, .72, 2.15) }))}><Plus size={16} /></Control>
          <Control label="Kamerayı sıfırla" onClick={() => setPose(initialPose)}><Focus size={16} /></Control>
        </div>
        <span className="parkinson-gesture">Sürükleyerek döndürün</span>
      </div>
      {labels && <ol className="parkinson-legend" aria-label="Anatomik etiketler">
        {anchors({ ...frame, diseased: true }).map(({ label }, index) => <li key={label}>
          <span aria-hidden="true">{index + 1}</span>{label}
        </li>)}
      </ol>}
    </section>
    <section className="parkinson-playback" aria-label="İmpuls ve uzun dönem hücre kaybı">
      <div className="parkinson-timeline">
        <Range label="Uzun dönem hücre kaybı" value={frame.loss} onChange={seekLoss}
          valueText={frame.loss === 0 ? 'Başlangıç' : frame.loss === 1 ? 'Son evre' : 'Ara evre'} />
        <div className="parkinson-flow">
          <Range label="İmpuls evresi" value={frame.phase} onChange={seekImpulse} valueText={activeStage.label} />
          <Control label={impulsing ? 'İmpulsu duraklat' : 'İmpulsu oynat'} onClick={toggleImpulse}>
            {impulsing ? <Pause size={16} /> : <Play size={16} />}
          </Control>
        </div>
      </div>
    </section>
  </main>;
}

if (capture) document.title = 'Karşılaştırma';
createRoot(document.getElementById('root')!).render(<Preview />);
