import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Crosshair, Minus, Pause, Play, Plus, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { english, siteHome } from '../../v2/locale';
import type { Study } from './types.ts';
import type { Mechanism } from './mechanisms/types.ts';
import { createSequence, type SequenceEngine } from './sequence.ts';
import { loadSurfaces } from './load.ts';

const lang=english?1:0;
const pad=(n:number)=>String(n).padStart(2,'0');
type Props={
  id:string;
  study:Study;
  load:()=>Promise<{mechanism:Mechanism}>;
  region:()=>void;
};
export default function SequenceView({id,study,load,region}:Props) {
  const host=useRef<HTMLCanvasElement>(null);
  const pin=useRef<HTMLSpanElement>(null);
  const engine=useRef<SequenceEngine|null>(null);
  const [attempt,retry]=useState(0);
  const [failed,fail]=useState(false);
  const [model,setModel]=useState<Mechanism>();
  const [playing,play]=useState(false);
  const [slow,slowDown]=useState(false);
  const [time,setTime]=useState(0);
  const [focused,focus]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    const {signal}=controller;
    const onFail=()=>{if(!signal.aborted){play(false);fail(true)}};
    fail(false);setModel(undefined);setTime(0);play(false);focus(false);slowDown(false);
    load().then(async({mechanism})=>{
      if(signal.aborted)return;
      const data=mechanism.atlas?await loadSurfaces(study,signal):[];
      if(signal.aborted||!host.current){data.forEach(s=>s.geometry.dispose());return}
      const current=engine.current=createSequence(host.current,mechanism,study,data,t=>{
        setTime(t);
        if(t===1)play(false);
      },onFail,pin.current);
      setModel(mechanism);
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        current.animate(true,true);play(true);
      }
    }).catch(onFail);
    return ()=>{controller.abort();engine.current?.dispose();engine.current=null};
  },[load,study,attempt]);
  const steps=model?.steps??[];
  const index=steps.reduce((best,s,i)=>Math.abs(s.at-time)<Math.abs(steps[best].at-time)?i:best,0);
  const step=steps[index];
  const point=step?.point;
  const total=steps.length;
  const status=failed?'failed':model?'ready':'loading';
  const active=status==='ready';
  const reset=()=>{engine.current?.reset();engine.current?.point();focus(false)};
  function reveal() {
    const box=host.current?.getBoundingClientRect();
    if(box&&(box.top<0||box.bottom>window.innerHeight))
      host.current?.scrollIntoView({block:'center',behavior:'instant'});
  }
  function seek(t:number){
    if(focused)reset();
    play(false);engine.current?.seek(t);
  }
  // Keep a deliberately selected close-up centred on the next landmark.
  // Continuous playback and free scrubbing still return to the whole scene.
  function selectStage(i:number){
    const next=steps[i];
    if(!next)return;
    if(!focused||!next.point){seek(next.at);return}
    play(false);
    engine.current?.seek(next.at);
    engine.current?.center(next.point);
    engine.current?.point(next.point);
  }
  function toggle(){
    if(focused)reset();
    if(!playing)reveal();
    engine.current?.animate(!playing);play(!playing);
  }
  const label=step?pad(index+1)+' / '+pad(total)+' · '+step.title[lang]:'';
  const title=model?.title[lang]??(english?'3D sequence':'3B süreç');
  const playLabel=playing?(english?'Pause':'Duraklat'):time===1?(english?'Replay':'Tekrar oynat'):(english?'Play':'Oynat');
  return <section className="vt-specimen vt-sequence" data-step={index} aria-label={title} data-case={id} data-state={status}>
    <div className="vt-viewport">
      <canvas key={attempt} ref={host} tabIndex={0} aria-label={title+' · '+label}
        onKeyDown={e=>{
          const move=({ArrowUp:[0,1],ArrowDown:[0,-1],ArrowRight:[1,0],ArrowLeft:[-1,0]} as Record<string,number[]>)[e.key];
          if(move){e.preventDefault();engine.current?.pan(move[0],move[1])}
          if(e.key==='+'||e.key==='-')engine.current?.zoom(e.key==='+'?1.3:1/1.3);
          if(e.key==='Home'){e.preventDefault();reset()}
          if(e.key===' '&&active){e.preventDefault();toggle()}
        }}/>
      <span className="vt-pin" ref={pin} hidden aria-hidden="true"/>
      {!active?<div role="status" className="vt-message">
        {status==='loading'?<><span className="vt-indicator"/>{english?'Loading 3D model…':'3B model yükleniyor…'}</>:
        <>{english?'Could not load this 3D view.':'Bu 3B görünüm yüklenemedi.'}
          <button onClick={()=>retry(attempt+1)}>{english?'Retry':'Tekrar dene'}</button>
          <button onClick={region}>{english?'Anatomical location':'Anatomik konum'}</button></>}
      </div>:<>
        <div className="vt-focus" aria-live="polite">{label}</div>
        <div className="vt-controls">
          <button aria-label={english?'Zoom in':'Yaklaş'} onClick={()=>engine.current?.zoom(1.3)}><Plus/></button>
          <button aria-label={english?'Zoom out':'Uzaklaş'} onClick={()=>engine.current?.zoom(1/1.3)}><Minus/></button>
          <button aria-label={english?'Reset view':'Görünümü sıfırla'} onClick={reset}><RotateCcw/></button>
        </div>
        <div className="vt-hint">{english?'Drag to rotate · Use two fingers to pan':'Döndürmek için sürükle · İki parmakla kaydır'}</div>
      </>}
    </div>
    {active&&model&&<>
      <div className="vt-transport">
        <button aria-label={english?'Previous stage':'Önceki aşama'} disabled={time===0} onClick={()=>selectStage(Math.max(0,steps.findIndex(s=>s.at>=time-.0001)-1))}><SkipBack/></button>
        <button className="vt-play" aria-label={playLabel} title={playLabel} onClick={toggle}>
          {playing?<Pause/>:time===1?<RotateCcw/>:<Play/>}
        </button>
        <button aria-label={english?'Next stage':'Sonraki aşama'} disabled={time===1} onClick={()=>selectStage(steps.findIndex(s=>s.at>time))}><SkipForward/></button>
        <input type="range" min="0" max="1000" step="1" value={time===1?1000:Math.min(999,Math.round(time*1000))}
          aria-label={english?'Sequence position':'Süreç konumu'} aria-valuetext={label}
          onChange={e=>seek(e.currentTarget.valueAsNumber/1000)}/>
        <button className="vt-speed" aria-pressed={slow} aria-label={english?'Half speed':'Yarı hız'}
          onClick={()=>{engine.current?.speed(slow?1:.5);slowDown(!slow)}}>{slow?(english?'0.5×':'0,5×'):'1×'}</button>
      </div>
      <div className="vt-stages" role="group" aria-label={english?'Stages':'Aşamalar'}>
        {steps.map(({title},i)=><button key={i} aria-pressed={index===i} onClick={()=>selectStage(i)}>
          <span>{pad(i+1)}</span>{title[lang]}
        </button>)}
      </div>
      <div className="vt-note">
        <div className="vt-heading">
          <strong>{model.title[lang]}</strong>
          {point&&<button className="vt-locate" aria-pressed={focused} onClick={()=>{
            if(focused){reset();return}
            reveal();seek(step.at);engine.current?.center(point);engine.current?.point(point);focus(true);
          }}><Crosshair/>{focused?(english?'Full view':'Genel görünüm'):(english?'Focus':'Odaklan')}</button>}
        </div>
        <p aria-live="polite">{step.text[lang]}</p>
        <small>{model.note[lang]}</small>
        <div className="vt-cite">
          {model.atlas&&<a href={new URL('model-notices.txt',siteHome()).href} target="_blank" rel="noreferrer">
            {study.body==='male'?'BodyParts3D':'Human Reference Atlas'}<ArrowUpRight/></a>}
          {model.sources.map(([name,url])=><a key={url} href={url} target="_blank" rel="noreferrer">{name}<ArrowUpRight/></a>)}
        </div>
      </div>
    </>}
  </section>;
}
