import { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/space-grotesk/wght.css';
import { Specimen, type Site } from './Specimen';
import { utiLabels } from './UtiModel';
import './preview.css';

const scenes = {cystitis: 'Sistit', pyelonephritis: 'Piyelonefrit'} as const;
type State = { scene: Site; detail: number | null; time: number; clean: boolean; labels: boolean; playing: boolean; particles: boolean };
const initial: State = {scene:'cystitis', detail:null, time:0, clean:false, labels:false, playing:false, particles:true};
const frontal = {yaw:0, pitch:0, zoom:1};
const duration = 8;
const query = new URLSearchParams(location.search);
const inline = query.get('inline') === '1';
const guided = inline && query.get('guided') === '1';
const initialSite = query.get('scene') === 'pyelonephritis' ? 'pyelonephritis' : 'cystitis';
const inlinePlayback = () => inline && !matchMedia('(prefers-reduced-motion: reduce)').matches;
declare global { interface Window { utiPreview?: {seek: (p: Partial<State>) => void} } }

function follow(scene: Site, time: number) {
  if (guided) return 1;
  if (scene === 'cystitis') return Math.min(1,time / 4);
  // Start at the outlet, follow the affected ureter, then hold the renal cut.
  if (time <= 2) return time / 6;
  if (time <= 3) return 1 / 3;
  return Math.min(1, 1 / 3 + (time - 3) / 5.4);
}
function Viewer() {
  const [s,set] = useState<State>(() => ({...initial, scene:initialSite, labels:guided, playing:inlinePlayback()}));
  const [orbit,setOrbit] = useState(frontal);
  const seek = useCallback((p: Partial<State>) => set(v=>({...v,...p})),[]);
  useEffect(()=>{
    window.utiPreview = {seek};
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const stop = () => {if(mq.matches) seek({playing:false})};
    mq.addEventListener('change',stop);
    return ()=>{delete window.utiPreview; mq.removeEventListener('change',stop)};
  },[seek]);
  useEffect(()=>{
    if (!s.playing) return;
    let last=performance.now(), frame=0;
    const tick=(now:number)=>{
      const dt=document.hidden ? 0 : Math.max(0,(now-last)/1000);
      last=now;
      set(v=>{
        if (!v.playing) return v;
        const time=Math.min(duration,v.time+dt);
        return {...v,time,playing:time<duration};
      });
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    const resetClock=()=>{last=performance.now()};
    document.addEventListener('visibilitychange',resetClock);
    return ()=>{cancelAnimationFrame(frame); document.removeEventListener('visibilitychange',resetClock)};
  },[s.playing]);
  const rotate=useCallback((dx:number,dy:number)=>setOrbit(v=>({...v,yaw:v.yaw+dx,pitch:Math.max(-1.3,Math.min(1.3,v.pitch+dy))})),[]);
  const zoom=useCallback((factor:number)=>setOrbit(v=>({...v,zoom:Math.max(.5,Math.min(3,v.zoom*factor))})),[]);
  const start=(scene:Site, playing=false)=>{setOrbit(frontal); seek({scene,time:0,playing,detail:null})};
  const view={...orbit,detail:s.detail ?? follow(s.scene,s.time)};
  return <main className={'workbench'+(s.clean?' clean':'')+(inline?' inline':'')}
    data-site={s.scene} data-detail={view.detail} data-time={s.time}>
    <header className="heading"><div><h1>İdrar yolu enfeksiyonu</h1><p>Enfeksiyonun odağı mesanede mi, böbrekte mi?</p></div></header>
    <div className="instrument"><div className="topbar">
      <div className="seg shot" role="group" aria-label="Bağımsız vaka">{(Object.keys(scenes) as Site[]).map(k=><button key={k} aria-pressed={s.scene===k} onClick={()=>start(k,inlinePlayback())}>{scenes[k]}</button>)}</div>
      <div className="seg shot" role="group" aria-label="Kamera">
        <button aria-pressed={s.detail===0} onClick={()=>{setOrbit(frontal);seek({detail:0})}}>Genel görünüm</button>
        <button aria-pressed={s.detail===null} onClick={()=>{setOrbit(frontal);seek({detail:null})}}>Odağı izle</button></div>
      <div className="layer-buttons"><button aria-pressed={s.labels} onClick={()=>seek({labels:!s.labels})}>Etiketler</button><button aria-pressed={s.particles} onClick={()=>seek({particles:!s.particles})}>Akış izleri</button></div>
    </div><div className="pair" data-pair>{(['healthy','uti'] as const).map(v=><Specimen key={v} variant={v} site={s.scene} view={view}
      time={s.time} particles={s.particles} labels={s.labels && !s.clean} onOrbit={rotate} onZoom={zoom}/>)}</div>
    {s.labels && <ol className="key">{utiLabels.map(l=><li key={l.id}>{l.label}</li>)}</ol>}
    <div className="transport"><button className="play" onClick={()=>seek({playing:!s.playing,time:s.time>=duration?0:s.time})}>{s.playing?'Duraklat':'Oynat'}</button>
      <label className="scrub"><span>Evre</span><input aria-label="Evre" type="range" min="0" max={duration} step=".01" value={s.time} onChange={e=>seek({time:Number(e.target.value),playing:false})}/></label>
      <div className="lens-tools"><button aria-label="Uzaklaştır" onClick={()=>zoom(.85)}>−</button><button aria-label="Yakınlaştır" onClick={()=>zoom(1.18)}>+</button></div>
      <button onClick={()=>start(s.scene)}>Yeniden başlat</button>
    </div></div>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Viewer/>);
