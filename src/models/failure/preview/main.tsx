import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Box, CircleHelp, Eye, EyeOff, Focus, MapPin, Minus, MousePointer2, Pause, Play, Plus, ScanLine, Waves } from 'lucide-react'
import '@fontsource-variable/space-grotesk/wght.css'
import Stage, { front, labels, type View } from './Stage'
import { END_SYSTOLE, getFailureCycle } from '../timing'
import './preview.css'

const query = new URLSearchParams(location.search)
const blind = query.has('prova')
const timeValue = query.get('evre')
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
const beatDurationMs = 6400
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low,n))
const initialPosition = timeValue !== null && Number.isFinite(Number(timeValue))
  ? clamp(Number(timeValue),0,1) : reduced.matches ? END_SYSTOLE : 0
const phaseNames = {
  'isovolumetric-contraction': 'Kasılma başlangıcı', 'ejection': 'Aorta atım',
  'isovolumetric-relaxation': 'Gevşeme başlangıcı', 'filling': 'Karıncık dolumu',
}

function Preview() {
  const [position, setPosition] = useState(initialPosition)
  const [approach, setApproach] = useState(reduced.matches || blind || timeValue !== null || query.has('inline') ? -1 : 0)
  const [running, setRunning] = useState(query.get('guided') === '1' && !reduced.matches && !blind)
  const [ready, setReady] = useState(false)
  const [markers, setMarkers] = useState(false)
  const [particles, setParticles] = useState(!blind)
  const [mono, setMono] = useState(blind)
  const [view,setView] = useState<View>(front)
  const [transition, setTransition] = useState(false)
  const autoApproach = useRef(true)
  const live = useRef(position)
  const drag = useRef<{x:number;y:number;view: View}|null>(null)
  const mounted = useCallback(() => setReady(true), [])
  const seek = useCallback((next: number) => {
    autoApproach.current = false
    setRunning(false); setTransition(false); setApproach(-1)
    live.current = next; setPosition(next)
  }, [])
  const startBeat = useCallback(() => {
    autoApproach.current = false
    if (live.current >= 1) live.current = 0
    setPosition(live.current); setApproach(-1); setTransition(false); setRunning(true)
  }, [])
  useEffect(() => {
    if (!running || !ready) return
    let last: number | undefined
    let frame: number
    const tick = (now: number) => {
      if (last !== undefined && !document.hidden) {
        live.current = Math.min(1, live.current + (now - last) / beatDurationMs)
        setPosition(live.current)
      }
      last = now
      if (live.current === 1) setRunning(false)
      else frame = requestAnimationFrame(tick)
    }
    const resetClock = () => { last = undefined }
    document.addEventListener('visibilitychange', resetClock)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', resetClock)
    }
  }, [running, ready])
  const enter = () => {
    if (reduced.matches) seek(END_SYSTOLE)
    else setTransition(true)
  }
  useEffect(() => {
    if (!transition) return
    let id: number
    const begin = performance.now()
    const step = (now: number) => {
      const t = clamp((now-begin)/1050,0,1)
      setApproach(t*t*(3-2*t))
      if (t < 1) id = requestAnimationFrame(step)
      else { live.current = 0; startBeat() }
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [transition, startBeat])
  useEffect(() => {
    if (!ready || reduced.matches || blind || timeValue !== null || query.has('inline')) return
    const timer = window.setTimeout(() => { if (autoApproach.current) setTransition(true) }, 1900)
    return () => clearTimeout(timer)
  }, [ready])
  useEffect(() => {
    const onHash = () => {
      const p = new URLSearchParams(location.hash.slice(1)).get('evre')
      if (p !== null && p !== '' && Number.isFinite(Number(p))) seek(clamp(Number(p),0,1))
    }
    onHash()
    window.addEventListener('hashchange',onHash)
    return () => window.removeEventListener('hashchange',onHash)
  }, [seek])
  useEffect(() => {
    const onPreference = () => { if (reduced.matches) seek(END_SYSTOLE) }
    reduced.addEventListener('change',onPreference)
    return () => reduced.removeEventListener('change',onPreference)
  }, [seek])
  const stage = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = stage.current
    if (!el || approach >= 0) return
    const wheel = (event: WheelEvent) => {
      event.preventDefault()
      setView(v=>({...v,zoom:clamp(v.zoom * Math.exp(-event.deltaY*.0015),.7,1.6)}))
    }
    el.addEventListener('wheel',wheel,{passive:false})
    return () => el.removeEventListener('wheel',wheel)
  }, [approach])
  const overview = approach >= 0
  const phase = position === 0 || position === 1 ? 'Diyastol sonu' : position === END_SYSTOLE ? 'Sistol sonu' : phaseNames[getFailureCycle(position).phase]
  const zoom = (step: number) => setView(v=>({...v,zoom:clamp(v.zoom+step,.7,1.6)}))
  const home = () => { setView(front); seek(0); setApproach(0) }
  return <main className={blind ? 'preview blind' : 'preview'} data-ready={ready} data-phase={position}
    onPointerDownCapture={()=>{autoApproach.current=false}} onKeyDownCapture={()=>{autoApproach.current=false}}>
    {!blind && <>
      <header><div className="brand"><Box size={25} strokeWidth={1.5}/>Vitruvian</div><span>Anatomi atölyesi</span></header>
      <section className="intro"><div><h1>Sol karıncığın atımı</h1><p>Atım bittiğinde içeride ne kadar kan kalıyor?</p></div>
        <button aria-pressed={overview} onClick={overview ? enter : home}><MapPin size={16}/>{overview ? 'Kesite yaklaş' : 'Vücuttaki yeri'}</button>
      </section>
    </>}
    <section className="viewer" aria-label={blind ? 'Karşılaştırma' : 'Eşzamanlı uzun eksen kesitleri'}>
      {!blind && <div className="captions"><h2>Sağlıklı</h2><h2>HFrEF</h2></div>}
      <div className="field" ref={stage} tabIndex={blind ? -1 : 0} aria-label="Model görünümü. Yön tuşlarıyla döndürün."
        onKeyDown={e=>{if (overview) return
          if (e.key.startsWith('Arrow')) {
            e.preventDefault(); setView(v=>({...v,yaw:clamp(v.yaw+(e.key==='ArrowRight'?.1:e.key==='ArrowLeft'?-.1:0),-1.3,1.3),
              pitch:clamp(v.pitch+(e.key==='ArrowDown'?.08:e.key==='ArrowUp'?-.08:0),-.55,.55)}))
          }
        }}
        onPointerDown={e=>{if(!overview){e.currentTarget.setPointerCapture(e.pointerId); drag.current={x:e.clientX,y:e.clientY,view}}}}
        onPointerMove={e=>{const d=drag.current;if(d)setView({...d.view,yaw:clamp(d.view.yaw+(e.clientX-d.x)*.008,-1.3,1.3),pitch:clamp(d.view.pitch+(e.clientY-d.y)*.006,-.55,.55)})}}
        onLostPointerCapture={()=>{drag.current=null}}>
        <Stage {...{position,view,approach,particles,monochrome:mono,markers,onReady:mounted}}/>
      </div>
      {!blind && <div className="stagefoot"><span className="stage-note"><i aria-hidden="true"/>{overview ? 'Önden görünüm' : 'Diyastol sonundaki iç sınır'}</span>
        <div className="tools"><button aria-label="Uzaklaştır" disabled={overview || view.zoom<=.7} onClick={()=>zoom(-.15)}><Minus/></button>
          <button aria-label="Başlangıç açısına dön" disabled={overview} onClick={()=>setView(front)}><Focus/></button>
          <button aria-label="Yakınlaştır" disabled={overview || view.zoom>=1.6} onClick={()=>zoom(.15)}><Plus/></button></div>
      </div>}
    </section>
    {!blind && <>
      <section className="transport" aria-label="Atım denetimleri"><button className="primary" onClick={running ? ()=>setRunning(false) : startBeat}>
        {running ? <Pause/> : <Play/>}{running ? 'Duraklat' : position === 1 ? 'Atımı tekrarla' : position === 0 ? 'Atımı başlat' : 'Devam et'}</button>
        <div className="time"><label htmlFor="phase">Atım evresi <strong>{overview ? 'Diyastol sonu' : phase}</strong></label>
          <input id="phase" type="range" min="0" max="1000" value={Math.round(position*1000)} aria-valuetext={phase} onChange={e=>seek(Number(e.target.value)/1000)}/></div>
        <div className="stops"><button aria-pressed={!overview && position===0} onClick={()=>seek(0)}>Diyastol sonu</button>
          <button aria-pressed={!overview && position===END_SYSTOLE} onClick={()=>seek(END_SYSTOLE)}>Sistol sonu</button></div></section>
      <div className="displaybar"><div><button aria-pressed={markers} onClick={()=>setMarkers(!markers)}>{markers ? <Eye/> : <EyeOff/>}Etiketler</button>
        <button aria-pressed={particles} onClick={()=>setParticles(!particles)}><Waves/>Akış izleri</button>
        <button aria-pressed={mono} onClick={()=>setMono(!mono)}><ScanLine/>Gri tonlar</button></div>
        <span className="gesture"><MousePointer2 size={15}/>Sürükleyerek döndürün</span></div>
      {markers && !overview && <ol className="key">{labels.map(({key,text},i)=><li key={key}><b>{i+1}</b>{text}</li>)}</ol>}
      <details><summary><CircleHelp size={16}/>Model notu ve kaynaklar</summary><div>
        <h2>Düşük ejeksiyon fraksiyonlu kalp yetersizliği (HFrEF)</h2>
        <p>Sol karıncık dolduktan sonra içindeki kanın bir bölümünü aorta pompalar. Bu örnekte kalp kasının kasılma gücü azalmıştır. Başlangıçta içeride bulunan kanın daha küçük bir bölümü dışarı atılır. Atım bittiğinde karıncıkta daha fazla kan kalır.</p>
        <p>Kasılma farkını görebilmek için başlangıç dolum hacmi, kamera ve atım süresi eşit tutuldu. Sabit dış sınır ve apeks, iç duvarın hareketi için referanstır. Akış izleri yönü gösterir. Ağır çekim, gerçekte yaklaşık bir saniye içinde gerçekleşen bir kalp döngüsünü incelemeye açar.</p>
        <p><a href="https://www.heart.org/en/health-topics/heart-failure/what-is-heart-failure/types-of-heart-failure">American Heart Association</a> · <a href="https://www.nhlbi.nih.gov/health/heart/blood-flow">NHLBI</a> · <a href="https://ifaa.unifr.ch/Public/TNAEntryPage/auto/TA98/LAEN/TAH3686%20A3%20EN.htm">Fribourg Üniversitesi</a></p>
      </div></details>
    </>}
  </main>
}

createRoot(document.getElementById('root')!).render(<Preview/>)
