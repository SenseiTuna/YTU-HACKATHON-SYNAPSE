import { Canvas, useThree } from '@react-three/fiber';
import { ArrowDown, ArrowUp, Focus, Minus, Pause, Play, Plus, RotateCcw, RotateCw } from 'lucide-react';
import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type PointerEvent, type ReactNode, type RefObject, type SetStateAction } from 'react';
import { createRoot } from 'react-dom/client';
import { OrthographicCamera, Vector3 } from 'three';
import '@fontsource-variable/space-grotesk/wght.css';
import Model, { anchors } from './Model';
import './preview.css';

declare const __VITRUVIAN_ENGLISH__: boolean;
type Language = 'tr' | 'en';
type ModelProps = React.ComponentProps<typeof Model>;
type Frame = Omit<ModelProps, 'diseased'>;
type CaptureFrame = Partial<Frame>;
type Pose = { yaw: number; pitch: number; zoom: number; pan: number };
type Point = readonly [number, number, number];
type Anchor = typeof anchors[number];
type Shot = { focus: Point; field: number; yaw: number };
type Pointer = { x: number; y: number };
const copy = {
  tr: {
    title: 'Yavaş geçiş kabızlığı', question: 'Mekanik engel olmadan içerik kolonda neden daha uzun kalır?',
    specimen: ['Sağlıklı', 'Yavaş geçiş'], comparison: 'Kolon geçişi karşılaştırması', scene: '3B kolon',
    layers: 'Görsel katmanlar', labels: 'Etiketler', monochrome: 'Gri tonlama', opacity: 'Saydamlık',
    transport: 'Zaman çizelgesi', stages: 'Evreler', start: 'Başlangıç', advance: 'İlerleme', late: 'Geç evre', final: 'Son kare',
    playing: 'Oynat', pause: 'Duraklat', restart: 'Yeniden başlat', step: 'Evreleri adım adım göster',
    tracks: 'Geçiş ve görünüm', progress: 'Geçiş evresi',
    camera: 'Eşlenmiş kamera', left: 'Sola döndür', right: 'Sağa döndür', up: 'Yukarı kaydır', down: 'Aşağı kaydır',
    closer: 'Yakınlaştır', farther: 'Uzaklaştır', reset: 'Görünümü sıfırla', anatomy: 'Anatomik yapılar', language: 'Dil',
    gesture: 'Sürükleyerek döndürün', unavailable: '3B görünüm açılamadı. WebGL destekleyen bir tarayıcıyla tekrar deneyin.',
  },
  en: {
    title: 'Slow-transit constipation', question: 'Why does material stay in the colon longer without a mechanical blockage?',
    specimen: ['Healthy', 'Slow transit'], comparison: 'Colon transit comparison', scene: '3D colon',
    layers: 'Visual layers', labels: 'Labels', monochrome: 'Grayscale', opacity: 'Transparency',
    transport: 'Timeline', stages: 'Stages', start: 'Start', advance: 'Advance', late: 'Late phase', final: 'Final frame',
    playing: 'Play', pause: 'Pause', restart: 'Restart', step: 'Advance one stage',
    tracks: 'Transit and view', progress: 'Transit phase',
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
  { label: 'advance', t: .34 },
  { label: 'late', t: .69 },
  { label: 'final', t: 1 },
] as const;
const manualStops = [.15, ...stages.slice(1).map(stage => stage.t)];
const origin: Point = [0, 0, 0];
const cecum: Point = anchors.find(anchor => anchor.id === 'cecum')?.point ?? origin;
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

function cameraShot(t: number, point?: Point): Shot {
  if (point) return { focus: point, field: 4.3, yaw: 0 };
  const glance = smooth((t - .03) / .12) * (1 - smooth((t - .15) / .17));
  const focus: Point = [cecum[0] * .27 * glance, cecum[1] * .15 * glance, cecum[2] * .23 * glance];
  return { focus, field: 4.75 - .45 * glance, yaw: 0 };
}

function SceneCamera({ pose, shot, visibleAnchors, pins }: {
  pose: Pose; shot: Shot; visibleAnchors: readonly Anchor[]; pins: RefObject<(SVGGElement | null)[]>;
}) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera) || !size.width || !size.height) return;
    const yaw = shot.yaw + pose.yaw;
    const focus = new Vector3(...shot.focus);
    focus.y += pose.pan;
    const cosPitch = Math.cos(pose.pitch);
    camera.position.set(Math.sin(yaw) * cosPitch, Math.sin(pose.pitch), Math.cos(yaw) * cosPitch)
      .multiplyScalar(42).add(focus);
    camera.lookAt(focus);
    camera.left = -size.width / 2;
    camera.right = size.width / 2;
    camera.top = size.height / 2;
    camera.bottom = -size.height / 2;
    camera.zoom = Math.min(size.width, size.height) * pose.zoom / shot.field;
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
      ? <p className="transit-render-message" role="alert">{this.props.message}</p>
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
  const visibleAnchors = labelPins ? anchors : [];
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
    const scale = shot.field / Math.min(event.currentTarget.clientWidth, event.currentTarget.clientHeight);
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

  return <section className="transit-specimen">
    {!capture && <h2>{name}</h2>}
    <div ref={pane} className="transit-canvas" role="img" aria-label={capture ? strings.scene : `${name} ${strings.scene}`}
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
      {visibleAnchors.length > 0 && <svg className="transit-anchors" aria-hidden="true">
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
  return <button type="button" className="transit-icon" disabled={disabled} aria-label={label} title={label} onClick={onClick}
    onPointerDown={touchFallback ? startTouch : undefined} onPointerUp={touchFallback ? finishTouch : undefined}
    onPointerCancel={touchFallback ? () => { touch.current = null; } : undefined}>{children}</button>;
}

