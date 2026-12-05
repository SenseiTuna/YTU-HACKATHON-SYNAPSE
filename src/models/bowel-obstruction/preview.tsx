import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useThree } from '@react-three/fiber';
import { OrthographicCamera } from 'three';
import { Focus, Layers, Minus, Pause, Play, Plus, RotateCcw, ScanLine } from 'lucide-react';
import { Model } from './Model';
import './preview.css';

type View = 'organ' | 'section';
type Variant = 'healthy' | 'mechanical' | 'ileus';
type Clock = 'transport' | 'accumulation';
type Frame = { view: View; variant: Variant; phase: number; accumulation: number };
const query = new URLSearchParams(location.search);
const blind = query.get('blind') === '1';
const inline = query.get('inline') === '1';
const clamp = (n: number, low=0, high=1) => Math.max(low,Math.min(high,n));
const variants: Record<Variant,string> = {healthy:'Sağlıklı',mechanical:'Mekanik tıkanıklık',ileus:'Paralitik ileus'};
const duration = {transport:5,accumulation:6};
const home = {yaw:0,pitch:0,zoom:1};
function patchFrame(f: Frame, update: Partial<Frame>): Frame {
  return {
    view: update.view === 'organ' || update.view === 'section' ? update.view : f.view,
    variant: update.variant === 'healthy' || update.variant === 'mechanical' || update.variant === 'ileus' ? update.variant : f.variant,
    phase: Number.isFinite(update.phase) ? clamp(update.phase!) : f.phase,
    accumulation: Number.isFinite(update.accumulation) ? clamp(update.accumulation!) : f.accumulation,
  };
}
const opening = patchFrame({view:inline ? 'section' : 'organ',variant:'mechanical',phase:0,accumulation:0},{
  view:query.get('view') as View,variant:query.get('variant') as Variant,
  phase:Number(query.get('phase')),accumulation:Number(query.get('accumulation')),
});

function Framing({view,labels,zoom}: {view:View; labels:boolean; zoom:number}) {
  const {size,camera,invalidate} = useThree();
  useLayoutEffect(() => {
    const lens = camera as OrthographicCamera;
    const [width,height] = view === 'organ' ? [3.65,3.6] : [4.05,2.85];
    lens.zoom = Math.min(size.width/width,size.height/height) * zoom / (labels ? 1.17 : 1);
    lens.updateProjectionMatrix();
    invalidate();
  },[view,labels,zoom,size.width,size.height,camera,invalidate]);
  return null;
}

