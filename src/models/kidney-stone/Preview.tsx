import { Canvas, useThree } from '@react-three/fiber';
import { Focus, Minus, Pause, Play, Plus, RotateCcw, RotateCw } from 'lucide-react';
import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type PointerEvent, type ReactNode, type RefObject, type SetStateAction } from 'react';
import { createRoot } from 'react-dom/client';
import { PerspectiveCamera, Vector3 } from 'three';
import '@fontsource-variable/space-grotesk/wght.css';
import Model, { anchors, type ModelProps } from './Model';
import './preview.css';

type Frame = Omit<ModelProps, 'diseased'>;
type Pose = { yaw: number; pitch: number; zoom: number };
type Anchor = { label: string; point: readonly [number, number, number] };
type FlowMode = 'linked' | 'play' | 'pause';

const initialFrame: Frame = { movement: 0, dilation: 0, flow: .18, view: 'overview', particles: true };
const initialPose: Pose = { yaw: 0, pitch: 0, zoom: 1 };
const sectionTime = 1200;
const movementTime = 2400;
const obstructionTime = 5000;
const dilationTime = 6500;
const freezeTime = 10000;
const endTime = 11200;
const travellingStage = .82;
const manualStops = [sectionTime, movementTime + travellingStage * (obstructionTime - movementTime), obstructionTime, 8250, endTime];
const phases = [
  { movement: 0, label: 'Kalikste serbest' },
  { movement: travellingStage, label: 'Üretere ilerliyor' },
  { movement: 1, label: 'Üreterde takılı' },
];
const params = new URLSearchParams(location.search);
const captureValue = params.get('capture');
const capture = captureValue === 'pair' || captureValue === 'healthy' || captureValue === 'diseased';
const variants = capture && captureValue !== 'pair' ? [captureValue === 'diseased'] : [false, true];
const inline = params.get('inline') === '1';
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(value, high));
const lightColor = (name: string) => getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim();

function storyFrame(time: number): Pick<Frame, 'view' | 'movement' | 'dilation'> {
  return {
    view: time < sectionTime ? 'overview' : 'section',
    movement: clamp((time - movementTime) / (obstructionTime - movementTime)),
    dilation: clamp((time - dilationTime) / (freezeTime - dilationTime)),
  };
}

function patchFrame(current: Frame, update: Partial<Frame>): Frame {
  const movement = typeof update.movement === 'number' && Number.isFinite(update.movement) ? clamp(update.movement) : current.movement;
  const dilation = typeof update.dilation === 'number' && Number.isFinite(update.dilation) ? clamp(update.dilation) : current.dilation;
  const flow = typeof update.flow === 'number' && Number.isFinite(update.flow) ? clamp(update.flow) : current.flow;
  const view = update.view === 'overview' || update.view === 'section' ? update.view : current.view;
  const particles = typeof update.particles === 'boolean' ? update.particles : current.particles;
  return { view, movement, dilation: movement === 1 ? dilation : 0, flow, particles };
}

function SceneCamera({ pose, view, visibleAnchors, pins }: {
  pose: Pose; view: Frame['view']; visibleAnchors: Anchor[]; pins: RefObject<(SVGGElement | null)[]>;
}) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera) || size.width === 0 || size.height === 0) return;
    const focus = new Vector3(0, -.15, 0);
    const distance = 8.8 / Math.min(size.width / size.height, 1);
    const cosPitch = Math.cos(pose.pitch);
    camera.position.set(Math.sin(pose.yaw) * cosPitch, Math.sin(pose.pitch), Math.cos(pose.yaw) * cosPitch)
      .multiplyScalar(distance).add(focus);
    camera.lookAt(focus);
    camera.zoom = pose.zoom * (view === 'section' ? 1.12 : 1);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    visibleAnchors.forEach(({ point }, index) => {
      const pin = pins.current[index];
      if (!pin) return;
      const projected = new Vector3(...point).project(camera);
      const x = (projected.x + 1) * size.width / 2;
      const y = (1 - projected.y) * size.height / 2;
      const dx = point[0] <= 0 ? -23 : 23;
      const dy = index % 2 === 0 ? -20 : 20;
      pin.setAttribute('transform', `translate(${x} ${y})`);
      pin.setAttribute('visibility', Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1 ? 'hidden' : 'visible');
      const offsetX = clamp(x + dx, 10, size.width - 10) - x;
      const offsetY = clamp(y + dy, 12, size.height - 12) - y;
      pin.querySelector('line')?.setAttribute('x2', String(offsetX));
      pin.querySelector('line')?.setAttribute('y2', String(offsetY));
      pin.lastElementChild?.setAttribute('transform', `translate(${offsetX} ${offsetY})`);
    });
    invalidate();
  }, [camera, invalidate, pins, pose, size, view, visibleAnchors]);
  return null;
}

