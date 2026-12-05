import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useThree } from '@react-three/fiber';
import { OrthographicCamera } from 'three';
import { Focus, Minus, Pause, Play, Plus, RotateCcw, ScanLine } from 'lucide-react';
import { Model } from './Model';
import './preview.css';

type Region = 'lumbar' | 'cervical';
type View = 'sagittal' | 'axial' | 'distribution';
type Variant = 'healthy' | 'affected';
type Frame = {region:Region; view:View; variant:Variant; phase:number};
const query = new URLSearchParams(location.search);
const blind = query.get('blind')==='1';
const inline = query.get('inline')==='1';
const home = {yaw:0,pitch:0,zoom:1};
const clamp = (n:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
const views: View[] = ['sagittal','axial','distribution'];
const names: Record<View,string> = {sagittal:'Sagittal',axial:'Aksiyel',distribution:'Dağılım'};
const regions: Record<Region,string> = {lumbar:'Bel (L4–L5)',cervical:'Boyun (C5–C6)'};
const variants: Record<Variant,string> = {healthy:'Sağlıklı',affected:'Hernili'};
const durationSeconds = 9;
const stageProgress = (f:Frame) => (views.indexOf(f.view)+f.phase)/views.length;
function tourPosition(progress:number): Pick<Frame,'view'|'phase'> {
  const position=clamp(progress)*views.length;
  const i=Math.min(views.length-1,Math.floor(position));
  return {view:views[i],phase:position-i};
}
function patchFrame(f:Frame,u:Partial<Frame>):Frame {
  return {
    region:u.region==='lumbar' || u.region==='cervical' ? u.region : f.region,
    view:u.view && views.includes(u.view) ? u.view : f.view,
    variant:u.variant==='healthy' || u.variant==='affected' ? u.variant : f.variant,
    phase:Number.isFinite(u.phase) ? clamp(u.phase!) : f.phase,
  };
}
const initial = patchFrame({region:'lumbar',view:'sagittal',variant:'affected',phase:0},{
  region:query.get('region') as Region,view:query.get('view') as View,
  variant:query.get('variant') as Variant,phase:Number(query.get('phase')),
});

function Framing({view,labels,zoom}: {view:View; labels:boolean; zoom:number}) {
  const {size,camera,invalidate}=useThree();
  useLayoutEffect(()=>{
    const lens=camera as OrthographicCamera;
    const spans:Record<View,[number,number]>={sagittal:[3.12,3.68],axial:[3.72,2.86],distribution:[2.53,3.78]};
    const [w,h]=spans[view];
    lens.zoom=Math.min(size.width/w,size.height/h)*zoom/(labels?1.15:1);
    lens.updateProjectionMatrix();
    invalidate();
  },[view,labels,zoom,size.width,size.height,camera,invalidate]);
  return null;
}

function App() {
  const [frame,setFrame]=useState(initial);
  const [pose,setPose]=useState(home);
  const [labels,setLabels]=useState(false);
  const [playing,setPlaying]=useState(() => inline && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const stage=useRef<HTMLDivElement>(null);
  const pointer=useRef<{id:number;x:number;y:number}|null>(null);
  const adjustZoom=useCallback((factor:number)=>setPose(p=>({...p,zoom:clamp(p.zoom*factor,.64,2.5)})),[]);
  const progress=stageProgress(frame);

  useEffect(()=>{
    function seek(event:Event) {
      const update=(event as CustomEvent<Partial<Frame>>).detail;
      if (!update) return;
      setPlaying(false);setFrame(f=>patchFrame(f,update));
    }
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const motionChange=()=>{if(media.matches) setPlaying(false);};
    const el=stage.current;
    const wheel=(e:WheelEvent)=>{e.preventDefault();adjustZoom(Math.exp(-clamp(e.deltaY,-200,200)*.002));};
    window.addEventListener('vitruvian-frame',seek);
    media.addEventListener('change',motionChange);
    el?.addEventListener('wheel',wheel,{passive:false});
    return ()=>{
      window.removeEventListener('vitruvian-frame',seek);
      media.removeEventListener('change',motionChange);
      el?.removeEventListener('wheel',wheel);
    };
  },[adjustZoom]);
  useEffect(()=>{
    if(!playing) return;
    let id=0,previous:number|null=null;
    const resetTime=()=>{previous=null;};
    function step(now:number) {
      const elapsed=previous===null || document.hidden ? 0 : (now-previous)/1000;
      previous=now;
      setFrame(f=>({...f,...tourPosition(stageProgress(f)+elapsed/durationSeconds)}));
      id=requestAnimationFrame(step);
    }
    document.addEventListener('visibilitychange',resetTime);
    id=requestAnimationFrame(step);
    return ()=>{
      cancelAnimationFrame(id);
      document.removeEventListener('visibilitychange',resetTime);
    };
  },[playing]);
  useEffect(()=>{if(playing && progress===1) setPlaying(false);},[playing,progress]);

  function chooseRegion(region:Region) {
    setPlaying(false);setPose(home);setFrame(f=>({...f,region,view:'sagittal',phase:0}));
  }
  function chooseView(view:View) {
    setPlaying(false);setPose(home);setFrame(f=>({...f,view,phase:view==='sagittal'?0:1}));
  }
  function play(restart=false) {
    if(playing && !restart) {setPlaying(false);return;}
    if(restart || progress===1) {
      setPose(home);setFrame(f=>({...f,view:'sagittal',phase:0}));
    }
    setPlaying(true);
  }
  function scrub(value:number) {
    setPlaying(false);setFrame(f=>({...f,...tourPosition(value)}));
  }
  const canvas=<div className="stage" ref={stage} tabIndex={0} data-region={frame.region} data-view={frame.view}
    data-variant={frame.variant} data-phase={frame.phase} data-progress={progress} data-playback={playing?'playing':'paused'}
    data-yaw={pose.yaw} data-zoom={pose.zoom}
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
  if(blind) return <main className="blind">{canvas}</main>;
  return <main className={inline?'viewer inline':'viewer'}>
    {!inline && <header><span className="brand"><ScanLine size={20}/>Vitruvian</span><h1>Disk ve sinir kökü</h1>
      <p>Diskin taşan bölümü hangi sinir köküyle karşılaşıyor ve yakınma hangi ekstremitede hissedilebilir?</p></header>}
    <section className="choices" aria-label="Örnek seçimi">
      <div role="group" aria-label="Omurga bölgesi">{(Object.keys(regions) as Region[]).map(r=>
        <button key={r} aria-pressed={frame.region===r} onClick={()=>chooseRegion(r)}>{regions[r]}</button>)}</div>
      <div role="group" aria-label="Karşılaştırma">{(Object.keys(variants) as Variant[]).map(v=>
        <button key={v} aria-pressed={frame.variant===v} onClick={()=>{setPlaying(false);setFrame(f=>({...f,variant:v}));}}>{variants[v]}</button>)}</div>
    </section>
    <div className="topline"><nav aria-label="Kesit ve dağılım">{views.map(view=>
      <button key={view} aria-pressed={frame.view===view} onClick={()=>chooseView(view)}>{names[view]}</button>)}</nav>
      <label className="toggle"><input type="checkbox" checked={labels} onChange={e=>setLabels(e.target.checked)}/>Etiketler</label></div>
    {canvas}
    <div className="transport"><div>
      <button className="primary" onClick={()=>play()}>{playing?<Pause size={16}/>:<Play size={16}/>} {playing?'Duraklat':'Oynat'}</button>
      <button aria-label="Yeniden başlat" title="Yeniden başlat" onClick={()=>play(true)}><RotateCcw size={17}/></button>
    </div><div>
      <button aria-label="Uzaklaştır" onClick={()=>adjustZoom(1/1.15)}><Minus size={16}/></button>
      <button aria-label="Kamerayı sıfırla" onClick={()=>setPose(home)}><Focus size={16}/></button>
      <button aria-label="Yakınlaştır" onClick={()=>adjustZoom(1.15)}><Plus size={16}/></button>
    </div></div>
    <section className="clocks" aria-label="Tur zaman çizelgesi">
      <label>Çekim evresi<span>{names[frame.view]}{progress===1?' sonu':''}</span>
        <input aria-label="Çekim evresi" type="range" min="0" max="1" step=".001" value={progress} onChange={e=>scrub(+e.target.value)}/></label>
    </section>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