function App() {
  const [frame,setFrame] = useState(opening);
  const [pose,setPose] = useState(home);
  const [labels,setLabels] = useState(false);
  const [playback,setPlayback] = useState<Clock|'paused'>(() => inline && !blind && opening.view === 'section' && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'transport' : 'paused');
  const lastClock = useRef<Clock>('transport');
  const stage = useRef<HTMLDivElement>(null);
  const pointer = useRef<{id:number;x:number;y:number}|null>(null);
  const adjustZoom = useCallback((factor:number)=>setPose(p=>({...p,zoom:clamp(p.zoom*factor,.64,2.5)})),[]);

  useEffect(() => {
    function seek(e: Event) {
      const update = (e as CustomEvent<Partial<Frame>>).detail;
      if (!update) return;
      setPlayback('paused'); setFrame(f=>patchFrame(f,update));
    }
    const el = stage.current;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const motionChange = () => { if (media.matches) setPlayback('paused'); };
    const wheel = (e: WheelEvent) => { e.preventDefault(); adjustZoom(Math.exp(-clamp(e.deltaY,-200,200)*.002)); };
    window.addEventListener('vitruvian-frame',seek);
    el?.addEventListener('wheel',wheel,{passive:false});
    media.addEventListener('change',motionChange);
    return () => {
      window.removeEventListener('vitruvian-frame',seek);
      el?.removeEventListener('wheel',wheel);
      media.removeEventListener('change',motionChange);
    };
  },[adjustZoom]);
  useEffect(() => {
    if (playback === 'paused') return;
    let id = 0, previous: number|null = null;
    const field = playback==='transport' ? 'phase' : 'accumulation';
    const seconds = duration[playback];
    const resetTime = () => { previous = null; };
    function tick(now:number) {
      const dt = previous === null || document.hidden ? 0 : (now-previous)/1000;
      previous = now;
      setFrame(f=>({...f,[field]:Math.min(1,f[field]+dt/seconds)}));
      id=requestAnimationFrame(tick);
    }
    document.addEventListener('visibilitychange',resetTime);
    id=requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener('visibilitychange',resetTime);
    };
  },[playback]);
  useEffect(() => {
    if ((playback==='transport' && frame.phase===1) || (playback==='accumulation' && frame.accumulation===1)) setPlayback('paused');
  },[playback,frame.phase,frame.accumulation]);

  function choose(variant?:Variant) {
    setPlayback('paused'); lastClock.current='transport';
    if (!variant || frame.view==='organ') setPose(home);
    setFrame(f=>({...f,view:variant?'section':'organ',variant:variant??f.variant}));
  }
  function startClock(clock:Clock,restart:boolean) {
    lastClock.current=clock;
    const field = clock==='transport' ? 'phase' : 'accumulation';
    setFrame(f=>({...f,view:'section',variant:clock==='accumulation'?'mechanical':f.variant,
      [field]:restart || f[field]===1 ? 0 : f[field]}));
    setPlayback(clock);
  }
  function play() {
    if (playback!=='paused') {setPlayback('paused');return;}
    const resumeAccumulation = lastClock.current==='accumulation' && frame.accumulation<1;
    startClock(resumeAccumulation?'accumulation':'transport',false);
  }
  function scrub(field:'phase'|'accumulation',v:number) {
    setPlayback('paused'); lastClock.current='transport';
    setFrame(f=>({...f,view:'section',variant:field==='accumulation'?'mechanical':f.variant,[field]:clamp(v)}));
  }
  const canvas = <div className="stage" tabIndex={0} ref={stage} data-view={frame.view}
    data-variant={frame.variant} data-phase={frame.phase} data-accumulation={frame.accumulation}
    data-playback={playback} data-yaw={pose.yaw} data-zoom={pose.zoom}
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
      else if (e.key.startsWith('Arrow')) setPose(p=>({...p,yaw:p.yaw+(e.key==='ArrowLeft'?-.12:e.key==='ArrowRight' ? .12 : 0),pitch:clamp(p.pitch+(e.key==='ArrowDown' ? .12 : e.key==='ArrowUp' ? -.12 : 0),-1.35,1.35)}));
      else return;
      e.preventDefault();
    }}>
    <Canvas orthographic frameloop="demand" camera={{position:[0,0,10],near:.1,far:50}} dpr={[1,1.5]} gl={{alpha:true,antialias:true}}
      fallback={<p>3B görünüm için WebGL desteği gerekir.</p>}>
      <Framing view={frame.view} labels={labels && !blind} zoom={pose.zoom}/>
      <ambientLight intensity={.72}/><hemisphereLight args={['#d7fff6','#5d518e',1]}/>
      <directionalLight position={[-3,4,5]} intensity={2.15} color="#e8fff6"/>
      <directionalLight position={[4,-1,2]} intensity={.9} color="#a6baff"/>
      <group rotation={[pose.pitch,pose.yaw,0,'YXZ']}><Model {...frame} labels={labels && !blind}/></group>
    </Canvas>
  </div>;
  if (blind) return <main className="blind">{canvas}</main>;
  return <main className={inline?'viewer inline':'viewer'}>
    {!inline && <header><span className="brand"><ScanLine size={20}/>Vitruvian</span><h1>İnce bağırsakta geçiş</h1>
      <p>İçerik belirli bir noktada mı takılıyor, yoksa ileri taşıyan kasılmalar mı azalmış?</p></header>}
    <div className="topline"><nav aria-label="Görünüm">
      <button aria-pressed={frame.view==='organ'} onClick={()=>choose()}>Karın</button>
      {(Object.keys(variants) as Variant[]).map(v=><button key={v} aria-pressed={frame.view==='section' && frame.variant===v} onClick={()=>choose(v)}>{variants[v]}</button>)}
    </nav><label className="toggle"><input type="checkbox" checked={labels} onChange={e=>setLabels(e.target.checked)}/>Etiketler</label></div>
    {canvas}
    <div className="transport"><div>
      <button className="primary" onClick={play}>{playback==='paused'?<Play size={16}/>:<Pause size={16}/>} {playback==='paused'?'Oynat':'Duraklat'}</button>
      <button aria-label="Yeniden başlat" title="Yeniden başlat" onClick={()=>startClock(lastClock.current,true)}><RotateCcw size={17}/></button>
    </div><div>
      <button aria-label="Uzaklaştır" onClick={()=>adjustZoom(1/1.15)}><Minus size={16}/></button>
      <button aria-label="Kamerayı sıfırla" onClick={()=>setPose(home)}><Focus size={16}/></button>
      <button aria-label="Yakınlaştır" onClick={()=>adjustZoom(1.15)}><Plus size={16}/></button>
    </div></div>
    <section className="clocks" aria-label="Zaman çizelgeleri">
      <label>Geçiş evresi <span>{frame.phase===1?'Son görünüm':frame.phase===0?'Başlangıç':'İlerleme'}</span>
        <input aria-label="Geçiş evresi" type="range" min="0" max="1" step=".005" value={frame.phase} onChange={e=>scrub('phase',+e.target.value)}/></label>
      <div className="accumulation-clock"><label htmlFor="accumulation">Gaz ve sıvı birikimi</label>
        <button type="button" onClick={()=>startClock('accumulation',frame.accumulation===1)}><Layers size={14}/>Birikimi izle</button>
        <input id="accumulation" aria-label="Gaz ve sıvı birikimi" type="range" min="0" max="1" step=".005" value={frame.accumulation} onChange={e=>scrub('accumulation',+e.target.value)}/></div>
    </section>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
