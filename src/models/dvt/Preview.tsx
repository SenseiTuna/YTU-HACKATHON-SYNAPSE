import { useEffect, useRef, useState, type RefObject } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrthographicCamera, Vector3, type Group } from 'three';
import { DvtModel, type DvtView } from './DvtModel';
import { localAnchors } from './Local';
import { routeAnchors, routeStops, routeProject } from './Route';
import './preview.css';

const modes = {location:'Dizdeki yeri',long:'Uzunlamasına',cross:'Enine',route:'Olası emboli yolu'};
const query = new URLSearchParams(location.search);
const requested = query.get('mode') as DvtView;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const initial = Object.hasOwn(modes,requested) ? requested : reduced.matches || query.has('inline') ? 'long' : 'location';
const mediaRoot = location.pathname.endsWith('dvt.html') ? './models/dvt/media/' : './media/';
const clamp = (n:number,a:number,b:number) => Math.min(b,Math.max(a,n));
type Camera = {yaw:number,pitch:number,zoom:number};
const front:Camera = {yaw:0,pitch:0,zoom:1};
type Anchor = {label:string;position:[number,number,number]};

function Scene({mode,time,healthy,view,anchor,pin}:{mode:DvtView;time:number;healthy:boolean;view:Camera;anchor?:Anchor;pin:RefObject<HTMLSpanElement|null>}) {
  const group = useRef<Group>(null);
  const point = useRef(new Vector3());
  useFrame(({camera,size})=>{
    const lens = camera as OrthographicCamera;
    lens.zoom=Math.min(size.width/4.3,size.height/3.6)*view.zoom;
    lens.updateProjectionMatrix();
    if (group.current && anchor && pin.current) {
      group.current.updateWorldMatrix(true,false);
      point.current.set(...anchor.position).applyMatrix4(group.current.matrixWorld).project(lens);
      pin.current.style.transform='translate('+((point.current.x+1)*size.width/2)+'px,'+((1-point.current.y)*size.height/2)+'px) translate(-50%,-50%)';
    }
  });
  return <><color attach="background" args={['#101a1e']}/><hemisphereLight args={['#eefffa','#64728b',1.55]}/>
    <directionalLight position={[-3,5,6]} intensity={2.25}/><directionalLight position={[3,-1,4]} intensity={.9} color="#bbceff"/>
    <group ref={group} rotation={[view.pitch,view.yaw,0]}><DvtModel mode={mode} healthy={healthy} time={time}/></group></>;
}

