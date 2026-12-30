import {
  lazy, Suspense, useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore,
  type KeyboardEvent, type PointerEvent,
} from 'react';
import {
  Activity, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, CircleDot, Crosshair, Focus,
  Languages, Layers3, Minus, Moon, Pause, Play, Plus, Radio, RotateCcw, ScanLine, ShieldAlert, Sun, Upload, Wifi, X,
} from 'lucide-react';
import { useCardiacCycle } from '../atlas/useCardiacCycle';
import { diagramPosition, valveChannel } from '../atlas/valveClock';
import { categories, pathologies, pathologyCount, regions, type Pathology } from './pathologies';
import { PathologySection } from './PathologySection';
import { CaseReading } from './CaseReading';
import { InlineModel, modelPages } from './InlineModel';
import { atlasReference } from '../systems/caseReferences';
import { atlasSystems } from './organSystems';
import { isControlledModel, type SceneCommand } from './sceneControls';
import { executeSceneCommands } from './sceneControlsBridge';
import { caseGuides } from './caseGuides';
import { OrganControls, OrganDetails, OrganMapLink, organRoute, readOrganRoute } from './OrganExplorer';
import { organInSystem, organs, visibleOrganIds, type OrganId } from './organCatalog';
import { TelemetryPanel, number } from './TelemetryPanel';
import { AssistantTerminal, TelemetryReview } from './AssistantPanels';
import { AtlasSearch } from './AtlasSearch';
import { assistantEnabled, summarizeTelemetry } from './assistantClient';
import { readAtlasScene } from './scenePresets';
import { FavoriteButton, useFavorites } from './Favorites';
import type { AccountSession } from './accountLibrary';
import { parseTelemetry, profiles, type TelemetrySample } from './telemetry';
import { telemetryOrgans, type TelemetryOrgan } from './telemetryChannels';
import { english, formatFixed, formatPercent, languageUrl, rememberLanguage, siteHome } from './locale';
import type { ScanLayers } from './ScannerScene';
import './hud.css';

const ScannerScene = lazy(() => import('./ScannerScene'));
const CaseReferenceView = lazy(()=>import('../systems/CaseReferenceView'));
const AccountPanel = lazy(() => import('./AccountPanel'));
const accountEnabled = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
const angleSteps = [
  { label: 'Ön', name: 'Ön görünüm', angle: 0, Icon: ArrowUp },
  { label: 'Arka', name: 'Arka görünüm', angle: 180, Icon: ArrowDown },
  { label: 'Sol', name: 'Sol görünüm', angle: 270, Icon: ArrowLeft },
  { label: 'Sağ', name: 'Sağ görünüm', angle: 90, Icon: ArrowRight },
];

function watchRoute(update: () => void) {
  window.addEventListener('hashchange', update);
  return () => window.removeEventListener('hashchange', update);
}

const getRoute = () => window.location.hash;
const themePreference = 'vitruvian-theme';
const motionPreference = '(prefers-reduced-motion: reduce)';
const irregularCycle = [4100, 5600, 3350, 5050];
const clampZoom = (value: number) => Math.max(.83, Math.min(2.65, value));

function AtlasIndex({ active }: { active: Pathology }) {
  const [category, setCategory] = useState(active.category);
  useEffect(() => setCategory(active.category), [active.category]);
  return <section className="hud-panel case-index">
    <OrganMapLink />
    <div className="panel-strip"><h2><Layers3 size={15} /> Patoloji matrisi</h2><span>{pathologyCount} vaka</span></div>
    <select className="case-picker" aria-label="Vaka seç" value={active.id}
      onChange={event => { window.location.hash = 'atlas/' + event.currentTarget.value; }}>
      {categories.map((name, index) => <optgroup label={name} key={name}>
        {pathologies.filter(item => item.category === index).map(item =>
          <option value={item.id} key={item.id}>{item.name}</option>)}
      </optgroup>)}
    </select>
    <div className="category-switch" aria-label="Patoloji kategorisi">
      {categories.map((name, index) => <button key={name} aria-pressed={category === index} onClick={() => setCategory(index)}>{name}</button>)}
    </div>
    <nav className="pathology-list" aria-label="Dolaşım patolojileri">
      {pathologies.filter((item) => item.category === category).map((item) =>
        <a key={item.id} href={'#atlas/' + item.id} aria-current={active.id === item.id ? 'page' : undefined}>
          <CircleDot size={13} /><span>{item.name}</span><ArrowUpRight size={14} />
        </a>)}
    </nav>
  </section>;
}