function Range({ label, value, onChange, valueText }: { label: string; value: number; onChange: (next: number) => void; valueText?: string }) {
  return <label className="transit-slider">
    <span>{label}</span>
    <input type="range" min="0" max="1000" step="1" value={Math.round(value * 1000)} aria-valuetext={valueText}
      onChange={event => onChange(Number(event.currentTarget.value) / 1000)} />
  </label>;
}

function Preview() {
  const [language, setLanguage] = useState(openingLanguage);
  const [frame, setFrame] = useState(initialFrame);
  const [playing, setPlaying] = useState(inline && !capture && !motionPreference.matches);
  const [reduced, setReduced] = useState(motionPreference.matches);
  const [pose, setPose] = useState<Pose>(initialPose);
  const [labels, setLabels] = useState(!capture && params.get('labels') !== '0');
  const [selected, setSelected] = useState<string | null>(null);
  const strings = copy[language];
  const target = labels ? anchors.find(anchor => anchor.id === selected)?.point : undefined;
  const shot = cameraShot(frame.t, target);
  const progress = clamp(frame.t / hold);
  const currentStage = frame.t >= hold ? stages[3] : frame.t >= stages[2].t ? stages[2] : frame.t >= stages[1].t ? stages[1] : stages[0];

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
      setFrame(current => ({
        t: typeof detail.t === 'number' && Number.isFinite(detail.t) ? clamp(detail.t) : current.t,
        opacity: typeof detail.opacity === 'number' && Number.isFinite(detail.opacity) ? clamp(detail.opacity) : current.opacity,
        monochrome: typeof detail.monochrome === 'boolean' ? detail.monochrome : current.monochrome,
      }));
    }
    motionPreference.addEventListener('change', preference);
    if (capture) window.addEventListener('transit-frame', applyCapture);
    return () => {
      motionPreference.removeEventListener('change', preference);
      if (capture) window.removeEventListener('transit-frame', applyCapture);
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
    resetCamera();
  }

  function togglePlayback() {
    if (playing) {
      setPlaying(false);
      return;
    }
    setSelected(null);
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

  const grid = <div className="transit-specimens" data-pair={variants.length === 2}
    data-t={frame.t} data-time-ms={Math.round(frame.t * duration)} data-progress={progress}
    data-opacity={frame.opacity} data-monochrome={frame.monochrome} data-playing={playing}
    data-selected={selected ?? undefined} data-zoom={pose.zoom} data-pan={pose.pan}
    data-yaw={pose.yaw} data-pitch={pose.pitch} data-camera-x={shot.focus[0]} data-camera-y={shot.focus[1]} data-camera-field={shot.field}>
    {variants.map(diseased => <Specimen key={String(diseased)} model={{ ...frame, t: progress, diseased }}
      {...{ pose, shot, setPose, selected, strings }} labelPins={labels} />)}
  </div>;
  if (capture) return <main className="transit-capture" aria-label={strings.comparison}>{grid}</main>;

  return <main className={inline ? 'transit-workspace transit-inline' : 'transit-workspace'}>
    {!inline && <header className="transit-header">
      <h1>{strings.title}</h1>
      <p>{strings.question}</p>
    </header>}
    <section className="transit-instrument" aria-label={strings.comparison}>
      <div className="transit-toolbar">
        <div className="transit-control-group" role="group" aria-label={strings.layers}>
          <button type="button" aria-pressed={labels} onClick={() => { setLabels(value => !value); setSelected(null); }}>{strings.labels}</button>
          <button type="button" aria-pressed={frame.monochrome} onClick={() => setFrame(current => ({ ...current, monochrome: !current.monochrome }))}>
            {strings.monochrome}
          </button>
        </div>
        <div className="transit-control-group transit-language" role="group" aria-label={strings.language}>
          <button type="button" lang="tr" aria-pressed={language === 'tr'} onClick={() => setLanguage('tr')}>Türkçe</button>
          <button type="button" lang="en" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>English</button>
        </div>
      </div>
      <div className="transit-transport" role="group" aria-label={strings.transport}>
        <div className="transit-control-group">
          <button type="button" className="transit-play" onClick={togglePlayback} title={reduced ? strings.step : undefined}>
            {playing ? <Pause size={16} /> : <Play size={16} />}{playing ? strings.pause : strings.playing}
          </button>
          <Control label={strings.restart} onClick={restart}><RotateCcw size={16} /></Control>
        </div>
        <div className="transit-control-group transit-phases" role="group" aria-label={strings.stages}>
          {stages.map(stage => <button type="button" key={stage.label} aria-pressed={currentStage === stage}
            onClick={() => { setSelected(null); seek(stage.t); }}>{strings[stage.label]}</button>)}
        </div>
      </div>
      {grid}
      <div className="transit-camera">
        <div className="transit-control-group" role="group" aria-label={strings.camera}>
          <Control label={strings.left} onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw - .16, -.85, .85) }))}><RotateCcw size={16} /></Control>
          <Control label={strings.right} onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw + .16, -.85, .85) }))}><RotateCw size={16} /></Control>
          <Control label={strings.farther} disabled={pose.zoom <= .6} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom / 1.18, .6, 2.8) }))}><Minus size={16} /></Control>
          <Control label={strings.closer} disabled={pose.zoom >= 2.8} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom * 1.18, .6, 2.8) }))}><Plus size={16} /></Control>
          <Control label={strings.up} onClick={() => pan(1)}><ArrowUp size={16} /></Control>
          <Control label={strings.down} onClick={() => pan(-1)}><ArrowDown size={16} /></Control>
          <Control label={strings.reset} onClick={resetCamera} touchFallback><Focus size={16} /></Control>
        </div>
        <span className="transit-gesture">{strings.gesture}</span>
      </div>
      {labels && <ol className="transit-legend" aria-label={strings.anatomy}>
        {anchors.map((anchor, index) => <li key={anchor.id}>
          <button type="button" data-structure={anchor.id} aria-pressed={selected === anchor.id} onClick={() => toggleStructure(anchor.id)}>
            <span aria-hidden="true">{index + 1}</span>{language === 'en' ? anchor.labelEn : anchor.label}
          </button>
        </li>)}
      </ol>}
    </section>
    <section className="transit-playback" aria-label={strings.tracks}>
      <div className="transit-timeline">
        <Range label={strings.progress} value={frame.t} onChange={seek} valueText={strings[currentStage.label]} />
        <Range label={strings.opacity} value={1 - frame.opacity} onChange={value => setFrame(current => ({ ...current, opacity: 1 - value }))} />
      </div>
    </section>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Preview />);
