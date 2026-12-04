import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Group, MathUtils, OrthographicCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Activity, AudioLines, Box, Check, CircleDot, Focus, Layers2, Pause, Play, RotateCcw, Scan, Tag } from 'lucide-react';
import { buildBody, BODY_HEART_CENTER } from '../../anatomy/geometry';
import { cycleDurationMs, phaseAt, phaseMidpoint } from '../../atlas/cardiacCycle';
import CongenitalModel, { anchors } from './Model';

type View = 'body' | 'heart' | 'septum';
type Specimen = 'healthy' | 'diseased';
type Anchor = keyof typeof anchors;
interface Command {
  view?: View; state?: Specimen; clean?: boolean; particles?: boolean; phase?: number; playing?: boolean;
}
const views = { body: 'Göğüs', heart: 'Dört boşluk', septum: 'Septum' } as const;
const names = {
  septum: 'Septum interventriculare (karıncıklar arası bölme)',
  leftVentricle: 'Ventriculus sinister (sol karıncık)',
  rightVentricle: 'Ventriculus dexter (sağ karıncık)',
  pulmonaryTrunk: 'Truncus pulmonalis (akciğer atardamarı ana gövdesi)',
} as const;
const query = new URLSearchParams(location.search);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const initialView = query.get('view') as View;
const frames = {
  body: { center: new Vector3(-.5, 1.5, -.5), height: 21.5, width: 12 },
  heart: { center: new Vector3(0, .15, 0), height: 4.58, width: 3.25 },
  septum: { center: new Vector3(0, -.48, .1), height: 2.80, width: 2.8 },
};
const bodyScale = 3.35;
const anatomy = buildBody();

function CameraRig({ view, reset, label, labelElement, body, reduced, onReady }: {
  view: View; reset: number; label: Anchor | null; labelElement: RefObject<HTMLDivElement | null>;
  body: RefObject<Group | null>; reduced: boolean; onReady: (ready: boolean) => void;
}) {
  const { camera, gl, size } = useThree();
  const ortho = camera as OrthographicCamera;
  const controls = useRef<OrbitControls | null>(null);
  const desired = useRef({ center: new Vector3(), zoom: 1, moving: true });
  const initialized = useRef(false);
  const previousReset = useRef(reset);
  const projected = useMemo(() => new Vector3(), []);

  useLayoutEffect(() => {
    const orbit = new OrbitControls(ortho, gl.domElement);
    controls.current = orbit;
    orbit.enablePan = false;
    orbit.minPolarAngle = .28;
    orbit.maxPolarAngle = Math.PI - .28;
    orbit.zoomSpeed = .85;
    const cancelTravel = () => { desired.current.moving = false; onReady(true); };
    orbit.addEventListener('start', cancelTravel);
    return () => { orbit.dispose(); controls.current = null; };
  }, [ortho, gl, onReady]);

  useLayoutEffect(() => {
    const orbit = controls.current!;
    const frame = frames[view];
    const span = Math.max(frame.height, frame.width * size.height / size.width);
    const zoom = size.height / span;
    desired.current = { center: frame.center, zoom, moving: true };
    orbit.minZoom = zoom * .5;
    orbit.maxZoom = zoom * 4;
    onReady(false);
    const restoreDirection = !initialized.current || reset !== previousReset.current;
    if (restoreDirection || reduced) {
      const offset = restoreDirection
        ? new Vector3(2.2,.4,7).normalize().multiplyScalar(38)
        : ortho.position.clone().sub(orbit.target);
      orbit.target.copy(frame.center);
      ortho.position.copy(frame.center).add(offset);
      ortho.zoom = zoom;
      ortho.updateProjectionMatrix();
      orbit.update();
    }
    previousReset.current = reset;
    initialized.current = true;
  }, [view, reset, size.width, size.height, ortho, reduced, onReady]);

  useFrame((_, dt) => {
    const orbit = controls.current!;
    const target = desired.current;
    if (target.moving) {
      const step = reduced ? 1 : 1 - Math.exp(-Math.min(dt,.12) * 6.5);
      ortho.position.sub(orbit.target);
      orbit.target.lerp(target.center, step);
      ortho.position.add(orbit.target);
      ortho.zoom = MathUtils.lerp(ortho.zoom, target.zoom, step);
      ortho.updateProjectionMatrix();
      orbit.update();
      if (Math.abs(ortho.zoom-target.zoom) < .015 && orbit.target.distanceTo(target.center) < .001) {
        target.moving = false;
        onReady(true);
      }
    }
    if (body.current) body.current.visible = size.height / ortho.zoom > 7.2;
    if (label && labelElement.current) {
      projected.set(...anchors[label]).project(ortho);
      const x = (projected.x + 1) * .5 * size.width;
      const y = (1 - projected.y) * .5 * size.height;
      labelElement.current.style.setProperty('--anchor-x', x + 'px');
      labelElement.current.style.setProperty('--anchor-y', y + 'px');
      labelElement.current.hidden = x < 0 || x > size.width || y < 0 || y > size.height;
    }
  });
  return null;
}

