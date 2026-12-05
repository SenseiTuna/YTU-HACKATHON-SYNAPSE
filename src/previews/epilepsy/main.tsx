import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, ChevronRight, CirclePause, Play, RotateCcw } from 'lucide-react';
import '@fontsource-variable/space-grotesk/wght.css';
import { Viewer } from './Viewer';
import type { ModelView } from '../../models/epilepsy/EpilepsyModel';
import './preview.css';

const chapters = [
  { start: 0, frame: 0, name: 'Aralıklı etkinlik' },
  { start: .30, frame: .48, name: 'Temporal odak' },
  { start: .54, frame: .65, name: 'Komşu topluluklar' },
  { start: .69, frame: .94, name: 'Ağın son durumu' },
];
const duration = 14;
const search = new URLSearchParams(location.search);
const bare = search.has('bare');
function App() {

  const initial = Math.min(1, Math.max(0, Number(search.get('frame') ?? (0)) || 0));
  const [phase, setPhase] = useState(initial);
  const [playing, setPlaying] = useState(() => search.get('inline') === '1' && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [ready, setReady] = useState(false);
  const [diseased, setDiseased] = useState(search.get('sample') !== 'healthy');
  const [view, setView] = useState<ModelView>(search.get('view') === 'overview' ? 'overview' : 'sequence');
  const [spread, setSpread] = useState(search.get('spread') !== '0');
  const clock = useRef(initial);
  const index = chapters.reduce((i, c, j) => phase >= c.start ? j : i, 0);
  function seek(next: number) { setPlaying(false); clock.current = next; setPhase(next); }
  function play() {
    if (phase === 1) { clock.current = 0; setPhase(0); }
    setPlaying(p => !p);
  }
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => { if (query.matches) setPlaying(false); };
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    if (!playing || !ready) return;
    let id = 0, last = performance.now();
    const resetClock = () => { last = performance.now(); };
    function tick(now: number) {
      if (!document.hidden && now - last >= 32) {
        const step = (now - last) / (1000 * duration);
        last = now;
        clock.current = Math.min(1, clock.current + step);
        setPhase(clock.current);
      }
      if (clock.current < 1) id = requestAnimationFrame(tick);
      else setPlaying(false);
    }
    id = requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', resetClock);
    return () => { cancelAnimationFrame(id); document.removeEventListener('visibilitychange', resetClock); };
  }, [playing, ready]);
  const viewer = <Viewer {...{ phase, diseased, spread, view, setView, bare }} onReady={() => setReady(true)}/>;
  const scrub = <input id="case-phase" type="range" aria-label="Vaka evresi" min={0} max={1000} step={1} value={Math.round(phase * 1000)}
    aria-valuetext={chapters[index].name} onChange={e => seek(Number(e.currentTarget.value) / 1000)}/>;
  if (bare) return <main className="bare">{viewer}<div hidden>{scrub}<button aria-pressed={diseased} onClick={() => setDiseased(v => !v)}>Örnek</button></div></main>;
  return <main className={search.has('inline') ? "shell inline" : "shell"}>
    <header><span className="brand"><Activity/> Vitruvian</span><span>Model atölyesi</span></header>
    <div className="title-row"><div><h1>Fokal nöbet</h1><p>Sol temporal korteks</p></div>
      <div className="samples" role="group" aria-label="Karşılaştırma örneği">
        <button aria-pressed={!diseased} onClick={() => setDiseased(false)}>Sağlıklı</button>
        <button aria-pressed={diseased} onClick={() => setDiseased(true)}>Hastalıklı</button></div></div>
    <div className="workbench">{viewer}<aside>
      <h2>Yayılım seçimi</h2>
      <div className="paths" role="group" aria-label="Yayılım seçimi">
        <button aria-pressed={!spread} onClick={() => setSpread(false)}>Fokal kalış</button>
        <button aria-pressed={spread} onClick={() => setSpread(true)}>Daha geniş ağa yayılım</button>
      </div>
      <h2>Vaka evreleri</h2>
      <ol>{chapters.map((c, i) => <li key={c.name}><button aria-current={index === i ? 'step' : undefined} onClick={() => { setView('sequence'); seek(c.frame); }}>
        <span className="step-mark" aria-hidden="true">{i + 1}</span>{c.name}<ChevronRight size={16}/></button></li>)}</ol>

      <div className="transport"><label htmlFor="case-phase">Evreyi elle ilerlet</label>
        <div>{scrub}</div><div className="playback">
        <button className="play" onClick={play}>{playing ? <CirclePause/> : <Play/>}{playing ? 'Duraklat' : phase === 1 ? 'Tekrar oynat' : 'Oynat'}</button>
        <button className="rewind" aria-label="Başa sar" onClick={() => { setView('sequence'); seek(0); }}><RotateCcw/></button></div>
      </div>
    </aside></div>
    <footer><span>Sürükleyerek döndürün. Tekerlekle yakınlaştırın.</span></footer>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
