import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Group, OrthographicCamera, Vector3 } from 'three';
import { Focus, Minus, Pause, Play, Plus, RotateCcw, ScanLine } from 'lucide-react';
import { Model } from './Model';
import './preview.css';

type View = 'organ' | 'motion' | 'sensation';
type Variant = 'healthy' | 'affected' | 'pair';
type Frame = {view: View; variant: Variant; motion: number; sensation: number};
type Seek = Partial<Frame> & {phase?: number};
const query = new URLSearchParams(location.search);
const blind = query.get('blind') === '1';
const inline = query.get('inline') === '1';
const clamp = (n: number, low = 0, high = 1) => Math.max(low, Math.min(high,n));
const views: Record<View,string> = {organ:'Kolon',motion:'Hareket',sensation:'Duyum'};
const seconds = {motion:5,sensation:4};
const home = { yaw: 0, pitch: 0, zoom: 1 };
const cleanView = (s: unknown) => s === 'organ' || s === 'motion' || s === 'sensation' ? s : undefined;
const cleanVariant = (s: unknown) => s === 'pair' || s === 'healthy' || s === 'affected' ? s : undefined;
const queryValue = (name: string) => Number(query.get(name)) || 0;

function mergeFrame(p: Frame, change: Seek): Frame {
  const view = cleanView(change.view) ?? p.view;
  const frame = { view, variant: cleanVariant(change.variant) ?? p.variant,
    motion: Number.isFinite(change.motion) ? clamp(change.motion!) : p.motion,
    sensation: Number.isFinite(change.sensation) ? clamp(change.sensation!) : p.sensation };
  if (view !== 'organ' && Number.isFinite(change.phase)) frame[view] = clamp(change.phase!);
  return frame;
}
const initial = mergeFrame({view:inline ? 'motion' : 'organ',variant:'pair',motion:0,sensation:0}, {
  view:cleanView(query.get('view')), variant:cleanVariant(query.get('variant')),
  motion:queryValue('motion'),sensation:queryValue('sensation'),
  phase:query.has('phase') ? queryValue('phase') : undefined,
});

function Framing({view,single,labels,zoom}: {view:View; single:boolean; labels:boolean; zoom:number}) {
  const {size, camera, invalidate} = useThree();
  useLayoutEffect(() => {
    const lens = camera as OrthographicCamera;
    const width = view==='organ' ? 3.6 : view==='motion' ? (single?1.85:3.6) : (single?2.1:3.95);
    const height = view==='organ' ? 3.6 : 3.5;
    lens.zoom = Math.min(size.width / width,size.height / height) * zoom / (labels ? 1.17 : 1);
    lens.updateProjectionMatrix();
    invalidate();
  },[size.width,size.height,view,single,labels,zoom,camera,invalidate]);
  return null;
}

function CaptionPositions({rig, captions, spacing}: {
  rig: RefObject<Group|null>; captions: RefObject<HTMLDivElement|null>; spacing: number;
}) {
  const point = useMemo(()=>new Vector3(),[]);
  useFrame(({camera,size})=>{
    if (!rig.current || !captions.current) return;
    const positions = [-spacing,spacing].map(x=>{
      point.set(x,0,0);
      rig.current!.localToWorld(point).project(camera);
      return clamp((point.x+1)*size.width/2,50,size.width-50);
    });
    const elements = captions.current.children;
    for (let i=0;i<elements.length;i++) {
      (elements[i] as HTMLElement).style.left = positions[i]+'px';
    }
    captions.current.dataset.overlap = String(Math.abs(positions[1]-positions[0]) < 100);
  });
  return null;
}

