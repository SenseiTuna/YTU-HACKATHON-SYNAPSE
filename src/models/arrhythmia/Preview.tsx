import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, Box, Eye, Layers2, Minus, Pause, Play, Plus, RotateCcw, StepForward } from 'lucide-react';
import { anchors } from './ArrhythmiaModel';
import { PreviewScene, type View } from './PreviewScene';
import { beatTimes, LOOP_SECONDS, REPLAY_RANGE, type RhythmVariant } from './rhythm';
import './preview.css';

type Mode = RhythmVariant | 'both';
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const labels = {healthy:'Sinüs ritmi', affected:'Atriyal fibrilasyon', both:'Yan yana'};
const normalView = {yaw:0,pitch:0,zoom:1,location:false};
const query = new URLSearchParams(location.search);
const initialMode = query.get('view') as Mode;
const clamp = (v:number,lo:number,hi:number) => Math.max(lo,Math.min(hi,v));
const stamp = (v:number) => v.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
const guide = [
  { duration: 1.5, mode: 'healthy', electrical: true },
  { duration: 1.5, mode: 'healthy', electrical: false },
  { duration: LOOP_SECONDS, mode: 'affected', electrical: true },
  { duration: LOOP_SECONDS, mode: 'affected', electrical: false },
] as const;
type Playback = 'loop' | 'replay' | { step: number };

function BeatStrip({variant}:{variant:RhythmVariant}) {
  return <div className={'beats ' + variant} aria-label={labels[variant] + ' karıncık atımları'}>
    <span>{labels[variant]}</span><div className="beat-axis">{beatTimes(variant).map(t =>
      <i key={t} style={{left:(100*t/LOOP_SECONDS)+'%'}} />)}</div>
  </div>;
}

