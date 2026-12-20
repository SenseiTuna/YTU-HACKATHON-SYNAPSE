import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Group, MathUtils, OrthographicCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Activity, AudioLines, Box, Check, CircleDot, Focus, Layers2, Pause, Play, RotateCcw, Scan, Tag } from 'lucide-react';
import { buildBody } from '../../anatomy/geometry';
import StrokeModel, { anchors, lodgingPhase } from './Model';

const sequenceDurationMs = 11000;

type View = 'body' | 'branch' | 'surface';
type Specimen = 'healthy' | 'diseased';
type Anchor = keyof typeof anchors;
interface Command {
  view?: View; state?: Specimen; clean?: boolean; particles?: boolean; phase?: number; playing?: boolean;
  /** Fraction of the camera move when seeking a still between two guided views. */
  cameraProgress?: number;
}
const views = { body: 'Baş', branch: 'Dal ayrımı', surface: 'Korteks' } as const;
const names = {
  carotid: 'Arteria carotis interna (iç karotis atardamarı)',
  mca: 'Arteria cerebri media (orta serebral arter)',
  cortex: 'Cortex cerebri (beyin kabuğu)',
} as const;
const query = new URLSearchParams(location.search);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const initialView = query.get('view') as View;
const openingView: View = Object.hasOwn(views,initialView) ? initialView : query.has('inline') || motion.matches ? 'branch' : 'body';
const frames = {
  body: { center: new Vector3(0,-1,0), height: 8, width: 6.5 },
  branch: { center: new Vector3(.30,.02,.89), height: 2.95, width: 3.6 },
  surface: { center: new Vector3(0,-.23,0), height: 3.92, width: 4.95 },
};
const bodyScale = 6.5;
const anatomy = buildBody();

