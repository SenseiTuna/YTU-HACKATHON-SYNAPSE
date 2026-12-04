import { lazy, Suspense, useEffect, useEffectEvent, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Box, ChevronDown, Expand, Hand, Layers3, Minimize, Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import type { HeartLessonFlow } from '../anatomy/HeartInterior';
import type { CardiacCycleClock } from '../atlas/cardiacCycle';
import type { SubscribeCardiacCycle } from '../atlas/useCardiacCycle';

const AnatomyViewport = lazy(() => import('../anatomy/AnatomyViewport'));
type View = 'body' | 'heart';

const minZoom = 0.7;
const maxZoom = 1.8;

function clampZoom(value: number) {
  return Math.max(minZoom, Math.min(maxZoom, value));
}

function Orientation({ angle }: { angle: number }) {
  const radians = angle * Math.PI / 180;
  const x = Math.cos(radians) * 17;
  const z = Math.sin(radians) * 17;
  return (
    <svg className="orientation" width="58" height="56" viewBox="0 0 58 56" aria-hidden="true">
      <g fill="none" strokeWidth="1.6" strokeLinecap="round">
        <path d="M26 33V10" stroke="var(--axis-y)" />
        <path d={`M26 33l${x} ${6 + z * 0.28}`} stroke="var(--axis-x)" />
        <path d={`M26 33l${-x * 0.75 + z * 0.35} ${8 - z * 0.2}`} stroke="var(--axis-z)" />
      </g>
      <circle cx="26" cy="33" r="2" fill="var(--axis-y)" />
      <g fontSize="9" fontWeight="600">
        <text x="23" y="8" fill="var(--axis-y)">Y</text>
        <text x={24 + x} y={46 + z * 0.28} fill="var(--axis-x)">X</text>
        <text x={18 - x * 0.75 + z * 0.35} y={49 - z * 0.2} fill="var(--axis-z)">Z</text>
      </g>
    </svg>
  );
}

function viewDirection(degrees: number) {
  const angle = ((degrees % 360) + 360) % 360;
  if (angle < 12 || angle > 348) return 'Ön görünüm';
  if (angle > 160 && angle < 200) return 'Arka görünüm';
  return 'Serbest görünüm';
}

type StageProps =
  | { bpm: number | null; lessonFlow?: undefined; cycleClock?: never; subscribeCycle?: never; casePlaying?: never; onToggleCase?: never }
  | { bpm: null; lessonFlow: HeartLessonFlow; cycleClock: CardiacCycleClock; subscribeCycle: SubscribeCardiacCycle; casePlaying: boolean; onToggleCase?: () => void };

export function AnatomyStage({ bpm, lessonFlow, cycleClock, subscribeCycle, casePlaying, onToggleCase }: StageProps) {
  const [view, setView] = useState<View>(lessonFlow ? 'heart' : 'body');
  const [angle, setAngle] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [resetKey, setResetKey] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [moving, setMoving] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const expandButton = useRef<HTMLButtonElement>(null);
  const shell = useRef<HTMLElement>(null);
  const modelHost = useRef<HTMLDivElement>(null);
  const inAtlas = Boolean(lessonFlow);
  const animated = lessonFlow ? casePlaying && lessonFlow.revealed : moving && bpm !== null;
  const motionLabel = lessonFlow
    ? (casePlaying ? 'Animasyonu duraklat' : 'Animasyonu oynat')
    : (moving ? 'Kalp atımını duraklat' : 'Kalp atımını başlat');

  useEffect(() => {
    if (inAtlas) return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onPreference = () => setMoving(!query.matches);
    query.addEventListener('change', onPreference);
    return () => query.removeEventListener('change', onPreference);
  }, [inAtlas]);

  function resetCamera() {
    setAngle(0);
    setZoom(1);
    setResetKey((previous) => previous + 1);
  }
  function changeView(next: View) {
    setView(next);
    resetCamera();
  }
  function magnify(step: number) {
    setZoom((current) => clampZoom(Math.round((current + step) * 100) / 100));
  }

  const zoomWithWheel = useEffectEvent((event: WheelEvent) => {
    if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const { deltaMode, deltaX, deltaY } = event;
    if (Math.abs(deltaY) <= Math.abs(deltaX)) return;
    if ((zoom >= maxZoom && deltaY < 0) || (zoom <= minZoom && deltaY > 0)) return;

    let pixels = deltaY;
    if (deltaMode === WheelEvent.DOM_DELTA_LINE) pixels *= 16;
    if (deltaMode === WheelEvent.DOM_DELTA_PAGE) pixels *= modelHost.current?.clientHeight ?? window.innerHeight;
    const factor = Math.exp(-Math.max(-160, Math.min(160, pixels)) * 0.0018);
    event.preventDefault();
    setZoom((current) => clampZoom(current * factor));
  });

  useEffect(() => {
    const host = modelHost.current;
    if (!host) return;
    const onWheel = (event: WheelEvent) => zoomWithWheel(event);
    host.addEventListener('wheel', onWheel, { passive: false });
    return () => host.removeEventListener('wheel', onWheel);
  }, []);

  function handleCameraKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    switch (event.key) {
      case 'ArrowLeft': setAngle((a) => a - 15); break;
      case 'ArrowRight': setAngle((a) => a + 15); break;
      case 'ArrowUp':
      case '+': magnify(0.1); break;
      case 'ArrowDown':
      case '-': magnify(-0.1); break;
      case 'Home': resetCamera(); break;
      default: return;
    }
    event.preventDefault();
  }
  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflowY;
    document.body.style.overflowY = 'hidden';
    expandButton.current?.focus();
    const handleKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false);
      if (event.key !== 'Tab') return;
      const controls = shell.current?.querySelectorAll<HTMLElement>('button:not(:disabled), select, [tabindex="0"]');
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflowY = previousOverflow;
      document.removeEventListener('keydown', handleKey);
      expandButton.current?.focus();
    };
  }, [expanded]);

  return (
    <section ref={shell} className={`anatomy-stage${expanded ? ' is-expanded' : ''}`}
      role={expanded ? 'dialog' : undefined} aria-modal={expanded || undefined} aria-label="Anatomi modeli">
      <div className="stage-head">
        <div className="stage-title"><Box size={21} strokeWidth={1.6} /><h2>{view === 'heart' ? 'Kalp hologramı' : 'Dolaşım hologramı'}</h2></div>
        {lessonFlow ? <span className="stage-type">Şematik 3B model</span> : <label className="model-select">
          <Layers3 size={15} aria-hidden="true" />
          <select aria-label="Anatomi katmanı" value={view}
            onChange={(event) => changeView(event.target.value as View)}>
            <option value="body">Tam vücut</option>
            <option value="heart">Saydam kalp</option>
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </label>}
      </div>
      <div className="stage-space" tabIndex={0} onKeyDown={handleCameraKey}
        aria-label="3B model. Tekerlekle yakınlaştır veya uzaklaştır. Yön tuşları ile döndür ve yakınlaştır. Home ile ön görünüme dön."
        data-bpm={bpm ?? ''} data-animated={animated} data-view={view}>
        <div className="stage-grid" aria-hidden="true" />
        <div className="stage-reticle" aria-hidden="true" />
        <span className="camera-note"><i aria-hidden="true" /><span>{viewDirection(angle)}</span>
          <span className="camera-scale"><span className="sr-only">Model ölçeği </span>%{Math.round(zoom * 100)}</span>
        </span>
        {view === 'body' && <div className="vessel-key"><span>Atardamar</span><span>Toplardamar</span></div>}
        <div ref={modelHost} className="model-host">
          <Suspense fallback={<div className="model-loading">Model yükleniyor…</div>}>
            <AnatomyViewport view={view} bpm={bpm} animated={animated} azimuth={angle}
              zoom={zoom} resetKey={resetKey} onSelectHeart={() => changeView('heart')} onRotate={setAngle}
              lessonFlow={lessonFlow} cycleClock={cycleClock} subscribeCycle={subscribeCycle} />
          </Suspense>
        </div>
        {view === 'heart' && !lessonFlow && <a className="heart-atlas-link" href="#atlas/normal"
          onClick={() => setExpanded(false)}>Kalp döngüsünü incele</a>}
        <Orientation angle={angle} />
        <div className="camera-tools" role="group" aria-label="Kamera araçları">
          <button title="Yakınlaştır" aria-label="Yakınlaştır" disabled={zoom >= maxZoom} onClick={() => magnify(0.2)}><Plus /></button>
          <button title="Uzaklaştır" aria-label="Uzaklaştır" disabled={zoom <= minZoom} onClick={() => magnify(-0.2)}><Minus /></button>
          <button title="Ön görünüme dön" aria-label="Ön görünüme dön" onClick={resetCamera}><RotateCcw /></button>
        </div>
      </div>
      <div className="stage-foot">
        <span className="drag-hint"><Hand size={16} /><span>Sürükleyerek döndür<span className="wheel-hint">, tekerlekle yakınlaştır</span></span></span>
        <div className="stage-actions">
          {(!lessonFlow || (expanded && onToggleCase && lessonFlow.revealed)) && <button title={motionLabel} aria-label={motionLabel}
            disabled={!lessonFlow && bpm === null} onClick={onToggleCase ?? (() => setMoving((previous) => !previous))}>
            {animated ? <Pause size={16} /> : <Play size={16} />}<span>{lessonFlow ? 'Döngü' : 'Atım'}</span>
          </button>}
          <button ref={expandButton} title={expanded ? 'Küçült' : 'Modeli büyüt'}
            aria-label={expanded ? 'Küçült' : 'Modeli büyüt'} onClick={() => setExpanded(!expanded)}>
            {expanded ? <Minimize size={16} /> : <Expand size={16} />}<span>{expanded ? 'Küçült' : 'Büyüt'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
