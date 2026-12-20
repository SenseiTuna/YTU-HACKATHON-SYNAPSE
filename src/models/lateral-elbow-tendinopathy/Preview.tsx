import { Canvas, useThree } from '@react-three/fiber';
import { ArrowDown, ArrowUp, Focus, Minus, Pause, Play, Plus, RotateCcw, RotateCw } from 'lucide-react';
import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type PointerEvent, type ReactNode, type RefObject, type SetStateAction } from 'react';
import { createRoot } from 'react-dom/client';
import { OrthographicCamera, Vector3 } from 'three';
import '@fontsource-variable/space-grotesk/wght.css';
import Model, { anchors, mechanics, posedAnchors, type ModelProps } from './Model';
import './preview.css';

declare const __VITRUVIAN_ENGLISH__: boolean;
type Language = 'tr' | 'en';
type Frame = Omit<ModelProps, 'diseased'>;
type View = 'whole' | 'section';
type CaptureFrame = Partial<Frame> & { view?: View };
type Pose = { yaw: number; pitch: number; zoom: number; pan: number };
type Point = readonly [number, number, number];
type Anchor = typeof anchors[number];
type Shot = { focus: Point; field: number; height: number; yaw: number; pitch: number };
type Pointer = { x: number; y: number };
const copy = {
  tr: {
    title: 'Lateral dirsek tendinopatisi', question: 'El bileği hareketi neden dirseğin dış yüzündeki tendon başlangıcını yükler?',
    specimen: ['Sağlıklı', 'Tendinopati'], comparison: 'Dirsek tendonu karşılaştırması', scene: '3B dirsek ve önkol',
    view: 'Görünüm', whole: 'Tüm önkol', section: 'Tendon kesiti',
    layers: 'Görsel katmanlar', labels: 'Etiketler', monochrome: 'Gri tonlama', opacity: 'Saydamlık',
    transport: 'Zaman çizelgesi', stages: 'Evreler', start: 'Başlangıç', motion: 'Bilek hareketi',
    route: 'Tendon hattı', chronic: 'Kronik değişim', final: 'Son kare',
    playing: 'Oynat', pause: 'Duraklat', restart: 'Yeniden başlat', step: 'Evreleri adım adım göster',
    tracks: 'Zaman ve görünüm', progress: 'Zaman evresi',
    camera: 'Eşlenmiş kamera', left: 'Sola döndür', right: 'Sağa döndür', up: 'Yukarı kaydır', down: 'Aşağı kaydır',
    closer: 'Yakınlaştır', farther: 'Uzaklaştır', reset: 'Görünümü sıfırla', anatomy: 'Anatomik yapılar', language: 'Dil',
    gesture: 'Sürükleyerek döndürün', unavailable: '3B görünüm açılamadı. WebGL destekleyen bir tarayıcıyla tekrar deneyin.',
  },
  en: {
    title: 'Lateral elbow tendinopathy', question: 'Why does a wrist movement load the tendon origin on the outside of the elbow?',
    specimen: ['Healthy', 'Tendinopathy'], comparison: 'Elbow tendon comparison', scene: '3D elbow and forearm',
    view: 'View', whole: 'Whole forearm', section: 'Tendon section',
    layers: 'Visual layers', labels: 'Labels', monochrome: 'Grayscale', opacity: 'Transparency',
    transport: 'Timeline', stages: 'Stages', start: 'Start', motion: 'Wrist motion',
    route: 'Tendon path', chronic: 'Chronic change', final: 'Final frame',
    playing: 'Play', pause: 'Pause', restart: 'Restart', step: 'Advance one stage',
    tracks: 'Timeline and view', progress: 'Timeline phase',
    camera: 'Matched cameras', left: 'Rotate left', right: 'Rotate right', up: 'Pan up', down: 'Pan down',
    closer: 'Zoom in', farther: 'Zoom out', reset: 'Reset view', anatomy: 'Anatomical structures', language: 'Language',
    gesture: 'Drag to rotate', unavailable: 'The 3D view could not open. Try again in a browser with WebGL support.',
  },
} as const;
type Copy = typeof copy[Language];
const params = new URLSearchParams(location.search);
const captureValue = params.get('capture');
const capture = captureValue === 'pair' || captureValue === 'healthy' || captureValue === 'diseased';
const inline = params.get('inline') === '1';
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const variants = capture && captureValue !== 'pair' ? [captureValue === 'diseased'] : [false, true];
const duration = 12000;
const hold = .94;
const initialFrame: Frame = { t: 0, monochrome: false, opacity: .55 };
const initialPose: Pose = { yaw: 0, pitch: 0, zoom: 1, pan: 0 };
const stages = [
  { label: 'start', t: 0 },
  { label: 'motion', t: .2425 },
  { label: 'route', t: .52 },
  { label: 'chronic', t: .76 },
  { label: 'final', t: 1 },
] as const;
const manualStops = [.18, .2425, .305, .3675, .43, .49, .55, .62, .76, .88, 1];
const views = ['whole', 'section'] as const;
const broad: Shot = { focus: [-.03, .62, 0], field: 5.45, height: 2.85, yaw: .04, pitch: .08 };
const distal: Shot = { focus: [1.50, .04, .25], field: 2.8, height: 1.75, yaw: .04, pitch: .04 };
const muscle: Shot = { focus: [0, .18, .36], field: 2.42, height: 1.45, yaw: .04, pitch: .04 };
const origin: Shot = { focus: [-1.18, .11, .44], field: 1.22, height: 1.05, yaw: .04, pitch: .04 };
const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(value, high));
const smooth = (fraction: number) => {
  const t = clamp(fraction);
  return t * t * (3 - 2 * t);
};

