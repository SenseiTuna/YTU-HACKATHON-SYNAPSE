import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Crosshair, ChevronRight, Play, Pause, ScanLine, RotateCcw } from 'lucide-react';
import { Scene, type Frame, type Orbit } from './Scene';
const query = new URLSearchParams(location.search);
const blind = query.get('blind')==='1', capture = query.get('capture')==='1';
const inline = query.get('inline') === '1';
const initialShot = inline && query.get('guided') === '1' ? .30 : 0;
const neutral:Orbit={yaw:0,pitch:0,zoom:1};
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(n:number)=>clamp(n)**2*(3-2*clamp(n));
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function shot(t:number):Frame {
  const ramp=(a:number,b:number)=>smooth((t-a)/(b-a));
  return {context:inline ? 0 : 1-ramp(.07,.20),level:.5*ramp(.23,.47)+.5*ramp(.70,.92),
    phase: t<.47 ? .35*ramp(.23,.47) : t<.70 ? .35+.65*ramp(.55,.63) : ramp(.70,.94),growth:1};
}
interface CaptureAPI {setModelShot?:(t:number)=>void;setModelFrame?:(f:Partial<Frame>)=>void}
export default function Preview(){
  const [frame,setFrame]=useState<Frame>(()=>reduce()?{phase:0,level:.5,growth:1,context:0}:shot(initialShot));
  const [orbit,setOrbit]=useState(neutral);
  const [playing,play]=useState(inline && !reduce());
  const [labels,setLabels]=useState(false);
  const [flow,setFlow]=useState(true);
  const [guided,guide]=useState(true);
  const elapsed=useRef(initialShot);
  const api=window as Window & CaptureAPI;
  const manual=useCallback((values:Partial<Frame>)=>{
    play(false);guide(false);setFrame(old=>({...old,context:0,...values}));
  },[]);
  useEffect(()=>{
    if(!blind)document.title='Abdominal aort anevrizması | Vitruvian';
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const stop=()=>{if(media.matches)manual({level:.5,phase:0})};
    media.addEventListener('change',stop);
    if(capture){
      api.setModelFrame=values=>flushSync(()=>{manual(values);setOrbit(neutral)});
      api.setModelShot=t=>flushSync(()=>{play(false);setFrame(shot(t));setOrbit(neutral)});
    }
    return ()=>{media.removeEventListener('change',stop);delete api.setModelFrame;delete api.setModelShot};
  },[api,manual]);
  useEffect(()=>{
    if(!playing)return;
    let id=0,last=0;
    const resetClock=()=>{last=0;};
    document.addEventListener('visibilitychange',resetClock);
    const tick=(now:number)=>{
      const dt=last && !document.hidden ? now-last : 0;last=now;
      if(guided) {
        elapsed.current=clamp(elapsed.current+dt/12500);
        setFrame(shot(elapsed.current));
        if(elapsed.current>=1){play(false);return}
      } else setFrame(old=>({...old,phase:(old.phase+dt/2500)%1}));
      id=requestAnimationFrame(tick);
    };
    id=requestAnimationFrame(tick);
    return ()=>{cancelAnimationFrame(id);document.removeEventListener('visibilitychange',resetClock);};
  },[guided,playing]);
  const restart=()=>{setOrbit(neutral);elapsed.current=0;setFrame(shot(0));guide(true);play(true)};
  const pair=<div className="model-pair">{(['healthy','diseased'] as const).map(variant=>
    <figure className="specimen" key={variant} data-specimen={variant}>
      {!blind&&<figcaption>{variant==='healthy'?'Sağlıklı aort':'Anevrizmalı aort'}</figcaption>}
      <div className="specimen-scene"><Scene {...frame} variant={variant} orbit={orbit} onOrbit={setOrbit} labels={labels&&!blind} flow={flow}/></div>
    </figure>)}</div>;
  if(blind)return <main className="blind-preview">{pair}</main>;
  return <main className="model-preview">
    <header className="model-header"><span className="brand"><Crosshair size={20}/>Vitruvian</span><ChevronRight size={14}/>Model atölyesi</header>
    <div className="model-title"><div><h1>Abdominal aort anevrizması</h1><p lang="la">Aneurysma aortae abdominalis</p></div><p className="model-question">Genişleyen segmenti aynı ölçekte nasıl bulurum?</p></div>
    <section className="workbench" aria-label="Karşılaştırmalı aort kesitleri">
      <div className="toolbar"><div className="angle-selector">
        <button aria-pressed={frame.context>.5} onClick={()=>{manual({context:1});setOrbit(neutral)}}>Vücutta yeri</button>
        <button aria-pressed={frame.context<.5} onClick={()=>{manual({});setOrbit(neutral)}}>Damar kesitleri</button></div>
        <div className="layer-selector">
          <button aria-pressed={flow} onClick={()=>setFlow(!flow)}>Akım</button><button aria-pressed={labels} onClick={()=>setLabels(!labels)}>Etiketler</button></div>
      </div>{pair}
      <div className="transport">
        <button className="play" onClick={()=>{if(!playing&&guided&&elapsed.current>=1){restart();return}play(!playing)}}>{playing?<Pause size={16}/>:<Play size={16}/>} {playing?'Duraklat':guided?'Çekimi oynat':'Atımı oynat'}</button>
        <button className="tool" onClick={()=>manual({level:.5,phase:0})}><ScanLine size={16}/>En geniş kesit</button>
        <button onClick={()=>manual({phase:.35})}>Sistol</button>
        <button onClick={()=>manual({phase:0})}>Diyastol</button>
        <button className="tool" onClick={restart} aria-label="Çekimi baştan oynat"><RotateCcw size={16}/></button>
      </div>
      <div className="sweep-controls">
        <label>Kesit düzlemi<input type="range" min="0" max="100" value={Math.round(frame.level*100)} onChange={e=>manual({level:+e.target.value/100})}/></label>
        <label>Atım evresi<input type="range" min="0" max="100" value={Math.round(frame.phase*100)} onChange={e=>manual({phase:+e.target.value/100})}/></label>
        <label>Uzun dönem genişleme<input type="range" min="0" max="100" value={Math.round(frame.growth*100)} onChange={e=>manual({growth:+e.target.value/100})}/></label>
      </div>
    </section><footer className="model-footer"><span className="gesture">Sürükleyerek döndürün. Tekerlekle veya iki parmakla yakınlaştırın.</span>
    <details><summary>Model notu</summary><div className="note"><p>Yırtılmamış, iğ biçimli genişleme böbrek atardamarlarının altında yer alır. Uzun dönem sürgüsü damar duvarındaki kronik değişimi şematik olarak gösterir. Tek atım boyunca çap hafifçe değişir. Parçacıklar akım yönünü gösterir.</p></div></details></footer>
  </main>;
}