function Preview() {
  const [reduced,setReduced] = useState(motion.matches);
  const [mode,setMode] = useState<Mode>(Object.hasOwn(labels, initialMode) ? initialMode : 'healthy');
  const [electrical,setElectrical] = useState(query.get('layer') !== 'wall');
  const [anchor,setAnchor] = useState<number|null>(null);
  const [showLabels,setShowLabels] = useState(false);
  const [playing,setPlaying] = useState(!motion.matches && !query.has('t'));
  const [ready,setReady] = useState(false);
  const onReady = useCallback(() => setReady(true),[]);
  const [view,setView] = useState<View>({...normalView,location:!query.has('t') && !query.has('inline') && !motion.matches});
  const [display,setDisplay] = useState(query.has('t') ? clamp(Number(query.get('t')) || 0,0,LOOP_SECONDS) : motion.matches ? .83 : 0);
  const time = useRef(display);
  const playback = useRef<Playback>('loop');
  const [intro,setIntro] = useState(view.location);
  const scene = useRef<HTMLDivElement>(null);
  const drag = useRef<{x:number;y:number;id:number}|null>(null);


  const seek = useCallback((seconds:number) => { time.current = seconds; setDisplay(seconds); },[]);
  function stopGuide() { playback.current = 'loop'; setIntro(false); }
  function manual(seconds:number) { stopGuide(); setPlaying(false); seek(seconds); }
  function pick(mode: Mode) { stopGuide(); setMode(mode); setView(v=>({...v,location:false})); }
  function zoom(ratio:number) { setIntro(false); setView(v=>({...v,location:false,zoom:clamp(v.zoom*ratio,.68,2.1)})); }

  useEffect(() => {
    const update = () => {
      setReduced(motion.matches);
      if (motion.matches) { setPlaying(false); setDisplay(time.current); setIntro(false); setView(normalView); }
    };
    motion.addEventListener('change',update);
    return () => motion.removeEventListener('change',update);
  },[]);
  useEffect(() => {
    if (!intro || !ready) return;
    const timer = setTimeout(() => { setView(normalView); setIntro(false); },1300);
    return () => clearTimeout(timer);
  },[intro,ready]);
  useEffect(() => {
    if (!playing || !ready || intro) return;
    let frame = 0, previous:number|null = null, lastDisplay=0;
    const tick = (now:number) => {
      if (document.hidden) return;
      if (previous !== null) {
        let next = time.current + (now - previous) / 1000;
        const active = playback.current;
        if (typeof active === 'object') {
          while (next >= guide[active.step].duration) {
            if (active.step === guide.length - 1) {
              playback.current = 'loop';
              seek(guide[active.step].duration);
              setPlaying(false);
              return;
            }
            next -= guide[active.step].duration;
            active.step++;
            const clip = guide[active.step];
            setMode(clip.mode);
            setElectrical(clip.electrical);
          }
        } else if (active === 'replay') {
          const [start, end] = REPLAY_RANGE;
          next = start + (next - start) % (end - start);
        } else {
          next %= LOOP_SECONDS;
        }
        time.current=next;
        if (now-lastDisplay >= 48) { setDisplay(time.current); lastDisplay=now; }
      }
      previous=now; frame=requestAnimationFrame(tick);
    };
    const syncVisibility = () => {
      cancelAnimationFrame(frame);
      previous = null;
      if (!document.hidden) frame = requestAnimationFrame(tick);
    };
    syncVisibility();
    document.addEventListener('visibilitychange',syncVisibility);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange',syncVisibility);
    };
  },[playing,ready,intro,seek]);
  useEffect(()=>{
    const el=scene.current;
    const wheel=(e:WheelEvent)=>{ e.preventDefault(); zoom(Math.exp(-clamp(e.deltaY,-140,140)*.0016)); };
    el?.addEventListener('wheel',wheel,{passive:false});
    return ()=>el?.removeEventListener('wheel',wheel);
  },[]);

  function startGuide() {
    setIntro(false);
    playback.current = { step: 0 };
    setMode(guide[0].mode);
    setElectrical(guide[0].electrical);
    setView(normalView);
    seek(0);
    setPlaying(true);
  }

  function playPair() {
    setIntro(false);
    playback.current = 'replay';
    setMode('affected');
    setView(normalView);
    seek(REPLAY_RANGE[0]);
    setPlaying(true);
  }

  function togglePlayback() {
    setIntro(false);
    if (playing) setDisplay(time.current);
    setPlaying(!playing);
  }
  const variants:RhythmVariant[] = mode === 'both' ? ['healthy','affected'] : [mode];
  return <main className="workbench">
    <header className="topbar"><div className="brand"><Activity aria-hidden="true" size={25}/> Vitruvian</div>{query.has('atlas') ? <a href="./#atlas/arrhythmia">Hastalık Atlası</a> : <span>Kalp ve ritim</span>}</header>
    <div className="heading"><h1>Atriyal fibrilasyon</h1><span lang="la">Fibrillatio atriorum</span></div>
    <p className="question">Kulakçığın düzensizliği karıncığa nasıl yansıyor?</p>
    <section className="desk" aria-label="Dört boşluklu model ve inceleme denetimleri">
      <section className="specimen" aria-label="Kalp modeli">
        <div className="modebar" aria-label="Karşılaştırma görünümü">{(Object.keys(labels) as Mode[]).map(k=>
          <button key={k} aria-pressed={mode===k} onClick={()=>pick(k)}>{labels[k]}</button>)}</div>
        <div className={'stage '+(mode==='both'?'paired':'')} ref={scene} tabIndex={0}
          aria-label="Kalp kesiti. Sürükleyerek veya yön tuşlarıyla döndürün. Tekerlekle yakınlaştırın."
          onPointerDown={e=>{if(e.button!==0) return; drag.current={x:e.clientX,y:e.clientY,id:e.pointerId}; e.currentTarget.setPointerCapture(e.pointerId);}}
          onPointerUp={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}}
          onPointerMove={e=>{const last=drag.current;if(!last || last.id!==e.pointerId)return;
            const dx=e.clientX-last.x,dy=e.clientY-last.y; last.x=e.clientX;last.y=e.clientY;
            setIntro(false); setView(v=>({...v,location:false,yaw:v.yaw+dx*.009,pitch:clamp(v.pitch+dy*.008,-1.2,1.2)}));}}
          onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
            e.preventDefault();setIntro(false);if(e.key==='Home')setView(normalView);
            else setView(v=>({...v,location:false,yaw:v.yaw+(e.key==='ArrowLeft'?-.16:e.key==='ArrowRight'?.16:0),pitch:clamp(v.pitch+(e.key==='ArrowUp'?-.12:e.key==='ArrowDown'?.12:0),-1.2,1.2)}));}}>
          {variants.map(v=><div className="pane" key={v}>
            <PreviewScene view={view} variant={v} time={time} electrical={electrical} reduced={reduced} onReady={onReady}
              anchor={showLabels ? anchor : null}/>
            {mode==='both' && <span className="pane-name">{labels[v]}</span>}
          </div>)}
        </div>
        <div className="viewbar"><button onClick={()=>{setIntro(false);setView({...normalView,location:!view.location});}}><Box size={16}/>{view.location?'Kesite yaklaş':'Vücuttaki yeri'}</button>
          <div className="iconrow"><button title="Uzaklaştır" aria-label="Uzaklaştır" onClick={()=>zoom(.88)}><Minus/></button><button title="Yakınlaştır" aria-label="Yakınlaştır" onClick={()=>zoom(1.14)}><Plus/></button>
          <button title="Ön açıya dön" aria-label="Ön açıya dön" onClick={()=>{setIntro(false);setView(normalView);}}><RotateCcw/></button></div></div>
      </section>
      <aside className="settings">
        <section><h2>Görüntü katmanları</h2>
          <button className="toggle" aria-pressed={electrical} onClick={()=>{stopGuide();setElectrical(!electrical);}}><Layers2/>Elektriksel uyarılar<span className="switch"/></button>
          <button className="toggle" aria-pressed={showLabels} onClick={()=>{setShowLabels(!showLabels);setAnchor(anchor??0);}}><Eye/>Anatomi etiketleri<span className="switch"/></button>
          {showLabels && <div className="anatomy-list">{anchors.map((a,i)=><button key={a.id} aria-pressed={anchor===i} onClick={()=>setAnchor(i)}>{a.label}</button>)}</div>}
        </section>
        <section><h2>Atımı incele</h2><button className="action" onClick={startGuide}><Play/>Çekim sırasını izle</button><button className="action" onClick={playPair}><RotateCcw/>Kısa ve uzun doluşu tekrarla</button>
          <div className="phases"><button onClick={()=>manual(.83)}>Sistol</button><button onClick={()=>manual(1.24)}>Diyastol</button></div>
        </section>
        <details><summary>Model notları</summary><p>Sağ ve sol hastaya aittir. İki dizi, aynı ortalama hızda sekizer karıncık atımı içerir. Oynatma yarı hızdadır. Işıklı izler uyarının yönünü gösterir.</p>
          <p>Sinüs ritminde önce kulakçıklar birlikte kasılır. Fibrilasyonda küçük bölgeler ayrı ayrı hareket eder. AV düğümünden geçen uyarılar karıncıklarda bir bütün olarak kasılma başlatır.</p>
          <a href="https://www.heart.org/en/health-topics/atrial-fibrillation/why-atrial-fibrillation-af-or-afib-matters/">American Heart Association</a></details>
      </aside>
    </section>
    <section className="transport"><div className="transport-head"><h2>Atım zamanlaması</h2><output>{stamp(display)} / {stamp(LOOP_SECONDS)} sn</output></div>
      <div className="scrub"><button className="play" aria-label={playing?'Duraklat':'Oynat'} onClick={togglePlayback}>{playing?<Pause/>:<Play/>}</button>
        <button aria-label="Bir kare ilerlet" title="Bir kare ilerlet" onClick={()=>manual((time.current+1/24)%LOOP_SECONDS)}><StepForward/></button>
        <input type="range" aria-label="Model zamanı" min="0" max={LOOP_SECONDS} step=".001" value={display} onChange={e=>manual(Number(e.target.value))}/></div>
      <BeatStrip variant="healthy"/><BeatStrip variant="affected"/>
    </section>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Preview/>);