function Preview() {
  const [mode,setMode]=useState<DvtView>(initial);
  const [healthy,setHealthy]=useState(query.get('healthy')==='1' && initial!=='route');
  const [time,setTime]=useState(clamp(Number(query.get('t'))||0,0,12));
  const [playing,play]=useState(!reduced.matches && !query.has('t'));
  const [labels,setLabels]=useState(false);
  const [selected,select]=useState(0);
  const [view,camera]=useState(front);
  const [ready,setReady]=useState(false);
  const intro=useRef(initial==='location' && !query.has('mode'));
  const clock=useRef(time);
  const stage=useRef<HTMLDivElement>(null);
  const pin=useRef<HTMLSpanElement>(null);
  const drag=useRef<{x:number;y:number}|null>(null);
  function seek(t:number){clock.current=t;setTime(t);}
  function jump(t:number){play(false);intro.current=false;seek(t);}
  function changeMode(next:DvtView) {
    intro.current=false;setMode(next);camera(front);select(0);
    if(next==='route'){setHealthy(false);seek(0);play(!reduced.matches);}
  }
  useEffect(()=>{
    if(!playing || !ready)return;
    let id=0,prev:number|null=null;
    const resetClock=()=>{prev=null;};
    const frame=(now:number)=>{
      if(prev!==null && !document.hidden) {
        const next=clock.current+(now-prev)/1000;
        if(intro.current && next>1.7){intro.current=false;setMode('long');seek(0);}
        else if(next>=12){seek(12);play(false);return;}
        else seek(next);
      }
      prev=now;id=requestAnimationFrame(frame);
    };
    id=requestAnimationFrame(frame);
    document.addEventListener('visibilitychange',resetClock);
    return ()=>{cancelAnimationFrame(id);document.removeEventListener('visibilitychange',resetClock);};
  },[mode,playing,ready]);
  useEffect(()=>{
    const update=()=>{if(reduced.matches)play(false);};
    reduced.addEventListener('change',update);
    const node=stage.current;
    const zoom=(e:WheelEvent)=>{e.preventDefault();camera(v=>({...v,zoom:clamp(v.zoom*Math.exp(-clamp(e.deltaY,-150,150)*.002),.65,2)}));};
    node?.addEventListener('wheel',zoom,{passive:false});
    return ()=>{reduced.removeEventListener('change',update);node?.removeEventListener('wheel',zoom);};
  },[]);
  const local = mode==='route'?'long':mode;
  const choices:Anchor[]=mode==='route' && time>=1 ? routeAnchors.map(a=>({...a,position:routeProject(a.position,time)})) : [{label:'Vena poplitea (diz arkası toplardamarı)',position:localAnchors[local]}];
  const anchor=labels?choices[selected]??choices[0]:undefined;
  return <main className="dv"><header><b>Vitruvian</b><span>Dolaşım atlası</span></header>
    <h1>Derin ven trombozu</h1><p className="question">Pıhtı yerindeyken ve bir parçası kopmuşken ne görüyorum?</p>
    <section className="desk" aria-label="Popliteal ven modeli"><div className="specimen">
    <nav aria-label="Model görünümü">{(Object.keys(modes) as DvtView[]).map(k=><button key={k} aria-pressed={k===mode} onClick={()=>changeMode(k)}>{modes[k]}</button>)}</nav>
    <div className="stage" ref={stage} data-ready={ready} tabIndex={0} aria-label="Sürükleyerek döndürün, tekerlekle yakınlaştırın."
      onPointerDown={e=>{drag.current={x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);}}
      onLostPointerCapture={()=>drag.current=null} onPointerUp={()=>drag.current=null}
      onPointerMove={e=>{if(!drag.current)return;const dx=e.clientX-drag.current.x,dy=e.clientY-drag.current.y;drag.current={x:e.clientX,y:e.clientY};camera(v=>({...v,yaw:v.yaw+dx*.008,pitch:clamp(v.pitch+dy*.008,-1.35,1.35)}));}}
      onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();
        camera(v=>e.key==='Home'?front:{...v,yaw:v.yaw+(e.key==='ArrowRight'?.15:e.key==='ArrowLeft'?-.15:0),pitch:clamp(v.pitch+(e.key==='ArrowUp'?-.15:e.key==='ArrowDown'?.15:0),-1.35,1.35)});}}>
      <Canvas orthographic dpr={[1,1.5]} camera={{position:[0,0,10],near:.01,far:100}} gl={{preserveDrawingBuffer:true,antialias:true}} onCreated={()=>setReady(true)}>
        <Scene {...{mode,time,healthy,view,anchor,pin}}/></Canvas>
      {anchor && <span className="pin" ref={pin} aria-hidden="true">+</span>}
    </div><div className="camera"><button aria-label="Uzaklaştır" onClick={()=>camera(v=>({...v,zoom:clamp(v.zoom/1.15,.65,2)}))}>−</button><button aria-label="Yakınlaştır" onClick={()=>camera(v=>({...v,zoom:clamp(v.zoom*1.15,.65,2)}))}>+</button><button onClick={()=>camera(front)}>İlk açıya dön</button></div>
    </div><aside><h2>Karşılaştırma</h2><div className="row">{['Sağlıklı','DVT'].map((s,i)=><button key={s} aria-pressed={healthy===(i===0)} onClick={()=>{setHealthy(i===0);if(i===0&&mode==='route')changeMode('long');}}>{s}</button>)}</div>
    {mode!=='route' && <div className="row"><button onClick={()=>jump(.7)}>Kasılma</button><button onClick={()=>jump(2.1)}>Gevşeme</button></div>}
    <button aria-pressed={labels} onClick={()=>setLabels(!labels)}>Anatomi etiketleri</button>
    {labels && <div className="labels">{choices.map((c,i)=><button key={c.label} aria-pressed={c===anchor} onClick={()=>select(i)}>{c.label}</button>)}</div>}
    {mode==='route' && <section><h2>Geçişleri incele</h2>{routeStops.map(stop=><button key={stop.time} onClick={()=>jump(stop.time)}>{stop.label}</button>)}</section>}
    <details><summary>Model notu</summary><p>Diz arkasındaki toplardamar uzun ekseninde ve ona dik düzlemde açılır. Parçacıklar kanın dönüş yönünü gösterir. Olası emboli yolu seçildiğinde pıhtının küçük bir parçası sağ kalpten geçerek akciğer atardamarının bir dalında durur. Gösterim süresi şematiktir.</p></details>
    </aside></section>
    <section className="transport"><h2>Oynatma</h2><div className="row"><button onClick={()=>{if(time>=12)seek(0);play(!playing);}}>{playing?'Duraklat':'Oynat'}</button><button onClick={()=>jump(Math.min(time+1/24,12))}>Kare ilerlet</button><input aria-label="Model zamanı" type="range" min="0" max="12" step=".001" value={time} onChange={e=>jump(Number(e.target.value))}/><output>{time.toLocaleString('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:1})} sn</output></div></section>
    <footer><a href={mediaRoot+'local.mp4'}>Yerel sessiz kayıt</a><a href={mediaRoot+'route.mp4'}>Emboli yolu kaydı</a></footer>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Preview/>);
