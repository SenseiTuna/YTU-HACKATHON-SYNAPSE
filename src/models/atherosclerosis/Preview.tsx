import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Group, OrthographicCamera, Vector3 } from 'three';
import { buildBody } from '../../anatomy/geometry';
import Model, { anchors } from './Model';
import './preview.css';

type Variant = 'healthy' | 'diseased';
type View = 'long' | 'cross';
type Frame = { stage:number; slice:number; flow:number; opening:number; context:number };
type Pose = { yaw:number; pitch:number; zoom:number };
const home:Pose = {yaw:0,pitch:.022,zoom:1};
const q = new URLSearchParams(location.search);
const inline = q.get('inline') === '1';
const capture = ['healthy','diseased','pair'].includes(q.get('capture') || '');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v:number, min=0, max=1) => Math.min(max,Math.max(min,v));
function parameter(key:string, fallback:number) {
  const value = q.get(key);
  return value !== null && Number.isFinite(Number(value)) ? clamp(Number(value)) : fallback;
}
if(capture) document.title='Kesit';
const names = {healthy:'Sağlıklı',diseased:'Hastalıklı',pair:'Karşılaştır'};
function bodyLines(){
  const body = buildBody();
  body.surfaces.forEach(g=>g.dispose()); body.veins.dispose();
  return body;
}
let body:ReturnType<typeof bodyLines> | undefined;
function Locator({amount}:{amount:number}){
  const {wire, contours, arteries} = body ??= bodyLines();
  // Centre on the existing descending aortic trace above its iliac bifurcation.
  return <group scale={17} position={[-1.65,24.65,3.91]} dispose={null}>
    {[wire,contours,arteries].map((geo,i)=><lineSegments key={i} geometry={geo}><lineBasicMaterial vertexColors transparent opacity={amount*[.14,.5,.84][i]} depthWrite={false}/></lineSegments>)}
  </group>;
}
type SceneProps = { frame:Frame; pose:Pose; variant:Variant; view:View; mono:boolean; particles:boolean; labels:boolean; pins:React.RefObject<(HTMLSpanElement|null)[]> };
function Scene({frame,pose,variant,view,mono,particles,labels,pins}:SceneProps){
  const {camera,size,invalidate} = useThree();
  const group = useRef<Group>(null);
  const context = view==='long' ? frame.context : 0;
  useFrame(()=>{
    if(!(camera instanceof OrthographicCamera)) return;
    const centre = new Vector3(0,context*16,0);
    const az = pose.yaw, el = pose.pitch;
    camera.position.copy(centre).addScaledVector(new Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)),180);
    camera.lookAt(centre);
    const h = view==='long' ? 6.35 : 2.95;
    const w = view==='long' ? 2.88 : 2.95;
    camera.zoom = Math.min(size.height/h,size.width/w)*pose.zoom/(14**context);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    if(labels && group.current){
      group.current.updateWorldMatrix(true,false);
      anchors(variant,frame.stage,frame.slice,view).forEach((anchor,index)=>{
        const pt = new Vector3(...anchor.point).applyMatrix4(group.current!.matrixWorld).project(camera);
        const pin=pins.current[index];
        if(pin){pin.style.left=(50+50*pt.x)+'%';pin.style.top=(50-50*pt.y)+'%';}
      });
    }
  });
  useLayoutEffect(()=>{invalidate();},[context,frame,labels,pose,size,variant,view,invalidate]);
  return <>
    <hemisphereLight args={[mono?'#f2f2f2':'#e4fff4',mono?'#686868':'#587086',1.15]}/><directionalLight position={[-3,5,7]} intensity={2.0}/><directionalLight position={[4,-2,3]} intensity={.65}/>
    {context>.001 && <Locator amount={clamp(context*2)}/>}
    <group ref={group} rotation={[0,0,-Math.PI/2]}>
      <Model {...{variant,view,mono,particles}} stage={frame.stage} slice={frame.slice} flow={frame.flow} opening={frame.opening}/>
    </group>
  </>;
}
function Pane(props:Omit<SceneProps,'pins'> & {change:React.Dispatch<React.SetStateAction<Pose>>}){
  const {view,change,labels,variant,frame}=props;
  const box=useRef<HTMLDivElement>(null);
  const drag=useRef<{x:number;y:number}|null>(null);
  const pins=useRef<(HTMLSpanElement|null)[]>([]);
  useEffect(()=>{
    const el=box.current;
    if(!el || capture)return;
    const wheel=(e:WheelEvent)=>{e.preventDefault(); change(p=>({...p,zoom:clamp(p.zoom*Math.exp(-.0014*e.deltaY),.7,1.85)}));};
    el.addEventListener('wheel',wheel,{passive:false});return ()=>el.removeEventListener('wheel',wheel);
  },[change]);
  return <div className={'pane '+view} ref={box} style={{visibility:view==='cross' && frame.context>.78?'hidden':'visible'}}
    onPointerDown={e=>{if(capture)return; drag.current={x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);}}
    onLostPointerCapture={()=>{drag.current=null;}} onPointerMove={e=>{if(!drag.current)return;
      const dx=e.clientX-drag.current.x,dy=e.clientY-drag.current.y;drag.current={x:e.clientX,y:e.clientY};
      change(p=>({...p,yaw:clamp(p.yaw-dx*.008,-.9,.9),pitch:clamp(p.pitch+dy*.006,-.55,.55)}));}}>
    <Canvas orthographic frameloop="demand" dpr={[1,1.5]} gl={{alpha:true,antialias:true,preserveDrawingBuffer:capture}} camera={{near:.1,far:400}}><Scene {...props} pins={pins}/></Canvas>
    {labels && anchors(variant,frame.stage,frame.slice,view).map((a,i)=><span key={a.id} className="pin" ref={el=>{pins.current[i]=el;}}><b>{i+1}</b></span>)}
    {!capture && <small>{view==='long'?(frame.context>.75?'Karında konum':'Boyuna kesit'):'Enine kesit'}</small>}
  </div>;
}
function Preview(){
  const showIntro = !inline && !capture && !reduce.matches;
  const showPlaqueGrowth = inline && !capture && !reduce.matches;
  const [frame,setFrame]=useState<Frame>({stage:parameter('stage',showPlaqueGrowth ? 0 : 1),slice:parameter('slice',.5),flow:parameter('flow',.28),opening:parameter('opening',1),context:parameter('context',showIntro?1:0)});
  const [pose,setPose]=useState(home),[view,setView]=useState<Variant|'pair'>(capture?q.get('capture') as Variant|'pair':inline?'diseased':'pair');
  const [labels,setLabels]=useState(false),[mono,setMono]=useState(q.get('mono')==='1'),[particles,setParticles]=useState(q.get('particles')!=='0');
  const [flowing,flowPlay]=useState(!capture&&!reduce.matches),[growing,growPlay]=useState(showPlaqueGrowth),[scanning,scanPlay]=useState(false);
  const [intro,setIntro]=useState(showIntro);
  const variants:Variant[]=view==='pair'?['healthy','diseased']:[view];
  const update=(key:keyof Frame,value:number)=>{setIntro(false);setFrame(f=>({...f,[key]:value}));};
  useEffect(()=>{
    const seek=(ev:Event)=>{const detail=(ev as CustomEvent).detail;
      if(!detail || typeof detail!=='object')return;
      setFrame(f=>{const n={...f};for(const k of Object.keys(f) as (keyof Frame)[]){if(Number.isFinite(detail[k]))n[k]=clamp(detail[k]);}return n;});
    };
    const motion=(event:MediaQueryListEvent)=>{if(event.matches){setIntro(false);flowPlay(false);growPlay(false);scanPlay(false);setFrame(f=>({...f,context:0,opening:1,slice:.5,stage:1}));}};
    if(capture)window.addEventListener('section-frame',seek);reduce.addEventListener('change',motion);
    return ()=>{window.removeEventListener('section-frame',seek);reduce.removeEventListener('change',motion);};
  },[]);
  useEffect(()=>{
    if(!intro)return;
    let id=0;let start:number|undefined;
    const tick=(now:number)=>{start??=now;const t=(now-start)/1000;const approach=clamp((t-1)/1.45);
      setFrame(f=>({...f,context:1-approach*approach*(3-2*approach),opening:clamp((t-2.95)/1.15),slice:.03+.47*clamp((t-4.1)/1.6)}));
      if(t<5.7)id=requestAnimationFrame(tick);else setIntro(false);};
    id=requestAnimationFrame(tick);return ()=>cancelAnimationFrame(id);
  },[intro]);
  useEffect(()=>{
    if(intro || !(flowing||growing||scanning))return;
    let id=0,prev=0;
    const resetClock=()=>{prev=0;};
    document.addEventListener('visibilitychange',resetClock);
    const tick=(now:number)=>{const dt=prev?(now-prev)/1000:0;prev=now;
      if(!document.hidden)setFrame(f=>({...f,flow:flowing?(f.flow+dt*.46)%1:f.flow,stage:growing?Math.min(1,f.stage+dt/12):f.stage,slice:scanning?Math.min(1,f.slice+dt/6):f.slice}));
      id=requestAnimationFrame(tick);};id=requestAnimationFrame(tick);return ()=>{cancelAnimationFrame(id);document.removeEventListener('visibilitychange',resetClock);};
  },[intro,flowing,growing,scanning]);
  useEffect(()=>{if(frame.stage===1 && growing)growPlay(false);if(frame.slice===1 && scanning)scanPlay(false);},[frame.stage,frame.slice,growing,scanning]);
  const stop=()=>{setIntro(false);flowPlay(false);growPlay(false);scanPlay(false);setFrame(f=>({...f,context:0}));};
  const stage=<div className={'bench v-'+view+(mono?' mono':'')}>{variants.map(variant=><section key={variant} className="specimen">
    {!capture && <h2>{names[variant]}</h2>}
    <div className="duo">{(['long','cross'] as const).map(v=><Pane key={v} view={v} variant={variant} frame={frame} pose={pose} change={setPose} labels={labels && !capture && frame.context===0} mono={mono} particles={particles}/>)}</div></section>)}</div>;
  if(capture)return <main className="capture">{stage}</main>;
  return <main className="app"><header><span>Vitruvian</span> / Anatomi atölyesi</header>
    <div className="headline">{!inline && <div><h1>Ateroskleroz</h1><p lang="la">Atherosclerosis</p></div>}<nav aria-label="Model seçimi">{(['healthy','diseased','pair'] as const).map(v=><button key={v} aria-pressed={view===v} onClick={()=>setView(v)}>{names[v]}</button>)}</nav></div>
    <div className="study"><div className="bar"><strong>Karın aortu</strong><div><button aria-pressed={labels} onClick={()=>setLabels(!labels)}>Etiketler</button><button aria-pressed={mono} onClick={()=>setMono(!mono)}>Tek renk</button><button aria-pressed={particles} onClick={()=>setParticles(!particles)}>Parçacıklar</button></div></div>
    {stage}
    {labels && frame.context===0 && <ol className="legend">{anchors(variants[0],frame.stage,frame.slice,'cross').map(a=><li key={a.id}>{a.label}</li>)}</ol>}
    <div className="camera"><button onClick={()=>{setPose(home);if(reduce.matches)update('context',frame.context?0:1);else if(intro)stop();else setIntro(true);}}>{intro || frame.context?'Kesite geç':'Vücutta göster'}</button>
    <span>Sürükleyerek döndürün, tekerlekle yakınlaşın.</span>
    <button disabled={pose.zoom<=.7} aria-label="Uzaklaştır" onClick={()=>setPose(p=>({...p,zoom:clamp(p.zoom/1.18,.7,1.85)}))}>−</button><button disabled={pose.zoom>=1.85} aria-label="Yakınlaştır" onClick={()=>setPose(p=>({...p,zoom:clamp(p.zoom*1.18,.7,1.85)}))}>+</button><button onClick={()=>setPose(home)}>Kadrajı sıfırla</button></div></div>
    <div className="controls">{([
      ['opening','Duvar penceresi'],['slice','Kesit konumu'],['stage','Plak gelişimi'],['flow','Kan geçişi']
    ] as const).map(([key,label])=><div className="control" key={key}><label>{label}<input type="range" min="0" max="1" step=".005" value={frame[key]} onChange={e=>{stop();update(key,Number(e.target.value));}}/></label>
      {key!=='opening' && <button aria-label={label+' oynat veya duraklat'} aria-pressed={key==='flow'?flowing:key==='slice'?scanning:growing} onClick={()=>{
        setIntro(false);setFrame(f=>({...f,context:0}));if(key==='flow'){setParticles(true);flowPlay(!flowing);}else if(key==='slice'){if(frame.slice>=1)update('slice',0);scanPlay(!scanning);}else{if(frame.stage>=1)update('stage',0);growPlay(!growing);}
      }}>{(key==='flow'?flowing:key==='slice'?scanning:growing)?'Duraklat':'Oynat'}</button>}</div>)}</div>
    <footer><strong>Plak damarın hangi katmanına bağlı?</strong><button onClick={stop}>Tümünü duraklat</button></footer>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Preview/>);
