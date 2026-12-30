import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Focus, Maximize, Minus, Pause, Play, Plus, RotateCcw, ScanLine } from 'lucide-react';
import { english, siteHome } from '../../v2/locale';
import { variants } from './variants.ts';
import { pathologyCases } from './cases.ts';
import { createSpecimen, type Specimen } from './engine.ts';
import { loadSurfaces } from './load.ts';
import type { Mechanism } from './mechanisms/types.ts';
import SequenceView from './SequenceView.tsx';
import './specimen.css';

const lang=english?1:0;
const kinds={
  change:['Yapısal değişim','Structural change'],
  function:['İşlevsel ilişki','Functional link'],
  location:['Anatomik konum','Anatomical location'],
};
type Props={id:string; scene?:string; title:string; back?:()=>void};
const models=import.meta.glob<{mechanism:Mechanism}>(['./mechanisms/*.ts','!./mechanisms/types.ts']);

export default function SpecimenView(props:Props) {
  const {id,scene}=props;
  const load=variants[scene??'']?undefined:models['./mechanisms/'+id+'.ts'];
  const [region,showRegion]=useState(false);
  if(!load)return <Region {...props}/>;
  return <>
    <div className="vt-switch" role="group" aria-label={english?'3D view':'3B görünüm'}>
      <button aria-pressed={!region} onClick={()=>showRegion(false)}><Play/>{english?'How it works':'Nasıl gelişir?'}</button>
      <button aria-pressed={region} onClick={()=>showRegion(true)}><ScanLine/>{english?'Anatomical location':'Anatomik konum'}</button>
    </div>
    {region?<Region {...props} back={props.back ?? (()=>showRegion(false))}/>:<SequenceView id={id} study={pathologyCases[id]} load={load} region={()=>showRegion(true)}/>}
  </>;
}

