import { useEmbeddedSceneControls } from '../../v2/sceneControlsBridge';
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Activity, ChevronRight, CircleHelp, Crosshair, Droplets, Focus, MousePointer2, Pause, Play, RotateCcw, Tags, Target } from 'lucide-react';
import { cycleDurationMs } from '../../atlas/cardiacCycle';
import { ejecting, valveChannel } from '../../atlas/valveClock';
import { ComparisonScene } from './ComparisonScene';

type Orbit = { yaw: number; pitch: number; zoom: number };
type Frame = { phase: number; view: number; flow: boolean };
type CaptureFrame = Partial<Frame> & { orbit?: Orbit };
declare global {
  interface Window {
    setModelFrame?: (frame: CaptureFrame) => void;
    setModelShot?: (time: number) => void;
  }
}

const neutralOrbit: Orbit = { yaw: 0, pitch: 0, zoom: 1 };
const angles = ['Vücutta yeri', 'Karşıdan', 'Eğik kesit'];
const options = new URLSearchParams(location.search);
const blind = options.get('blind') === '1';
const capture = options.get('capture') === '1';
const valvePreset = options.get('inline') === '1' && options.get('scene') === 'valve';
const tourDurationMs = 14000;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)');
const limit = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => value * value * (3 - 2 * value);

/** Normalized shot time is independent of the shared cardiac phase. */
export function modelShot(time: number): Frame {
  const t = limit(time);
  const ramp = (a: number, b: number) => ease(limit((t - a) / (b - a)));
  const view = ramp(0.06, 0.20) + ramp(0.45, 0.59);
  // Preserve the peak aperture throughout the camera move. The second
  // complete beat lets the same ventricular outflow tract be seen in motion.
  const phase = t < 0.72
    ? 0.5 * ramp(0.23, 0.39) + 0.5 * ramp(0.60, 0.72)
    : limit((t - 0.72) / 0.28);
  return { view, phase, flow: t >= 0.59 };
}

function initialFrame(): Frame {
  if (valvePreset) return { phase: .5, view: 2, flow: true };
  return (reducedMotion().matches || options.has('inline')) && !capture
    ? { phase: 0.5, view: 1, flow: false }
    : modelShot(0);
}

