import { formatFixed } from '../../v2/locale';
import { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/space-grotesk/wght.css';
import { Specimen, type Mode } from './Specimen';
import { msLabels } from './MultipleSclerosisModel';
import './preview.css';

type State = { mode: Mode; detail: number; time: number; clean: boolean; labels: boolean; playing: boolean; impulses: boolean };
const initial: State = {mode:'delay', detail:0, time:0, clean:false, labels:true, playing:false, impulses:true};
const frontal = {yaw:0, pitch:0, zoom:1};
const duration = 8;
const stages = ['cord','bundle','axon'];
const shots = ['Omurilik','Akson demeti','Tek akson'];
declare global { interface Window { msPreview?: {seek: (p: Partial<State>) => void} } }

function Viewer() {
  const query = new URLSearchParams(location.search);
  const inline = query.get('inline') === '1';
  const guided = inline && query.get('guided') === '1';
  const [s,set] = useState<State>(() => ({...initial, mode:query.get('mode') === 'block' ? 'block' : 'delay',
    detail: guided ? 2 : 0, playing:inline && !matchMedia('(prefers-reduced-motion: reduce)').matches}));
  const [orbit,setOrbit] = useState(frontal);
  const seek = useCallback((p: Partial<State>) => set(v=>({...v,...p})),[]);
  useEffect(()=>{
    window.msPreview = {seek};
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const stop = () => {if(mq.matches) seek({playing:false})};
    mq.addEventListener('change',stop);
    return ()=>{delete window.msPreview; mq.removeEventListener('change',stop)};
  },[seek]);
  useEffect(()=>{
    if (!s.playing) return;
    let last=performance.now(), frame=0;
    const tick=(now:number)=>{
      const dt=document.hidden ? 0 : Math.max(0,(now-last)/1000); last=now;
      set(v=>{
        if (!v.playing) return v;
        if (v.detail<2) {
          const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
          return {...v,detail:reduce ? 2 : Math.min(2,v.detail+dt)};
        }
        const time=Math.min(duration,v.time+dt);
        return {...v,time,playing:time<duration};
      });
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    const resetClock=()=>{last=performance.now()};
    document.addEventListener('visibilitychange',resetClock);
    return ()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',resetClock)};
  },[s.playing]);
  const rotate=useCallback((dx:number,dy:number)=>setOrbit(v=>({...v,yaw:v.yaw+dx,pitch:Math.max(-1.3,Math.min(1.3,v.pitch+dy))})),[]);
  const zoom=useCallback((factor:number)=>setOrbit(v=>({...v,zoom:Math.max(.5,Math.min(3,v.zoom*factor))})),[]);
  const selectShot=(detail:number)=>{setOrbit(frontal);seek({detail,playing:false})};
  const view={...orbit,detail:s.detail};
  return <main className={'workbench'+(s.clean?' clean':'')+(inline?' inline':'')}>
    <header className="heading"><div><h1>Multipl skleroz</h1><p>Merkezî sinir sistemindeki miyelin hasarı iletim zamanını nerede değiştirir?</p></div></header>
    <div className="instrument"><div className="topbar">
      <div className="seg shot" role="group" aria-label="İletim örneği">{(['delay','block'] as const).map(mode=><button key={mode} aria-pressed={s.mode===mode} onClick={()=>{setOrbit(frontal);seek({mode,time:0,detail:2,playing:false})}}>{mode==='delay'?'Gecikme':'İletim bloğu'}</button>)}</div>
      <div className="seg shot" role="group" aria-label="Kamera">{shots.map((shot,i)=><button key={shot} aria-pressed={s.detail===i} onClick={()=>selectShot(i)}>{shot}</button>)}</div>
      <div className="layer-buttons"><button aria-pressed={s.labels} onClick={()=>seek({labels:!s.labels})}>Etiketler</button><button aria-pressed={s.impulses} onClick={()=>seek({impulses:!s.impulses})}>İmpuls</button></div>
    </div><div className="pair" data-pair>{(['healthy','ms'] as const).map(v=><Specimen key={v} variant={v} mode={s.mode} view={view}
      time={s.time} impulses={s.impulses} labels={s.labels && !s.clean} onOrbit={rotate} onZoom={zoom}/>)}</div>
    {s.labels && <ol className="key">{msLabels.map((l,i)=>l.stage===stages[Math.round(s.detail)] && <li key={l.id} value={i+1}>{l.label}</li>)}</ol>}
    <div className="transport"><button className="play" onClick={()=>seek(s.time>=duration ? {playing:true,time:0,detail:0} : {playing:!s.playing})}>{s.playing?'Duraklat':'Oynat'}</button>
      <label className="scrub"><span>Evre <b>{formatFixed(s.time, 1)} / 8 sn</b></span><input aria-label="Evre" type="range" min="0" max={duration} step=".01" value={s.time} onChange={e=>seek({time:Number(e.target.value),detail:2,playing:false})}/></label>
      <div className="lens-tools"><button aria-label="Uzaklaştır" onClick={()=>zoom(.85)}>−</button><button aria-label="Yakınlaştır" onClick={()=>zoom(1.18)}>+</button></div>
      <button onClick={()=>{setOrbit(frontal);seek({time:0,detail:0,playing:false})}}>Yeniden başlat</button>
    </div></div>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Viewer/>);
