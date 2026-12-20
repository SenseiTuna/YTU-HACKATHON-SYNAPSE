import { Canvas, useThree } from '@react-three/fiber';
import { ArrowDown, ArrowUp, Focus, Minus, Pause, Play, Plus, RotateCcw, RotateCw } from 'lucide-react';
import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type PointerEvent, type ReactNode, type RefObject, type SetStateAction } from 'react';
import { createRoot } from 'react-dom/client';
import { OrthographicCamera, Vector3 } from 'three';
import '@fontsource-variable/space-grotesk/wght.css';
import Model, { anchors, cameraTargets, type ModelProps } from './Model';
import './preview.css';

declare const __VITRUVIAN_ENGLISH__: boolean;
type Language = 'tr' | 'en';
type Frame = Omit<ModelProps, 'diseased'> & { day: number };
type CaptureFrame = Partial<Frame> & { timeMs?: number };
type Pose = { yaw: number; pitch: number; zoom: number; pan: number };
type Point = readonly [number, number, number];
type Anchor = ReturnType<typeof anchors>[number];
type Shot = { focus: Point; field: number; yaw: number };
type Pointer = { x: number; y: number };
const copy = {
  tr: {
    title: 'Soğuk algınlığı', question: 'Konkaların kemik biçimi değişmeden burun neden tıkanır ve akıntı oluşur?',
    specimen: ['Sağlıklı', 'Soğuk algınlığı'], comparison: 'Burun boşluğu karşılaştırması', scene: '3B burun kesiti',
    view: 'Görünüm', sagittal: 'Orta hatta yakın kesit', coronal: 'Koronal kesit', mucosa: 'Mukoza kesiti',
    layers: 'Görsel katmanlar', labels: 'Etiketler', monochrome: 'Gri tonlama', opacity: 'Saydamlık', particles: 'Akış işaretleri',
    transport: 'Zaman çizelgesi', stages: 'Evreler', reference: 'Başlangıç', acute: 'Akut evre', recovery: 'Toparlanma',
    playing: 'Oynat', pause: 'Duraklat', restart: 'Yeniden başlat', step: 'Evreleri adım adım göster',
    tracks: 'Hastalık ve soluk evreleri', day: 'Hastalık seyri', breath: 'Soluk evresi',
    symptomsAcute: 'Tıkanıklık ve akıntı belirgin', symptomsRecovery: 'Tıkanıklık ve akıntı hafifliyor',
    breathPlay: 'Soluğu oynat', breathPause: 'Soluğu duraklat', inhale: 'Nefes alma', exhale: 'Nefes verme',
    camera: 'Eşlenmiş kamera', left: 'Sola döndür', right: 'Sağa döndür', up: 'Yukarı kaydır', down: 'Aşağı kaydır',
    closer: 'Yakınlaştır', farther: 'Uzaklaştır', reset: 'Görünümü sıfırla', anatomy: 'Anatomik yapılar', language: 'Dil',
    gesture: 'Sürükleyerek döndürün', unavailable: '3B görünüm açılamadı. WebGL destekleyen bir tarayıcıyla tekrar deneyin.',
  },
  en: {
    title: 'Common cold', question: 'Why does the nose become blocked and runny when the turbinate bones keep their shape?',
    specimen: ['Healthy', 'Common cold'], comparison: 'Nasal cavity comparison', scene: '3D nasal section',
    view: 'View', sagittal: 'Sagittal section', coronal: 'Coronal section', mucosa: 'Mucosal section',
    layers: 'Visual layers', labels: 'Labels', monochrome: 'Grayscale', opacity: 'Transparency', particles: 'Flow markers',
    transport: 'Timeline', stages: 'Stages', reference: 'Reference', acute: 'Acute stage', recovery: 'Recovery',
    playing: 'Play', pause: 'Pause', restart: 'Restart', step: 'Advance one stage',
    tracks: 'Illness and breath phases', day: 'Illness course', breath: 'Breath phase',
    symptomsAcute: 'Noticeable congestion and runny nose', symptomsRecovery: 'Congestion and runny nose are easing',
    breathPlay: 'Play breath', breathPause: 'Pause breath', inhale: 'Inhalation', exhale: 'Exhalation',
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
const initialBreath = .2;
const initialClearance = .28;
const peakDay = .46;
const endTime = 14800;
const initialFrame: Frame = { day: 0, swelling: 0, breath: initialBreath, clearance: initialClearance,
  view: 'sagittal', monochrome: false, opacity: .55, particles: true };
const sagittalTurbinate = anchors({ ...initialFrame, diseased: false }).find(anchor => anchor.id === 'turbinate')?.point
  ?? [-.20, .03, .35] as const;
const initialPose: Pose = { yaw: 0, pitch: 0, zoom: 1, pan: 0 };
const manualStops = [1000, 3100, 4250, 6650, 7800, 8950, 10400, 11100, 11400, 12600, 13200, endTime];
const stages = [
  { label: 'reference', time: 3100 },
  { label: 'acute', time: 7800 },
  { label: 'recovery', time: endTime },
] as const;
const views = ['sagittal', 'coronal', 'mucosa'] as const;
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

function swellingAt(day: number) {
  if (day === 1) return .08;
  return day <= peakDay ? smooth(day / peakDay) : 1 - .92 * smooth((day - peakDay) / (1 - peakDay));
}

function storyFrame(time: number) {
  const sagittal = time < 3100 || time >= 10100 && time < 11400;
  const view: Frame['view'] = sagittal ? 'sagittal' : time >= 11400 && time < 13400 ? 'mucosa' : 'coronal';
  const day = peakDay * clamp((time - 5400) / 2400) + (1 - peakDay) * clamp((time - 11400) / 1800);
  const cycle = time >= 3100 && time < 5400 ? (time - 3100) / 2300
    : time >= 7800 && time < 10100 ? (time - 7800) / 2300 : 0;
  const breath = time < 3100 ? initialBreath + .27 * smooth((time - 900) / 2200) : (initialBreath + cycle) % 1;
  const clearance = initialClearance + .65 * clamp((time - 750) / 12650);
  return { view, day, swelling: swellingAt(day), breath, clearance };
}

function cameraShot(view: Frame['view'], time: number | null, point: Point | undefined, automaticView: boolean): Shot {
  const target = cameraTargets[view];
  const field = view === 'sagittal' ? 4.95 : view === 'coronal' ? 4.4 : 4.15;
  const yaw = view === 'sagittal' ? .12 : view === 'mucosa' ? -.12 : 0;
  if (point) return { focus: point, field: field * .8, yaw };
  if (!automaticView || time === null) return { focus: target, field, yaw };
  if (view === 'sagittal') {
    if (time >= 10100) {
      const approach = smooth((time - 10480) / 920);
      const focus = new Vector3(-1.12, -.19, .18).lerp(new Vector3(...sagittalTurbinate), approach).toArray();
      return { focus, field: 4.05 - .65 * approach, yaw };
    }
    const approach = smooth((time - 750) / 650);
    const travel = smooth((time - 1340) / 1760);
    const focus = new Vector3(...target).lerp(new Vector3(-1.55, -.3, .04), approach)
      .lerp(new Vector3(1.28, .05, .04), travel).toArray();
    return { focus, field: field - 1.15 * approach, yaw };
  }
  return { focus: target, field, yaw };
}

function SceneCamera({ pose, shot, visibleAnchors, pins }: {
  pose: Pose; shot: Shot; visibleAnchors: Anchor[]; pins: RefObject<(SVGGElement | null)[]>;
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
      ? <p className="cold-render-message" role="alert">{this.props.message}</p>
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
  const visibleAnchors = labelPins ? anchors(model) : [];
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

  return <section className="cold-specimen">
    {!capture && <h2>{name}</h2>}
    <div ref={pane} className="cold-canvas" role="img" aria-label={capture ? strings.scene : `${name} ${strings.scene}`}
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
      {visibleAnchors.length > 0 && <svg className="cold-anchors" aria-hidden="true">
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
  return <button type="button" className="cold-icon" disabled={disabled} aria-label={label} title={label} onClick={onClick}
    onPointerDown={touchFallback ? startTouch : undefined} onPointerUp={touchFallback ? finishTouch : undefined}
    onPointerCancel={touchFallback ? () => { touch.current = null; } : undefined}>{children}</button>;
}

function Range({ label, value, onChange, valueText }: { label: string; value: number; onChange: (next: number) => void; valueText?: string }) {
  return <label className="cold-slider">
    <span>{label}</span>
    <input type="range" min="0" max="1000" step="1" value={Math.round(value * 1000)} aria-valuetext={valueText}
      onChange={event => onChange(Number(event.currentTarget.value) / 1000)} />
  </label>;
}

function requestedView(value: unknown): value is Frame['view'] {
  return value === 'sagittal' || value === 'coronal' || value === 'mucosa';
}

function bounded(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? clamp(value) : fallback;
}

const openingView = params.get('view') ?? params.get('scene');
const viewFromQuery = requestedView(openingView) ? openingView : null;

function Preview() {
  const [language, setLanguage] = useState(openingLanguage);
  const [frame, setFrame] = useState<Frame>({ ...initialFrame, view: viewFromQuery ?? initialFrame.view });
  const [viewOverride, setViewOverride] = useState<Frame['view'] | null>(viewFromQuery);
  const [story, setStory] = useState(!capture);
  const [playing, setPlaying] = useState(inline && !capture && !motionPreference.matches);
  const [breathing, setBreathing] = useState(false);
  const [reduced, setReduced] = useState(motionPreference.matches);
  const [pose, setPose] = useState<Pose>(initialPose);
  const [labels, setLabels] = useState(!capture && params.get('labels') !== '0');
  const [selected, setSelected] = useState<string | null>(null);
  const clock = useRef(0);
  const strings = copy[language];
  const legend = labels ? anchors({ ...frame, diseased: true }) : [];
  const target = selected ? legend.find(anchor => anchor.id === selected)?.point : undefined;
  const shot = cameraShot(frame.view, story ? clock.current : null, target, viewOverride === null);
  const stage = frame.day > peakDay ? 'recovery' : frame.day > 0 ? 'acute' : 'reference';
  const symptoms = stage === 'recovery' ? strings.symptomsRecovery : frame.swelling >= .55 ? strings.symptomsAcute : null;

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = capture ? strings.comparison : strings.title + ' | Vitruvian';
  }, [language, strings]);

  useEffect(() => {
    function preference(event: MediaQueryListEvent) {
      setReduced(event.matches);
      if (event.matches) {
        setPlaying(false);
        setBreathing(false);
      }
    }
    function applyCapture(event: Event) {
      const detail = (event as CustomEvent<CaptureFrame>).detail ?? {};
      const time = typeof detail.timeMs === 'number' && Number.isFinite(detail.timeMs) ? clamp(detail.timeMs, 0, endTime) : null;
      clock.current = time ?? 0;
      setStory(time !== null);
      setViewOverride(requestedView(detail.view) ? detail.view : null);
      setFrame(current => {
        const baseline = time === null ? current : { ...current, ...storyFrame(time) };
        const day = bounded(detail.day, baseline.day);
        return {
          day, swelling: bounded(detail.swelling, typeof detail.day === 'number' ? swellingAt(day) : baseline.swelling),
          breath: bounded(detail.breath, baseline.breath),
          clearance: bounded(detail.clearance, baseline.clearance),
          opacity: bounded(detail.opacity, baseline.opacity),
          view: requestedView(detail.view) ? detail.view : baseline.view,
          monochrome: typeof detail.monochrome === 'boolean' ? detail.monochrome : baseline.monochrome,
          particles: typeof detail.particles === 'boolean' ? detail.particles : baseline.particles,
        };
      });
    }
    motionPreference.addEventListener('change', preference);
    if (capture) window.addEventListener('cold-frame', applyCapture);
    return () => {
      motionPreference.removeEventListener('change', preference);
      if (capture) window.removeEventListener('cold-frame', applyCapture);
    };
  }, []);

  useEffect(() => {
    if (!playing && !breathing) return;
    let previous: number | undefined;
    let id = 0;
    function advance(now: number) {
      if (previous !== undefined && !document.hidden) {
        const elapsed = now - previous;
        if (playing) {
          const time = Math.min(endTime, clock.current + elapsed);
          clock.current = time;
          const next = storyFrame(time);
          setFrame(current => ({ ...current, ...next, view: viewOverride ?? next.view }));
          if (time === endTime) setPlaying(false);
        } else {
          setFrame(current => ({ ...current, breath: (current.breath + elapsed / 2300) % 1,
            clearance: (current.clearance + elapsed / 6100) % 1 }));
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
  }, [breathing, playing, viewOverride]);

  function setTimedFrame(time: number, preset = viewOverride) {
    clock.current = time;
    setStory(true);
    const next = storyFrame(time);
    setFrame(current => ({ ...current, ...next, view: preset ?? next.view }));
  }

  function chooseStage(time: number) {
    setPlaying(false);
    setBreathing(false);
    setSelected(null);
    setTimedFrame(time);
  }

  function seekDay(day: number) {
    setPlaying(false);
    setStory(false);
    setFrame(current => ({ ...current, day, swelling: swellingAt(day) }));
  }

  function seekBreath(breath: number) {
    setPlaying(false);
    setBreathing(false);
    setStory(false);
    setFrame(current => ({ ...current, breath, clearance: initialClearance + breath * .34 }));
  }

  function toggleBreath() {
    if (reduced) {
      seekBreath(frame.breath < .5 ? .6 : initialBreath);
      return;
    }
    setPlaying(false);
    setStory(false);
    setBreathing(value => !value);
  }

  function resetCamera() {
    setPose(initialPose);
    setSelected(null);
  }

  function selectView(view: Frame['view']) {
    resetCamera();
    setViewOverride(view);
    setFrame(current => ({ ...current, view }));
  }

  function restart() {
    setPlaying(false);
    setBreathing(false);
    resetCamera();
    setViewOverride(null);
    setTimedFrame(0, null);
  }

  function togglePlayback() {
    if (playing) {
      setPlaying(false);
      return;
    }
    setBreathing(false);
    setSelected(null);
    if (reduced) {
      setTimedFrame(story ? manualStops.find(stop => stop > clock.current) ?? 0 : manualStops[0]);
      return;
    }
    if (!story || clock.current === endTime) setTimedFrame(0);
    setPlaying(true);
  }

  function toggleStructure(id: string) {
    setSelected(value => value === id ? null : id);
    setPose(initialPose);
  }

  function pan(direction: number) {
    setPose(p => ({ ...p, pan: clamp(p.pan + direction * .24 / p.zoom, -2, 2) }));
  }

  const grid = <div className="cold-specimens" data-pair={variants.length === 2} data-view={frame.view}
    data-day={frame.day} data-swelling={frame.swelling} data-breath={frame.breath} data-clearance={frame.clearance}
    data-opacity={frame.opacity} data-monochrome={frame.monochrome} data-particles={frame.particles}
    data-playing={playing} data-breathing={breathing} data-time-ms={story ? clock.current : undefined}
    data-selected={target ? selected : undefined} data-zoom={pose.zoom} data-pan={pose.pan} data-yaw={pose.yaw} data-pitch={pose.pitch}>
    {variants.map(diseased => <Specimen key={String(diseased)} model={{ ...frame, swelling: diseased ? frame.swelling : 0, diseased }}
      {...{ pose, shot, setPose, selected, strings }} labelPins={labels} />)}
  </div>;
  if (capture) return <main className="cold-capture" aria-label={strings.comparison}>{grid}</main>;

  return <main className={inline ? 'cold-workspace cold-inline' : 'cold-workspace'}>
    {!inline && <header className="cold-header">
      <h1>{strings.title}</h1>
      <p>{strings.question}</p>
    </header>}
    <section className="cold-instrument" aria-label={strings.comparison}>
      <div className="cold-toolbar">
        <div className="cold-control-group cold-view-options" role="group" aria-label={strings.view}>
          {views.map(view => <button type="button" key={view} aria-pressed={frame.view === view} onClick={() => selectView(view)}>
            {strings[view]}
          </button>)}
        </div>
        <div className="cold-control-group" role="group" aria-label={strings.layers}>
          <button type="button" aria-pressed={labels} onClick={() => { setLabels(value => !value); setSelected(null); }}>{strings.labels}</button>
          <button type="button" aria-pressed={frame.monochrome} onClick={() => setFrame(current => ({ ...current, monochrome: !current.monochrome }))}>
            {strings.monochrome}
          </button>
          <button type="button" aria-pressed={frame.particles} onClick={() => setFrame(current => ({ ...current, particles: !current.particles }))}>
            {strings.particles}
          </button>
        </div>
        <div className="cold-control-group cold-language" role="group" aria-label={strings.language}>
          <button type="button" lang="tr" aria-pressed={language === 'tr'} onClick={() => setLanguage('tr')}>Türkçe</button>
          <button type="button" lang="en" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>English</button>
        </div>
      </div>
      <div className="cold-transport" role="group" aria-label={strings.transport}>
        <div className="cold-control-group">
          <button type="button" className="cold-play" onClick={togglePlayback} title={reduced ? strings.step : undefined}>
            {playing ? <Pause size={16} /> : <Play size={16} />}{playing ? strings.pause : strings.playing}
          </button>
          <Control label={strings.restart} onClick={restart}><RotateCcw size={16} /></Control>
        </div>
        <div className="cold-control-group cold-phases" role="group" aria-label={strings.stages}>
          {stages.map(item => <button type="button" key={item.label} aria-pressed={stage === item.label}
            onClick={() => chooseStage(item.time)}>{strings[item.label]}</button>)}
        </div>
      </div>
      {grid}
      <div className="cold-camera">
        <div className="cold-control-group" role="group" aria-label={strings.camera}>
          <Control label={strings.left} onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw - .16, -.85, .85) }))}><RotateCcw size={16} /></Control>
          <Control label={strings.right} onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw + .16, -.85, .85) }))}><RotateCw size={16} /></Control>
          <Control label={strings.farther} disabled={pose.zoom <= .6} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom / 1.18, .6, 2.8) }))}><Minus size={16} /></Control>
          <Control label={strings.closer} disabled={pose.zoom >= 2.8} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom * 1.18, .6, 2.8) }))}><Plus size={16} /></Control>
          <Control label={strings.up} onClick={() => pan(1)}><ArrowUp size={16} /></Control>
          <Control label={strings.down} onClick={() => pan(-1)}><ArrowDown size={16} /></Control>
          <Control label={strings.reset} onClick={resetCamera} touchFallback><Focus size={16} /></Control>
        </div>
        <span className="cold-gesture">{strings.gesture}</span>
      </div>
      {labels && <ol className="cold-legend" aria-label={strings.anatomy}>
        {legend.map((anchor, index) => <li key={anchor.id}>
          <button type="button" data-structure={anchor.id} aria-pressed={selected === anchor.id} onClick={() => toggleStructure(anchor.id)}>
            <span aria-hidden="true">{index + 1}</span>{language === 'en' ? anchor.labelEn : anchor.label}
          </button>
        </li>)}
      </ol>}
    </section>
    <section className="cold-playback" aria-label={strings.tracks}>
      <div className="cold-timeline">
        <div className="cold-day">
          <Range label={strings.day} value={frame.day} onChange={seekDay} valueText={strings[stage]} />
          {symptoms && <p className="cold-symptoms">{symptoms}</p>}
        </div>
        <div className="cold-breath">
          <Range label={strings.breath} value={frame.breath} onChange={seekBreath} valueText={frame.breath < .5 ? strings.inhale : strings.exhale} />
          <Control label={breathing ? strings.breathPause : strings.breathPlay} onClick={toggleBreath}>
            {breathing ? <Pause size={16} /> : <Play size={16} />}
          </Control>
        </div>
        <Range label={strings.opacity} value={1 - frame.opacity} onChange={value => setFrame(current => ({ ...current, opacity: 1 - value }))} />
      </div>
    </section>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Preview />);
