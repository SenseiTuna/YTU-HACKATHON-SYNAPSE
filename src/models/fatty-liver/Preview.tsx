import { Canvas, useThree } from '@react-three/fiber';
import { Focus, Minus, Pause, Play, Plus, RotateCcw, RotateCw, Tag } from 'lucide-react';
import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type PointerEvent, type ReactNode, type RefObject, type SetStateAction } from 'react';
import { createRoot } from 'react-dom/client';
import { PerspectiveCamera, Vector3 } from 'three';
import '@fontsource-variable/space-grotesk/wght.css';
import Model, { anchors, type Scale } from './Model';
import './preview.css';

type Frame = { scale: Scale; stage: number; marked: boolean };
type SpecimenFrame = Frame & { diseased: boolean };
type Pose = { yaw: number; pitch: number; zoom: number };
type Anchor = { label: string; point: readonly [number, number, number] };
type CameraApproach = { zoom: number; focusX: number; focusY: number };

const scales = [
  { scale: 'organ', label: 'Karaciğer' },
  { scale: 'lobule', label: 'Lobül' },
  { scale: 'cell', label: 'Hepatosit' },
] as const;
const initialPose: Pose = { yaw: 0, pitch: 0, zoom: 1 };
const initialFrame: Frame = { scale: 'organ', stage: 0, marked: false };
const initialApproach: CameraApproach = { zoom: 1, focusX: 0, focusY: 0 };
const lobuleTime = 1600;
const cellTime = 3400;
const freezeTime = 7000;
const returnTime = 8400;
const endTime = 10000;
const manualStops = [lobuleTime, cellTime, 5200, freezeTime, endTime];
const parameters = new URLSearchParams(location.search);
const captureValue = parameters.get('capture');
const capture = captureValue === 'healthy' || captureValue === 'diseased' || captureValue === 'pair';
const inline = parameters.get('inline') === '1';
const variants = capture && captureValue !== 'pair' ? [captureValue === 'diseased'] : [false, true];
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(value, high));

function frameAt(time: number): Frame {
  if (time < lobuleTime) return initialFrame;
  if (time < cellTime) return { scale: 'lobule', stage: 0, marked: true };
  if (time < returnTime) return { scale: 'cell', stage: clamp((time - cellTime) / (freezeTime - cellTime)), marked: true };
  return { scale: 'lobule', stage: 1, marked: true };
}

function cameraApproachAt(time: number): CameraApproach {
  for (const cut of [lobuleTime, cellTime, returnTime]) {
    const offset = time - cut;
    if (Math.abs(offset) > 360) continue;
    const progress = 1 - Math.abs(offset) / 360;
    const easing = progress * progress * (3 - 2 * progress);
    const zoomIn = (cut === returnTime) === (offset >= 0);
    const focusX = cut === lobuleTime && offset < 0 ? -.72 :
      (cut === cellTime && offset < 0) || (cut === returnTime && offset >= 0) ? .94 : 0;
    const focusY = cut === lobuleTime && offset < 0 ? .15 : 0;
    return { zoom: 1 + (zoomIn ? 1 : -1) * .16 * easing, focusX: focusX * easing, focusY: focusY * easing };
  }
  return initialApproach;
}

function readStageColor(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim();
}

function SceneCamera({ pose, scale, approach, visibleAnchors, pins }: {
  pose: Pose; scale: Scale; approach: CameraApproach; visibleAnchors: Anchor[]; pins: RefObject<(SVGGElement | null)[]>;
}) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera) || size.width === 0 || size.height === 0) return;
    const distance = 6.7 / Math.min(size.width / size.height, 1);
    const cosPitch = Math.cos(pose.pitch);
    const focus = new Vector3(approach.focusX, approach.focusY, 0);
    const framing = scale === 'organ' ? 1.22 : 1;
    camera.position.set(Math.sin(pose.yaw) * cosPitch, Math.sin(pose.pitch), Math.cos(pose.yaw) * cosPitch)
      .multiplyScalar(distance).add(focus);
    camera.lookAt(focus);
    camera.zoom = pose.zoom * approach.zoom * framing;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    visibleAnchors.forEach(({ point }, index) => {
      const pin = pins.current[index];
      if (!pin) return;
      const projected = new Vector3(...point).project(camera);
      const x = (projected.x + 1) * size.width / 2;
      const y = (1 - projected.y) * size.height / 2;
      const dx = index % 2 === 0 ? -22 : 22;
      const dy = index % 2 === 0 ? -20 : 20;
      const offsetX = clamp(x + dx, 10, size.width - 10) - x;
      const offsetY = clamp(y + dy, 12, size.height - 12) - y;
      pin.setAttribute('transform', `translate(${x} ${y})`);
      pin.setAttribute('visibility', Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1 ? 'hidden' : 'visible');
      pin.querySelector('line')?.setAttribute('x2', String(offsetX));
      pin.querySelector('line')?.setAttribute('y2', String(offsetY));
      pin.lastElementChild?.setAttribute('transform', `translate(${offsetX} ${offsetY})`);
    });
    invalidate();
  }, [approach, camera, invalidate, pins, pose, scale, size, visibleAnchors]);
  return null;
}

