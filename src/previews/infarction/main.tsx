import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, BookOpen, ChevronRight, CirclePause, Play, RotateCcw } from 'lucide-react';
import '@fontsource-variable/space-grotesk/wght.css';
import { Viewer } from './Viewer';
import type { ModelView } from '../../models/infarction/InfarctionModel';
import './preview.css';

const chapters = [
  { start: 0, frame: .09, name: 'Kalbin ön yüzü', note: 'Ön interventriküler dalı kalbin ucuna doğru izleyin.' },
  { start: .248, frame: .367, name: 'Plak yüzeyi', note: 'Damar duvarındaki plağın örtüsünde bir yarık açılır.' },
  { start: .385, frame: .603, name: 'Lümenin kapanması', note: 'Yarık üzerinde büyüyen pıhtı karşı duvara ulaşınca ileri akım kesilir.' },
  { start: .757, frame: .952, name: 'Ön duvarın geç yanıtı', note: 'Tıkanıklık sürerse aşağıdaki kas alanı zamanla hasar görür. Komşu dalda akım sürer.' },
];
const healthyNotes = ['Koroner dallar ön duvar boyunca kan taşır.', 'Damarın iç yüzeyi düzgün ve lümen açıktır.',
  'Akım, aynı kesitten aşağı yönde geçer.', 'Ön duvarı besleyen dallarda akım ve kasın hareketi sürer.'];
const duration = 24;
const search = new URLSearchParams(location.search);
const bare = search.has('bare');
function App() {
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const initial = Math.min(1, Math.max(0, Number(search.get('frame') ?? (reduced ? .603 : 0)) || 0));
  const [phase, setPhase] = useState(initial);
  const [playing, setPlaying] = useState(false);
  const [diseased, setDiseased] = useState(search.get('sample') !== 'healthy');
  const [view, setView] = useState<ModelView>('sequence');
  const clock = useRef(initial);
  const index = chapters.reduce((i, c, j) => phase >= c.start ? j : i, 0);
  const beat = (phase * 18) % 1;
  function seek(next: number) { setPlaying(false); clock.current = next; setPhase(next); }
  function play() {
    if (phase === 1) { clock.current = 0; setPhase(0); }
    setPlaying(p => !p);
  }
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => { setReduced(query.matches); if (query.matches) setPlaying(false); };
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    if (!playing) return;
    let id = 0, last = performance.now();
    function tick(now: number) {
      if (now - last >= 32) {
        const step = Math.min(180, now - last) / (1000 * duration);
        last = now;
        clock.current = Math.min(1, clock.current + step);
        setPhase(clock.current);
      }
      if (clock.current < 1) id = requestAnimationFrame(tick);
      else setPlaying(false);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing]);
  const viewer = <Viewer {...{ phase, beat, diseased, view, setView, bare }}/>;
  const scrub = <input id="case-phase" type="range" aria-label="Vaka evresi" min={0} max={1000} step={1} value={Math.round(phase * 1000)}
    aria-valuetext={chapters[index].name} onChange={e => seek(Number(e.currentTarget.value) / 1000)}/>;
  if (bare) return <main className="bare">{viewer}<div hidden>{scrub}<button aria-pressed={diseased} onClick={() => setDiseased(v => !v)}>Örnek</button></div></main>;
  return <main className="shell">
    <header><span className="brand"><Activity/> Vitruvian</span><span>Model atölyesi</span></header>
    <div className="title-row"><div><h1>Akut miyokart enfarktüsü</h1><p lang="la">Infarctus myocardii</p></div>
      <div className="samples" role="group" aria-label="Karşılaştırma örneği">
        <button aria-pressed={!diseased} onClick={() => setDiseased(false)}>Sağlıklı</button>
        <button aria-pressed={diseased} onClick={() => setDiseased(true)}>Hastalıklı</button></div></div>
    <div className="workbench">{viewer}<aside>
      <h2>Vaka evreleri</h2>
      <ol>{chapters.map((c, i) => <li key={c.name}><button aria-current={index === i ? 'step' : undefined} onClick={() => { setView('sequence'); seek(c.frame); }}>
        <span className="step-mark" aria-hidden="true">{i + 1}</span>{c.name}<ChevronRight size={16}/></button></li>)}</ol>
      <p className="chapter-note">{diseased ? chapters[index].note : healthyNotes[index]}</p>
      <div className="transport"><label htmlFor="case-phase">Evreyi elle ilerlet</label>
        <div>{scrub}</div><div className="playback">
        <button className="play" onClick={play}>{playing ? <CirclePause/> : <Play/>}{playing ? 'Duraklat' : phase === 1 ? 'Tekrar oynat' : 'Oynat'}</button>
        <button className="rewind" aria-label="Başa sar" onClick={() => { setView('sequence'); seek(0); }}><RotateCcw/></button></div>
      </div>
    </aside></div>
    <footer><span>Sürükleyerek döndürün. Tekerlekle yakınlaştırın.</span><details><summary><BookOpen size={15}/> Model notu</summary><p>
      Orta LAD’deki plak ilk diyagonal daldan sonra yırtılır. Model, yeniden açılmayan bir damar ve yetersiz kollateral akım varsayar. Geç evre, dakikalar ve saatler içindeki hasarı sıkıştırır. Parçacıklar akım yönünü, mor alan etkilenen kasın yaklaşık yerini gösterir.
      {' '}<a href="https://www.nhlbi.nih.gov/health/heart-attack/causes">NHLBI</a> · <a href="https://doi.org/10.1161/01.CIR.56.5.786">Reimer ve ark.</a></p></details></footer>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
