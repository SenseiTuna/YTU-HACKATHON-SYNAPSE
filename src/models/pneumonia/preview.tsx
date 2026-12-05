import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useThree } from '@react-three/fiber';
import { OrthographicCamera } from 'three';
import { Focus, Layers, Minus, Pause, Play, Plus, RotateCcw, ScanLine } from 'lucide-react';
import { Model } from './Model';
import './preview.css';

type View = 'organ' | 'micro';
type Frame = { view: View; phase: number; disease: number; perfusion: number };
type Playback = 'paused' | 'breath' | 'formation';
const query = new URLSearchParams(location.search);
const blind = query.get('blind') === '1';
const inline = query.get('inline') === '1';
const inlineCase = inline && !blind;
const autoplay = inlineCase && !matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (n: number, low = 0, high = 1) => Math.max(low, Math.min(high, n));
const value = (key: string, fallback: number) => query.has(key) && Number.isFinite(Number(query.get(key))) ? clamp(Number(query.get(key))) : fallback;
const initial: Frame = {view: query.get('view') === 'micro' || (inlineCase && !query.has('view')) ? 'micro' : 'organ', phase: value('phase', 0), disease: value('disease', autoplay ? 0 : 1), perfusion: value('perfusion', 0)};
const home = { yaw: 0, pitch: 0, zoom: 1 };
const breathSeconds = 5;
const formationSeconds = 6;
function breathPhase(phase: number) {
  if (phase === 0 || phase === 1) return 'Ekspirasyon sonu';
  if (phase === .5) return 'İnspirasyon sonu';
  return phase < .5 ? 'İnspirasyon' : 'Ekspirasyon';
}

function Framing({view, labels, zoom}: {view: View; labels: boolean; zoom: number}) {
  const {size, camera, invalidate} = useThree();
  useLayoutEffect(() => {
    const lens = camera as OrthographicCamera;
    const [w,h] = view === 'organ' ? [3.55,3.8] : [3.9,2.65];
    const margin = labels ? 1.22 : 1;
    lens.zoom = Math.min(size.width / w, size.height / h) * zoom / margin;
    lens.updateProjectionMatrix();
    invalidate();
  }, [size.width,size.height,view,labels,zoom,camera,invalidate]);
  return null;
}

