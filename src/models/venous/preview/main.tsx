import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Box, Eye, Focus, Info, Layers3, MapPin, Minus, Pause, Play, Plus, Rewind, Route } from 'lucide-react'
import '@fontsource-variable/space-grotesk/wght.css'
import { Scene, front, legend, type SceneMode } from './Scene'
import type { VenousSection } from '../VenousModel'
import './screen.css'

const query=new URLSearchParams(location.search)
const blind=query.has('prova')
const preference=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v))
const parsePhase=(raw:string|null,fallback:number)=>raw!==null && raw!=='' && Number.isFinite(Number(raw))
  ? clamp(Number(raw),0,1):fallback
const sceneParam=(raw:string|null):SceneMode|undefined=>raw==='ankle'||raw==='body'||raw==='pump'?raw:undefined
const initialMode=sceneParam(query.get('kesit')) ?? (blind||query.has('inline')||preference.matches?'pump':'body')
const phaseName=(p:number)=>p===0?'Adım başlangıcı':p===1?'Gevşeme sonu':p<=.5?'Kasılma':'Gevşeme'

function Preview() {
  const [mode,setMode]=useState<SceneMode>(initialMode)
  const [focus,setFocus]=useState<VenousSection>(initialMode==='ankle'?'ankle':'pump')
  const [phase,setPhase]=useState(()=>parsePhase(query.get('evre'),preference.matches&&!query.has('inline')?.76:0))
  const [playing,setPlaying]=useState(query.has('inline')&&initialMode!=='body'&&!preference.matches&&!query.has('evre'))
  const current=useRef(phase)
  const [view,setView]=useState(front)
  const [ready,setReady]=useState(false)
  const markReady=useCallback(()=>setReady(true),[])
  const [labels,setLabels]=useState(false)
  const [traces,setTraces]=useState(true)
  const [approach,setApproach]=useState(0)
  const [approaching,setApproaching]=useState(false)
  const interaction=useRef(false)
  const stage=useRef<HTMLDivElement>(null)
  const pointer=useRef<{x:number;y:number;view:typeof front}|null>(null)
  const seek=useCallback((p:number)=>{setPlaying(false);current.current=p;setPhase(p)},[])
  const changeMode=useCallback((next:SceneMode)=>{
    setPlaying(false);setApproaching(false);setApproach(0);setView(front);setMode(next)
    if(next!=='body')setFocus(next)
  },[])
  const approachTo=(next:VenousSection)=>{
    if(mode==='body'&&!preference.matches){setFocus(next);setApproaching(true)}
    else changeMode(next)
  }
  useEffect(()=>{
    if(!ready||initialMode!=='body'||blind||preference.matches||query.has('kesit'))return
    const timer=setTimeout(()=>{if(!interaction.current)setApproaching(true)},1700)
    return ()=>clearTimeout(timer)
  },[ready])
  useEffect(()=>{
    if(!approaching)return
    let id=0;const start=performance.now()
    const move=(now:number)=>{
      const t=clamp((now-start)/1000,0,1)
      setApproach(t*t*(3-2*t))
      if(t<1)id=requestAnimationFrame(move)
      else {changeMode(focus);if(focus==='pump'){current.current=0;setPhase(0);setPlaying(true)}}
    }
    id=requestAnimationFrame(move)
    return ()=>cancelAnimationFrame(id)
  },[approaching,changeMode,focus])
  useEffect(()=>{
    if(!playing||!ready)return
    let id=0,last:number|undefined
    const resetClock=()=>{last=undefined}
    const step=(now:number)=>{
      if(last!==undefined&&!document.hidden){
        current.current=Math.min(1,current.current+(now-last)/5400)
        setPhase(current.current)
      }
      last=now
      if(current.current>=1)setPlaying(false)
      else id=requestAnimationFrame(step)
    }
    id=requestAnimationFrame(step)
    document.addEventListener('visibilitychange',resetClock)
    return ()=>{cancelAnimationFrame(id);document.removeEventListener('visibilitychange',resetClock)}
  },[playing,ready])
  useEffect(()=>{
    const change=()=>{if(preference.matches){setApproaching(false);setApproach(0);setMode(m=>m==='body'?'pump':m);seek(.76)}}
    preference.addEventListener('change',change)
    return ()=>preference.removeEventListener('change',change)
  },[seek])
  // Hosts and recording tools can address exactly the same state as the manual scrubber.
  useEffect(()=>{
    const update=()=>{
      const hash=new URLSearchParams(location.hash.slice(1))
      const next=sceneParam(hash.get('kesit'))
      if(next)changeMode(next)
      if(hash.has('evre'))seek(parsePhase(hash.get('evre'),current.current))
    }
    update();window.addEventListener('hashchange',update)
    return ()=>window.removeEventListener('hashchange',update)
  },[changeMode,seek])
  useEffect(()=>{
    const field=stage.current
    if(!field||mode==='body')return
    const wheel=(event:WheelEvent)=>{event.preventDefault();setView(v=>({...v,zoom:clamp(v.zoom*Math.exp(-event.deltaY*.0016),.72,1.8)}))}
    field.addEventListener('wheel',wheel,{passive:false})
    return ()=>field.removeEventListener('wheel',wheel)
  },[mode])
  const play=()=>{
    if(playing){setPlaying(false);return}
    if(mode==='body')changeMode('pump')
    if(current.current===1){current.current=0;setPhase(0)}
    setPlaying(true)
  }
  const clickPhase=(p:number)=>{if(mode==='body')changeMode('pump');seek(p)}
  const zoom=(step:number)=>setView(v=>({...v,zoom:clamp(v.zoom+step,.72,1.8)}))
  const body=mode==='body'
  return <main className={blind?'workshop proof':'workshop'} data-mode={mode} data-phase={phase} data-ready={ready}
    onPointerDownCapture={()=>{interaction.current=true}} onKeyDownCapture={()=>{interaction.current=true}}>
    {!blind&&<>
      <header className="mast"><strong><Box size={23}/>Vitruvian</strong><span>Dolaşım atlası / Model atölyesi</span></header>
      <div className="heading"><h1>Kronik venöz yetersizlik</h1><p>Bir adımdaki geri kaçak ile ayak bileğindeki ödem nasıl ayrılır?</p></div>
      <nav className="modes" aria-label="Model görünümü">
        <button aria-pressed={body} onClick={()=>changeMode('body')}><MapPin/>Vücuttaki yeri</button>
        <button aria-pressed={mode==='pump'} onClick={()=>approachTo('pump')}><Route/>Baldır pompası</button>
        <button aria-pressed={mode==='ankle'} onClick={()=>approachTo('ankle')}><Layers3/>Ayak bileği</button>
      </nav>
    </>}
    <section className="viewer" aria-label="Karşılaştırma kesiti">
      {!blind&&<div className={'panels'+(body?' whole':'')}>{body?<h2>Hastanın sol bacağı · arkadan</h2>:<><h2>Sağlıklı</h2><h2>Derin venöz reflü</h2></>}</div>}
      <div className={'field'+(body?' whole':'')} ref={stage} tabIndex={blind?-1:0} aria-label="Sürükleyerek veya yön tuşlarıyla döndürün"
        onKeyDown={e=>{
          if(body||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return
          e.preventDefault()
          setView(v=>({...v,yaw:clamp(v.yaw+(e.key==='ArrowLeft'?-.10:e.key==='ArrowRight'?.10:0),-1.2,1.2),
            pitch:clamp(v.pitch+(e.key==='ArrowUp'?-.08:e.key==='ArrowDown'?.08:0),-.55,.55)}))
        }}
        onPointerDown={e=>{if(!body){e.currentTarget.setPointerCapture(e.pointerId);pointer.current={x:e.clientX,y:e.clientY,view}}}}
        onPointerMove={e=>{const p=pointer.current;if(p)setView({...p.view,yaw:clamp(p.view.yaw+(e.clientX-p.x)*.008,-1.2,1.2),pitch:clamp(p.view.pitch+(e.clientY-p.y)*.006,-.55,.55)})}}
        onLostPointerCapture={()=>{pointer.current=null}}>
        <Scene {...{mode,focus,approach,position:phase,view,traces,labels:labels&&!blind,onReady:markReady}}/>
      </div>
      {!blind&&<div className="viewbar"><span>{body?'Diz arkası ve ayak bileği':mode==='pump'?'Tek adım · uzunlamasına damar kesiti':'Uzun dönem · deri altı doku kesiti'}</span>
        <div className="tools">
          <button aria-label="Uzaklaştır" disabled={body||view.zoom<=.72} onClick={()=>zoom(-.18)}><Minus/></button>
          <button aria-label="Kadrajı sıfırla" disabled={body} onClick={()=>setView(front)}><Focus/></button>
          <button aria-label="Yakınlaştır" disabled={body||view.zoom>=1.8} onClick={()=>zoom(.18)}><Plus/></button>
        </div></div>}
    </section>
    {!blind&&<>
      {labels&&!body&&<ol className="key">{legend[mode].map(({name},i)=><li key={name}><b>{i+1}</b>{name}</li>)}</ol>}
      <section className="transport" aria-label="Kas pompası denetimleri">
        <button className="primary" onClick={play}>{playing?<Pause/>:<Play/>}{playing?'Duraklat':phase===1?'Adımı tekrarla':phase===0?'Adımı başlat':'Adımı sürdür'}</button>
        <div className="time"><label htmlFor="timeline">Kas pompası <strong>{phaseName(phase)}</strong></label>
          <input id="timeline" type="range" min="0" max="1000" value={Math.round(phase*1000)} aria-valuetext={phaseName(phase)} onChange={e=>clickPhase(Number(e.target.value)/1000)}/></div>
        <div className="stops"><button title="Adımı geri sar" aria-label="Adımı geri sar" onClick={()=>clickPhase(0)}><Rewind/></button>
          <button aria-pressed={phase===.32} onClick={()=>clickPhase(.32)}>Kasılma</button>
          <button aria-pressed={phase===.76} onClick={()=>clickPhase(.76)}>Gevşeme</button></div>
      </section>
      <div className="displaybar"><div><button aria-pressed={labels} disabled={body} onClick={()=>setLabels(!labels)}><Eye/>Etiketler</button>
        <button aria-pressed={traces} disabled={body} onClick={()=>setTraces(!traces)}><Route/>Akış izleri</button></div>
        <span>Sürükleyerek döndürün · tekerlekle yakınlaşın</span></div>
      {mode==='ankle'&&<section className="stepInset"><h2>Baldırdaki aynı adım</h2>
        <p>Adımı geri sararken üstteki uzun dönem kesitini izleyin.</p>
        <div className="inset"><Scene mode="pump" position={phase} view={front} traces={traces} labels={false}/></div></section>}
      <details><summary><Info/>Model notu ve kaynaklar</summary><div>
        <p>Baldır kasları yürürken derindeki toplardamarları sıkar ve kanı yukarı iter. Bu örnekte eski bir trombozdan sonra damar yeniden açılmış, ancak kapaklar hasarlı kalmıştır. Gevşemede kanın bir kısmı geri döner. Zamanla artan venöz basınç ayak bileğinde şişmeye ve deri değişikliklerine yol açabilir.</p>
        <p>Tek adım incelemek için yavaşlatılmıştır. İki örnek aynı saat ve kamerayı paylaşır. Ayak bileği kesiti uzun süren venöz basınç artışından sonra deri altında yer kaplayan sıvıyı gösterir. Birikimin süresi ve miktarı kişiye göre değişir. İzler akış yönünü gösterir.</p>
        <p><a href="https://vascular.org/your-vascular-health/vascular-conditions/chronic-venous-insufficiency">Society for Vascular Surgery</a> ·
          <a href="https://doi.org/10.1161/CIR.0000000000000130">American Heart Association</a> ·
          <a href="https://anatomy.ttuhscep.edu/anatomytables/topogr_alpha.html">Texas Tech anatomi tabloları</a></p>
      </div></details>
    </>}
  </main>
}
createRoot(document.getElementById('root')!).render(<Preview/>)
