import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownToLine, ArrowUpFromLine, Box, Focus, Layers2, LocateFixed, Minus, MousePointer2, RotateCcw, RotateCw, Pause, Play, Plus, Scan, Tags, Waves } from 'lucide-react';
import '@fontsource-variable/space-grotesk/wght.css';
import { cycleDurationMs, phaseAt, phaseMidpoint } from '../../atlas/cardiacCycle';
import { mitralAnchors } from './MitralModel';
import Viewport, { clamp, initialPose, type Variant } from './Viewport';
import './preview.css';

const query = new URLSearchParams(location.search);
const captureValue = query.get('capture');
const capture = captureValue === 'healthy' || captureValue === 'diseased' || captureValue === 'pair';
const variants: Variant[] = ['healthy', 'diseased'];
const variantNames = { healthy: 'Sağlıklı', diseased: 'Hastalıklı', pair: 'Yan yana' };
const startFilling = 0.72;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const numericPosition = query.has('position') ? Number(query.get('position')) : NaN;
const initialPosition = Number.isFinite(numericPosition) ? clamp(numericPosition, 0, 1) : reduced.matches ? phaseMidpoint('pumping') : startFilling;
if (capture) document.title = 'Kesit';

function Preview() {
  const [view, setView] = useState<Variant | 'pair'>(capture ? captureValue! as Variant | 'pair' : 'pair');
  const [position, setPosition] = useState(initialPosition);
  const [playing, setPlaying] = useState(capture ? query.get('play') === '1' && !reduced.matches : !reduced.matches);
  const [intro, setIntro] = useState(!capture && !reduced.matches && !query.has('inline'));
  const [approach, setApproach] = useState(capture ? (query.get('context') === '1' ? 0 : 1) : Number(reduced.matches || query.has('inline')));
  const [pose, setPose] = useState(initialPose);
  const [particles, setParticles] = useState(query.get('particles') !== '0');
  const [labels, setLabels] = useState(false);
  const phase = phaseAt(position);
  const atSection = approach === 1;
  const displayed = view === 'pair' ? variants : [view];

  function seek(n: number) {
    setIntro(false);
    setApproach(1);
    setPlaying(false);
    setPosition(n);
  }

  useEffect(() => {
    function custom(event: Event) {
      const value: unknown = (event as CustomEvent).detail;
      if (typeof value !== 'number' || !Number.isFinite(value)) return;
      setIntro(false);
      setPlaying(false);
      if (event.type === 'vitruvian:focus') setApproach(clamp(value, 0, 1));
      else setPosition(clamp(value, 0, 1));
    }
    function preference(event: MediaQueryListEvent) {
      if (event.matches) seek(phaseMidpoint('pumping'));
    }
    if (capture) {
      window.addEventListener('vitruvian:seek', custom);
      window.addEventListener('vitruvian:focus', custom);
    }
    reduced.addEventListener('change', preference);
    return () => {
      window.removeEventListener('vitruvian:seek', custom);
      window.removeEventListener('vitruvian:focus', custom);
      reduced.removeEventListener('change', preference);
    };
  }, []);

  useEffect(() => {
    if (!intro) return;
    // Hold the chest view, then move down the same optical axis towards the free margins.
    const start = performance.now();
    let id = 0;
    function frame(now: number) {
      const t = clamp((now - start - 1500) / 1700, 0, 1);
      setApproach(t * t * (3 - 2 * t));
      if (t === 1) setIntro(false);
      else id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [intro]);

  useEffect(() => {
    if (!playing || !atSection || intro) return;
    let id = 0;
    let previous: number | undefined;
    function frame(now: number) {
      if (!document.hidden && previous !== undefined) {
        const step = (now - previous) / cycleDurationMs;
        setPosition(value => (value + step) % 1);
      }
      previous = now;
      id = requestAnimationFrame(frame);
    }
    const resetClock = () => { previous = undefined; };
    document.addEventListener('visibilitychange', resetClock);
    id = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener('visibilitychange', resetClock);
    };
  }, [playing, atSection, intro]);

  function context() {
    if (!atSection) {
      setIntro(false);
      setApproach(1);
    } else {
      setPose(initialPose);
      setApproach(0);
      setPosition(startFilling);
      setIntro(!reduced.matches);
    }
  }

  function panes() {
    return <div className={'panes' + (view === 'pair' ? ' pair' : '')}>
      {displayed.map(variant => <section className="pane" key={variant}>
        {!capture && <h2 className="specimen">{variantNames[variant]}</h2>}
        <Viewport {...{ variant, position, particles, labels: !capture && labels && atSection, approach, pose, onPose: setPose, capture }} />
      </section>)}
    </div>;
  }

  if (capture) return <main className="capture" aria-label="Kesit">{panes()}</main>;

  return <div className="workbench">
    <header className="brandbar"><div className="brand-inner">
      <span className="brand"><img src="./favicon.svg" width="29" height="29" alt="" />Vitruvian</span>
      <span className="brand-context">Anatomi atölyesi</span>
    </div></header>
    <main className="workspace">
      <div className="title-row"><div>
        <h1>Mitral kapak yetersizliği</h1>
        <p className="latin" lang="la">Insufficientia valvae mitralis</p>
      </div>
        <div className="switch" role="group" aria-label="Karşılaştırma görünümü">
          {(['healthy', 'diseased', 'pair'] as const).map(option => <button key={option} type="button"
            aria-pressed={option === view} onClick={() => setView(option)}>{option === 'pair' && <Layers2 size={15} />}{variantNames[option]}</button>)}
        </div>
      </div>
      <section className="viewer" aria-label="Sol kalp modeli">
        <div className="viewer-head">
          <span className="plane-name"><Box size={17} />{atSection ? 'Eğik uzun eksen' : 'Göğüste konum'}</span>
          <div className="layers">
            <button type="button" aria-pressed={labels} onClick={() => setLabels(v => !v)}><Tags size={16} />Etiketler</button>
            <button type="button" aria-pressed={particles} onClick={() => setParticles(v => !v)}><Waves size={16} />Parçacıklar</button>
          </div>
        </div>
        {panes()}
        {labels && atSection && <ol className="key" aria-label="Anatomik etiketler">{mitralAnchors(displayed[0], position).map(({ id, label }, i) =>
          <li key={id}><span>{i + 1}</span>{label}</li>)}</ol>}
        <div className="camera-strip">
          <button type="button" onClick={context}><LocateFixed size={16} />{atSection ? 'Vücutta göster' : 'Kesite geç'}</button>
          <span className="gesture"><MousePointer2 size={14} />Döndürmek için sürükleyin</span>
          <div className="camera-tools" role="group" aria-label="Kamera">
            <button type="button" aria-label="Sola döndür" title="Sola döndür" onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw - 0.14, -1.2, 1.2) }))}><RotateCcw size={15} /></button>
            <button type="button" aria-label="Sağa döndür" title="Sağa döndür" onClick={() => setPose(p => ({ ...p, yaw: clamp(p.yaw + 0.14, -1.2, 1.2) }))}><RotateCw size={15} /></button>
            <button type="button" aria-label="Uzaklaştır" title="Uzaklaştır" disabled={pose.zoom <= .72} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom / 1.15, .72, 2.1) }))}><Minus size={16} /></button>
            <button type="button" aria-label="Yakınlaştır" title="Yakınlaştır" disabled={pose.zoom >= 2.1} onClick={() => setPose(p => ({ ...p, zoom: clamp(p.zoom * 1.15, .72, 2.1) }))}><Plus size={16} /></button>
            <button type="button" aria-label="Kamerayı sıfırla" title="Kamerayı sıfırla" onClick={() => setPose(initialPose)}><Focus size={16} /></button>
          </div>
        </div>
      </section>
      <div className="transport">
        <button type="button" className="play" onClick={() => {
          if (!atSection) { setIntro(false); setApproach(1); }
          if (!playing && position === 1) setPosition(0);
          setPlaying(v => !v);
        }}>{playing ? <Pause size={17} /> : <Play size={17} />}{playing ? 'Duraklat' : 'Oynat'}</button>
        <label className="timeline"><span>Kalp döngüsü</span>
          <input type="range" min="0" max="1000" step="1" value={Math.round(position * 1000)}
            aria-label="Kalp döngüsünde elle ilerlet" aria-valuetext={phase === 'pumping' ? 'Sistol' : 'Diyastol'}
            onChange={event => seek(Number(event.target.value) / 1000)} />
        </label>
        <div className="phases" role="group" aria-label="Evreyi durdur">
          <button type="button" aria-pressed={phase === 'filling'} onClick={() => seek(phaseMidpoint('filling'))}><ArrowDownToLine size={15} />Diyastol</button>
          <button type="button" aria-pressed={phase === 'pumping'} onClick={() => seek(phaseMidpoint('pumping'))}><ArrowUpFromLine size={15} />Sistol</button>
        </div>
      </div>
      <p className="scene-question"><Scan size={18} />Kapağın kenarları nerede ayrılıyor?</p>
    </main>
  </div>;
}

createRoot(document.getElementById('root')!).render(<Preview />);
