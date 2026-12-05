import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, Crosshair, Focus, Layers2, Minus, Move, Pause, Play, Plus, RotateCcw, ScanHeart, Video } from 'lucide-react';
import '@fontsource-variable/space-grotesk';
import { cycleDurationMs, phaseAt } from '../../atlas/cardiacCycle';
import { homePose, sectionTransitionMs, structures, Viewport, type Structure, type View } from './Viewport';
import './preview.css';

type Frame = { view: View; phase: number; remodeling: number; sectionProgress?: number };
type Operation = 'beat' | 'years' | 'tour';
type Run = { operation: Operation; elapsed: number };
const params = new URLSearchParams(location.search);
const blind = params.get('blind') === '1';
const sample = params.get('sample');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const guided = params.get('guided') === '1' && !blind && !motion.matches;
const unit = (n: number) => Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;
const views: Record<View, string> = { body: 'Vücutta konum', overview: 'Karıncık ve aort', section: 'Kısa eksen' };
const tourBeatStart = 8000;
const tourYearsStart = tourBeatStart + cycleDurationMs + 900;
const yearsDuration = 3800;
const tourDuration = tourYearsStart + yearsDuration + 800;
function tourFrame(t: number): Frame {
  if (t < 2000) return { view: 'body', phase: 0, remodeling: 0 };
  if (t < tourBeatStart) return { view: 'overview', phase: unit((t - 2700) / cycleDurationMs), remodeling: 0 };
  return { view: 'section', phase: t < tourBeatStart + cycleDurationMs ? unit((t - tourBeatStart) / cycleDurationMs) : 0,
    remodeling: unit((t - tourYearsStart) / yearsDuration), sectionProgress: unit((t - tourBeatStart) / sectionTransitionMs) };
}
function initialFrame(): Frame {
  const query = params.get('view');
  return {
    view: query === 'section' || query === 'overview' || query === 'body' ? query : motion.matches ? 'section' : 'body',
    phase: unit(Number(params.get('phase'))),
    remodeling: params.has('remodeling') ? unit(Number(params.get('remodeling'))) : guided ? 0 : 1,
  };
}
const labelForPhase = (p: number) => p === 0 || p === 1 ? 'Diyastol sonu' : phaseAt(p) === 'pumping' ? 'Sistol' : 'Diyastol';

