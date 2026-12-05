import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Scene, type Orbit } from './Scene';

const query = new URLSearchParams(location.search);
const blind = query.get('blind') === '1';
const inline = query.get('inline') === '1';
const inlinePlayback = () => inline && !blind && !matchMedia('(prefers-reduced-motion: reduce)').matches;
const neutral: Orbit = { yaw: 0, pitch: 0, zoom: 1 };
const durationMs = 12000;
const views = [
  { name: 'Böbrek', t: 0 },
  { name: 'Süzülme', t: .50 },
  { name: 'Korteks alanı', t: 1 },
];
const stages = ['Başlangıç', 'İleri skarlaşma'];

export default function Preview() {
  const [stage, setStage] = useState(1);
  const [time, setTime] = useState(0);
  const [playing, play] = useState(inlinePlayback);
  const [labels, setLabels] = useState(false);
  const [orbit, setOrbit] = useState(neutral);

  function seek(t: number) {
    play(false);
    setTime(Math.min(1,Math.max(0,t)));
  }
  function restart() { seek(0); setOrbit(neutral); }
  useEffect(() => {
    if (!blind) document.title = 'Kronik böbrek hastalığı | Vitruvian';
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
      {!blind && <figcaption>{variant==='healthy'?'Sağlıklı böbrek':'Kronik böbrek hastalığı'}</figcaption>}
      <div className="specimen-scene"><Scene stage={stage} progress={time} variant={variant} orbit={orbit} onOrbit={setOrbit} labels={labels && !blind}/></div>
    </figure>)}</div>;
  if (blind) return <main className="blind-preview">{pair}</main>;
  return <main className={'model-preview'+(inline?' inline-model':'')}>
    {!inline && <div className="model-title"><h1>Kronik böbrek hastalığı</h1><p className="model-question">Süzüntü nerede oluşur, nefron kaybıyla ne değişir?</p></div>}
    <section aria-label="Böbrek korteksinde karşılaştırmalı inceleme" className="workbench">
      <div className="toolbar"><div className="angle-selector" role="group" aria-label="Aylar ve yıllar içinde skarlaşma"><span className="stage-label">Uzun dönem</span>
        {stages.map((name, index)=><button key={name} aria-pressed={stage===index} onClick={()=>{play(false);setStage(index)}}>{name}</button>)}
      </div><button aria-pressed={labels} onClick={()=>setLabels(!labels)}>Etiketler</button></div>
      {pair}
      <div className="toolbar"><div className="angle-selector" role="group" aria-label="Kesit görünümü">{views.map((view,i) =>
        <button key={view.name} aria-pressed={i===(time<.22?0:time<.82?1:2)} onClick={()=>{seek(view.t);setOrbit(neutral)}}>{view.name}</button>)}</div></div>
      <div className="transport"><button className="play" onClick={()=>{if(time===1)setTime(0); play(!playing)}}>{playing?'Duraklat':'Oynat'}</button>
        <label className="cycle-control">Olay evresi<input type="range" min="0" max="1000" value={Math.round(time*1000)} onChange={e=>seek(+e.target.value/1000)}/></label>
        <button onClick={restart}>Baştan başlat</button>
      </div>
    </section>
    <footer className="model-footer"><span className="gesture">Döndürmek için sürükleyin. Tekerlekle veya iki parmakla yakınlaştırın.</span><details><summary>Model notu</summary><div className="note"><p>Bu kesit ileri skarlaşmaya bir örnektir. Bazı nedenlerde böbrek boyutu korunabilir. Skarlaşma aylar veya yıllar içinde gelişir. GFR değeri klinik hesaplama gerektirir.</p></div></details></footer>
  </main>;
}
