import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Scene, type Extent, type Orbit } from './Scene';

const query = new URLSearchParams(location.search);
const blind = query.get('blind') === '1';
const inline = query.get('inline') === '1';
const inlinePlayback = () => inline && !blind && !matchMedia('(prefers-reduced-motion: reduce)').matches;
const neutral: Orbit = { yaw: 0, pitch: 0, zoom: 1 };
const durationMs = 12000;
const views = [
  { name: 'Dolum', t: 0 },
  { name: 'Duvar içi tünel', t: .40 },
  { name: 'İşeme', t: .86 },
];
const titles = { mild: 'Üreterle sınırlı', upper: 'Üst sisteme ulaşan' };

export default function Preview() {
  const [extent, setExtent] = useState<Extent>(query.get('scene') === 'upper' ? 'upper' : 'mild');
  const [time, setTime] = useState(0);
  const [playing, play] = useState(inlinePlayback);
  const [labels, setLabels] = useState(false);
  const [orbit, setOrbit] = useState(neutral);

  function seek(t: number) {
    play(false);
    setTime(Math.min(1,Math.max(0,t)));
  }
  function restart() { seek(0); setOrbit(neutral); }
  function selectExtent(next:Extent) {
    if (next === extent) return;
    restart();
    setExtent(next);
    play(inlinePlayback());
  }
  useEffect(() => {
    if (!blind) document.title = 'Vezikoüreteral reflü | Vitruvian';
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
    let started: number | undefined;
    const startTime = time;
    const tick = (now: number) => {
      started ??= now;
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
      {!blind && <figcaption>{variant==='healthy'?'Sağlıklı birleşim':'Kısa intramural tünel'}</figcaption>}
      <div className="specimen-scene"><Scene extent={extent} progress={time} variant={variant} orbit={orbit} onOrbit={setOrbit} labels={labels && !blind}/></div>
    </figure>)}</div>;
  if (blind) return <main className="blind-preview">{pair}</main>;
  return <main className={'model-preview'+(inline?' inline-model':'')}>
    {!inline && <div className="model-title"><h1>Vezikoüreteral reflü</h1><p className="model-question">Mesane basıncı artınca aynı birleşme yeri idrarı ne zaman geriye kaçırır?</p></div>}
    <section aria-label="Mesane ve üreter birleşmesinin karşılaştırmalı incelemesi" className="workbench">
      <div className="toolbar"><div className="angle-selector" role="group" aria-label="İnceleme">
        {(['mild','upper'] as const).map(m=><button key={m} aria-pressed={extent===m} onClick={()=>selectExtent(m)}>{titles[m]}</button>)}
      </div><button aria-pressed={labels} onClick={()=>setLabels(!labels)}>Etiketler</button></div>
      {pair}
      <div className="toolbar"><div className="angle-selector" role="group" aria-label="Kesit görünümü">{views.map((view,i) =>
        <button key={view.name} aria-pressed={i===(time<.20?0:time<.48?1:2)} onClick={()=>{seek(view.t);setOrbit(neutral)}}>{view.name}</button>)}</div></div>
      <div className="transport"><button className="play" onClick={()=>{if(time===1)setTime(0); play(!playing)}}>{playing?'Duraklat':'Oynat'}</button>
        <label className="cycle-control">Olay evresi<input type="range" min="0" max="1000" value={Math.round(time*1000)} onChange={e=>seek(+e.target.value/1000)}/></label>
        <button onClick={restart}>Baştan başlat</button>
      </div>
    </section>
  </main>;
}