class RenderGuard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed
      ? <p className="renal-render-message" role="alert">3B görünüm açılamadı. WebGL destekleyen bir tarayıcıyla tekrar deneyin.</p>
      : this.props.children;
  }
}

function Specimen({ model, pose, setPose, labels }: {
  model: ModelProps; pose: Pose; setPose: Dispatch<SetStateAction<Pose>>; labels: boolean;
}) {
  const pins = useRef<(SVGGElement | null)[]>([]);
  const pane = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const light = useMemo(() => ({
    sky: lightColor('light-sky'), floor: lightColor('light-floor'),
    main: lightColor('light-main'), side: lightColor('light-side'), field: lightColor('field'),
  }), []);
  const visibleAnchors = labels ? anchors(model) : [];
  const name = model.diseased ? 'Taşlı' : 'Sağlıklı';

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

  return <section className="renal-specimen">
    {!capture && <h2>{name}</h2>}
    <div className="renal-canvas" ref={pane} role="img" aria-label={capture ? '3B görünüm' : `${name} idrar yolu`}
      onPointerDown={startDrag} onPointerMove={moveDrag} onLostPointerCapture={() => { drag.current = null; }}>
      <RenderGuard>
        <Canvas frameloop="demand" dpr={[1, 1.6]} camera={{ fov: 42, near: .1, far: 100, position: [0, -.15, 8.8] }}
          gl={{ antialias: true, alpha: false, preserveDrawingBuffer: capture }}
          onCreated={({ gl }) => { gl.setClearColor(light.field); }}>
          <hemisphereLight args={[light.sky, light.floor, 1.5]} />
          <directionalLight position={[-3, 5, 9]} color={light.main} intensity={2.05} />
          <directionalLight position={[4, 2, -4]} color={light.side} intensity={1.5} />
          <SceneCamera view={model.view} {...{ pose, visibleAnchors, pins }} />
          <Model {...model} />
        </Canvas>
      </RenderGuard>
      {visibleAnchors.length > 0 && <svg className="renal-anchors" aria-hidden="true">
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
  return <button type="button" className="renal-icon" disabled={disabled} aria-label={label} title={label} onClick={onClick}>
    {children}
  </button>;
}

function Range({ label, value, onChange, disabled, valueText }: {
  label: string; value: number; onChange: (next: number) => void; disabled?: boolean; valueText?: string;
}) {
  return <label className="renal-slider"><span>{label}</span>
    <input type="range" min="0" max="1000" step="1" value={Math.round(value * 1000)} disabled={disabled} aria-valuetext={valueText}
      onChange={event => onChange(Number(event.currentTarget.value) / 1000)} />
  </label>;
}

function Preview() {
  const [frame, setFrame] = useState(initialFrame);
  const [playing, setPlaying] = useState(() => inline && !capture && !motionPreference.matches);
  const [flowMode, setFlowMode] = useState<FlowMode>('linked');
  const [reduced, setReduced] = useState(motionPreference.matches);
  const [pose, setPose] = useState<Pose>(initialPose);
  const [labels, setLabels] = useState(!capture && params.get('labels') !== '0');
  const clock = useRef(0);
  const flowing = !reduced && (flowMode === 'linked' ? playing : flowMode === 'play');
  const phase = frame.movement === 0 ? phases[0] : frame.movement === 1 ? phases[2] : phases[1];

  useEffect(() => {
    function preference(event: MediaQueryListEvent) {
      setReduced(event.matches);
      if (event.matches) {
        setPlaying(false);
        setFlowMode('linked');
      }
    }
    function applyCapture(event: Event) {
      const detail = (event as CustomEvent<Partial<Frame>>).detail ?? {};
      setFrame(frame => patchFrame(frame, detail));
    }
    motionPreference.addEventListener('change', preference);
    if (capture) window.addEventListener('renal-frame', applyCapture);
    return () => {
      motionPreference.removeEventListener('change', preference);
      if (capture) window.removeEventListener('renal-frame', applyCapture);
    };
  }, []);

  useEffect(() => {
    if (!playing && !flowing) return;
    let previous: number | undefined;
    let id = 0;
    function advance(now: number) {
      if (previous !== undefined && !document.hidden) {
        const delta = now - previous;
        if (playing) clock.current = Math.min(endTime, clock.current + delta);
        const nextStory = playing ? storyFrame(clock.current) : null;
        setFrame(current => ({ ...current, ...nextStory, flow: flowing ? (current.flow + delta / 2900) % 1 : current.flow }));
        if (playing && clock.current === endTime) setPlaying(false);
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
  }, [flowing, playing]);

  function selectView(view: Frame['view']) {
    setPlaying(false);
    setPose(initialPose);
    if (clock.current < sectionTime && view === 'section') clock.current = sectionTime;
    setFrame(current => ({ ...current, view }));
  }

  function seekStone(movement: number) {
    setPlaying(false);
    clock.current = movement === 1 && frame.dilation > 0 ? dilationTime + frame.dilation * (freezeTime - dilationTime) :
      movementTime + movement * (obstructionTime - movementTime);
    setFrame(current => patchFrame(current, { movement, view: 'section' }));
  }

  function seekDilation(dilation: number) {
    if (frame.movement !== 1) return;
    setPlaying(false);
    clock.current = dilation === 0 ? obstructionTime : dilationTime + dilation * (freezeTime - dilationTime);
    setFrame(current => patchFrame(current, { dilation, view: 'section' }));
  }

  function seekFlow(flow: number) {
    setFlowMode('pause');
    setFrame(current => ({ ...current, flow }));
  }

  function toggleFlow() {
    if (reduced) seekFlow((frame.flow + .125) % 1);
    else setFlowMode(flowing ? 'pause' : 'play');
  }

  function restart() {
    setPlaying(false);
    clock.current = 0;
    setPose(initialPose);
    setFlowMode('linked');
    setFrame(current => ({ ...initialFrame, particles: current.particles }));
  }

  function togglePlayback() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (reduced) {
      const next = manualStops.find(stop => stop > clock.current) ?? 0;
      clock.current = next;
      setFrame(current => ({ ...current, ...storyFrame(next),
        flow: flowMode === 'pause' ? current.flow : next === 0 ? initialFrame.flow : (current.flow + .125) % 1,
      }));
      return;
    }
    if (clock.current === endTime) {
      clock.current = 0;
      setFrame(current => ({ ...current, ...storyFrame(0) }));
      setPose(initialPose);
    }
    setPlaying(true);
  }

  const grid = <div className="renal-specimens" data-pair={variants.length === 2} data-view={frame.view}
    data-movement={frame.movement} data-dilation={frame.dilation} data-flow={frame.flow} data-particles={frame.particles}
    data-playing={playing} data-flowing={flowing}>
    {variants.map(diseased => <Specimen key={String(diseased)}
      model={{ ...frame, movement: diseased ? frame.movement : 0, dilation: diseased ? frame.dilation : 0, diseased }}
      {...{ pose, setPose, labels }} />)}
  </div>;

  if (capture) return <main className="renal-capture" aria-label="3B karşılaştırma">{grid}</main>;

  return <main className={inline ? 'renal-workspace renal-inline' : 'renal-workspace'}>
    {!inline && <header className="renal-header">
      <h1>Böbrek taşı ve üreter tıkanıklığı</h1>
      <p>Taş nereye takıldığında idrarın geçişi engellenir ve neresi genişler?</p>
    </header>}
    <section className="renal-instrument" aria-label="İdrar yolu karşılaştırması">
      <div className="renal-toolbar">
        <div className="renal-control-group" role="group" aria-label="Görünüm">
          <button type="button" aria-pressed={frame.view === 'overview'} onClick={() => selectView('overview')}>Genel görünüm</button>
          <button type="button" aria-pressed={frame.view === 'section'} onClick={() => selectView('section')}>Koronal kesit</button>
        </div>
        <div className="renal-control-group" role="group" aria-label="Görsel katmanlar">
          <button type="button" aria-pressed={labels} onClick={() => setLabels(value => !value)}>Etiketler</button>
          <button type="button" aria-pressed={frame.particles} onClick={() => setFrame(current => ({ ...current, particles: !current.particles }))}>Parçacıklar</button>
        </div>
      </div>
      <div className="renal-transport">
        <div className="renal-control-group">
          <button type="button" className="renal-play" onClick={togglePlayback} title={reduced ? 'Evreleri adım adım oynat' : undefined}>
            {playing ? <Pause size={16} /> : <Play size={16} />}{playing ? 'Duraklat' : 'Oynat'}
          </button>
          <Control label="Yeniden başlat" onClick={restart}><RotateCcw size={16} /></Control>
        </div>
        <div className="renal-control-group renal-phases" role="group" aria-label="Taşın evreleri">
          {phases.map(item => <button key={item.label} type="button" aria-pressed={phase === item}
            onClick={() => seekStone(item.movement)}>{item.label}</button>)}
        </div>
      </div>
      {grid}
      <div className="renal-camera">
        <div className="renal-control-group" role="group" aria-label="Eşlenmiş kamera">
          <Control label="Sola döndür" onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw - .16, -.78, .78) }))}><RotateCcw size={16} /></Control>
          <Control label="Sağa döndür" onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw + .16, -.78, .78) }))}><RotateCw size={16} /></Control>
          <Control label="Uzaklaştır" disabled={pose.zoom <= .72} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom / 1.18, .72, 2.15) }))}><Minus size={16} /></Control>
          <Control label="Yakınlaştır" disabled={pose.zoom >= 2.15} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom * 1.18, .72, 2.15) }))}><Plus size={16} /></Control>
          <Control label="Kamerayı sıfırla" onClick={() => setPose(initialPose)}><Focus size={16} /></Control>
        </div>
        <span className="renal-gesture">Sürükleyerek döndürün</span>
      </div>
      {labels && <ol className="renal-legend" aria-label="Anatomik etiketler">
        {anchors({ ...frame, diseased: true }).map(({ label }, index) => <li key={label}>
          <span aria-hidden="true">{index + 1}</span>{label}
        </li>)}
      </ol>}
    </section>
    <section className="renal-playback" aria-label="Taş hareketi, genişleme ve idrar akışı">
      <div className="renal-timeline">
        <Range label="Taşın konumu" value={frame.movement} onChange={seekStone} valueText={phase.label} />
        <Range label="Üst yolun genişlemesi" value={frame.dilation} onChange={seekDilation} disabled={frame.movement !== 1}
          valueText={frame.movement !== 1 ? 'Taş takıldığında kullanılabilir' :
            frame.dilation === 0 ? 'Başlangıç' : frame.dilation === 1 ? 'Son genişleme' : 'Genişliyor'} />
        <div className="renal-flow">
          <Range label="Akış evresi" value={frame.flow} onChange={seekFlow} />
          <Control label={flowing ? 'Akışı duraklat' : 'Akışı oynat'} onClick={toggleFlow}>
            {flowing ? <Pause size={16} /> : <Play size={16} />}
          </Control>
        </div>
      </div>
    </section>
  </main>;
}

if (capture) document.title = 'Karşılaştırma';
createRoot(document.getElementById('root')!).render(<Preview />);