function App() {
  const [frame,setFrame] = useState<Frame>(initial);
  const [pose,setPose] = useState(home);
  const [labels,setLabels] = useState(false);
  const [playback,setPlayback] = useState<Playback>(autoplay ? 'formation' : 'paused');
  const timeline = useRef<'breath'|'formation'>(inlineCase ? 'formation' : 'breath');
  const stage = useRef<HTMLDivElement>(null);
  const pointer = useRef<{id: number; x: number; y: number} | null>(null);
  const [animationKey, restartAnimation] = useState(0);
  const adjustZoom = useCallback((factor: number) => setPose(p => ({...p, zoom: clamp(p.zoom * factor,.64,2.5)})), []);

  useEffect(() => {
    function seek(e: Event) {
      const f = (e as CustomEvent<Partial<Frame>>).detail;
      if (!f) return;
      setPlayback('paused');
      setFrame(p => ({view: f.view === 'organ' || f.view === 'micro' ? f.view : p.view,
        phase: Number.isFinite(f.phase) ? clamp(f.phase!) : p.phase,
        disease: Number.isFinite(f.disease) ? clamp(f.disease!) : p.disease,
        perfusion: Number.isFinite(f.perfusion) ? clamp(f.perfusion!) : p.perfusion}));
    }
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const onPreference = () => { if (preference.matches) setPlayback('paused'); };
    const element = stage.current;
    const wheel = (e: WheelEvent) => { e.preventDefault(); adjustZoom(Math.exp(-clamp(e.deltaY,-200,200)*.002)); };
    window.addEventListener('vitruvian-frame',seek);
    preference.addEventListener('change',onPreference);
    element?.addEventListener('wheel',wheel,{passive:false});
    return () => {
      window.removeEventListener('vitruvian-frame',seek);
      preference.removeEventListener('change',onPreference);
      element?.removeEventListener('wheel',wheel);
    };
  }, [adjustZoom]);

  useEffect(() => {
    if (playback === 'paused') return;
    let id = 0;
    let then: number | null = null;
    function tick(now: number) {
      const dt = then === null || document.hidden ? 0 : (now-then)/1000;
      then = now;
      setFrame(p => ({...p, perfusion: (p.perfusion + dt/2.4) % 1,
        phase: playback === 'breath' ? (p.phase + dt/breathSeconds) % 1 : p.phase,
        disease: playback === 'formation' ? Math.min(1, p.disease + dt/formationSeconds) : p.disease}));
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    const reset = () => { then = null; };
    document.addEventListener('visibilitychange', reset);
    return () => { cancelAnimationFrame(id); document.removeEventListener('visibilitychange', reset); };
  }, [playback, animationKey]);
  useEffect(() => { if (playback === 'formation' && frame.disease >= 1) setPlayback('paused'); }, [playback,frame.disease]);

  function play() {
    if (playback !== 'paused') { setPlayback('paused'); return; }
    if (timeline.current === 'formation' && frame.disease === 1) timeline.current = 'breath';
    setFrame(p => ({...p,view:'micro'}));
    setPlayback(timeline.current);
  }
  function formation() {
    timeline.current = 'formation';
    setFrame(p => ({...p,view:'micro',phase:0,disease:0}));
    setPlayback('formation'); restartAnimation(k=>k+1);
  }
  function restart() {
    setFrame(p => ({...p,view:'micro',phase:0,perfusion:0,disease: timeline.current==='formation' ? 0 : p.disease}));
    setPose(home); setPlayback(timeline.current); restartAnimation(k=>k+1);
  }
  function choose(view: View) {
    setPlayback('paused'); setPose(home); setFrame(p=>({...p,view}));
  }
  function scrub(field:'phase'|'disease',n:number) {
    setPlayback('paused'); timeline.current = 'breath';
    setFrame(p=>({...p,view:'micro',[field]:n}));
  }
  const canvas = <div className="stage" ref={stage} data-view={frame.view} data-phase={frame.phase} data-disease={frame.disease}
    data-perfusion={frame.perfusion} data-playback={playback} data-yaw={pose.yaw} data-zoom={pose.zoom} tabIndex={0}
    aria-label="Üç boyutlu sahne. Yön tuşlarıyla döndürün, artı ve eksiyle yakınlaştırın."
    onPointerDown={e=>{pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);}}
    onPointerMove={e=>{const last=pointer.current;if (!last || last.id!==e.pointerId) return;
      const dx=e.clientX-last.x,dy=e.clientY-last.y;pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY};
      setPose(p=>({...p,yaw:p.yaw+dx*.009,pitch:clamp(p.pitch+dy*.009,-1.35,1.35)}));}}
    onLostPointerCapture={()=>{pointer.current=null;}}
    onKeyDown={e=>{
      if (e.key==='+' || e.key==='=') adjustZoom(1.1);
      else if (e.key==='-') adjustZoom(1/1.1);
      else if (e.key==='Home') setPose(home);
      else if (e.key.startsWith('Arrow')) setPose(p=>({...p,yaw:p.yaw+(e.key==='ArrowLeft'?-.12:e.key==='ArrowRight'?.12:0),pitch:clamp(p.pitch+(e.key==='ArrowDown'?.12:e.key==='ArrowUp'?-.12:0),-1.35,1.35)}));
      else return;
      e.preventDefault();
    }}>
    <Canvas orthographic frameloop="demand" camera={{position:[0,0,10],near:.1,far:50}} dpr={[1,1.5]} gl={{alpha:true,antialias:true}}
      fallback={<p>Bu görünüm için WebGL desteği gerekir.</p>}>
      <Framing view={frame.view} labels={labels && !blind} zoom={pose.zoom}/>
      <ambientLight intensity={.72}/><hemisphereLight args={['#d7fff6','#5d518e',1]}/>
      <directionalLight position={[-3,4,5]} intensity={2.15} color="#e8fff6"/>
      <directionalLight position={[4,-1,2]} intensity={.9} color="#a6baff"/>
      <group rotation={[pose.pitch,pose.yaw,0,'YXZ']}><Model {...frame} labels={labels && !blind}/></group>
    </Canvas>
  </div>;
  if (blind) return <main className="blind">{canvas}</main>;
  return <main className={inline?'viewer inline':'viewer'}>
    {!inline && <header><span className="brand"><ScanLine size={20}/>Vitruvian</span><h1>Alveoler konsolidasyon</h1>
      <p>Aynı nefeste komşu iki hava kesesinden biri neden daha az hava alıyor?</p></header>}
    <div className="topline"><nav aria-label="Görünüm">
      <button aria-pressed={frame.view==='organ'} onClick={()=>choose('organ')}>Akciğerler</button>
      <button aria-pressed={frame.view==='micro'} onClick={()=>choose('micro')}>Alveol kesiti</button>
    </nav><label className="toggle"><input type="checkbox" checked={labels} onChange={e=>setLabels(e.target.checked)}/>Etiketler</label></div>
    {canvas}
    <div className="transport"><div>
      <button className="primary" onClick={play}>{playback==='paused'?<Play size={16}/>:<Pause size={16}/>} {playback==='paused'?'Oynat':'Duraklat'}</button>
      <button aria-label="Yeniden başlat" title="Yeniden başlat" onClick={restart}><RotateCcw size={17}/></button>
    </div><div>
      <button aria-label="Uzaklaştır" onClick={()=>adjustZoom(1/1.15)}><Minus size={16}/></button>
      <button aria-label="Kamerayı sıfırla" onClick={()=>setPose(home)}><Focus size={16}/></button>
      <button aria-label="Yakınlaştır" onClick={()=>adjustZoom(1.15)}><Plus size={16}/></button>
    </div></div>
    <section className="clocks" aria-label="Zaman çizelgeleri">
      <label>Soluk evresi <span>{breathPhase(frame.phase)}</span>
        <input aria-label="Soluk evresi" type="range" min="0" max="1" step=".005" value={frame.phase} onChange={e=>scrub('phase',+e.target.value)}/></label>
      <div className="formation-clock"><label htmlFor="formation">Konsolidasyon</label><button type="button" onClick={formation}><Layers size={14}/>Konsolidasyonu izle</button>
        <input id="formation" aria-label="Konsolidasyon" type="range" min="0" max="1" step=".005" value={frame.disease} onChange={e=>scrub('disease',+e.target.value)}/></div>
    </section>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
