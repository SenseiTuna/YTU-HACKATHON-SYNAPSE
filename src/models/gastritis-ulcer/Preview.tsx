import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Scene, type Mode, type Orbit } from './Scene';

const query = new URLSearchParams(location.search);
const blind = query.get('blind') === '1';
const inline = query.get('inline') === '1';
const neutral: Orbit = { yaw: 0, pitch: 0, zoom: 1 };
const durationMs = 12000;
const views = [
  { name: 'Mide', t: 0 },
  { name: 'Mukoza yüzeyi', t: .40 },
  { name: 'Duvar kesiti', t: 1 },
];
const titles = { gastritis: 'Gastrit', ulcer: 'Peptik ülser' };

export default function Preview() {
  const [mode, setMode] = useState<Mode>(query.get('scene') === 'ulcer' ? 'ulcer' : 'gastritis');
  const [time, setTime] = useState(0);
  const [playing, play] = useState(() => inline && !blind && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [labels, setLabels] = useState(false);
  const [orbit, setOrbit] = useState(neutral);

  function seek(t: number) {
    play(false);
    setTime(Math.min(1,Math.max(0,t)));
  }
  function restart() { seek(0); setOrbit(neutral); }
  function selectMode(next:Mode) {
    if (next === mode) return;
    restart();
    setMode(next);
    play(inline && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  useEffect(() => {
    if (!blind) document.title = 'Gastrit ve peptik ülser | Vitruvian';
    const api = window as Window & {setModelShot?: (t:number)=>void};
    if (query.get('capture') === '1') api.setModelShot = t => flushSync(() => {seek(t); setOrbit(neutral)});
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const stop = () => { if (media.matches) play(false); };
    media.addEventListener('change',stop);
    return () => { delete api.setModelShot; media.removeEventListener('change',stop); };
  }, []);
  useEffect(() => {
    if (!playing) return;
    let handle = 0;
    const started = performance.now();
    const startTime = time;
    const tick = (now: number) => {
      const next = Math.min(1,startTime + (now-started)/durationMs);
      setTime(next);
      if (next === 1) play(false);
      else handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  },[playing]);
  const pair = <div className="model-pair">{(['healthy','diseased'] as const).map(variant =>
    <figure key={variant} className="specimen" data-specimen={variant}>
      {!blind && <figcaption>{variant==='healthy'?'Sağlıklı antrum':titles[mode]}</figcaption>}
      <div className="specimen-scene"><Scene mode={mode} progress={time} variant={variant} orbit={orbit} onOrbit={setOrbit} labels={labels && !blind}/></div>
    </figure>)}</div>;
  if (blind) return <main className="blind-preview">{pair}</main>;
  return <main className={'model-preview'+(inline?' inline-model':'')}>
    {!inline && <div className="model-title"><h1>Gastrit ve peptik ülser</h1><p className="model-question">İltihap ve doku kaybı hangi tabakaya ulaşıyor?</p></div>}
    <section aria-label="Mide antrumunda karşılaştırmalı inceleme" className="workbench">
      <div className="toolbar"><div className="angle-selector" role="group" aria-label="İnceleme">
        {(['gastritis','ulcer'] as const).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>selectMode(m)}>{titles[m]}</button>)}
      </div><button aria-pressed={labels} onClick={()=>setLabels(!labels)}>Etiketler</button></div>
      {pair}
      <div className="toolbar"><div className="angle-selector" role="group" aria-label="Kesit görünümü">{views.map((view,i) =>
        <button key={view.name} aria-pressed={i===(time<.23?0:time<.62?1:2)} onClick={()=>{seek(view.t);setOrbit(neutral)}}>{view.name}</button>)}</div></div>
      <div className="transport"><button className="play" onClick={()=>{if(time===1)setTime(0); play(!playing)}}>{playing?'Duraklat':'Oynat'}</button>
        <label className="cycle-control">Olay evresi<input type="range" min="0" max="1000" value={Math.round(time*1000)} onChange={e=>seek(+e.target.value/1000)}/></label>
        <button onClick={restart}>Baştan başlat</button>
      </div>
    </section>
  </main>;
}