function App() {
  const [state,setState] = useState<Frame>(initial);
  const [pose,setPose] = useState(home);
  const [labels,setLabels] = useState(false);
  const [playing,setPlaying] = useState(() => inline && !blind && initial.view !== 'organ' && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const stage = useRef<HTMLDivElement>(null);
  const rig = useRef<Group>(null);
  const captions = useRef<HTMLDivElement>(null);
  const paired = !blind && state.variant==='pair' && state.view!=='organ';
  const pointer = useRef<{id:number;x:number;y:number}|null>(null);
  const adjustZoom = useCallback((factor:number) => setPose(p=>({...p,zoom:clamp(p.zoom*factor,.64,2.5)})),[]);
  const active = state.view==='sensation' ? 'sensation' : 'motion';
  const phase = state.view==='organ' ? 0 : state[active];
  const sliderTitle = active==='motion' ? 'Hareket evresi' : 'Duyum evresi';

  useEffect(() => {
    function seek(event:Event) {
      const change = (event as CustomEvent<Seek>).detail;
      if (!change) return;
      setPlaying(false); setState(p=>mergeFrame(p,change));
    }
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const onPreference = () => { if (preference.matches) setPlaying(false); };
    const el = stage.current;
    const wheel = (e:WheelEvent) => { e.preventDefault();adjustZoom(Math.exp(-clamp(e.deltaY,-200,200)*.002)); };
    window.addEventListener('vitruvian-frame',seek);
    preference.addEventListener('change',onPreference);
    el?.addEventListener('wheel',wheel,{passive:false});
    return () => {
      window.removeEventListener('vitruvian-frame',seek);
      preference.removeEventListener('change',onPreference);
      el?.removeEventListener('wheel',wheel);
    };
  },[adjustZoom]);

  useEffect(() => {
    if (!playing) return;
    let id = 0;
    let previous: number | null = null;
    const resetTime = () => { previous = null; };
    function step(now:number) {
      const dt = previous === null || document.hidden ? 0 : (now-previous)/1000;
      previous = now;
      setState(p=>({...p,[active]:Math.min(1,p[active]+dt/seconds[active])}));
      id=requestAnimationFrame(step);
    }
    document.addEventListener('visibilitychange',resetTime);
    id=requestAnimationFrame(step);
    return ()=>{
      cancelAnimationFrame(id);
      document.removeEventListener('visibilitychange',resetTime);
    };
  },[playing,active]);
  useEffect(()=>{if (playing && phase===1) setPlaying(false);},[phase,playing]);

  function choose(view:View) {
    setPlaying(false);setPose(home);setState(p=>({...p,view}));
  }
  function start(restart=false) {
    if (playing && !restart) { setPlaying(false); return; }
    setState(p=>({...p,view:active,[active]:restart || p[active]===1 ? 0 : p[active]}));
    if(restart) setPose(home);
    setPlaying(true);
  }
  function scrub(value:number) {
    setPlaying(false);setState(p=>({...p,view:active,[active]:clamp(value)}));
  }
  const canvas = <div className="stage" tabIndex={0} ref={stage} data-view={state.view}
    data-motion={state.motion} data-sensation={state.sensation} data-phase={phase} data-variant={state.variant}
    data-playback={playing?'playing':'paused'} data-yaw={pose.yaw} data-zoom={pose.zoom}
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
      fallback={<p>Bu görünüm için WebGL desteği gerekir.</p>}>
      <Framing view={state.view} single={state.variant!=="pair"} labels={labels && !blind} zoom={pose.zoom}/>
      <ambientLight intensity={.72}/><hemisphereLight args={['#d7fff6','#5d518e',1]}/>
      <directionalLight position={[-3,4,5]} intensity={2.15} color="#e8fff6"/>
      <directionalLight position={[4,-1,2]} intensity={.9} color="#a6baff"/>
      <group ref={rig} rotation={[pose.pitch,pose.yaw,0,'YXZ']}><Model view={state.view} phase={phase} variant={state.variant} labels={labels && !blind}/></group>
      {paired && <CaptionPositions rig={rig} captions={captions} spacing={state.view === 'motion' ? .74 : .93}/>}
    </Canvas>
    {paired && <div ref={captions} className="sample-captions" aria-label="Karşılaştırılan örnekler">
      <span>Sağlıklı</span><span>İBS-K örneği</span>
    </div>}
  </div>;
  if (blind) return <main className="blind">{canvas}</main>;
  return <main className={inline?'viewer inline':'viewer'}>
    {!inline && <header><span className="brand"><ScanLine size={20}/>Vitruvian</span><h1>Kolonda hareket ve duyum</h1>
      <p>Açık bir bağırsak lümenindeki hareket ve algı nasıl değişebilir?</p></header>}
    <div className="topline"><nav aria-label="Görünüm">
      {(Object.keys(views) as View[]).map(view=><button key={view} aria-pressed={state.view===view} onClick={()=>choose(view)}>{views[view]}</button>)}
    </nav><label className="toggle"><input type="checkbox" checked={labels} onChange={e=>setLabels(e.target.checked)}/>Etiketler</label></div>
    {canvas}
    <div className="transport"><div>
      <button className="primary" onClick={()=>start()}>{playing?<Pause size={16}/>:<Play size={16}/>} {playing?'Duraklat':'Oynat'}</button>
      <button aria-label="Yeniden başlat" title="Yeniden başlat" onClick={()=>start(true)}><RotateCcw size={17}/></button>
    </div><div>
      <button aria-label="Uzaklaştır" onClick={()=>adjustZoom(1/1.15)}><Minus size={16}/></button>
      <button aria-label="Kamerayı sıfırla" onClick={()=>setPose(home)}><Focus size={16}/></button>
      <button aria-label="Yakınlaştır" onClick={()=>adjustZoom(1.15)}><Plus size={16}/></button>
    </div></div>
    <section className="clocks" aria-label="Evre seçimi">
      <label>{sliderTitle}<span>{phase===1?'Son görünüm':phase===0?'Başlangıç':active==='motion'?'İlerleme':'Duyusal iletim'}</span>
        <input aria-label={sliderTitle} type="range" min="0" max="1" step=".005" value={phase} onChange={e=>scrub(+e.target.value)}/></label>
    </section>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