function openingLanguage(): Language {
  const query = params.get('lang');
  if (query === 'en' || query === 'tr') return query;
  if (inline && window.parent !== window) {
    try {
      const parentLanguage = window.parent.document.documentElement.lang.split('-')[0];
      if (parentLanguage === 'en' || parentLanguage === 'tr') return parentLanguage;
    } catch { /* Cross-origin embed. Use the entry's own language. */ }
  }
  return /\/en\//.test(location.pathname) || typeof __VITRUVIAN_ENGLISH__ !== 'undefined' && __VITRUVIAN_ENGLISH__ ? 'en' : 'tr';
}

function blend(start: Shot, end: Shot, fraction: number): Shot {
  const progress = smooth(fraction);
  return {
    focus: new Vector3(...start.focus).lerp(new Vector3(...end.focus), progress).toArray(),
    field: start.field * (1 - progress) + end.field * progress,
    height: start.height * (1 - progress) + end.height * progress,
    yaw: start.yaw * (1 - progress) + end.yaw * progress,
    pitch: start.pitch * (1 - progress) + end.pitch * progress,
  };
}

function cameraShot(t: number, view: View | null, point?: Point): Shot {
  if (point) return { ...origin, focus: point, field: 1.72, height: 1.4 };
  if (view === 'whole' || (!view && t <= .43)) return broad;
  if (view === 'section' || t >= .62) return origin;
  if (t < .49) return blend(broad, distal, (t - .43) / .06);
  if (t < .55) return blend(distal, muscle, (t - .49) / .06);
  return blend(muscle, origin, (t - .55) / .07);
}