export default function Preview() {
  const [frame, setFrame] = useState(initialFrame);
  const [orbit, setOrbit] = useState(neutralOrbit);
  const [labels, setLabels] = useState(valvePreset);
  const [finding,setFinding] = useState<'ask'|'retry'|'correct'|'shown'>();
  const asking = finding==='ask' || finding==='retry';
  const [playing, setPlaying] = useState((blind || (valvePreset && options.get('guided') === '1')) && !capture && !reducedMotion().matches);
  const [guided, setGuided] = useState((!reducedMotion().matches && !options.has('inline')) || capture);
  const elapsed = useRef(0);
  const manualPhase = useRef(frame.phase);
  const currentView = Math.round(frame.view);

  useEffect(() => {
    if (!blind) document.title = 'Aort kapağı darlığı | Vitruvian';
    const media = reducedMotion();
    const onMotion = () => {
      if (media.matches) {
        setPlaying(false);
        setGuided(false);
        setFrame({ phase: 0.5, view: 1, flow: false });
        manualPhase.current = 0.5;
      }
    };
    media.addEventListener('change', onMotion);
    return () => media.removeEventListener('change', onMotion);
  }, []);

  useEffect(() => {
    if (!capture) return;
    window.setModelFrame = ({ orbit: pose, ...values }) => flushSync(() => {
      setPlaying(false);
      if (pose) setOrbit(pose);
      setFrame(previous => ({ ...previous, ...values }));
    });
    window.setModelShot = time => flushSync(() => {
      setPlaying(false);
      setOrbit(neutralOrbit);
      setFrame(modelShot(time));
    });
    return () => { delete window.setModelFrame; delete window.setModelShot; };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let last: number | undefined;
    let handle = 0;
    const tick = (now: number) => {
      const dt = last === undefined || document.hidden ? 0 : now - last;
      last = now;
      if (dt && guided) {
        elapsed.current = limit(elapsed.current + dt / tourDurationMs);
        const next = modelShot(elapsed.current);
        manualPhase.current = next.phase;
        setFrame(next);
        if (elapsed.current >= 1 && !blind) { setPlaying(false); return; }
        if (elapsed.current >= 1) elapsed.current = 0;
      } else if (dt) {
        manualPhase.current = (manualPhase.current + dt / cycleDurationMs) % 1;
        const phase = manualPhase.current;
        setFrame(previous => ({ ...previous, phase }));
      }
      handle = requestAnimationFrame(tick);
    };
    const resetClock = () => { last = undefined; };
    document.addEventListener('visibilitychange', resetClock);
    handle = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(handle);
      document.removeEventListener('visibilitychange', resetClock);
    };
  }, [playing, guided]);

  const manual = useCallback((changes: Partial<Frame>) => {
    setFinding(undefined);
    setPlaying(false);
    setGuided(false);
    if (changes.phase !== undefined) manualPhase.current = changes.phase;
    setFrame(previous => ({ ...previous, ...changes }));
  }, []);

  const togglePlay = useCallback(() => {
    setFinding(undefined);
    if (!playing && guided && elapsed.current >= 1) {
      elapsed.current = 0;
      manualPhase.current = 0;
      setFrame(modelShot(0));
    } else if (!playing && !guided && manualPhase.current === 1) {
      manualPhase.current = 0;
      setFrame(previous => ({ ...previous, phase: 0 }));
    }
    setPlaying(value => !value);
  }, [guided, playing]);

  const restart = () => {
    setFinding(undefined);
    elapsed.current = 0;
    manualPhase.current = 0;
    setOrbit(neutralOrbit);
    setFrame(modelShot(0));
    setGuided(true);
    setPlaying(true);
  };
  const changeAngle = (view: number) => {
    manual({ view });
    setOrbit(neutralOrbit);
  };
  const moveOrbit = (next: Orbit) => {
    if (guided) manual({});
    setOrbit(next);
  };

  useEffect(() => {
    if (blind) return;
    const keyboard = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLInputElement) return;
      if (event.key === ' ' && !(event.target instanceof HTMLElement && event.target.closest('button, summary, a'))) {
        event.preventDefault();
        togglePlay();
      } else if (['ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault();
        manual({ phase: limit(manualPhase.current + (event.key === 'ArrowRight' ? 0.025 : -0.025)) });
      }
    };
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  }, [manual, togglePlay]);

  useEmbeddedSceneControls(options.get('inline') === '1' && !blind && !capture, 'aortic', command => {
    if (command === 'zoom-in') {
      setOrbit(p => ({ ...p, zoom: Math.min(p.zoom * 1.18, 2.7) }));
    } else if (command === 'pause') {
      setPlaying(false);
    } else {
      manual({ view: 2, phase: .5, flow: true });
    }
  });

  // While this frame is visible the diagram follows it. Pausing or seeking on
  // either side must leave the two views at the same point in the cycle.
  useEffect(()=>{
    if (!options.has('inline') || window.parent===window || blind || capture) return;
    window.parent.postMessage({channel:valveChannel,phase:frame.phase,playing},location.origin);
  },[frame.phase,playing]);
  useEffect(()=>{
    if (!options.has('inline') || window.parent===window || blind || capture) return;
    function command(event:MessageEvent) {
      if(event.origin!==location.origin || event.source!==window.parent || event.data?.channel!==valveChannel) return;
      const action=event.data.command;
      if(action==='toggle') togglePlay();
      if(action==='filling' || action==='pumping') manual({phase:action==='filling' ? 0 : .5});
    }
    window.addEventListener('message',command);
    return ()=>window.removeEventListener('message',command);
  },[manual,togglePlay]);

  const phaseName = ejecting(frame.phase) ? 'Sistol' : 'Diyastol';
  function challenge() {
    manual({view:1,phase:.5,flow:false});
    setLabels(false);
    setOrbit(neutralOrbit);
    setFinding('ask');
  }
  function identify(mineral:boolean) {
    setFinding(mineral?'correct':'retry');
    if (mineral) setLabels(true);
  }
  const observation = finding==='ask' ? 'Daralmış kapakta bir kalsiyum birikimini bul ve üzerine dokun.'
    : finding==='retry' ? 'Seçtiğin yerde belirgin birikim yok. Yaprakçık tabanındaki açık renkli kabartıları ara.'
    : finding==='correct' ? 'Doğru. Kalsifik nodülü buldun. Sertleşen yaprakçık sistolde daha az açılır.'
    : finding==='shown' ? 'Daralmış kapaktaki işaret kalsifik bir nodülü gösteriyor. İki modelde aynı bölgeyi karşılaştır.'
    : currentView===0 ? 'Sol karıncıktan çıkan kan aort kapağından geçer. Kapak düzlemine yaklaşmak için karşıdan bak.'
    : !ejecting(frame.phase) ? 'Diyastolde serbest kenarlar buluşur. Bu örnekte iki kapak da kapanır. Darlığı görmek için sistole geç.'
    : currentView===2 && frame.flow ? 'Aynı debide dar açıklıktan geçen kan hızlanır. Oklar akım yönünü gösterir. Parçacıklar ölçekli değildir.'
    : currentView===2 ? 'Kesitte sol karıncık altta, çıkan aort üsttedir. Kanın izlediği yolu görmek için akımı aç.'
    : 'Sistolde iki açıklığı karşılaştır. Daralmış kapakta sarımsı kalsiyum birikimleri yaprakçık hareketini kısıtlar.';
  const pair = <div className="model-pair" data-zoom={orbit.zoom} data-view={frame.view} data-playing={playing}>
    {(['healthy', 'diseased'] as const).map(variant =>
      <figure key={variant} className="specimen">
        {!blind && <figcaption>{variant === 'healthy' ? 'Sağlıklı kapak' : 'Daralmış kapak'}</figcaption>}
        <div className="specimen-scene" data-specimen={variant}>
          <ComparisonScene variant={variant} {...frame} labels={!blind && frame.view >= 0.9 && labels} orbit={orbit} onOrbit={moveOrbit}
            onFind={asking ? identify : undefined} />
        </div>
      </figure>
    )}
  </div>;
  if (blind) return <main className="blind-preview">{pair}</main>;

  return <main className="model-preview" id="model">
    <header className="model-header">
      <a className="brand" href={location.protocol === 'file:' ? '#model' : './index.html'} aria-label={location.protocol === 'file:' ? 'Modele dön' : 'Vitruvian ana ekran'}><Crosshair aria-hidden size={21} />Vitruvian</a>
      <ChevronRight aria-hidden size={14} />
      <span>Model atölyesi</span>
    </header>
    <div className="model-title">
      <div><h1>Aort kapağı darlığı</h1><p lang="la">Stenosis valvae aortae</p></div>
      <p className="model-question">Kapak hangi noktada açılmayı bırakıyor?</p>
    </div>
    <section aria-label="Eşzamanlı sağlıklı ve hastalıklı karşılaştırma" className="workbench">
      <div className="toolbar">
        <div role="group" aria-label="Kamera açısı" className="angle-selector">
          {angles.map((angle, view) => <button key={angle} aria-pressed={view === currentView} onClick={() => changeAngle(view)}>{angle}</button>)}
        </div>
        <div role="group" aria-label="Model katmanları" className="layer-selector">
          <button aria-pressed={frame.flow && currentView===2} onClick={() => {
            manual(frame.flow && currentView===2 ? {flow:false} : {flow:true,view:2});
            if (currentView!==2) setOrbit(neutralOrbit);
          }}><Droplets size={17} />Akım</button>
          <button disabled={frame.view < 0.9 || asking} aria-pressed={labels} onClick={() => setLabels(!labels)}><Tags size={17} />Etiketler</button>
        </div>
      </div>
      {pair}
      <div className="valve-observation" data-finding={finding}>
        <p aria-live={finding ? 'polite' : 'off'}>{observation}</p>
        {asking ? <button onClick={()=>{setLabels(true);setOrbit(neutralOrbit);setFinding('shown');}}>Yanıtı göster</button>
          : <button onClick={challenge}><Target size={16}/>Odağı bul</button>}
      </div>
      <div className="transport">
        <button className="play" onClick={togglePlay}>{playing ? <Pause size={17} /> : <Play size={17} />}{playing ? 'Duraklat' : guided ? 'Çekimi oynat' : 'Atımı oynat'}</button>
        <div className="cycle-control">
          <div><label htmlFor="phase">Kalp döngüsü</label><output htmlFor="phase">{phaseName}</output></div>
          <input id="phase" type="range" min="0" max="1000" step="1" value={Math.round(frame.phase * 1000)} aria-valuetext={phaseName} onChange={event => manual({ phase: Number(event.target.value) / 1000 })} />
        </div>
        <button className="tool" title="En geniş açılma anında durdur" onClick={() => { manual({ phase: 0.5, view: currentView === 0 ? 1 : frame.view }); setOrbit(neutralOrbit); }}><Focus size={17} />En geniş açıklık</button>
        <button className="tool restart" title="Kılavuzlu çekimi baştan oynat" aria-label="Kılavuzlu çekimi baştan oynat" onClick={restart}><RotateCcw size={17} /></button>
      </div>
    </section>
    <footer className="model-footer">
      <span className="gesture"><MousePointer2 size={15} />Sürükleyerek döndürün. Tekerlekle veya iki parmakla yakınlaştırın.</span>
      <details><summary><CircleHelp size={16} />Model notu</summary>
        <div className="note">
          <h2>Üç yaprakçıklı kapak</h2>
          <p>Sol karıncık kasılınca aort kapağı açılır. Bu örnekte üç yaprakçıklı kapağın kireçlenip sertleşen yaprakçıkları tam açılamaz. Kan daha dar bir açıklıktan aorta çıkar. Karıncık bu engeli aşmak için daha yüksek basınç üretir.</p>
          <p>Çekim ardışık iki kalp atımını yavaşlatır. İki modelde kök çapı, evre ve kamera eşleşir. Parçacık izleri kanın yönünü gösterir.</p>
          <p>Bu örnek üç yaprakçıklı bir kapakta kalsifik darlığı gösterir. Karşıdan bakış aort tarafındandır. Hareket ve zamanlama temsilîdir. Bu görüntüden kapak alanı, basınç farkı veya darlık derecesi ölçülemez.</p>
          <p>Eğik kesitte akım yolunu görebilmen için damar duvarının ön yarısı kaldırılır. Yaprakçıkların yalnızca merkezden geçen bir kesiti görünür.</p>
          <p><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8115410/" target="_blank" rel="noreferrer">British Society of Echocardiography</a></p>
          <p><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12059746/" target="_blank" rel="noreferrer">Age Differences in Aortic Stenosis</a></p>
          <p><a href="https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-aortic-valve-stenosis" target="_blank" rel="noreferrer">American Heart Association</a></p>
          <p className="shortcuts"><Activity size={15} />Boşluk ile oynatın veya duraklatın. Sol ve sağ oklarla evreyi değiştirin.</p>
        </div>
      </details>
    </footer>
  </main>;
}
