import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, BookOpen, ChevronRight, Focus, Layers2, Maximize2, Minus, Pause, Play, Plus, RotateCcw, ScanLine, Tags } from 'lucide-react';
import '@fontsource-variable/space-grotesk/wght.css';
import { cycleDurationMs, phaseAt } from '../../atlas/cardiacCycle';
import { coronaryLabels } from './CoronaryModel';
import { Specimen, type View } from './Specimen';
import './preview.css';

const duration = cycleDurationMs / 1000;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const frontal: View = { detail: 0, yaw: 0, pitch: 0, zoom: 1 };
type Effort = 'rest' | 'exercise';
interface PreviewPosition {
  time: number; detail: number; effort: Effort; clean: boolean; playing: boolean; labels: boolean;
}
declare global {
  interface Window { coronaryPreview?: { seek: (p: Partial<PreviewPosition>) => void } }
}

function Preview() {
  const startInSection = reduced.matches || new URLSearchParams(location.search).has('inline');
  const [playing, play] = useState(!reduced.matches);
  const [time, setTime] = useState(duration * .7);
  const [effort, setEffort] = useState<Effort>(reduced.matches ? 'exercise' : 'rest');
  const [view, setView] = useState<View>({ ...frontal, detail: startInSection ? 1 : 0 });
  const [shot, setShot] = useState(startInSection ? 1 : 0);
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
      const progress = reduced.matches ? 1 : Math.min(1, (now - began) / 950);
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
    window.coronaryPreview = { seek(p) {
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
        play(false); setView({ ...frontal, detail: 1 }); setShot(1); setEffort('exercise');
      }
    };
    reduced.addEventListener('change', preference);
    return () => { delete window.coronaryPreview; reduced.removeEventListener('change', preference); cancelAnimationFrame(travel.current); };
  }, []);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame: number;
    const resetClock = () => { last = performance.now(); };
    const tick = (now: number) => {
      const delta = (now - last) / 1000;
      if (delta >= 1 / 32) {
        if (!document.hidden) setTime(t => t + delta);
        last = now;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', resetClock);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', resetClock); };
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
  const phaseText = phaseAt(phase) === 'pumping' ? 'Sistol' : 'Diyastol';
  return <main className={'workbench' + (clean ? ' clean' : '')}>
    <header className="mast">
      <div className="wordmark"><Activity aria-hidden="true" size={24} />Vitruvian</div>
      <span className="breadcrumb"><ChevronRight size={15} /> Dolaşım atlası</span>
      <button className="note-toggle" aria-expanded={notes} aria-controls="model-notes" onClick={() => setNotes(!notes)}><BookOpen size={17} /> Model notu</button>
    </header>
    <div className="heading">
      <div><h1>Koroner arter hastalığı</h1>
        <p>Dinlenmeden efora geçerken ön duvara ulaşan akışı karşılaştırın.</p></div>
      <div className="seg effort" role="group" aria-label="Aktivite">
        <button aria-pressed={effort === 'rest'} onClick={() => setEffort('rest')}>Dinlenme</button>
        <button aria-pressed={effort === 'exercise'} onClick={() => setEffort('exercise')}>Efor</button>
      </div>
    </div>
    {notes && <aside className="note" id="model-notes">
      <strong>Model varsayımı</strong>
      <p>Tek LAD plağı ve sınırlı kollateral katkı varsayılmıştır. Dinlenmede iki örneğin akımı benzerdir. Eforda darlığın ötesindeki küçük dala ulaşan parçacıkları izleyin. Parçacıklar akış yönünü ve göreli artışı gösterir. Kalp döngüsü öğretim için yavaşlatılmıştır.</p>
      <p><a href="https://www.vhlab.umn.edu/atlas/coronary-arteries/lad-left-anterior-descending-artery/index.shtml">Anatomi atlası</a> <a href="https://pubmed.ncbi.nlm.nih.gov/30139442/">Efor çalışması</a></p>
    </aside>}
    <div className="instrument">
      <div className="topbar">
        <div className="seg shot" role="group" aria-label="Kamera görünümü">
          <button aria-pressed={shot < .5} onClick={() => easeTo(0)}><Focus size={16} /> Ön yüz</button>
          <button aria-pressed={shot >= .5} onClick={() => easeTo(1)}><ScanLine size={16} /> Boyuna kesit</button>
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
      {labels && <ol className="key">{coronaryLabels.map(l => <li key={l.id}>{l.label}</li>)}</ol>}
      <div className="transport">
        <button className="play" aria-label={playing ? 'Duraklat' : 'Oynat'} onClick={() => play(!playing)}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
        <label className="scrub"><span>Kalp döngüsü <b>{phaseText}</b></span>
          <input type="range" aria-label="Model zamanı" aria-valuetext={phaseText} min="0" max="1" step=".001" value={phase}
            onChange={e => { play(false); setTime(Math.floor(time / duration) * duration + Number(e.target.value) * (duration - .0001)); }} />
        </label>
        <div className="lens-tools">
          <button aria-label="Uzaklaştır" title="Uzaklaştır" onClick={() => zoom(1 / 1.18)}><Minus size={17} /></button>
          <button aria-label="Yakınlaştır" title="Yakınlaştır" onClick={() => zoom(1.18)}><Plus size={17} /></button>
          <button aria-label="Kamerayı sıfırla" title="Kamerayı sıfırla" onClick={() => easeTo(shot >= .5 ? 1 : 0)}><RotateCcw size={16} /></button>
          <button ref={cleanButton} aria-label="Yalın görünüm" title="Yalın görünüm. Çıkmak için Esc veya çift dokunma." onClick={() => setClean(true)}><Maximize2 size={16} /></button>
        </div>
      </div>
    </div>
    <footer>İki görünümü birlikte döndürmek için sürükleyin. Yakınlaştırmak için + düğmesini veya tekerleği kullanın.</footer>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Preview />);
