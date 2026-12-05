import { formatFixed } from '../../v2/locale';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, BookOpen, ChevronRight, Focus, Layers2, Maximize2, Minus, Pause, Play, Plus, RotateCcw, ScanLine, Tags } from 'lucide-react';
import '@fontsource-variable/space-grotesk/wght.css';
import { padLabels } from './PadModel';
import { Specimen, type View } from './Specimen';
import './preview.css';

const duration = 1.2;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const inline = new URLSearchParams(location.search).get('inline') === '1';
const frontal: View = { detail: 0, yaw: 0, pitch: 0, zoom: 1 };
type Effort = 'rest' | 'walk';
interface PreviewPosition {
  time: number; detail: number; effort: Effort; clean: boolean; playing: boolean; labels: boolean;
}
declare global {
  interface Window { padPreview?: { seek: (p: Partial<PreviewPosition>) => void } }
}

function Preview() {
  const [playing, play] = useState(!reduced.matches);
  const [time, setTime] = useState(duration * .7);
  const initialShot = inline ? 1 : reduced.matches ? 3 : 0;
  const [effort, setEffort] = useState<Effort>(inline || reduced.matches ? 'walk' : 'rest');
  const [view, setView] = useState<View>({ ...frontal, detail: initialShot });
  const [shot, setShot] = useState(initialShot);
  const [labels, setLabels] = useState(false);
  const [particles, setParticles] = useState(true);
  const [clean, setClean] = useState(false);
  const [notes, setNotes] = useState(false);
  const travel = useRef(0);
  const cleanButton = useRef<HTMLButtonElement>(null);
  const easeTo = (detail: number) => {
    cancelAnimationFrame(travel.current);
    const start = { ...view };
    const began = performance.now();
    setShot(detail);
    const move = (now: number) => {
      const progress = reduced.matches ? 1 : Math.min(1, (now - began) / (650 + Math.abs(start.detail - detail) * 450));
      const amount = progress * progress * (3 - 2 * progress);
      setView({ detail: start.detail + (detail - start.detail) * amount,
        yaw: start.yaw * (1 - amount), pitch: start.pitch * (1 - amount), zoom: start.zoom + (1 - start.zoom) * amount });
      if (progress < 1) travel.current = requestAnimationFrame(move);
    };
    travel.current = requestAnimationFrame(move);
  };
  const orbit = useCallback((dx: number, dy: number) => {
    cancelAnimationFrame(travel.current);
    setView(v => ({ ...v, yaw: v.yaw + dx, pitch: Math.max(-1.25, Math.min(1.25, v.pitch + dy)) }));
  }, []);
  const zoom = useCallback((factor: number) => {
    cancelAnimationFrame(travel.current);
    setView(v => ({ ...v, zoom: Math.min(3.4, Math.max(.55, v.zoom * factor)) }));
  }, []);
  useEffect(() => {
    window.padPreview = { seek(p) {
      cancelAnimationFrame(travel.current);
      if (p.time !== undefined) setTime(p.time);
      if (p.detail !== undefined) { setView({ ...frontal, detail: p.detail }); setShot(p.detail); }
      if (p.effort !== undefined) setEffort(p.effort);
      if (p.clean !== undefined) setClean(p.clean);
      if (p.playing !== undefined) play(p.playing);
      if (p.labels !== undefined) setLabels(p.labels);
    } };
    const preference = () => {
      if (reduced.matches) {
        cancelAnimationFrame(travel.current);
        play(false); setView({ ...frontal, detail: 3 }); setShot(3); setEffort('walk');
      }
    };
    reduced.addEventListener('change', preference);
    return () => { delete window.padPreview; reduced.removeEventListener('change', preference); cancelAnimationFrame(travel.current); };
  }, []);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const resetClock = () => { last = performance.now(); };
    document.addEventListener('visibilitychange', resetClock);
    let frame: number;
    const tick = (now: number) => {
      const delta = (now - last) / 1000;
      if (delta >= 1 / 32) {
        if (!document.hidden) setTime(t => t + delta);
        last = now;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', resetClock);
    };
  }, [playing]);
  const leaveClean = useCallback(() => {
    setClean(false);
    requestAnimationFrame(() => cleanButton.current?.focus());
  }, []);
  useEffect(() => {
    if (!clean) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') leaveClean(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [clean, leaveClean]);
  const phase = (time % duration) / duration;
  const phaseText = (effort === 'walk' ? 'Adım' : 'Dinlenme') + ' ' + formatFixed(phase * duration, 1) + ' sn';
  return <main className={'workbench' + (clean ? ' clean' : '')}>
    <header className="mast">
      <div className="wordmark"><Activity aria-hidden="true" size={24} />Vitruvian</div>
      <span className="breadcrumb"><ChevronRight size={15} /> Dolaşım atlası</span>
      <button className="note-toggle" aria-expanded={notes} aria-controls="model-notes" onClick={() => setNotes(!notes)}><BookOpen size={17} /> Model notu</button>
    </header>
    <div className="heading">
      <div><h1>Periferik arter hastalığı</h1>
        <p>Uyluktan baldıra inen kanı dinlenmede ve yürüyüşte izleyin.</p></div>
      <div className="seg effort" role="group" aria-label="Aktivite">
        <button aria-pressed={effort === 'rest'} onClick={() => setEffort('rest')}>Dinlenme</button>
        <button aria-pressed={effort === 'walk'} onClick={() => setEffort('walk')}>Yürüyüş</button>
      </div>
    </div>
    {notes && <aside className="note" id="model-notes">
      <strong>Model varsayımı</strong>
      <p>Uylukta tek bir sabit darlık ve sınırlı kollateral katkı varsayılmıştır. Her iki baldır aynı adımda çalışır. Yeşil izler kasa ulaşan kanın yönünü ve göreli akım artışını gösterir.</p>
      <p><a href="https://medicine.uams.edu/neuroscience/education/medical-school-courses/human-structure-module/anatomy-tables/artery-tables/arteries-of-the-lower-limb/">Anatomi atlası</a> <a href="https://www.nhlbi.nih.gov/health/peripheral-artery-disease">Hastalık hakkında</a></p>
    </aside>}
    <div className="instrument">
      <div className="topbar">
        <div className="seg shot" role="group" aria-label="Kamera görünümü">
          <button aria-pressed={shot < .5} onClick={() => easeTo(0)}><Focus size={16} /> Bacak</button>
          <button aria-pressed={Math.round(shot) === 1} onClick={() => easeTo(1)}><ScanLine size={16} /> Uyluk kesiti</button>
          <button aria-pressed={Math.round(shot) === 2} onClick={() => easeTo(2)}>Diz arkası</button>
          <button aria-pressed={Math.round(shot) === 3} onClick={() => easeTo(3)}>Baldır</button>
        </div>
        <div className="layer-buttons">
          <button aria-pressed={labels} onClick={() => setLabels(!labels)}><Tags size={16} /> Etiketler</button>
          <button aria-pressed={particles} onClick={() => setParticles(!particles)}><Layers2 size={16} /> Akış izleri</button>
        </div>
      </div>
      <div className="pair" data-pair onDoubleClick={() => { if (clean) leaveClean(); }}>
        {(['healthy', 'stenosed'] as const).map(variant => <Specimen key={variant} variant={variant}
          effort={effort} time={time} view={view} labels={labels && !clean} particles={particles} onOrbit={orbit} onZoom={zoom} />)}
      </div>
      {labels && <ol className="key">{padLabels.map(l => <li key={l.id}>{l.label}</li>)}</ol>}
      <div className="transport">
        <button className="play" aria-label={playing ? 'Duraklat' : 'Oynat'} onClick={() => play(!playing)}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
        <button className="play" aria-label="Hareketi baştan oynat" title="Hareketi baştan oynat" onClick={() => { setTime(0); play(true); }}><RotateCcw size={16} /></button>
        <label className="scrub"><span>Model zamanı <b>{phaseText}</b></span>
          <input type="range" aria-label="Model zamanı" aria-valuetext={phaseText} min="0" max="1" step=".001" value={phase}
            onChange={e => { play(false); setTime(Math.floor(time / duration) * duration + Number(e.target.value) * (duration - .0001)); }} />
        </label>
        <div className="lens-tools">
          <button aria-label="Uzaklaştır" title="Uzaklaştır" onClick={() => zoom(1 / 1.18)}><Minus size={17} /></button>
          <button aria-label="Yakınlaştır" title="Yakınlaştır" onClick={() => zoom(1.18)}><Plus size={17} /></button>
          <button aria-label="Kamerayı sıfırla" title="Kamerayı sıfırla" onClick={() => easeTo(Math.round(shot))}><RotateCcw size={16} /></button>
          <button ref={cleanButton} aria-label="Yalın görünüm" title="Yalın görünüm. Çıkmak için Esc veya çift dokunma." onClick={() => setClean(true)}><Maximize2 size={16} /></button>
        </div>
      </div>
    </div>
    <footer>İki görünümü birlikte döndürmek için sürükleyin. Yakınlaştırmak için + düğmesini veya tekerleği kullanın.</footer>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Preview />);
