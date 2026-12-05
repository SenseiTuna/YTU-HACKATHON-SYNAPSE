import { useState, useEffect, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/space-grotesk/wght.css';
import { Specimen, type View } from './Specimen';
import { emphysemaLabels } from './EmphysemaModel';
import './preview.css';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const inline = new URLSearchParams(location.search).get('inline') === '1';
type State = {detail:number; damage:number; phase:number; clean:boolean; labels:boolean; playing:boolean; gas:boolean};
type Track = 'chronic'|'breath';
declare global { interface Window { emphysemaPreview?: {seek(p:Partial<State>):void} } }
function Viewer(){
 const [s,set]=useState<State>({detail:inline?1:0,damage:inline&&motion.matches?1:0,phase:0,clean:false,labels:false,playing:inline&&!motion.matches,gas:true});
 const [track,setTrack]=useState<Track>('chronic');
 const [orbit,setOrbit]=useState({yaw:0,pitch:0,zoom:1});
 const travel=useRef(0);
 const seek=useCallback((p:Partial<State>)=>set(v=>({...v,...p})),[]);
 useEffect(()=>{window.emphysemaPreview={seek:p=>{cancelAnimationFrame(travel.current);if(p.phase!==undefined || p.gas!==undefined)setTrack(p.gas===false?"chronic":"breath");seek(p)}};return()=>{delete window.emphysemaPreview;cancelAnimationFrame(travel.current)}},[seek]);
 useEffect(()=>{const stop=()=>{if(motion.matches)seek({playing:false})};motion.addEventListener('change',stop);return()=>motion.removeEventListener('change',stop)},[seek]);
 useEffect(()=>{
  if(!s.playing)return;
  let frame=0,last=performance.now();
  function tick(now:number){
    const dt=document.hidden?0:(now-last)/1000;last=now;
    set(v=>{if(!v.playing)return v;if(track==='breath')return {...v,phase:(v.phase+dt/4)%1};
      const damage=Math.min(1,v.damage+dt/6);return {...v,damage,playing:damage<1}});
    frame=requestAnimationFrame(tick);
  }
  const reset=()=>{last=performance.now()};
  document.addEventListener('visibilitychange',reset);
  frame=requestAnimationFrame(tick);return()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',reset)}
 },[s.playing,track]);
 const orient=useCallback((dx:number,dy:number)=>setOrbit(v=>({...v,yaw:v.yaw+dx,pitch:Math.max(-1.3,Math.min(1.3,v.pitch+dy))})),[]);
 const zoom=useCallback((factor:number)=>setOrbit(v=>({...v,zoom:Math.max(.5,Math.min(3,v.zoom*factor))})),[]);
 function go(target:number){
  cancelAnimationFrame(travel.current);setOrbit({yaw:0,pitch:0,zoom:1});const start=s.detail,begin=performance.now();
  function move(now:number){const f=motion.matches?1:Math.min(1,(now-begin)/800);seek({detail:start+(target-start)*f});if(f<1)travel.current=requestAnimationFrame(move)}
  move(begin);
 }
 function select(t:Track){go(1);setTrack(t);seek({playing:false,phase:0,damage:t==='breath'?1:0})}
 function restart(){cancelAnimationFrame(travel.current);setTrack('chronic');setOrbit({yaw:0,pitch:0,zoom:1});seek({playing:false,phase:0,damage:0,detail:0})}
 const value=track==='breath'?s.phase:s.damage;
 const view:View={...orbit,detail:s.detail};
 return <main className={'workbench'+(s.clean?' clean':'')+(inline?' inline':'')}>
 <header className="heading"><div><h1>Amfizem</h1><p>Daha geniş bir hava boşluğu nasıl daha az gaz değişim yüzeyi sunar?</p></div></header>
 <div className="instrument"><div className="topbar"><div className="seg shot">
 {['Akciğer','Asinüs'].map((t,i)=><button key={t} aria-pressed={Math.round(s.detail)===i} onClick={()=>go(i)}>{t}</button>)}</div>
 <div className="seg shot">{(['chronic','breath'] as const).map(t=><button key={t} aria-pressed={track===t} onClick={()=>select(t)}>{t==='chronic'?'Uzun dönem':'Soluk'}</button>)}</div>
 <div className="layer-buttons"><button aria-pressed={s.labels} onClick={()=>seek({labels:!s.labels})}>Etiketler</button><button aria-pressed={s.gas} onClick={()=>seek({gas:!s.gas})}>Gaz izleri</button></div></div>
 <div className="pair" data-pair>{(['healthy','emphysema'] as const).map(v=><Specimen key={v} variant={v} phase={s.phase} damage={s.damage} view={view} labels={s.labels&&!s.clean} particles={s.gas && track==="breath"} onOrbit={orient} onZoom={zoom}/>)}</div>
 {s.labels&&<ol className="key">{emphysemaLabels.map((l,i)=>l.scale===(s.detail<.5?'overview':'micro')&&<li value={i+1} key={l.id}>{l.label}</li>)}</ol>}
 <div className="transport"><button className="play" onClick={()=>{if(!s.playing){go(1);if(track==='chronic'&&s.damage===1)seek({damage:0})}seek({playing:!s.playing})}}>{s.playing?'Duraklat':'Oynat'}</button>
 <label className="scrub"><span>{track==='chronic'?'Bölme kaybı':s.phase<=.5?'Nefes alma':'Nefes verme'}</span><input aria-label="Evre" type="range" min="0" max="1" step=".001" value={value} onChange={e=>{go(1);seek({playing:false,[track==='chronic'?'damage':'phase']:Number(e.target.value)})}}/></label>
 <div className="lens-tools"><button aria-label="Uzaklaştır" onClick={()=>zoom(.85)}>−</button><button aria-label="Yakınlaştır" onClick={()=>zoom(1.18)}>+</button></div><button onClick={restart}>Yeniden başlat</button></div></div></main>
}
createRoot(document.getElementById('root')!).render(<Viewer/>);