function SceneCamera({ pose, shot, visibleAnchors, pins }: {
  pose: Pose; shot: Shot; visibleAnchors: readonly Anchor[]; pins: RefObject<(SVGGElement | null)[]>;
}) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera) || !size.width || !size.height) return;
    const yaw = shot.yaw + pose.yaw;
    const pitch = shot.pitch + pose.pitch;
    const focus = new Vector3(...shot.focus);
    focus.y += pose.pan;
    const cosPitch = Math.cos(pitch);
    camera.position.set(Math.sin(yaw) * cosPitch, Math.sin(pitch), Math.cos(yaw) * cosPitch)
      .multiplyScalar(42).add(focus);
    camera.lookAt(focus);
    camera.left = -size.width / 2;
    camera.right = size.width / 2;
    camera.top = size.height / 2;
    camera.bottom = -size.height / 2;
    camera.zoom = Math.min(size.width / shot.field, size.height / shot.height) * pose.zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    visibleAnchors.forEach(({ point }, index) => {
      const pin = pins.current[index];
      if (!pin) return;
      const projected = new Vector3(...point).project(camera);
      const x = (projected.x + 1) * size.width / 2;
      const y = (1 - projected.y) * size.height / 2;
      const dx = index === 1 ? 23 : -23;
      const dy = index < 2 ? -20 : 20;
      pin.setAttribute('transform', `translate(${x} ${y})`);
      pin.setAttribute('visibility', Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1 ? 'hidden' : 'visible');
      const offsetX = clamp(x + dx, 10, size.width - 10) - x;
      const offsetY = clamp(y + dy, 12, size.height - 12) - y;
      pin.querySelector('line')?.setAttribute('x2', String(offsetX));
      pin.querySelector('line')?.setAttribute('y2', String(offsetY));
      pin.lastElementChild?.setAttribute('transform', `translate(${offsetX} ${offsetY})`);
    });
    invalidate();
  }, [camera, invalidate, pins, pose, shot, size, visibleAnchors]);
  return null;
}

class RenderGuard extends Component<{ children: ReactNode; message: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed
      ? <p className="elbow-render-message" role="alert">{this.props.message}</p>
      : this.props.children;
  }
}

function Specimen({ model, pose, shot, setPose, labelPins, selected, strings }: {
  model: ModelProps; pose: Pose; shot: Shot; setPose: Dispatch<SetStateAction<Pose>>;
  labelPins: boolean; selected: string | null; strings: Copy;
}) {
  const pins = useRef<(SVGGElement | null)[]>([]);
  const pane = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Pointer>());
  const light = useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    const value = (name: string) => css.getPropertyValue('--' + name).trim();
    return { sky: value('light-sky'), floor: value('light-floor'), main: value('light-main'), side: value('light-side'),
      field: value('field'), gray: value('light-gray'), grayField: value('field-gray') };
  }, []);
  const visibleAnchors = labelPins ? posedAnchors(model) : [];
  const name = strings.specimen[Number(model.diseased)];
  const grayscale = model.monochrome;

  useEffect(() => {
    const element = pane.current;
    if (!element || capture) return;
    function wheel(event: WheelEvent) {
      if (!event.cancelable) return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 95 : 1);
      setPose(current => event.shiftKey
        ? { ...current, pan: clamp(current.pan - delta * .004, -2, 2) }
        : { ...current, zoom: clamp(current.zoom * Math.exp(-delta * .0015), .6, 2.8) });
    }
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, [setPose]);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (capture || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const prior = pointers.current.get(event.pointerId);
    if (!prior) return;
    const next = { x: event.clientX, y: event.clientY };
    const peer = [...pointers.current.entries()].find(([id]) => id !== event.pointerId)?.[1];
    pointers.current.set(event.pointerId, next);
    const scale = Math.max(shot.field / event.currentTarget.clientWidth, shot.height / event.currentTarget.clientHeight);
    const vertical = (next.y - prior.y) * scale;
    if (peer) {
      const distance = Math.hypot(next.x - peer.x, next.y - peer.y);
      const previous = Math.hypot(prior.x - peer.x, prior.y - peer.y);
      setPose(current => ({ ...current, zoom: clamp(current.zoom * distance / Math.max(previous, 1), .6, 2.8),
        pan: clamp(current.pan + vertical / (2 * current.zoom), -2, 2) }));
      return;
    }
    const dx = next.x - prior.x;
    const pan = event.pointerType === 'touch' || event.shiftKey;
    setPose(current => ({ ...current,
      yaw: clamp(current.yaw - dx * .007, -.85, .85),
      pitch: pan ? current.pitch : clamp(current.pitch + (next.y - prior.y) * .006, -.5, .5),
      pan: pan ? clamp(current.pan + vertical / current.zoom, -2, 2) : current.pan,
    }));
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
  }

  return <section className="elbow-specimen">
    {!capture && <h2>{name}</h2>}
    <div ref={pane} className="elbow-canvas" role="img" aria-label={capture ? strings.scene : `${name} ${strings.scene}`}
      onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}>
      <RenderGuard message={strings.unavailable}>
        <Canvas orthographic frameloop="demand" dpr={[1, 1.6]} camera={{ near: .1, far: 100, position: [0, 0, 42] }}
          gl={{ antialias: true, alpha: false, preserveDrawingBuffer: capture }}>
          <color attach="background" args={[grayscale ? light.grayField : light.field]} />
          <hemisphereLight args={[grayscale ? light.gray : light.sky, grayscale ? light.gray : light.floor, 1.55]} />
          <directionalLight position={[-3, 5, 9]} color={grayscale ? light.gray : light.main} intensity={2.05} />
          <directionalLight position={[4, 2, -4]} color={grayscale ? light.gray : light.side} intensity={1.5} />
          <SceneCamera {...{ pose, shot, visibleAnchors, pins }} />
          <Model {...model} />
        </Canvas>
      </RenderGuard>
      {visibleAnchors.length > 0 && <svg className="elbow-anchors" aria-hidden="true">
        {visibleAnchors.map(({ id }, index) => <g key={id} visibility="hidden" data-selected={id === selected}
          ref={element => { pins.current[index] = element; }}>
          <line /><circle r="2" /><g><circle r="9" /><text y=".5">{index + 1}</text></g>
        </g>)}
      </svg>}
    </div>
  </section>;
}