function CameraRig({ view, phase, cameraProgress, reset, label, labelElement, body, reduced, onReady }: {
  view: View; phase: number; cameraProgress: number; reset: number; label: Anchor | null; labelElement: RefObject<HTMLDivElement | null>;
  body: RefObject<Group | null>; reduced: boolean; onReady: (ready: boolean) => void;
}) {
  const { camera, gl, size } = useThree();
  const ortho = camera as OrthographicCamera;
  const controls = useRef<OrbitControls | null>(null);
  const desired = useRef({ center: new Vector3(), zoom: 1, moving: true });
  const manual = useRef(false);
  const initialized = useRef(false);
  const previousReset = useRef(reset);
  const projected = useMemo(() => new Vector3(), []);
  // Keep the superior edge fixed as the embolus enters at y = -1.96.
  // Ease the inferior edge upward only as the clot moves into the carotid siphon.
  const lead = view === 'branch' ? 1 - MathUtils.smoothstep(phase, 0, .18) : 0;
  const framing = useMemo(() => {
    const frame = frames[view];
    const center = frame.center.clone();
    center.y -= .36 * lead;
    const span = Math.max(frame.height + .72 * lead, frame.width * size.height / size.width);
    let zoom = size.height / span;
    if (cameraProgress < 1 && view !== 'body') {
      const previous = view === 'branch' ? frames.body : frames.branch;
      const initialZoom = Math.min(size.height / previous.height, size.width / previous.width);
      center.lerp(previous.center, 1 - cameraProgress);
      zoom = MathUtils.lerp(initialZoom, zoom, cameraProgress);
    }
    return { center, zoom };
  }, [view, lead, cameraProgress, size.height, size.width]);

  useLayoutEffect(() => {
    const orbit = new OrbitControls(ortho, gl.domElement);
    controls.current = orbit;
    orbit.enablePan = false;
    orbit.minPolarAngle = .28;
    orbit.maxPolarAngle = Math.PI - .28;
    orbit.zoomSpeed = .85;
    const cancelTravel = () => { manual.current = true; desired.current.moving = false; onReady(true); };
    orbit.addEventListener('start', cancelTravel);
    return () => { orbit.dispose(); controls.current = null; };
  }, [ortho, gl, onReady]);

  useLayoutEffect(() => {
    manual.current = false;
  }, [view, reset, size.width, size.height]);

  useLayoutEffect(() => {
    if (manual.current) return;
    const orbit = controls.current!;
    const { center, zoom } = framing;
    desired.current = { center, zoom, moving: true };
    orbit.minZoom = zoom * .5;
    orbit.maxZoom = zoom * 4;
    onReady(false);
    const restoreDirection = !initialized.current || reset !== previousReset.current;
    // Seeking backward moves the clot immediately. Lower the camera in the
    // same frame so the earlier clot position never waits below the viewport.
    const rewinding = view === 'branch' && center.y < orbit.target.y;
    if (restoreDirection || reduced || rewinding) {
      const offset = restoreDirection
        ? new Vector3(0,0,7).normalize().multiplyScalar(38)
        : ortho.position.clone().sub(orbit.target);
      orbit.target.copy(center);
      ortho.position.copy(center).add(offset);
      ortho.zoom = zoom;
      ortho.updateProjectionMatrix();
      orbit.update();
    }
    previousReset.current = reset;
    initialized.current = true;
  }, [framing, reset, ortho, reduced, onReady]);

  useFrame((_, dt) => {
    const orbit = controls.current!;
    const target = desired.current;
    if (target.moving) {
      const step = reduced ? 1 : 1 - Math.exp(-dt * 6.5);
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
    if (body.current) body.current.visible = view === 'body';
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
  const [view, setView] = useState<View>(openingView);
  const [cameraProgress, setCameraProgress] = useState(1);
  const [state, setState] = useState<Specimen>(query.get('state') === 'healthy' ? 'healthy' : 'diseased');
  const [playing, setPlaying] = useState(query.get('play') === '1' || (!query.has('phase') && !reduced));
  const [phase, setPhase] = useState(query.has('phase') ? MathUtils.clamp(Number(query.get('phase')) || 0,0,1) : reduced && !query.has('inline') ? .86 : 0);
  const [particles, setParticles] = useState(query.get('particles') !== '0');
  const [labels, setLabels] = useState(false);
  const [anchor, setAnchor] = useState<Anchor>('mca');
  const [clean, setClean] = useState(query.get('clean') === '1');
  const [ready, setReady] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [reset, setReset] = useState(0);
  const [intro, setIntro] = useState(!query.has('view') && (!reduced || query.has('inline')));
  const body = useRef<Group>(null);
  const labelElement = useRef<HTMLDivElement>(null);
  const activeLabel = labels && !clean && view !== 'body' ? anchor : null;

  useEffect(() => {
    const listener = (event: MediaQueryListEvent) => {
      setReduced(event.matches);
      if (event.matches) setPlaying(false);
    };
    motion.addEventListener('change',listener);
    return () => motion.removeEventListener('change',listener);
  }, []);
  useEffect(() => {
    if (!intro || !ready) return;
    if (view === 'body' && phase >= .13) setView('branch');
    if (view === 'branch' && phase >= .78) {
      setView('surface');
      setIntro(false);
    }
  }, [intro, ready, view, phase]);
  useEffect(() => {
    const apply = (e: Event) => {
      const command = (e as CustomEvent<Command>).detail;
      setIntro(false);
      setCameraProgress(Number.isFinite(command.cameraProgress) ? MathUtils.clamp(command.cameraProgress!,0,1) : 1);
      if (command.view && Object.hasOwn(views,command.view)) setView(command.view);
      if (command.state === 'healthy' || command.state === 'diseased') setState(command.state);
      if (command.clean !== undefined) setClean(command.clean);
      if (command.particles !== undefined) setParticles(command.particles);
      if (Number.isFinite(command.phase)) { setPhase(MathUtils.clamp(command.phase!,0,1)); setPlaying(false); }
      if (command.playing !== undefined) setPlaying(command.playing);
    };
    window.addEventListener('vitruvian:stroke',apply);
    return () => window.removeEventListener('vitruvian:stroke',apply);
  }, []);
  useEffect(() => {
    if (!playing || !mounted) return;
    let handle: number;
    let last = performance.now();
    const resetClock = () => { last = performance.now(); };
    function update(now: number) {
      const advance = Math.max(0,now-last) / sequenceDurationMs;
      last = now;
      if (!document.hidden) setPhase(current => Math.min(1, current + advance));
      handle = requestAnimationFrame(update);
    }
    handle = requestAnimationFrame(update);
    document.addEventListener('visibilitychange',resetClock);
    return () => { cancelAnimationFrame(handle); document.removeEventListener('visibilitychange',resetClock); };
  }, [playing,mounted]);

  useEffect(() => {
    if (phase >= 1) setPlaying(false);
  }, [phase]);
  const togglePlay = () => {
    if (!playing && phase >= 1) {
      setPhase(0);
      setView(openingView);
      setIntro(!query.has('view'));
    }
    setPlaying(!playing);
  };
  const seek = (position: number) => { setIntro(false); setPlaying(false); setPhase(position); };
  const selectView = (next: View) => { setIntro(false); setView(next); };
  const phaseName = phase < lodgingPhase ? 'Önce' : 'Sonra';
  return <main className={clean ? 'workbench clean' : 'workbench'} data-ready={ready}>
    {!clean && <header className="mast"><span className="brand"><Activity aria-hidden="true"/>Vitruvian</span><span>Dolaşım atlası</span></header>}
    {!clean && <div className="head"><h1>Akut iskemik inme</h1>
      <p>Bir daldaki tıkanma beynin hangi bölümünü etkiliyor?</p></div>}
    <div className="workspace">
      <section className="viewer" aria-label="Sol beyin yarımküresinin etkileşimli damar modeli">
        <div className="stage" onPointerDownCapture={() => setIntro(false)} onWheelCapture={() => setIntro(false)}>
          <Canvas orthographic camera={{near:.1,far:100,position:[2.2,.4,7]}} dpr={[1,1.6]} gl={{antialias:true,alpha:false,preserveDrawingBuffer:clean}} onCreated={() => setMounted(true)}>
            <color attach="background" args={['#081719']}/>
            <ambientLight intensity={.9} color="#e3edf7"/>
            <directionalLight position={[3,5,6]} intensity={2.1} color="#f9f5e7"/>
            <directionalLight position={[-4,1,2]} intensity={1.0} color="#a3cfff"/>
            <directionalLight position={[1,4,-3]} intensity={1.4} color="#aaa8ff"/>
            <group ref={body} scale={bodyScale} rotation={[0,-Math.PI/2,0]} position={[0,-3.29*bodyScale,-.38]}>
              <lineSegments geometry={anatomy.contours}><lineBasicMaterial vertexColors transparent opacity={.78} depthWrite={false}/></lineSegments>
              <lineSegments geometry={anatomy.wire}><lineBasicMaterial vertexColors transparent opacity={.19} depthWrite={false}/></lineSegments>
            </group>
            <StrokeModel diseased={state==='diseased'} particles={particles} phase={phase}/>
            <CameraRig view={view} phase={phase} cameraProgress={clean && !playing ? cameraProgress : 1} reset={reset} label={activeLabel} labelElement={labelElement} body={body} reduced={reduced} onReady={setReady}/>
          </Canvas>
          {activeLabel && <div className="callout" ref={labelElement}><i/><span>{names[activeLabel]}</span></div>}
          {!clean && <><div className="view-title"><Box size={17}/>{views[view]}</div><button className="reset" title="Başlangıç açısına dön" aria-label="Başlangıç açısına dön" onClick={() => setReset(n => n+1)}><RotateCcw size={17}/></button></>}
        </div>
        {!clean && <div className="transport"><button className="play" onClick={togglePlay} aria-label={playing ? 'Duraklat' : 'Oynat'}>{playing ? <Pause size={19}/> : <Play size={19}/>}</button>
          <div className="scrub"><label htmlFor="cycle">Olay evresi</label><input id="cycle" type="range" min="0" max="1" step=".001" value={phase} onChange={e=>seek(+e.target.value)}/></div>
          <div className="phases">{(['Önce','Sonra'] as const).map((p,i)=><button key={p} aria-pressed={phaseName===p} onClick={()=>seek(i===0 ? .53 : .86)}>{p}</button>)}</div>
        </div>}
      </section>
      {!clean && <aside aria-label="Model ayarları">
        <fieldset><legend>Karşılaştırma</legend><div className="choice">{(['healthy','diseased'] as const).map((s,i)=><button key={s} aria-pressed={state===s} onClick={()=>setState(s)}>{i===0?'Sağlıklı':'Emboli'}</button>)}</div></fieldset>
        <fieldset><legend>Görünüm</legend><div className="positions">{(Object.keys(views) as View[]).map((v,i)=>{const Icon = [Scan,Layers2,Focus][i];return <button key={v} aria-pressed={view===v} onClick={()=>selectView(v)}><Icon size={18}/>{views[v]}{view===v && <Check className="end" size={16}/>}</button>;})}</div></fieldset>
        <fieldset><legend>Katmanlar</legend><div className="toggles">
          <button aria-pressed={particles} onClick={()=>setParticles(!particles)}><CircleDot size={17}/>Parçacıklar<span className="switch"/></button>
          <button aria-pressed={labels} onClick={()=>{ if(!labels && view==='body') selectView('branch'); setLabels(!labels); }}><Tag size={17}/>Etiketler<span className="switch"/></button>
        </div>{labels && <select aria-label="İşaretlenen yapı" value={anchor} onChange={e=>setAnchor(e.target.value as Anchor)}>{Object.entries(names).map(([id,n])=><option key={id} value={id}>{n}</option>)}</select>}</fieldset>
        <p className="gesture">Döndürmek için sürükleyin. İki parmakla veya tekerlekle yakınlaştırın.</p>
      </aside>}
    </div>
    {!clean && <footer><span><AudioLines size={16}/>Sessiz model</span><span>Sol yarımküre / dış yan görünüm</span></footer>}
  </main>;
}
