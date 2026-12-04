import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Box, ChevronDown, Expand, Hand, Layers3, Minimize, Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { generalLessons, systems, type GeneralSystemId, type SystemId } from '../lessons/systems';

const AnatomyViewport = lazy(() => import('../anatomy/AnatomyViewport'));
type View = 'body' | 'heart';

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

export function AnatomyStage({ bpm, educational = false, initialSystem = 'all', onOpenSystem }: {
  bpm: number | null; educational?: boolean; initialSystem?: SystemId | 'all';
  onOpenSystem?: (id: GeneralSystemId) => void;
}) {
  const [view, setView] = useState<View>('body');
  const [system, setSystem] = useState<SystemId | 'all'>(initialSystem);
  const [angle, setAngle] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [resetKey, setResetKey] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [moving, setMoving] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const expandButton = useRef<HTMLButtonElement>(null);
  const shell = useRef<HTMLElement>(null);
  const heartVisible = view === 'heart' || system === 'all' || system === 'circulatory';
  const modelBpm = heartVisible ? bpm : null;

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onPreference = () => setMoving(!query.matches);
    query.addEventListener('change', onPreference);
    return () => query.removeEventListener('change', onPreference);
  }, []);

  function openSystemLesson(selected: GeneralSystemId) {
    if (onOpenSystem) {
      setExpanded(false);
      onOpenSystem(selected);
      return;
    }
    const lesson = generalLessons.find((entry) => entry.system === selected);
    if (lesson) {
      setExpanded(false);
      window.location.hash = 'atlas/' + lesson.id;
    }
  }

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
    setZoom((current) => Math.max(0.7, Math.min(1.8, Math.round((current + step) * 10) / 10)));
  }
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
        <div className="stage-title"><Box size={21} strokeWidth={1.6} /><h2>Anatomi modeli</h2></div>
        <label className="model-select">
          <Layers3 size={15} aria-hidden="true" />
          <select aria-label="Anatomi katmanı" value={view === 'heart' ? 'heart' : system}
            onChange={(event) => {
              const selected = event.target.value;
              if (selected === 'heart') changeView('heart');
              else { setSystem(selected as SystemId | 'all'); changeView('body'); }
            }}>
            <option value="all">Tüm sistemler</option>
            {systems.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            <option value="heart">Kalp ayrıntısı</option>
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </label>
      </div>
      <div className="stage-space" tabIndex={0} onKeyDown={handleCameraKey}
        aria-label="3B model. Yön tuşları ile döndür ve yakınlaştır. Home ile ön görünüme dön."
        data-bpm={modelBpm ?? ''} data-animated={moving && modelBpm !== null} data-view={view}>
        <div className="stage-grid" aria-hidden="true" />
        <div className="stage-reticle" aria-hidden="true" />
        <span className="camera-note"><i aria-hidden="true" />{viewDirection(angle)}</span>
        <div className="model-host">
          <Suspense fallback={<div className="model-loading">Model yükleniyor…</div>}>
            <AnatomyViewport view={view} bpm={modelBpm} animated={moving && modelBpm !== null} azimuth={angle}
              zoom={zoom} resetKey={resetKey} onSelectHeart={() => changeView('heart')} onRotate={setAngle}
              system={system} onSelectOrgan={openSystemLesson} />
          </Suspense>
        </div>
        {view === 'heart' && <a className="heart-lessons" href="#atlas/sistem/circulatory"
          onClick={() => setExpanded(false)}>Dolaşım dersleri</a>}
        <Orientation angle={angle} />
        <div className="camera-tools" role="group" aria-label="Kamera araçları">
          <button title="Yakınlaştır" aria-label="Yakınlaştır" disabled={zoom >= 1.8} onClick={() => magnify(0.2)}><Plus /></button>
          <button title="Uzaklaştır" aria-label="Uzaklaştır" disabled={zoom <= 0.7} onClick={() => magnify(-0.2)}><Minus /></button>
          <button title="Ön görünüme dön" aria-label="Ön görünüme dön" onClick={resetCamera}><RotateCcw /></button>
        </div>
      </div>
      <div className="stage-foot">
        <span className="drag-hint"><Hand size={16} />Sürükleyerek döndür</span>
        <div className="stage-actions">
          {!educational && heartVisible && <button title={moving ? 'Kalp atımını duraklat' : 'Kalp atımını başlat'}
            aria-label={moving ? 'Kalp atımını duraklat' : 'Kalp atımını başlat'}
            disabled={bpm === null} onClick={() => setMoving(!moving)}>
            {moving ? <Pause size={16} /> : <Play size={16} />}<span>Atım</span>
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