function Preview() {
  const [frame, setFrame] = useState<Frame>(initialFrame);
  const previousView = useRef(frame.view);
  const [sectionStart, setSectionStart] = useState<number | null>(null);
  const [pose, setPose] = useState(homePose);
  const [reduced, setReduced] = useState(motion.matches);
  const [guides, setGuides] = useState(params.get('guides') !== '0');
  const [labels, setLabels] = useState(false);
  const [structure, setStructure] = useState<Structure>('myocardium');
  const [playing, setPlaying] = useState<Operation | null>(guided ? 'years' : null);
  const [finished, setFinished] = useState<Operation | null>(null);
  const resume = useRef<Run | null>(guided ? { operation: 'years', elapsed: 0 } : null);
  const immediate = useRef(blind);
  useLayoutEffect(() => {
    setSectionStart(previousView.current === 'overview' && frame.view === 'section' ? performance.now() : null);
    previousView.current = frame.view;
  }, [frame.view]);
  const cancel = useCallback(() => { setPlaying(null); setFinished(null); resume.current = null; }, []);
  const navigate = (view: View) => {
    cancel(); setPose(homePose); setFrame(f => ({ ...f, view, sectionProgress: undefined }));
    if (view === 'section' && structure === 'aorta') setStructure('myocardium');
  };
  useEffect(() => {
    const update = () => {
      setReduced(motion.matches);
      if (motion.matches) { cancel(); setGuides(true); setFrame({ view: 'section', phase: 0, remodeling: 1 }); }
    };
    function seek(event: Event) {
      const value = (event as CustomEvent<Frame>).detail;
      if (!value || !(value.view in views)) return;
      immediate.current = true;
      cancel(); setFrame({ view: value.view, phase: unit(value.phase), remodeling: unit(value.remodeling) });
    }
    motion.addEventListener('change', update);
    window.addEventListener('vitruvian-frame', seek);
    return () => { motion.removeEventListener('change', update); window.removeEventListener('vitruvian-frame', seek); };
  }, [cancel]);
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    let previous = performance.now();
    const resetClock = () => { previous = performance.now(); };
    function step(t: number) {
      const run = resume.current;
      if (!run || run.operation !== playing) return;
      id = requestAnimationFrame(step);
      const elapsed = t - previous;
      if (elapsed < 1000 / 30) return;
      previous = t;
      if (document.hidden) return;
      run.elapsed += elapsed;
      const duration = playing === 'tour' ? tourDuration : playing === 'beat' ? cycleDurationMs : yearsDuration;
      const progress = unit(run.elapsed / duration);
      if (playing === 'tour') setFrame(tourFrame(Math.min(run.elapsed, duration)));
      else if (playing === 'beat') setFrame(f => ({ ...f, phase: progress === 1 ? 0 : progress, sectionProgress: undefined }));
      else setFrame(f => ({ ...f, view: 'section', phase: 0, remodeling: progress }));
      if (progress === 1) {
        cancelAnimationFrame(id);
        resume.current = null;
        setFinished(playing);
        setPlaying(null);
      }
    }
    id = requestAnimationFrame(step);
    document.addEventListener('visibilitychange', resetClock);
    return () => { cancelAnimationFrame(id); document.removeEventListener('visibilitychange', resetClock); };
  }, [playing]);

  function play(operation: Operation) {
    if (operation === playing) { setPlaying(null); return; }
    setFinished(null);
    if (resume.current?.operation !== operation) {
      let elapsed = 0;
      if (operation === 'beat') elapsed = frame.phase < 1 ? frame.phase * cycleDurationMs : 0;
      if (operation === 'years') {
        elapsed = frame.remodeling < 1 ? frame.remodeling * yearsDuration : 0;
        setFrame({ view: 'section', phase: 0, remodeling: elapsed / yearsDuration });
      }
      if (operation === 'tour') { setPose(homePose); setFrame(tourFrame(0)); setLabels(false); }
      resume.current = { operation, elapsed };
    }
    setPlaying(operation);
  }
  const { view, phase, remodeling } = frame;
  const selected = !blind && labels ? (view === 'section' && structure === 'aorta' ? 'myocardium' : structure) : null;
  const variants: ('healthy' | 'affected')[] = sample === 'healthy' || sample === 'affected' ? [sample]
    : view === 'section' ? ['healthy', 'affected'] : ['healthy'];
  const plots = <div className={'plots ' + (variants.length === 2 ? 'pair' : 'single')} data-view={view}>
    {variants.map(variant => <Viewport key={variant} view={view} pose={pose} setPose={setPose} phase={phase}
      variant={variant} remodeling={remodeling} guides={guides} flow instant={reduced || immediate.current} sectionStart={sectionStart}
      sectionProgress={frame.sectionProgress} selected={selected}
      caption={!blind && view === 'section' ? variant === 'healthy' ? 'Sağlıklı' : 'Basınç yükü örneği' : undefined} />)}
  </div>;
  if (blind) return <main className="blind">{plots}</main>;
  const control = (op: Operation, label: string, continueLabel: string, replayLabel: string) => <button type="button" className="transport" onClick={() => play(op)}
    aria-label={playing === op ? label + ' — duraklat' : resume.current?.operation === op ? continueLabel : finished === op ? replayLabel : label}>
    {playing === op ? <Pause size={17} /> : <Play size={17} />}</button>;
  return <main className="workbench">
    <header className="mast"><span className="brand"><ScanHeart size={29} strokeWidth={1.5} />Vitruvian</span><span className="area">Dolaşım atlası</span>
      <a className="clip-link" href="./evidence/hypertension/silent.webm"><Video size={17} />Sessiz kayıt</a></header>
    <div className="introduction"><div><h1>Arteriyel hipertansiyon</h1><p lang="la">Hypertensio arterialis</p></div>
      <button type="button" className="primary" onClick={() => play('tour')}>{playing === 'tour' ? <Pause size={16} /> : <Play size={16} />}
        {playing === 'tour' ? 'Turu duraklat' : resume.current?.operation === 'tour' ? 'Tura devam et' : finished === 'tour' ? 'Turu tekrarla' : 'Kesit turunu oynat'}</button></div>
    <div className="layout">
      <section className="exhibit" aria-label="Model görüntüleyici">
        <div className="view-nav" aria-label="Kamera görünümü">{(Object.keys(views) as View[]).map(v =>
          <button type="button" key={v} aria-pressed={view === v} onClick={() => navigate(v)}>{views[v]}</button>)}</div>
        {plots}
        <div className="view-foot"><span><Move size={15} />Sürükleyerek döndür</span><div className="tools">
          <button aria-label="Uzaklaştır" onClick={() => setPose(p => ({ ...p, zoom: Math.max(0.68, p.zoom / 1.16) }))}><Minus size={17} /></button>
          <button aria-label="Kamerayı sıfırla" onClick={() => setPose(homePose)}><Focus size={17} /></button>
          <button aria-label="Yakınlaştır" onClick={() => setPose(p => ({ ...p, zoom: Math.min(2.5, p.zoom * 1.16) }))}><Plus size={17} /></button>
        </div></div>
      </section>
      <aside aria-label="Model denetimleri"><h2>Kesit incelemesi</h2>
        <p className="question">Duvar gerçekten kalın mı, yoksa kalp o anda kasılmış mı?</p>
        <div className="control-set">
          <h3><Activity size={18} />Tek kalp atımı</h3>
          <div className="slider-row">{control('beat', 'Tek atım oynat', 'Atıma devam et', 'Atımı tekrarla')}
            <input aria-label="Kalp atımı evresi" type="range" min="0" max="1" step="0.005" value={phase}
              aria-valuetext={labelForPhase(phase)} onChange={e => { cancel(); setFrame({ ...frame, phase: +e.target.value }); }} /></div>
          <div className="readout"><span>{labelForPhase(phase)}</span><button className="text-button" onClick={() => { cancel(); setFrame({ ...frame, phase: 0 }); }}><RotateCcw size={13} />Diyastol sonuna al</button></div>
        </div>
        <div className="control-set">
          <h3><Layers2 size={18} />Uzun dönem</h3>
          <div className="slider-row">{control('years', 'Yıllar içindeki değişimi oynat', 'Uzun döneme devam et', 'Uzun dönemi tekrarla')}
            <input aria-label="Kronik basınç yükünün seyri" type="range" min="0" max="1" step="0.005" value={remodeling}
              aria-valuetext={remodeling === 0 ? 'Başlangıç' : remodeling === 1 ? 'Kronik örnek' : 'Ara görünüm'}
              onChange={e => { cancel(); setFrame({ view: 'section', phase: 0, remodeling: +e.target.value }); }} /></div>
          <div className="readout"><span>Başlangıç</span><span>Kronik örnek</span></div>
        </div>
        <div className="display-controls"><label><input type="checkbox" checked={guides} onChange={e => setGuides(e.target.checked)} />Kesit kılavuzu</label>
          <label><input type="checkbox" checked={labels} onChange={e => setLabels(e.target.checked)} />Anatomi etiketleri</label>
          {labels && <select aria-label="İşaretlenecek yapı" value={selected ?? 'myocardium'} onChange={e => setStructure(e.target.value as Structure)}>
            {(Object.keys(structures) as Structure[]).filter(k => view !== 'section' || k !== 'aorta').map(k => <option key={k} value={k}>{structures[k]}</option>)}</select>}
        </div>
      </aside>
    </div>
    <footer><div><Crosshair size={18} /><p>Her iki kısa eksen kesiti aynı düzlem, ölçek ve kalp evresini paylaşır.</p></div>
      <details><summary>Model notu ve kaynaklar</summary><p>Uzun süreli sistemik basınç yükü bazı kişilerde sol karıncık kasının çepeçevre kalınlaşmasına yol açabilir. Bu örnekte aort kapağı sistolde serbestçe açılır. Atım yavaşlatılmıştır. Uzun dönem kumandası yıllar içinde gelişebilen bir değişimi diyastol sonunda gösterir. Çizgiler yalnız kas kalınlığını, parçacıklar akım yönünü gösterir. Modelden tansiyon değeri hesaplanamaz.</p>
        <p className="sources"><a href="https://www.mayoclinic.org/diseases-conditions/left-ventricular-hypertrophy/symptoms-causes/syc-20374314">Mayo Clinic</a><a href="https://www.asecho.org/guideline/comprehensive-tte/">ASE kesit rehberi</a><a href="https://www.nhlbi.nih.gov/health/high-blood-pressure">NHLBI</a></p></details></footer>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Preview />);