function Control({ label, onClick, children, disabled, touchFallback }: {
  label: string; onClick: () => void; children: ReactNode; disabled?: boolean; touchFallback?: boolean;
}) {
  const touch = useRef<(Pointer & { id: number }) | null>(null);
  function startTouch(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType === 'touch' && event.isPrimary && !disabled) {
      touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  }
  function finishTouch(event: PointerEvent<HTMLButtonElement>) {
    const start = touch.current;
    touch.current = null;
    // A new tap after a captured canvas gesture may get pointer events without a click.
    if (start?.id === event.pointerId && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 10 && !disabled) onClick();
  }
  return <button type="button" className="elbow-icon" disabled={disabled} aria-label={label} title={label} onClick={onClick}
    onPointerDown={touchFallback ? startTouch : undefined} onPointerUp={touchFallback ? finishTouch : undefined}
    onPointerCancel={touchFallback ? () => { touch.current = null; } : undefined}>{children}</button>;
}

function Range({ label, value, onChange, valueText }: { label: string; value: number; onChange: (next: number) => void; valueText?: string }) {
  return <label className="elbow-slider">
    <span>{label}</span>
    <input type="range" min="0" max="1000" step="1" value={Math.round(value * 1000)} aria-valuetext={valueText}
      onChange={event => onChange(Number(event.currentTarget.value) / 1000)} />
  </label>;
}

function requestedView(value: unknown): value is View {
  return value === 'whole' || value === 'section';
}

const openingView = params.get('view') ?? params.get('scene');
const viewFromQuery = requestedView(openingView) ? openingView : null;