function Region({id,scene,title,back}:Props) {
  const study=variants[scene??'']??pathologyCases[id];
  const host=useRef<HTMLCanvasElement>(null);
  const engine=useRef<Specimen|null>(null);
  const [status,ready]=useState<'loading'|'ready'|'failed'>('loading');
  const [attempt,retry]=useState(0);
  const [selected,select]=useState(-1);
  const [alone,isolate]=useState(false);
  const [phase,progress]=useState(1);
  const [playing,play]=useState(false);
  const [depth,section]=useState(0);
  const canProject=Boolean(study.paths?.length);
  const autoProject=canProject&&study.groups.some(g=>g.tissue==='brain');
  const [projection,project]=useState(autoProject);
  const hasMotion=Boolean(study.effects.length||study.nodules?.length||study.paths?.some(p=>p.flow||p.active==='case'||p.active==='normal'));
  useEffect(()=>{
    const ctl=new AbortController();
    const failed=()=>{if(!ctl.signal.aborted)ready('failed')};
    ready('loading');select(-1);isolate(false);progress(1);play(false);section(0);
    loadSurfaces(study,ctl.signal).then(data=>{
      if(ctl.signal.aborted||!host.current) {data.forEach(s=>s.geometry.dispose());return}
      engine.current=createSpecimen(host.current,study,data,i=>{isolate(false);select(x=>x===i?-1:i)},failed,id);
      engine.current.project(autoProject);project(autoProject);
      ready('ready');
    }).catch(failed);
    return ()=>{ctl.abort();engine.current?.dispose();engine.current=null};
  },[study,attempt]);
  useEffect(()=>{
    if(selected<0)isolate(false);
    engine.current?.select(selected,alone);
  },[selected]);
  useEffect(()=>engine.current?.isolate(alone),[alone]);
  function scrub(value:number) {
    engine.current?.seek(value);progress(value);play(false);
  }
  function cut(value:number){engine.current?.section(value);section(value)}
  function reset() {
    cut(0);select(-1);isolate(false);engine.current?.select(-1,false);
  }
  const active=status==='ready';
  const atlas=study.body==='male'?'BodyParts3D':study.groups.some(g=>g.ids.some(k=>k.startsWith('FJ')))?'HRA + BodyParts3D':'Human Reference Atlas';
  const label=selected<0?kinds[study.kind][lang]:study.groups[selected].name[lang];
  const toggle=(i:number)=>{isolate(false);select(i===selected?-1:i)};
  const slider=english?'Compare the reference with the example':'Referansla örneği karşılaştır';
  return <section className="vt-specimen" aria-label={title} data-case={id} data-state={status}>
    <div className="vt-viewport">
      <canvas key={attempt} ref={host} tabIndex={0} aria-label={title+' · '+label}
        onKeyDown={e=>{
          const move=({ArrowUp:[0,1],ArrowDown:[0,-1],ArrowRight:[1,0],ArrowLeft:[-1,0]} as Record<string,number[]>)[e.key];
          if(move){e.preventDefault();engine.current?.pan(move[0],move[1])}
          if(e.key==='+'||e.key==='-')engine.current?.zoom(e.key==='+'?1.3:1/1.3);
          if(e.key==='Home')reset();
        }}/>
      {!active?<div role="status" className="vt-message">
        {status==='loading'?<><span className="vt-indicator"/>{english?'Loading anatomical surfaces…':'Anatomik yüzeyler yükleniyor…'}</>:
        <>{english?'Could not load this 3D view.':'Bu 3B görünüm yüklenemedi.'}
          <button onClick={()=>retry(attempt+1)}>{english?'Retry':'Tekrar dene'}</button>
          {back && <button onClick={back}>{english?'Disease model':'Hastalık modeli'}</button>}</>}
      </div>:<>
        <div className="vt-focus" aria-live="polite">{label}</div>
        <div className="vt-controls">
          <button aria-label={english?'Zoom in':'Yaklaş'} onClick={()=>engine.current?.zoom(1.3)}><Plus/></button>
          <button aria-label={english?'Zoom out':'Uzaklaş'} onClick={()=>engine.current?.zoom(1/1.3)}><Minus/></button>
          <button aria-label={english?'Fit view':'Kadrajı genişlet'} title={english?'Fit view':'Kadrajı genişlet'} onClick={()=>engine.current?.overview()}><Maximize/></button>
          <button aria-label={english?'Reset view':'Görünümü sıfırla'} onClick={reset}><RotateCcw/></button>
        </div>
        <div className="vt-hint">{english?'Drag to rotate · Use two fingers to pan':'Döndürmek için sürükle · İki parmakla kaydır'}</div>
      </>}
    </div>
    {active&&<>
      {hasMotion&&<div className="vt-slider">
        <button aria-label={playing?(english?'Pause':'Duraklat'):(english?'Play comparison':'Karşılaştırmayı oynat')}
          onClick={()=>{engine.current?.animate(!playing,progress);play(!playing)}}>
          {playing?<Pause/>:<Play/>}
        </button>
        <button aria-pressed={phase===0} onClick={()=>scrub(0)}>{english?'Reference':'Referans'}</button>
        <input type="range" min="0" max="100" step="1" aria-label={slider}
          value={Math.round(phase*100)} onChange={e=>scrub(e.currentTarget.valueAsNumber/100)}/>
        <button aria-pressed={phase===1} onClick={()=>scrub(1)}>{study.kind==='change'?(english?'Case':'Olgu'):(english?'Highlight':'Vurgu')}</button>
      </div>}
      <div className="vt-tissues" role="group" aria-label={english?'Anatomical structures':'Anatomik yapılar'}>
        {study.groups.map((g,i)=><button key={i} aria-pressed={selected===i} onClick={()=>toggle(i)}>
          {i===study.focus&&<Focus aria-hidden="true"/>}{g.name[lang]}
        </button>)}
      </div>
      <div className="vt-tools">
        <label><ScanLine/>{english?'Section':'Kesit'}
          <input type="range" aria-label={english?'Cut depth':'Kesit derinliği'} min="0" max="90" step="1" value={Math.round(depth*100)}
            onChange={e=>cut(e.currentTarget.valueAsNumber/100)}/>
        </label>
        {canProject && !alone && <button aria-pressed={projection} onClick={()=>{
          engine.current?.project(!projection);project(!projection);
        }}>{english?'Project paths':'Yol izdüşümü'}</button>}
        <button aria-pressed={alone} onClick={()=>{
          if(selected<0)select(study.focus);
          isolate(!alone);
        }}>{alone?(english?'Show all':'Tümünü göster'):(english?'Isolate':'Tek başına göster')}</button>
      </div>
      <div className="vt-note">
        <p>{study.note[lang]}</p>
        <div className="vt-cite">
          <a href={new URL('model-notices.txt',siteHome()).href} target="_blank" rel="noreferrer">{atlas}<ArrowUpRight/></a>
          <a href={study.source} target="_blank" rel="noreferrer">{english?'Clinical source':'Tıbbi kaynak'}<ArrowUpRight/></a>
        </div>
        <small>{english?'Anatomical reference with illustrative overlays. No patient measurements.':'Referans anatomi üzerinde temsili gösterim. Hastaya ait ölçüm içermez.'}</small>
      </div>
    </>}
  </section>;
}