class RenderGuard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed
      ? <p className="liver-render-message" role="alert">3B görünüm açılamadı. WebGL destekleyen bir tarayıcıyla tekrar deneyin.</p>
      : this.props.children;
  }
}

function Specimen({ model, pose, setPose, approach, labels }: {
  model: SpecimenFrame; pose: Pose; setPose: Dispatch<SetStateAction<Pose>>; approach: CameraApproach; labels: boolean;
}) {
  const pins = useRef<(SVGGElement | null)[]>([]);
  const pane = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const light = useMemo(() => ({
    sky: readStageColor('light-sky'), floor: readStageColor('light-floor'),
    main: readStageColor('light-main'), side: readStageColor('light-side'), field: readStageColor('field'),
  }), []);
  const visibleAnchors = labels ? anchors(model) : [];
  const name = model.diseased ? 'Yağlanmış' : 'Sağlıklı';
  const scaleName = scales.find(({ scale }) => scale === model.scale)?.label;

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
      yaw: clamp(current.yaw - dx * .007, -.9, .9),
      pitch: clamp(current.pitch + dy * .006, -.56, .56),
    }));
  }

  return <section className="liver-specimen">
    {!capture && <h2>{name}</h2>}
    <div className="liver-canvas" ref={pane} role="img" aria-label={capture ? '3B kesit' : `${name} ${scaleName?.toLocaleLowerCase('tr')}`}
      onPointerDown={startDrag} onPointerMove={moveDrag} onLostPointerCapture={() => { drag.current = null; }}>
      <RenderGuard>
        <Canvas frameloop="demand" dpr={[1, 1.6]} camera={{ fov: 42, near: .1, far: 100, position: [0, 0, 6.7] }}
          gl={{ antialias: true, alpha: false, preserveDrawingBuffer: capture }}
          onCreated={({ gl }) => { gl.setClearColor(light.field); }}>
          <hemisphereLight args={[light.sky, light.floor, 1.5]} />
          <directionalLight position={[-3, 5, 9]} color={light.main} intensity={2.05} />
          <directionalLight position={[4, 2, -4]} color={light.side} intensity={1.5} />
          <SceneCamera scale={model.scale} {...{ pose, approach, visibleAnchors, pins }} />
          <Model {...model} />
        </Canvas>
      </RenderGuard>
      {visibleAnchors.length > 0 && <svg className="liver-anchors" aria-hidden="true">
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
  return <button type="button" className="liver-icon" disabled={disabled} aria-label={label} title={label} onClick={onClick}>
    {children}
  </button>;
}