export default function Preview() {
  const [reduced, setReduced] = useState(motion.matches);
  const [view, setView] = useState<View>(Object.hasOwn(views,initialView) ? initialView : reduced ? 'heart' : 'body');
  const [state, setState] = useState<Specimen>(query.get('state') === 'healthy' ? 'healthy' : 'diseased');
  const [playing, setPlaying] = useState(query.get('play') === '1' || (!query.has('phase') && !reduced));
  const [phase, setPhase] = useState(query.has('phase') ? MathUtils.clamp(Number(query.get('phase')) || 0,0,1) : .21);
  const [particles, setParticles] = useState(query.get('particles') !== '0');
  const [labels, setLabels] = useState(false);
  const [anchor, setAnchor] = useState<Anchor>('septum');
  const [clean, setClean] = useState(query.get('clean') === '1');
  const [ready, setReady] = useState(false);
  const [reset, setReset] = useState(0);
  const [intro, setIntro] = useState(!query.has('view') && !reduced);
  const body = useRef<Group>(null);
  const labelElement = useRef<HTMLDivElement>(null);
  const activeLabel = labels && !clean && view !== 'body' ? anchor : null;

  useEffect(() => {
    const listener = (event: MediaQueryListEvent) => {
      setReduced(event.matches);
      if (event.matches) { setPlaying(false); setIntro(false); }
    };
    motion.addEventListener('change',listener);
    return () => motion.removeEventListener('change',listener);
  }, []);
  useEffect(() => {
    if (!intro || !ready) return;
    const timer = window.setTimeout(() => {
      if (view === 'body') setView('heart');
      else { setView('septum'); setIntro(false); }
    }, view === 'body' ? 1600 : 3500);
    return () => window.clearTimeout(timer);
  }, [intro, ready, view]);
  useEffect(() => {
    const apply = (e: Event) => {
      const command = (e as CustomEvent<Command>).detail;
      setIntro(false);
      if (command.view && Object.hasOwn(views,command.view)) setView(command.view);
      if (command.state === 'healthy' || command.state === 'diseased') setState(command.state);
      if (command.clean !== undefined) setClean(command.clean);
      if (command.particles !== undefined) setParticles(command.particles);
      if (Number.isFinite(command.phase)) { setPhase(MathUtils.clamp(command.phase!,0,1)); setPlaying(false); }
      if (command.playing !== undefined) setPlaying(command.playing);
    };
    window.addEventListener('vitruvian:congenital',apply);
    return () => window.removeEventListener('vitruvian:congenital',apply);
  }, []);
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let previous: number | null = null;
    function update(now: number) {
      if (document.hidden) return;
      if (previous !== null) {
        const advance = (now - previous) / cycleDurationMs;
        setPhase(current => (current + advance) % 1);
      }
      previous = now;
      frame = requestAnimationFrame(update);
    }
    function syncVisibility() {
      cancelAnimationFrame(frame);
      previous = null;
      if (!document.hidden) frame = requestAnimationFrame(update);
    }
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, [playing]);

  const seek = (position: number) => { setPlaying(false); setPhase(position); };
  const selectView = (next: View) => { setIntro(false); setView(next); };
  const phaseName = phaseAt(phase) === 'pumping' ? 'Sistol' : 'Diyastol';
  return <main className={clean ? 'workbench clean' : 'workbench'} data-ready={ready}>
    {!clean && <header className="mast"><span className="brand"><Activity aria-hidden="true"/>Vitruvian</span><span>Dolaşım atlası</span></header>}
    {!clean && <div className="head"><h1>Ventriküler septal defekt</h1>
      <p>Akım bir karıncıktan diğerine hangi duvarı geçerek ulaşıyor?</p></div>}
    <div className="workspace" onPointerDownCapture={() => setIntro(false)} onWheelCapture={() => setIntro(false)} onKeyDownCapture={() => setIntro(false)}>
      <section className="viewer" aria-label="Etkileşimli kalp kesiti">
        <div className="stage">
          <Canvas orthographic camera={{near:.1,far:100,position:[2.2,.4,7]}} dpr={[1,1.6]} gl={{antialias:true,alpha:false,preserveDrawingBuffer:clean}}>
            <color attach="background" args={['#081719']}/>
            <ambientLight intensity={.9} color="#e3edf7"/>
            <directionalLight position={[3,5,6]} intensity={2.1} color="#f9f5e7"/>
            <directionalLight position={[-4,1,2]} intensity={1.0} color="#a3cfff"/>
            <directionalLight position={[1,4,-3]} intensity={1.4} color="#aaa8ff"/>
            <group ref={body} scale={bodyScale} position={BODY_HEART_CENTER.map(v => -v*bodyScale) as [number,number,number]}>
              <lineSegments geometry={anatomy.contours}><lineBasicMaterial vertexColors transparent opacity={.78} depthWrite={false}/></lineSegments>
              <lineSegments geometry={anatomy.wire}><lineBasicMaterial vertexColors transparent opacity={.19} depthWrite={false}/></lineSegments>
            </group>
            <CongenitalModel diseased={state==='diseased'} particles={particles} phase={phase}/>
            <CameraRig view={view} reset={reset} label={activeLabel} labelElement={labelElement} body={body} reduced={reduced} onReady={setReady}/>
          </Canvas>
          {activeLabel && <div className="callout" ref={labelElement}><i/><span>{names[activeLabel]}</span></div>}
          {!clean && <><div className="view-title"><Box size={17}/>{views[view]}</div><button className="reset" title="Başlangıç açısına dön" aria-label="Başlangıç açısına dön" onClick={() => setReset(n => n+1)}><RotateCcw size={17}/></button></>}
        </div>
        {!clean && <div className="transport"><button className="play" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Duraklat' : 'Oynat'}>{playing ? <Pause size={19}/> : <Play size={19}/>}</button>
          <div className="scrub"><label htmlFor="cycle">Kalp döngüsü</label><input id="cycle" type="range" min="0" max="1" step=".001" value={phase} onChange={e=>seek(+e.target.value)}/></div>
          <div className="phases">{(['Sistol','Diyastol'] as const).map((p,i)=><button key={p} aria-pressed={phaseName===p} onClick={()=>seek(phaseMidpoint(i===0?'pumping':'filling'))}>{p}</button>)}</div>
        </div>}
      </section>
      {!clean && <aside aria-label="Model ayarları">
        <fieldset><legend>Karşılaştırma</legend><div className="choice">{(['healthy','diseased'] as const).map((s,i)=><button key={s} aria-pressed={state===s} onClick={()=>setState(s)}>{i===0?'Sağlıklı':'VSD'}</button>)}</div></fieldset>
        <fieldset><legend>Kesit konumu</legend><div className="positions">{(Object.keys(views) as View[]).map((v,i)=>{const Icon = [Scan,Layers2,Focus][i];return <button key={v} aria-pressed={view===v} onClick={()=>selectView(v)}><Icon size={18}/>{views[v]}{view===v && <Check className="end" size={16}/>}</button>;})}</div></fieldset>
        <fieldset><legend>Katmanlar</legend><div className="toggles">
          <button aria-pressed={particles} onClick={()=>setParticles(!particles)}><CircleDot size={17}/>Parçacıklar<span className="switch"/></button>
          <button aria-pressed={labels} onClick={()=>{ if(!labels && view==='body') selectView('heart'); setLabels(!labels); }}><Tag size={17}/>Etiketler<span className="switch"/></button>
        </div>{labels && <select aria-label="İşaretlenen yapı" value={anchor} onChange={e=>setAnchor(e.target.value as Anchor)}>{Object.entries(names).map(([id,n])=><option key={id} value={id}>{n}</option>)}</select>}</fieldset>
        <p className="gesture">Döndürmek için sürükleyin. İki parmakla veya tekerlekle yakınlaştırın.</p>
      </aside>}
    </div>
    {!clean && <footer><span><AudioLines size={16}/>Sessiz model</span><span>Sağ ve sol hastaya göredir.</span></footer>}
  </main>;
}