function DataDialog({ close, onLoad }: { close: () => void; onLoad: (samples: TelemetrySample[], file: string, review: boolean) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const loading = useRef(false);
  const mounted = useRef(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [hover, setHover] = useState(false);
  const [review, setReview] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    const returnFocus = document.activeElement;
    mounted.current = true;
    element?.showModal();
    return () => {
      mounted.current = false;
      element?.close();
      if (returnFocus instanceof HTMLElement) returnFocus.focus();
    };
  }, []);

  async function load(file?: File) {
    if (!file || loading.current) return;
    loading.current = true;
    setBusy(true);
    setError('');
    try {
      const samples = parseTelemetry(file.name, await file.text());
      if (mounted.current) onLoad(samples, file.name, review);
    } catch (failure) {
      if (mounted.current) setError(failure instanceof Error ? failure.message : 'Dosya okunamadı.');
    } finally {
      loading.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  return <dialog ref={dialog} className="hud-dialog" aria-labelledby="import-title"
    onCancel={(event) => { event.preventDefault(); close(); }}>
    <div className="panel-strip"><h2 id="import-title"><Upload size={16} /> Telemetri kaydı yükle</h2>
      <button className="icon-button" aria-label="Kapat" onClick={close}><X size={18} /></button></div>
    <div className="import-body">
      {assistantEnabled && <label className="assistant-consent"><input type="checkbox" checked={review} disabled={busy}
        onChange={event => setReview(event.target.checked)} />
        <span>Yükleyince asistan ölçümleri açıklasın ve ilgili organı göstersin. Yalnızca ölçüm özeti Cloudflare’a gönderilir.</span></label>}
      <div className="import-drop" data-dragging={hover}
        onDragOver={(event) => { event.preventDefault(); setHover(true); }} onDragLeave={() => setHover(false)}
        onDrop={(event) => { event.preventDefault(); setHover(false); void load(event.dataTransfer.files[0]); }}>
        <Upload size={26} /><strong>Dosyayı bırak veya seç</strong>
        <button className="hud-button primary" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Okunuyor…' : 'Dosya seç'}</button>
        <input ref={input} type="file" hidden tabIndex={-1} accept=".csv,.json,.xml,.tcx" aria-label="Telemetri dosyası"
          onChange={(event) => { void load(event.currentTarget.files?.[0]); event.currentTarget.value = ''; }} />
      </div>
      {error && <p role="alert" className="import-error">{error}</p>}
      <details className="import-guide">
        <summary>Saatten veya telefondan nasıl yüklerim?</summary>
        <dl>
          <dt>Apple Watch ve iPhone</dt>
          <dd>iPhone’da Sağlık uygulamasını aç. Özet ekranındaki profil simgesine dokun ve tüm sağlık verilerini dışa aktar. Arşivi açıp <code>export.xml</code> dosyasını seç. <a href="https://support.apple.com/tr-tr/guide/iphone/iph5ede58c3d/ios" target="_blank" rel="noreferrer">Apple kılavuzu ↗</a></dd>
          <dt>Garmin</dt>
          <dd>Garmin Connect web sitesinde etkinliği aç. Dişli menüsünden TCX olarak dışa aktar. TCX zaman damgalı nabız örneklerini, etkinlik listesinden indirilen CSV ise etkinlik ortalamalarını içerebilir. <a href="https://support.garmin.com/in-ID/?faq=W1TvTPW8JZ6LfJSfK512Q8" target="_blank" rel="noreferrer">Garmin kılavuzu ↗</a></dd>
          <dt>Samsung Health, Fitbit ve diğer uygulamalar</dt>
          <dd>Uygulamandan ölçümleri dışa aktar. CSV veya JSON dosyanı aşağıdaki örneğe göre düzenle. Arşiv, FIT ve doğrudan saat bağlantısı bu ekranda desteklenmiyor.</dd>
        </dl>
      </details>
      <a href="./demo-olcumleri.json" download>Sentetik demo ölçümlerini indir</a>
      <a href="./ornek-nabiz.csv" download>Örnek nabız CSV’si</a>
      <p>Dosya bu tarayıcıda işlenir. Desteklenen biçimler CSV, JSON, Apple Sağlık XML ve TCX.</p>
    </div>
  </dialog>;
}

function PathologyPanel({ pathology, cycle }: { pathology: Pathology; cycle: ReturnType<typeof useCardiacCycle> }) {
  const guide = caseGuides[pathology.id];
  const sources = guide?.sources ?? [['Klinik kaynak', pathology.source]];
  return <aside className="hud-side hud-data">
    <section className="hud-panel">
      <div className="panel-strip"><h2><ScanLine size={16} /> Organ ve damar kesiti</h2><span>Şematik</span></div>
      <PathologySection pathology={pathology} phase={cycle.phase} clock={cycle.clock} subscribe={cycle.subscribe} />
      <div className="phase-switch" aria-label="Kalp döngüsü evresi">
        <button aria-pressed={cycle.phase === 'pumping'} onClick={() => cycle.choosePhase('pumping')}>Sistol <small>Kasılma</small></button>
        <button aria-pressed={cycle.phase === 'filling'} onClick={() => cycle.choosePhase('filling')}>Diyastol <small>Dolum</small></button>
        <button className="icon-button" aria-label={cycle.playing ? 'Döngüyü duraklat' : 'Döngüyü oynat'} onClick={cycle.toggle}>
          {cycle.playing ? <Pause size={17} /> : <Play size={17} />}
        </button>
      </div>
    </section>
    <section className="hud-panel report report-warm">
      <div className="panel-strip"><h2><Activity size={16} /> Hemodinamik etki</h2></div>
      <div className="report-body">
        <h3>{guide?.title ?? pathology.name}</h3><p>{guide?.description ?? pathology.effect}</p>
        <dl className="case-findings">
          <div><dt>Olası belirtiler</dt><dd>{pathology.signs}</dd></div>
          <div data-urgent={Boolean(pathology.urgent)}><dt><ShieldAlert size={14} /> Klinik risk</dt><dd>{pathology.risk}</dd></div>
        </dl>
        <button className="motion-button" onClick={() => document.getElementById('clinical-heading')?.focus()}>Klinik değerlendirmeyi oku</button>
        <div className="case-sources">{sources.map(([label, href]) => <a key={href} className="source-link" href={href} target="_blank" rel="noreferrer">{label} <ArrowUpRight size={14} /></a>)}</div>
      </div>
    </section>
  </aside>;
}

export default function Console() {
  const [account, setAccount] = useState<AccountSession>();
  const favorites = useFavorites(account);
  const [lightTheme, setLightTheme] = useState(() => {
    try { return localStorage.getItem(themePreference) === 'light'; }
    catch { return false; }
  });
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = lightTheme ? 'light' : 'dark';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', lightTheme ? '#edf3f7' : '#040609');
    try { localStorage.setItem(themePreference, lightTheme ? 'light' : 'dark'); }
    catch { /* Apply the theme for this session when storage is unavailable. */ }
  }, [lightTheme]);
  const route = useSyncExternalStore(watchRoute, getRoute);
  const atlas = route.startsWith('#atlas');
  useLayoutEffect(() => {
    document.title = atlas
      ? 'Vitruvian v2.4 | Patoloji ve Hastalık Atlası'
      : 'Vitruvian v2.4 | Dolaşım Telemetrisi';
  }, [atlas]);
  const [routePath, query] = route.split('?');
  const pathology = atlas ? pathologies.find((item) => routePath === '#atlas/' + item.id) : undefined;
  const embolismView = pathology?.id === 'dvt' && new URLSearchParams(query).get('mode') === 'route';
  const { organ: atlasOrgan, selection, system: atlasSystem } = readOrganRoute(route);
  const [liveOrgan, setLiveOrgan] = useState<OrganId>();
  const [liveSystem, setLiveSystem] = useState('');
  const [hoveredOrgan, setHoveredOrgan] = useState<OrganId>();
  const [telemetryFocus, setTelemetryFocus] = useState<{ organ: TelemetryOrgan; reveal: boolean }>();
  const organ = atlas ? atlasOrgan : organs.find(item => item.id === liveOrgan);
  const system = atlas ? atlasSystem : liveSystem;
  const modelId = pathology?.id ?? selection?.id;
  const caseName = modelId ? caseGuides[modelId]?.title ?? selection?.name ?? pathology?.name : undefined;
  const activeModel = modelId && (modelPages[modelId] || selection?.nativeModel) ? modelId : undefined;
  const reference=atlas && !activeModel ? atlasReference(atlasSystems.find(s=>s.name===system)?.id,organ?.id,modelId) : undefined;
  const [referenceChoice,setReferenceChoice]=useState<{route:string;open:boolean}>();
  const pelvic=reference?.region==='pelvis-female'||reference?.region==='pelvis-male';
  const showReference=reference && (referenceChoice?.route===route ? referenceChoice.open : pelvic || Boolean(selection));
  const modelFrame = useRef<HTMLIFrameElement>(null);
  const [valveFrame,setValveFrame] = useState<HTMLIFrameElement|null>(null);
  const bindValve = useCallback((frame:HTMLIFrameElement|null) => {
    modelFrame.current = frame;
    setValveFrame(frame);
  },[]);
  function controlScene(commands: SceneCommand[], signal: AbortSignal) {
    const frame = modelFrame.current;
    if (!frame || !isControlledModel(modelId)) return Promise.resolve(false);
    const route = window.location.hash;
    return executeSceneCommands(frame, modelId, commands, signal,
      () => modelFrame.current === frame && window.location.hash === route);
  }
  // A shared guided link must survive switching the interface language.
  const sceneQuery = new URLSearchParams(query);
  const guidance = readAtlasScene(modelId, organ?.id, sceneQuery.get('sahne') ?? sceneQuery.get('scene'));
  const organMap = atlas && !pathology;
  const visibleOrgans = useMemo(() => pathology ? undefined : visibleOrganIds(system, organ?.id, selection),
    [system, organ?.id, selection, pathology]);
  const selectOrgan = useCallback((id?: OrganId) => {
    setHoveredOrgan(undefined);
    if (atlas) window.location.hash = organRoute(id, undefined, !id || organs.some(item => item.id === id && organInSystem(item, system)) ? system : '');
    else { setLiveOrgan(id); setTelemetryFocus(undefined); }
  }, [atlas, system]);
  function selectSystem(next: string) {
    if (atlas) window.location.hash = organRoute(undefined, undefined, next);
    else { setLiveSystem(next); setLiveOrgan(undefined); setTelemetryFocus(undefined); }
  }
  const organControls = <OrganControls organ={organ} system={system} onSystemChange={selectSystem} onOrganChange={selectOrgan} />;
  const [profile, setProfile] = useState(0);
  const [samples, setSamples] = useState<TelemetrySample[]>([]);
  const [useRecord, setUseRecord] = useState(false);
  const focusTelemetry = useCallback((next: TelemetryOrgan, reveal = false) => {
    if (atlas || !useRecord) return;
    setLiveSystem(value => value === organs.find(item => item.id === next)?.system ? value : '');
    setTelemetryFocus({ organ: next, reveal });
  }, [atlas, useRecord]);
  const [file, setFile] = useState('');
  const [cursor, setCursor] = useState(0);
  const [recordRevision, setRecordRevision] = useState(0);
  const [automaticReview, setAutomaticReview] = useState(false);
  const [assistantLaunch, setAssistantLaunch] = useState(0);
  const summary = useMemo(() => samples.length ? summarizeTelemetry(samples) : undefined, [samples]);
  const askAboutCase = () => setAssistantLaunch(value => value + 1);
  const [dialog, setDialog] = useState(false);
  const [angle, setAngle] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [verticalPan, setVerticalPan] = useState(0);
  const [focus, setFocus] = useState(false);
  const [heartCutaway, setHeartCutaway] = useState(false);
  const [noWebGL, setNoWebGL] = useState(false);
  const [moving, setMoving] = useState(() => !window.matchMedia(motionPreference).matches);
  const [layers, setLayers] = useState<ScanLayers>({ vessels: true, thermal: true, skeleton: true });
  const linked = pathology?.id === 'aortic' && valveFrame;
  const cycle = useCardiacCycle(Boolean(pathology) && !linked, pathology?.id === 'arrhythmia' ? irregularCycle : undefined);
  useLayoutEffect(()=>{
    if (!linked) return;
    function sync(event:MessageEvent) {
      if (event.origin!==location.origin || !linked || event.source!==linked.contentWindow) return;
      const data=event.data;
      if(data?.channel!==valveChannel || !Number.isFinite(data.phase) || data.phase<0 || data.phase>1 || typeof data.playing!=='boolean') return;
      cycle.follow(diagramPosition(data.phase),data.playing);
    }
    window.addEventListener('message',sync);
    return ()=>window.removeEventListener('message',sync);
  },[linked,cycle.follow]);
  const driveValve = (command:'toggle'|'filling'|'pumping') => {
    if (linked) linked.contentWindow?.postMessage({channel:valveChannel,command},location.origin);
  };
  const stage = useRef<HTMLDivElement>(null);
  const scanner = useRef<HTMLElement>(null);
  useEffect(() => {
    if (selection && activeModel && window.matchMedia('(max-width: 600px)').matches) {
      scanner.current?.scrollIntoView({ block: 'start' });
    }
  }, [selection, activeModel]);
  const drag = useRef<{ x: number; y: number; id: number; moved: boolean } | null>(null);
  const current = useRecord ? samples[cursor] : profiles[profile];
  const atlasHeart = organMap && organ?.id === 'heart';
  const bpm = !atlas ? current.bpm ?? null : atlasHeart ? profiles[0].bpm : null;
  const focusedHeart = focus && organ?.id === 'heart';
  const canPan = zoom > 1 || focus || verticalPan !== 0;
  const hover = organs.find(item => item.id === hoveredOrgan);
  useEffect(() => { if (!focusedHeart) setHeartCutaway(false); }, [focusedHeart]);

  useEffect(() => {
    const media = window.matchMedia(motionPreference);
    const handle = () => setMoving(!media.matches);
    media.addEventListener('change', handle);
    return () => media.removeEventListener('change', handle);
  }, []);

  useEffect(() => {
    cycle.reset();
    setFocus(Boolean(selection && !activeModel));
    setZoom(1);
    setVerticalPan(0);
    setHoveredOrgan(undefined);
  }, [activeModel, selection, atlas, system, cycle.reset]);

  useEffect(() => {
    if (!telemetryFocus) return;
    setLiveOrgan(telemetryFocus.organ);
    setFocus(true);
    setAngle(0);
    setZoom(1);
    setVerticalPan(0);
    setHoveredOrgan(undefined);
    if (telemetryFocus.reveal) scanner.current?.scrollIntoView({ block: 'nearest' });
  }, [telemetryFocus]);

  const wheel = useEffectEvent((event: WheelEvent) => {
    if (event.ctrlKey || event.metaKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const amount = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 250 : 1);
    const next = clampZoom(zoom * Math.exp(-Math.max(-170, Math.min(170, amount)) * .002));
    if (next === zoom) return;
    event.preventDefault();
    setZoom(next);
    setHoveredOrgan(undefined);
  });

  useEffect(() => {
    const element = stage.current;
    const handle = (event: WheelEvent) => wheel(event);
    element?.addEventListener('wheel', handle, { passive: false });
    return () => element?.removeEventListener('wheel', handle);
  }, [activeModel,showReference]);

  function resetCamera() { setAngle(0); setZoom(1); setFocus(false); setVerticalPan(0); setHoveredOrgan(undefined); }
  function toggleFocus() { setFocus(!focus); setZoom(1); setVerticalPan(0); setHoveredOrgan(undefined); }
  function panCamera(distance: number) {
    setVerticalPan(value => Math.max(-.65, Math.min(.65, value + distance)));
    setHoveredOrgan(undefined);
  }
  function keyCamera(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    switch (event.key) {
      case 'ArrowLeft': setAngle((value) => value - 15); break;
      case 'ArrowRight': setAngle((value) => value + 15); break;
      case 'ArrowUp':
      case '+': setZoom((value) => clampZoom(value + .15)); break;
      case 'ArrowDown':
      case '-': setZoom((value) => clampZoom(value - .15)); break;
      case 'PageUp': panCamera(.19 / zoom); break;
      case 'PageDown': panCamera(-.19 / zoom); break;
      case 'Home': resetCamera(); break;
      default: return;
    }
    event.preventDefault();
  }
  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.target instanceof Element && event.target.closest('button')) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (!event.isPrimary) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function rotate(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current;
    if (!active || active.id !== event.pointerId) return;
    const dx = event.clientX - active.x;
    const dy = event.clientY - active.y;
    if (!active.moved && Math.hypot(dx, dy) <= 6) return;
    active.x = event.clientX;
    active.y = event.clientY;
    active.moved = true;
    if (dx) setAngle(value => value + dx * .56);
    if (canPan && dy) panCamera(dy / (Math.max(1, event.currentTarget.clientHeight) * zoom));
  }

  const target = regions[pathology?.region ?? 'heart'];
  const compass = (Math.round(angle) % 360 + 360) % 360;
  const setLayer = (key: keyof ScanLayers) => setLayers((previous) => ({ ...previous, [key]: !previous[key] }));
  const caseId = pathology?.id === 'aortic' || pathology?.id === 'mitral' ? pathology.id : 'normal';
  const liveMotion = pathology ? cycle.playing : moving;
  const uploaded = useRecord;

  return <>
    <a className="skip-link" href="#main" onClick={(event) => { event.preventDefault(); document.getElementById('main')?.focus(); }}>Konsola geç</a>
    <header className="command">
      <div className="command-inner">
        <a className="hud-brand" href="./" aria-label="Vitruvian ana ekran">
          <img className="brand-icon" src={import.meta.env.BASE_URL + 'vitruvian-emblem-96.webp'} width="41" height="41" alt="" />
          <span><strong>VITRUVIAN</strong><small>Anatomi ve telemetri <b>v2.4</b></small></span>
        </a>
        <nav className="command-tabs" aria-label="Çalışma modu">
          <a href="#telemetri" aria-current={!atlas ? 'page' : undefined}><Activity size={17} /> <span>Canlı telemetri ve saat</span></a>
          <a href="#atlas" aria-current={atlas ? 'page' : undefined}><Layers3 size={17} /> <span>Hastalık Atlası</span></a>
          <a href="#anatomi"><ScanLine size={17} /><span>{english ? '3D Anatomy' : '3B Anatomi'}</span></a>
        </nav>
        <div className="command-status">
          <span><i aria-hidden="true" /> Sistem çevrimiçi</span>
          <a className="icon-button language-toggle" href={languageUrl(english ? 'tr' : 'en')}
            lang={english ? 'tr' : 'en'} hrefLang={english ? 'tr' : 'en'}
            aria-label={english ? 'Türkçe' : 'English'} onClick={() => rememberLanguage(english ? 'tr' : 'en')}>
            <Languages size={15} aria-hidden="true" /><b>{english ? 'TR' : 'EN'}</b>
          </a>
          <button type="button" className="icon-button" aria-label="Açık tema" aria-pressed={lightTheme}
            title={lightTheme ? 'Koyu temaya geç' : 'Açık temaya geç'} onClick={() => setLightTheme(value => !value)}>
            {lightTheme ? <Moon size={17} /> : <Sun size={17} />}
          </button>
          {accountEnabled && <Suspense fallback={null}><AccountPanel setLightTheme={setLightTheme} setAccount={setAccount} favorites={favorites} /></Suspense>}
          <button type="button" className="hud-button" aria-label="Veri bağla" onClick={() => setDialog(true)}><Upload size={16} /><span>Veri bağla</span></button>
        </div>
      </div>
    </header>

    <main id="main" className="console" tabIndex={-1}>
      <div className="console-head">
        <div><span className="mode-path"><Radio size={13} />{atlas ? 'Anatomi / ' + (pathology ? 'Dolaşım' : system || selection?.system || organ?.system || 'Tüm sistemler') : 'Dolaşım / Canlı tarama'}</span>
          <h1>{atlas ? 'Patoloji ve Hastalık Atlası' : 'Dolaşım telemetrisi'}</h1></div>
        <div className="console-head-actions">
          <AtlasSearch />
          <AssistantTerminal key={(account?.id ?? 'guest') + '/' + recordRevision} caseId={modelId}
            caseName={caseName} account={account} launch={assistantLaunch}
            telemetry={!atlas && useRecord ? summary : undefined} onTelemetryFocus={focusTelemetry} onSceneControl={controlScene} />
          {!atlas && <div className="source-state"><Wifi size={16} /><div><strong>{uploaded ? 'Dosya kaydı etkin' : 'Saat bağlantısı yok'}</strong>
            <span title={file}>{uploaded ? file : 'Yerel tarama konsolu'}</span></div></div>}
        </div>
      </div>
      <div className={'hud-layout' + (organMap ? ' organ-map-layout' : '')}>
        <aside className="hud-side hud-controls">
          {summary && <TelemetryReview key={recordRevision} summary={summary} automatic={automaticReview}
            hidden={atlas || !useRecord} onFocus={focusTelemetry} />}
          {pathology && <AtlasIndex active={pathology} />}
          {!activeModel && <><section className="hud-panel camera-panel">
            <div className="panel-strip"><h2><Crosshair size={16} /> Kamera yönü</h2><span className="mono">{String(compass).padStart(3, '0')}°</span></div>
            <div className="camera-preset">
              {angleSteps.map(({ label, name, angle, Icon }) => <button key={label} title={name} aria-label={name} aria-pressed={!focus && compass === angle}
                onClick={() => { resetCamera(); setAngle(angle); }}><Icon size={15} />{label}</button>)}
              <button className="organ-camera" disabled={!pathology && !organ} aria-pressed={focus} onClick={toggleFocus}>
                <Focus size={16} />{focus ? 'Tam vücuda dön' : organMap ? 'Seçili organa yaklaş' : 'Organa yakınlaş'}
              </button>
            </div>
          </section>
          <section className="hud-panel layer-panel">
            <div className="panel-strip"><h2><Layers3 size={16} /> Görüntü katmanları</h2></div>
            <div className="layer-list">
              {([
                ['vessels', 'Damar ağı'], ['thermal', 'Termal ısı haritası'], ['skeleton', 'İskelet ve anatomik çizgiler'],
              ] as const).filter(([key]) => !organMap || key !== 'thermal').map(([key, label]) => <label key={key}
                title={key === 'thermal' && !atlas && !organ ? 'Isı haritası için bir organ seç' : undefined}>
                <input type="checkbox" checked={layers[key]} disabled={noWebGL || (key === 'thermal' && !atlas && !organ)} onChange={() => setLayer(key)} />
                <span>{label}</span></label>)}
            </div>
          </section>
          <section className="hud-panel target-panel">
            <div className="panel-strip"><h2><Focus size={16} /> Anatomik odak</h2></div>
            <div className="target-body">
              <strong>{organ?.name ?? (pathology ? target.name : 'Tam vücut')}</strong>
              {organ ? <span lang="la">{organ.latin}</span> : pathology && <>
              <dl className="coordinates">{target.point.map((value, index) => <div key={index}><dt>{'XYZ'[index]}</dt><dd>{value >= 0 ? '+' : ''}{formatFixed(value, 2)}</dd></div>)}</dl>
              <span>Model koordinatları</span>
              </>}
              {!atlas && current.systolic !== undefined && current.diastolic !== undefined &&
                <div className="target-pressure"><span>Sistemik ölçüm</span><strong>{number.format(current.systolic)}/{number.format(current.diastolic)} <small>mmHg</small></strong></div>}
            </div>
          </section>
          </>}
        </aside>

        <section className="hud-panel scanner" ref={scanner}>
          {!atlas && useRecord && telemetryFocus && organ && <p className="model-focus-caption" role="status">
            <Focus size={16} /> {telemetryOrgans[telemetryFocus.organ].detail}
          </p>}
          {account && (organ || caseName && modelId) && <div className="scanner-favorites">
            {organ && <FavoriteButton item={{ kind: 'organ', target_id: organ.id }} title={organ.name} favorites={favorites} />}
            {caseName && modelId && <FavoriteButton item={{ kind: 'case', target_id: modelId }} title={caseName} favorites={favorites} />}
            {favorites.error && <p role="alert">{favorites.error} {!favorites.items && <button className="motion-button" onClick={favorites.retry}>Tekrar dene</button>}</p>}
          </div>}
          {activeModel && organMap && organControls}
          {activeModel && modelId
            ? <><InlineModel showSpecimen={sceneQuery.get('atlas3d')==='1'} key={modelId + (sceneQuery.get('atlas3d')??'') + (embolismView ? '-route' : '') + (guidance?.id ?? '')} id={modelId} page={modelPages[modelId]} embolismView={embolismView} organModel={organMap} guidance={guidance} frameRef={modelId==='aortic' ? bindValve : modelFrame}
                title={caseGuides[modelId]?.title ?? selection?.name ?? pathology!.name} />
                {organ && <a className="organ-map-link" href={organRoute(organ.id, undefined, system)}>Organ görünümüne dön</a>}</>
            : <><div className="panel-strip">
            <h2><ScanLine size={17} /> {organ?.name ?? (showReference ? system : focus ? target.name : 'Tam vücut taraması')}</h2>
            {reference && <button className="motion-button organ-reference" aria-pressed={Boolean(showReference)}
              onClick={()=>setReferenceChoice({route,open:!showReference})}><ScanLine size={16}/>
              {showReference ? (english?'Back to hologram':'Holograma dön') : (english?'Inspect anatomy':'Anatomiyi incele')}
            </button>}
            {focusedHeart && !showReference
              ? <button className="motion-button" aria-pressed={heartCutaway} onClick={() => setHeartCutaway(!heartCutaway)}>
                <Layers3 size={15} /> Kalp iç kesiti</button>
              : !reference && <span>{noWebGL ? 'Canvas görünümü' : '3B hologram'}</span>}
          </div>
          {(organMap || !atlas) && organControls}
          {showReference && reference ?
            <Suspense fallback={<p role="status">{english?'Loading region…':'Bölge yükleniyor…'}</p>}>
              <CaseReferenceView key={route} reference={reference}/>
            </Suspense> : <>
          <div className="lens" ref={stage} tabIndex={0} data-angle={compass} data-focus={focus} data-zoom={zoom} data-pan={verticalPan} data-pannable={canPan}
            aria-label="Tarama modeli. Bir organı tıklayarak seç. Yatay sürükleyerek döndür, yakın görünümde dikey sürükleyerek kaydır. Tekerlek veya artı ve eksiyle yakınlaştır. Page Up ve Page Down ile dikey kaydır."
            onKeyDown={keyCamera} onPointerDown={startDrag} onPointerMove={rotate}
            onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}>
            <div className="scan-reticle" aria-hidden="true" />
            <div className="scan-brackets" aria-hidden="true"><i /><i /><i /><i /></div>
            <div className="lens-coordinates" aria-hidden="true"><span>0°</span><span>90°</span><span>180°</span><span>270°</span></div>
            <Suspense fallback={<span className="scanner-loading">Model hazırlanıyor…</span>}>
              <ScannerScene angle={angle} zoom={zoom} verticalPan={verticalPan} focused={focus} layers={layers} bpm={bpm}
              moving={liveMotion} thermalLevel={uploaded || organMap ? 0 : profiles[profile].level}
                organMap={organMap} showHeartInterior={organ ? focusedHeart && heartCutaway : undefined} selectedOrgan={organ?.id} relatedOrgans={selection?.organs}
                visibleOrgans={visibleOrgans} onSelectOrgan={pathology ? undefined : selectOrgan} onHoverOrgan={pathology ? undefined : setHoveredOrgan}
                pathology={pathology} cycleClock={cycle.clock} subscribeCycle={pathology ? cycle.subscribe : undefined}
                heartFlow={{ caseId, phase: cycle.phase, revealed: true }} onFallback={setNoWebGL} />
            </Suspense>
            <div className="zoom-toolbar">
              {organ && <button className="icon-button" aria-label={focus ? 'Tüm vücudu göster' : organ.name + ' odağına yaklaş'}
                title={focus ? 'Tüm vücudu göster' : organ.name + ' odağına yaklaş'} aria-pressed={focus}
                onClick={toggleFocus}><Focus size={17} /></button>}
              {canPan && <>
                <button className="icon-button" aria-label="Yukarı kaydır" onClick={() => panCamera(.19 / zoom)}><ArrowUp size={17} /></button>
                <button className="icon-button" aria-label="Aşağı kaydır" onClick={() => panCamera(-.19 / zoom)}><ArrowDown size={17} /></button>
              </>}
              <button className="icon-button" aria-label="Yakınlaştır" disabled={zoom >= 2.65} onClick={() => setZoom(clampZoom(zoom + .18))}><Plus size={18} /></button>
              <button className="icon-button" aria-label="Uzaklaştır" disabled={zoom <= .83} onClick={() => setZoom(clampZoom(zoom - .18))}><Minus size={18} /></button>
              <button className="icon-button" aria-label="Kamerayı sıfırla" onClick={resetCamera}><RotateCcw size={16} /></button>
            </div>
            <span className="lens-scale mono">{formatPercent(Math.round(zoom * 100))}</span>
            {!pathology && hover && <span className="organ-hover"><strong>{hover.name}</strong><small lang="la">{hover.latin}</small></span>}
          </div>
          <div className="scanner-footer">
            {organMap ? <span className="organ-hint">{selection ? 'Organ anatomisi · ' + selection.name : 'Organı seçmek için dokun, döndürmek için sürükle.'}</span> :
              <div className="heat-legend"><i aria-hidden="true" /><span>{pathology ? (pathology.id === 'dvt' ? 'Termal odak ve olası emboli rotası' : 'Patoloji odağı') : uploaded ? 'Nabızla senkronize tarama' : 'Simülasyon yükü'}</span></div>}
            {organ && <button className="motion-button" onClick={() => document.getElementById(atlas ? 'organ-diseases' : 'organ-heading')?.focus()}>
              {atlas ? 'Hastalıkları göster' : 'Organ bilgilerini göster'} <ArrowRight size={15} />
            </button>}
            {atlasHeart && <button className="motion-button" onClick={() => setMoving(!moving)}>
              {moving ? <Pause size={15} /> : <Play size={15} />}{moving ? 'Temsili atımı duraklat' : 'Temsili atımı oynat'}</button>}
            {!atlas && <button className="motion-button" onClick={() => setMoving(!moving)}>{moving ? <Pause size={15} /> : <Play size={15} />}{moving ? 'Duraklat' : 'Oynat'}</button>}
          </div>
          </>}
          </>}
          {pathology && <CaseReading key={pathology.id} pathology={pathology} onAsk={askAboutCase} />}
        </section>
        {pathology ? <PathologyPanel pathology={pathology} cycle={linked ? {
          ...cycle, toggle:()=>driveValve('toggle'), choosePhase:driveValve,
        } : cycle} /> :
          <OrganDetails organ={organ} selection={selection} system={system} onAsk={askAboutCase} telemetry={!atlas && <TelemetryPanel profile={profile} samples={useRecord ? samples : []}
          setProfile={(value) => { setUseRecord(false); setTelemetryFocus(undefined); setProfile(value); }} cursor={cursor} setCursor={setCursor} moving={moving}
          restoreRecord={!useRecord && samples.length > 0 ? () => setUseRecord(true) : undefined} />} />}
      </div>
      <footer className="console-footer">
        <span><Activity size={14} /> Vitruvian v2.4</span>
        <a href={new URL('model-notices.txt',siteHome()).href} target="_blank" rel="noreferrer">{english?'Model licenses':'Model lisansları'}</a>
        <span>Tarayıcıda işlenen ölçümler</span>
      </footer>
    </main>
    {dialog && <DataDialog close={() => setDialog(false)} onLoad={(data, name, review) => {
      setRecordRevision(value => value + 1); setAutomaticReview(review);
      setSamples(data); setUseRecord(true); setTelemetryFocus(undefined); setFile(name); setCursor(data.length - 1); setDialog(false); window.location.hash = 'telemetri';
    }} />}
  </>;
}
