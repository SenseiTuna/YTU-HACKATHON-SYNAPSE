import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/space-grotesk/wght.css';
import { Specimen } from './Specimen';
import { gallstonesLabels } from './GallstonesModel';
import './preview.css';

const sites = {free: 'Kesede', cystic: 'Sistik kanalda', common: 'Koledokta'} as const;
type Site = keyof typeof sites;
type State = { detail: number; site: Site; time: number; clean: boolean; labels: boolean; particles: boolean; playing: boolean };
declare global { interface Window { gallstonesPreview?: {seek: (p: Partial<State>) => void} } }
const initial: State = {detail: 0, site: 'free', time: 0, clean: false, labels: false, particles: true, playing: false};
const frontal = {yaw: 0, pitch: 0, zoom: 1};
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const query = new URLSearchParams(location.search);
const inline = query.get('inline') === '1';
const requestedSite = query.get('site');
const inlineSite: Site = requestedSite === 'common' || requestedSite === 'free' ? requestedSite : 'cystic';
function Viewer() {
  const [state, set] = useState<State>(() => inline
    ? {...initial, site: inlineSite, detail: 1, playing: !motion.matches}
    : initial);
  const [orbit, setOrbit] = useState(frontal);
  const travel = useRef(0);
  const seek = useCallback((position: Partial<State>) => set(s => ({...s, ...position})), []);
  useEffect(() => {
    window.gallstonesPreview = {seek: p => {cancelAnimationFrame(travel.current); seek(p)}};
    const stop = () => {if (motion.matches) seek({playing: false})};
    motion.addEventListener('change', stop);
    return () => {delete window.gallstonesPreview; cancelAnimationFrame(travel.current); motion.removeEventListener('change', stop)};
  }, [seek]);
  useEffect(() => {
    if (!state.playing) return;
    let frame = 0, last = performance.now();
    const resetClock = () => { last = performance.now(); };
    const tick = (now: number) => {
      const dt = document.hidden ? 0 : Math.max(0, (now - last) / 1000);
      last = now;
      set(s => {
        if (!s.playing) return s;
        const time = Math.min(6, s.time + dt);
        return {...s, time, playing: time < 6};
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', resetClock);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', resetClock); };
  }, [state.playing]);
  const rotate = useCallback((dx: number, dy: number) => setOrbit(v => ({...v, yaw: v.yaw + dx, pitch: Math.max(-1.3, Math.min(1.3, v.pitch + dy))})), []);
  const zoom = useCallback((factor: number) => setOrbit(v => ({...v, zoom: Math.max(.5, Math.min(3, v.zoom * factor))})), []);
  function go(detail: number) {
    cancelAnimationFrame(travel.current);
    setOrbit(frontal);
    const start = state.detail, began = performance.now();
    function move(now: number) {
      const progress = motion.matches ? 1 : Math.min(1, (now - began) / 850);
      seek({detail: start + (detail - start) * progress});
      if (progress < 1) travel.current = requestAnimationFrame(move);
    }
    move(began);
  }
  return <main className={'workbench' + (state.clean ? ' clean' : '') + (inline ? ' inline' : '')}>
    <header className="heading"><div><h1>Safra taşı</h1><p>Taşın durduğu yer değiştiğinde hangi yol açık kalır?</p></div></header>
    <div className="instrument"><div className="topbar">
      <div className="seg shot" role="group" aria-label="Görünüm">{['Genel görünüm', 'Kesit'].map((text, i) => <button key={text} aria-pressed={Math.round(state.detail) === i} onClick={() => go(i)}>{text}</button>)}</div>
      <div className="seg shot" role="group" aria-label="Taşın yeri">{(Object.keys(sites) as Site[]).map(site => <button key={site} aria-pressed={site === state.site} onClick={() => {go(1); seek({site, time: 0, playing: inline && !motion.matches})}}>{sites[site]}</button>)}</div>
      <div className="layer-buttons"><button aria-pressed={state.labels} onClick={() => seek({labels: !state.labels})}>Etiketler</button><button aria-pressed={state.particles} onClick={() => seek({particles: !state.particles})}>Akış izleri</button></div>
    </div>
    <div className="pair" data-pair>{(['healthy','gallstones'] as const).map(variant => <Specimen key={variant} variant={variant}
      view={{...orbit, detail: state.detail}} site={state.site} time={state.time} particles={state.particles} labels={state.labels && !state.clean} onOrbit={rotate} onZoom={zoom}/>)}</div>
    {state.labels && <ol className="key">{gallstonesLabels.map(l => <li key={l.id}>{l.label}</li>)}</ol>}
    <div className="transport"><button className="play" onClick={() => {if (!state.playing && state.detail===0) go(1); seek({playing: !state.playing, time: state.time >= 6 ? 0 : state.time})}}>{state.playing ? 'Duraklat' : 'Oynat'}</button>
      <label className="scrub"><span>Safra akışı</span><input aria-label="Evre" type="range" min="0" max="6" step=".01" value={state.time} onChange={e => seek({time: Number(e.target.value), playing:false})}/></label>
      <div className="lens-tools"><button aria-label="Uzaklaştır" onClick={() => zoom(.85)}>−</button><button aria-label="Yakınlaştır" onClick={() => zoom(1.18)}>+</button></div>
      <button onClick={() => {cancelAnimationFrame(travel.current); setOrbit(frontal); set(initial)}}>Yeniden başlat</button>
    </div></div>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Viewer/>);
