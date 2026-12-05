import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Scene, type Orbit } from './Scene';
import { shot, durationMs } from './timeline';

const query = new URLSearchParams(location.search);
const blind = query.get('blind') === '1';
const inline = query.get('inline') === '1';
const inlineCase = inline && !blind;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const neutral: Orbit = { yaw: 0, pitch: 0, zoom: 1 };

export default function Preview() {
  const [time, setTime] = useState(inlineCase && reduced ? 1 : 0);
  const [playing, play] = useState(inlineCase && !reduced);
  const [labels, setLabels] = useState(false);
  const [orbit, setOrbit] = useState(neutral);
  const frame = shot(time);
  function seek(t: number) {
    play(false);
    setTime(Math.min(1,Math.max(0,t)));
  }
  function restart() {
    seek(0);
    setOrbit(neutral);
  }
  useEffect(() => {
    if (!blind) document.title = 'Pnömotoraks | Vitruvian';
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
      {!blind && <figcaption>{variant==='healthy'?'Sağlıklı':'Sağ pnömotoraks'}</figcaption>}
      <div className="specimen-scene"><Scene {...frame} variant={variant} orbit={orbit} onOrbit={setOrbit} labels={labels && !blind}/></div>
    </figure>)}</div>;
  if (blind) return <main className="blind-preview">{pair}</main>;
  return <main className={'model-preview'+(inline?' inline-model':'')}>
    {!inline && <div className="model-title"><h1>Pnömotoraks</h1><p className="model-question">Hava akciğerin hangi tarafında birikiyor?</p></div>}
    <section aria-label="Karşılaştırmalı göğüs kesiti" className="workbench">
      {pair}
      <div className="toolbar">
        <div className="angle-selector">{['Göğüs kesiti','Hava girişi','Son nefes'].map((label,i) =>
          <button key={label} aria-pressed={i===(time<.32?0:time<.75?1:2)} onClick={()=>seek([0,.53,.85][i])}>{label}</button>)}</div>
        <button aria-pressed={labels} onClick={()=>setLabels(!labels)}>Etiketler</button>
      </div>
      <div className="transport"><button className="play" onClick={()=>{if(time===1)setTime(0); play(!playing)}}>{playing?'Duraklat':'Oynat'}</button>
        <label className="cycle-control">Olay evresi<input type="range" min="0" max="1000" value={Math.round(time*1000)} onChange={e=>seek(+e.target.value/1000)}/></label>
        <button onClick={restart}>Baştan başlat</button>
      </div>
    </section>
  </main>;
}