function Preview() {
  const [language, setLanguage] = useState(openingLanguage);
  const [frame, setFrame] = useState(initialFrame);
  const [viewOverride, setViewOverride] = useState<View | null>(viewFromQuery);
  const [playing, setPlaying] = useState(inline && !capture && !motionPreference.matches && params.get('autoplay') !== '0');
  const [reduced, setReduced] = useState(motionPreference.matches);
  const [pose, setPose] = useState<Pose>(initialPose);
  const [labels, setLabels] = useState(!capture && params.get('labels') !== '0');
  const [selected, setSelected] = useState<string | null>(null);
  const strings = copy[language];
  const progress = clamp(frame.t / hold);
  const modelTime = Math.min(frame.t, hold);
  const { angle, effort, remodeling } = mechanics(modelTime);
  const target = labels && selected
    ? posedAnchors({ ...frame, t: modelTime, diseased: false }).find(anchor => anchor.id === selected)?.point : undefined;
  const shot = cameraShot(frame.t, viewOverride, target);
  const view = viewOverride ?? (frame.t > .43 ? 'section' : 'whole');
  const currentStage = frame.t >= .88 ? stages[4] : frame.t >= .62 ? stages[3] : frame.t > .43 ? stages[2] : frame.t >= .18 ? stages[1] : stages[0];

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = capture ? strings.comparison : strings.title + ' | Vitruvian';
  }, [language, strings]);

  useEffect(() => {
    function preference(event: MediaQueryListEvent) {
      setReduced(event.matches);
      if (event.matches) setPlaying(false);
    }
    function applyCapture(event: Event) {
      const detail = (event as CustomEvent<CaptureFrame>).detail ?? {};
      const time = typeof detail.t === 'number' && Number.isFinite(detail.t) ? clamp(detail.t) : null;
      if (requestedView(detail.view)) setViewOverride(detail.view);
      else if (time !== null) setViewOverride(null);
      setFrame(current => ({
        t: time ?? current.t,
        opacity: typeof detail.opacity === 'number' && Number.isFinite(detail.opacity) ? clamp(detail.opacity) : current.opacity,
        monochrome: typeof detail.monochrome === 'boolean' ? detail.monochrome : current.monochrome,
      }));
    }
    motionPreference.addEventListener('change', preference);
    if (capture) window.addEventListener('elbow-frame', applyCapture);
    return () => {
      motionPreference.removeEventListener('change', preference);
      if (capture) window.removeEventListener('elbow-frame', applyCapture);
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let previous: number | undefined;
    let id = 0;
    function advance(now: number) {
      if (previous !== undefined && !document.hidden) {
        const elapsed = (now - previous) / duration;
        setFrame(current => ({ ...current, t: clamp(current.t + elapsed) }));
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
  }, [playing]);

  useEffect(() => {
    if (frame.t === 1) setPlaying(false);
  }, [frame.t]);

  function seek(t: number) {
    setPlaying(false);
    setFrame(current => ({ ...current, t }));
  }

  function resetCamera() {
    setPose(initialPose);
    setSelected(null);
  }

  function restart() {
    seek(0);
    setViewOverride(null);
    resetCamera();
  }

  function chooseStage(t: number) {
    seek(t);
    setViewOverride(null);
    resetCamera();
  }

  function selectView(view: View) {
    setViewOverride(view);
    resetCamera();
  }

  function togglePlayback() {
    if (playing) {
      setPlaying(false);
      return;
    }
    setSelected(null);
    setViewOverride(null);
    if (reduced) {
      seek(manualStops.find(stop => stop > frame.t) ?? 0);
      return;
    }
    if (frame.t === 1) restart();
    setPlaying(true);
  }

  function toggleStructure(id: string) {
    setSelected(value => value === id ? null : id);
    setPose(initialPose);
  }

  function pan(direction: number) {
    setPose(p => ({ ...p, pan: clamp(p.pan + direction * .24 / p.zoom, -2, 2) }));
  }

  const grid = <div className="elbow-specimens" data-pair={variants.length === 2} data-view={view}
    data-t={frame.t} data-time-ms={Math.round(frame.t * duration)} data-progress={progress}
    data-opacity={frame.opacity} data-monochrome={frame.monochrome} data-playing={playing}
    data-stage={currentStage.label} data-angle={angle} data-effort={effort} data-remodeling={remodeling}
    data-selected={selected ?? undefined} data-zoom={pose.zoom} data-pan={pose.pan}
    data-yaw={pose.yaw} data-pitch={pose.pitch} data-camera-x={shot.focus[0]} data-camera-y={shot.focus[1]}
    data-camera-yaw={shot.yaw} data-camera-pitch={shot.pitch} data-camera-field={shot.field} data-camera-height={shot.height}>
    {variants.map(diseased => <Specimen key={String(diseased)} model={{ ...frame, t: modelTime, diseased }}
      {...{ pose, shot, setPose, selected, strings }} labelPins={labels} />)}
  </div>;
  if (capture) return <main className="elbow-capture" aria-label={strings.comparison}>{grid}</main>;

  return <main className={inline ? 'elbow-workspace elbow-inline' : 'elbow-workspace'}>
    {!inline && <header className="elbow-header">
      <h1>{strings.title}</h1>
      <p>{strings.question}</p>
    </header>}
    <section className="elbow-instrument" aria-label={strings.comparison}>
      <div className="elbow-toolbar">
        <div className="elbow-control-group" role="group" aria-label={strings.view}>
          {views.map(name => <button type="button" key={name} aria-pressed={view === name} onClick={() => selectView(name)}>
            {strings[name]}
          </button>)}
        </div>
        <div className="elbow-control-group" role="group" aria-label={strings.layers}>
          <button type="button" aria-pressed={labels} onClick={() => { setLabels(value => !value); setSelected(null); }}>{strings.labels}</button>
          <button type="button" aria-pressed={frame.monochrome} onClick={() => setFrame(current => ({ ...current, monochrome: !current.monochrome }))}>
            {strings.monochrome}
          </button>
        </div>
        <div className="elbow-control-group elbow-language" role="group" aria-label={strings.language}>
          <button type="button" lang="tr" aria-pressed={language === 'tr'} onClick={() => setLanguage('tr')}>Türkçe</button>
          <button type="button" lang="en" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>English</button>
        </div>
      </div>
      <div className="elbow-transport" role="group" aria-label={strings.transport}>
        <div className="elbow-control-group">
          <button type="button" className="elbow-play" onClick={togglePlayback} title={reduced ? strings.step : undefined}>
            {playing ? <Pause size={16} /> : <Play size={16} />}{playing ? strings.pause : strings.playing}
          </button>
          <Control label={strings.restart} onClick={restart}><RotateCcw size={16} /></Control>
        </div>
        <div className="elbow-control-group elbow-phases" role="group" aria-label={strings.stages}>
          {stages.map(stage => <button type="button" key={stage.label} aria-pressed={currentStage === stage}
            onClick={() => chooseStage(stage.t)}>{strings[stage.label]}</button>)}
        </div>
      </div>
      {grid}
      <div className="elbow-camera">
        <div className="elbow-control-group" role="group" aria-label={strings.camera}>
          <Control label={strings.left} onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw - .16, -.85, .85) }))}><RotateCcw size={16} /></Control>
          <Control label={strings.right} onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw + .16, -.85, .85) }))}><RotateCw size={16} /></Control>
          <Control label={strings.farther} disabled={pose.zoom <= .6} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom / 1.18, .6, 2.8) }))}><Minus size={16} /></Control>
          <Control label={strings.closer} disabled={pose.zoom >= 2.8} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom * 1.18, .6, 2.8) }))}><Plus size={16} /></Control>
          <Control label={strings.up} onClick={() => pan(1)}><ArrowUp size={16} /></Control>
          <Control label={strings.down} onClick={() => pan(-1)}><ArrowDown size={16} /></Control>
          <Control label={strings.reset} onClick={resetCamera} touchFallback><Focus size={16} /></Control>
        </div>
        <span className="elbow-gesture">{strings.gesture}</span>
      </div>
      {labels && <ol className="elbow-legend" aria-label={strings.anatomy}>
        {anchors.map((anchor, index) => <li key={anchor.id}>
          <button type="button" data-structure={anchor.id} aria-pressed={selected === anchor.id} onClick={() => toggleStructure(anchor.id)}>
            <span aria-hidden="true">{index + 1}</span>{language === 'en' ? anchor.labelEn : anchor.label}
          </button>
        </li>)}
      </ol>}
    </section>
    <section className="elbow-playback" aria-label={strings.tracks}>
      <div className="elbow-timeline">
        <Range label={strings.progress} value={frame.t} onChange={seek} valueText={strings[currentStage.label]} />
        <Range label={strings.opacity} value={1 - frame.opacity} onChange={value => setFrame(current => ({ ...current, opacity: 1 - value }))} />
      </div>
    </section>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Preview />);