function Preview() {
  const [time, setTime] = useState(0);
  const [selection, setSelection] = useState<Frame | null>(capture ? initialFrame : null);
  const [playing, setPlaying] = useState(() => inline && !capture && !motionPreference.matches);
  const [reduced, setReduced] = useState(motionPreference.matches);
  const [pose, setPose] = useState<Pose>(initialPose);
  const [labels, setLabels] = useState(!capture && parameters.get('labels') !== '0');
  const frame = selection ?? frameAt(time);
  const approach = reduced || selection ? initialApproach : cameraApproachAt(time);

  useEffect(() => {
    function preference(event: MediaQueryListEvent) {
      setReduced(event.matches);
      if (event.matches) setPlaying(false);
    }
    function setCapture(event: Event) {
      const detail = (event as CustomEvent<Partial<Frame>>).detail ?? {};
      setSelection(previous => {
        const old = previous ?? initialFrame;
        const scale = detail.scale === 'organ' || detail.scale === 'lobule' || detail.scale === 'cell' ? detail.scale : old.scale;
        const stage = typeof detail.stage === 'number' && Number.isFinite(detail.stage) ? clamp(detail.stage) : old.stage;
        return { scale, stage, marked: typeof detail.marked === 'boolean' ? detail.marked : old.marked };
      });
    }
    motionPreference.addEventListener('change', preference);
    if (capture) window.addEventListener('liver-frame', setCapture);
    return () => {
      motionPreference.removeEventListener('change', preference);
      if (capture) window.removeEventListener('liver-frame', setCapture);
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let previous: number | undefined;
    let id = 0;
    function advance(now: number) {
      if (previous !== undefined && !document.hidden) {
        const delta = now - previous;
        setTime(current => Math.min(endTime, current + delta));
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
    if (time >= endTime) setPlaying(false);
  }, [time]);

  function goToScale(scale: Scale) {
    setPlaying(false);
    setPose(initialPose);
    if (scale === 'organ') {
      setTime(0);
      setSelection(initialFrame);
      return;
    }
    const next = scale === 'cell' ? cellTime + frame.stage * (freezeTime - cellTime) : frame.stage === 1 ? endTime : lobuleTime;
    setTime(next);
    setSelection({ ...frame, scale, marked: true });
  }

  function seekCell(stage: number) {
    setPlaying(false);
    if (frame.scale !== 'cell') setPose(initialPose);
    setTime(cellTime + stage * (freezeTime - cellTime));
    setSelection({ scale: 'cell', stage, marked: true });
  }

  function togglePlayback() {
    if (playing) {
      setPlaying(false);
      return;
    }
    const resumeTime = selection?.scale === 'lobule' && selection.stage > 0 && selection.stage < 1
      ? cellTime + selection.stage * (freezeTime - cellTime) : time;
    setSelection(null);
    if (reduced) {
      setTime(manualStops.find(stop => stop > resumeTime) ?? 0);
      return;
    }
    setTime(resumeTime >= endTime ? 0 : resumeTime);
    setPlaying(true);
  }

  const stageName = frame.stage === 0 ? 'Başlangıç' : frame.stage === 1 ? 'Son kesit' : 'Damlacık büyüyor';
  const specimenGrid = <div className="liver-specimens" data-pair={variants.length === 2}
    data-scale={frame.scale} data-stage={frame.stage} data-marked={frame.marked} data-playing={playing}>
    {variants.map(diseased => <Specimen key={String(diseased)}
      model={{ ...frame, stage: diseased ? frame.stage : 0, diseased }} {...{ pose, setPose, approach, labels }} />)}
  </div>;
  if (capture) return <main className="liver-capture" aria-label="3B karşılaştırma">{specimenGrid}</main>;

  return <main className={inline ? 'liver-workspace liver-inline' : 'liver-workspace'}>
    {!inline && <header className="liver-header">
      <h1>Karaciğer yağlanması</h1>
      <p>Yağ, karaciğerin hangi bölümünde birikir?</p>
    </header>}
    <section className="liver-instrument" aria-label="Karaciğer karşılaştırması">
      <div className="liver-toolbar">
        <div className="liver-scales" role="group" aria-label="Görünüm ölçeği">
          {scales.map(({ scale, label }) => <button key={scale} type="button" aria-pressed={frame.scale === scale}
            onClick={() => goToScale(scale)}>{label}</button>)}
        </div>
        <button className="liver-label-toggle" type="button" aria-pressed={labels} onClick={() => setLabels(value => !value)}><Tag size={16} />Etiketler</button>
      </div>
      {specimenGrid}
      <div className="liver-camera">
        <div className="liver-view-controls" role="group" aria-label="Eşlenmiş kamera">
          <Control label="Sola döndür" onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw - .18, -.9, .9) }))}><RotateCcw size={16} /></Control>
          <Control label="Sağa döndür" onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw + .18, -.9, .9) }))}><RotateCw size={16} /></Control>
          <Control label="Uzaklaştır" disabled={pose.zoom <= .72} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom / 1.18, .72, 2.15) }))}><Minus size={16} /></Control>
          <Control label="Yakınlaştır" disabled={pose.zoom >= 2.15} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom * 1.18, .72, 2.15) }))}><Plus size={16} /></Control>
          <Control label="Kamerayı sıfırla" onClick={() => setPose(initialPose)}><Focus size={16} /></Control>
        </div>
        <span className="liver-gesture">Sürükleyerek döndürün</span>
      </div>
      {labels && <ol className="liver-legend" aria-label="Anatomik etiketler">
        {anchors({ ...frame, diseased: true }).map(({ label }, index) => <li key={label}>
          <span aria-hidden="true">{index + 1}</span>{label}
        </li>)}
      </ol>}
    </section>
    <section className="liver-timeline" aria-label="Yağ damlası zaman çizelgesi">
      <div className="liver-run">
        <button type="button" className="liver-play" onClick={togglePlayback} title={reduced ? 'Evreleri adım adım oynat' : undefined}>
          {playing ? <Pause size={16} /> : <Play size={16} />}{playing ? 'Duraklat' : 'Oynat'}
        </button>
        <Control label="Yeniden başlat" onClick={() => goToScale('organ')}><RotateCcw size={16} /></Control>
      </div>
      <label className="liver-slider"><span>Yağ damlası</span>
        <input type="range" name="stage" aria-valuetext={stageName} min="0" max="1000" step="1" value={Math.round(frame.stage * 1000)}
          onChange={event => seekCell(Number(event.currentTarget.value) / 1000)} />
      </label>
    </section>
  </main>;
}

if (capture) document.title = 'Karşılaştırma';
createRoot(document.getElementById('root')!).render(<Preview />);
