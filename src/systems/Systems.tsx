import { lazy, Suspense, useSyncExternalStore, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, BookOpen, ArrowUpRight, Box, Check, ChevronRight, Crosshair, Eye, EyeOff, Hand, Info,
  Languages, Layers3, Minus, Moon, Orbit, Plus, RotateCcw, ScanLine, Search, Sun, Tags, X,
} from 'lucide-react';
import { english, formatLocale, languageUrl, rememberLanguage } from '../v2/locale';
import { organCases, organs } from '../v2/organCatalog';
import { buildTargets, layers, nameOf, presetLayers, searchIndex, type Body, type Catalog, type Layer,
  type Part, type Preset, type Target } from './catalog';
import { decodeBundle, fetchBundle, loadLayer, previewLayers, readSpecimen, unpack } from './geometry';
import { clearDetails, detailSize, layerManifest, remoteAnatomy, remoteDetail } from './detailStore';
import { anatomyAssets as assets } from './assets';
import { boxFor, makeScene, type Pin } from './scene';
import { Vector3 } from 'three';
import '../v2/hud.css';
import './systems.css';
import { visibleConnections } from './connections';
import { Practice, studyLink } from './Practice';
import { counterpart, hiddenInOverview, studyFor, studyTerms } from './library/references';
import { practicals } from './practicals';
import { isComparison } from './heartCycle';
const HeartComparison=lazy(()=>import('./HeartComparison'));
declare const __PACKED_CATALOGS__:boolean;

async function loadCatalog(body:Body,signal:AbortSignal):Promise<Catalog> {
  if(__PACKED_CATALOGS__){
    const bytes=await fetchBundle(assets+body+'/catalog.bin',signal);
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  const response=await fetch(assets+body+'/index.json',{signal});
  if(!response.ok)throw Error('Missing catalog');
  return response.json();
}

const tr = (turkish: string, en: string) => english ? en : turkish;
const label = (l: Layer) => english ? l.en : l.tr;
const name = (t: Target | Part) => nameOf(t.name, english);
const count = (n: number) => n.toLocaleString(formatLocale);
const views: [Preset,string][] = [
  ['torso',tr('Gövde','Torso')], ['body',tr('Tüm vücut','Full body')],
  ['organs',tr('İç organlar','Organs')], ['head',tr('Baş','Head')],
];
const initial = () => new URLSearchParams(window.location.hash.split('?')[1]);
function updateUrl(params: URLSearchParams) {
  const hash = '#anatomi' + (params.size ? '?' + params : '');
  if (location.hash !== hash) history.replaceState(history.state, '', hash);
}

function rememberView(e: React.MouseEvent<HTMLAnchorElement>) {
  const address=new URLSearchParams(e.currentTarget.hash.split('?')[1]);
  address.set('from',location.hash);
  e.currentTarget.hash='#anatomi?'+address;
}

function markers(parts: Part[], targets: Target[], preset: Preset, body: Body) {
  const names = preset === 'head' ? [
    ['Frontal bone', -1], ['Left parietal bone', 1], ['Right zygomatic bone', -1], ['Mandible', 1],
  ] : preset === 'organs' ? [
    ['Cerebellum', -1, 'Brain'], ['Trachea', 1], ['Wall of ventricle|Left ventricle', 1, 'Heart'],
    ['Hepatovenous segment VIII|Diaphragmatic surface of liver', -1, 'Liver'],
    ['Descending colon', 1], ['Urinary bladder|Anterior wall of urinary bladder', -1, 'Urinary bladder'],
  ] : body === 'male' ? [
    ['Frontal bone', 1, 'Skull'], ['Left clavicle', 1], ['Acromial part of right deltoid', -1],
    ['Wall of ventricle', 1, 'Heart'], ['Right external oblique', -1],
    [preset === 'torso' ? 'Descending colon' : 'Left external oblique', 1],
    ['Right rectus femoris', -1], ['Left patella', 1], ['Right tibia', -1],
  ] : [
    ['Frontal bone', 1], ['Right clavicle', -1], ['Left humerus', 1],
    ['Left ventricle', 1, 'Heart'], ['Diaphragmatic surface of liver', -1, 'Liver'],
    ['Omentum', 1], ['Rectus femoris (right)', -1], ['Patella (left)', 1],
  ];
  return names.flatMap(([match, side, group]) => {
    const part = parts.find(p => String(match).split('|').includes(p.name));
    if (!part) return [];
    const target = (group && targets.find(t => t.name.toLowerCase() === String(group).toLowerCase())) ||
      targets.find(t => t.id === part.id)!;
    return [{part, target, side: Number(side), anchor: boxFor(part).getCenter(new Vector3())}];
  });
}

function Inspector({body,target, part, isolated, onFocus, onClose}: {
  body: Body; target: Target; part?: Part; isolated: boolean; onFocus: () => void; onClose: () => void;
}) {
  const organ = organs.find(o => o.id === target.organ);
  const related = organ ? organCases.filter(c => c.organs.includes(organ.id)) : [];
  const system = layers.find(l => l.id === part?.system);
  const title = name(target);
  const study = studyFor(body, target);
  const term = study?.items.find(item=>item.ids.includes(target.id));
  return <section className="an-details" aria-label={tr('Seçili yapı','Selected structure')}>
    <button className="an-close" onClick={onClose} aria-label={tr('Seçimi kaldır','Clear selection')}><X size={19}/></button>
    <small>{system ? label(system) : count(target.elements.length) + tr(' parça',' parts')}</small>
    <h2>{title}</h2>
    {term && term.ids.length===1 && <div className="pr-latin" lang="la">{term.latin}</div>}
    {!english && title.toLowerCase() !== target.name.toLowerCase() && <div className="an-original" lang="en">{target.name}</div>}
    <div className="an-code">{part?.conceptId || target.id}</div>
    {body === 'male' && target.organ === 'lungs' && <p className="an-note">{tr(
      'Bu referans akciğerin bronş ve damarlarını gösterir. Lob yüzeyleri için kadın modelini seçin.',
      'This reference shows bronchial and vascular trees. Choose the female reference for lung surfaces.')}</p>}
    <button className="an-focus" onClick={onFocus}><Crosshair size={17}/>
      {isolated ? tr('Vücutta göster','Show in context') : tr('Tek başına incele','Isolate and fit')}</button>
    {study && <a className="an-learn" onClick={rememberView} href={studyLink(study)}><BookOpen size={16}/>{english ? study.title[1] : study.title[0]}</a>}
    {body==='female' && target.organ==='brain' && <p className="an-note">{tr('Beyin katmanının sağ ve sol yönleri, kaynak etiketlerine göre gövdeyle hizalandı.', 'Brain laterality was aligned to the body using the source hemisphere labels.')}</p>}
    {organ && <div className="an-related">
      <a className="an-atlas" href={'#atlas/organ/' + organ.id}>{organ.name}<ArrowUpRight size={16}/></a>
      <p>{organ.description}</p>
      {related.length > 0 && <details>
        <summary>{tr('İlgili vakalar','Related cases')} ({related.length})</summary>
        {related.map(c => <a key={c.id} href={c.existing ? '#atlas/' + c.id + (c.id === 'dvt' ? '?mode=route' : '') :
          '#atlas/organ/' + organ.id + '/' + c.id}>{c.name}<ChevronRight size={15}/></a>)}
      </details>}
    </div>}
  </section>;
}

function Viewer({body, catalog, setBody}: {body: Body; catalog: Catalog; setBody: (b: Body) => void}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof makeScene> | null>(null);
  const loaded = useRef(new Map<string,'overview'|'full'>());
  const [full,setFull]=useState(false);
  const [stored,setStored]=useState(0);
  const [storageError,setStorageError]=useState(false);
  useEffect(()=>{
    if (remoteAnatomy) void detailSize().then(setStored);
  },[]);
  const [arrivals, setArrivals] = useState(0);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [recreate,setRecreate]=useState(0);
  const fitted=useRef('');
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const [pan, setPan] = useState(false);
  const [showNames, setShowNames] = useState(true);
  const [showConnections,setShowConnections] = useState(true);
  const groups = useMemo(() => {
    const map = new Map<string, Part[]>();
    for (const part of catalog.parts) {
      if (!map.has(part.system)) map.set(part.system, []);
      map.get(part.system)!.push(part);
    }
    return map;
  }, [catalog]);
  const systems = useMemo(() => layers.filter(l => groups.has(l.id)), [groups]);
  const available = useMemo(() => systems.map(l => l.id), [systems]);
  const parts = useMemo(() => new Map(catalog.parts.map(p => [p.id,p])), [catalog]);
  const targets = useMemo(() => buildTargets(catalog), [catalog]);
  const search = useMemo(() => searchIndex(targets,parts,studyTerms(body)),[targets,parts,body]);
  const results = useMemo(() => search(query), [query,search]);
  const [preset, setPreset] = useState<Preset>(() => views.find(v => v[0] === initial().get('view'))?.[0] ?? 'torso');
  const [active, setActive] = useState(() => {
    const requested = initial().get('layers')?.split(',').filter(l => available.includes(l));
    return requested?.length ? requested : presetLayers(available, preset);
  });
  const [custom, setCustom] = useState(() => initial().has('layers'));
  const [fitLayers, setFitLayers] = useState(() => initial().has('layers'));
  const [target, setTarget] = useState<Target | undefined>(() => {
    const params=initial();
    return targets.find(t => t.id === params.get('part')) ??
      counterpart(targets,parts,params.get('match') ?? '',params.get('layer') ?? '');
  });
  const [isolated, setIsolated] = useState(() => Boolean(target && initial().has('solo')));
  const [angle, setAngle] = useState(0);
  const selected = useMemo(() => new Set(target?.elements), [target]);
  const wanted = useMemo(() => {
    const needed = new Set(isolated ? [] : active);
    for (const id of selected) {
      const p = parts.get(id);
      if (p) needed.add(p.system);
    }
    return needed;
  }, [active, isolated, selected, parts]);
  const hidden = useMemo(()=>hiddenInOverview(catalog.parts,wanted,selected),[catalog,wanted,selected]);
  const tags = useMemo(() => markers(catalog.parts,targets,preset,body), [catalog,targets,preset,body]);
  const basic = useMemo(()=>new Set(presetLayers(available,'body')),[available]);
  const detailed = useMemo(()=>{
    const needed=new Set<string>();
    for(const s of wanted) if (full || wanted.size<=2 || !basic.has(s)) needed.add(s);
    for(const id of selected) {
      const s=parts.get(id)?.system;
      if (s) needed.add(s);
    }
    return needed;
  },[full,basic,wanted,selected,parts]);
  const missingBytes=[...wanted].reduce((n,s)=>n+(loaded.current.get(s)==='full'?0:layerManifest[body+'/'+s+'.bin'].size),0);
  const ready = [...wanted].filter(s => loaded.current.get(s)==='full' || (!detailed.has(s) && loaded.current.has(s))).length;
  const pending = ready < wanted.size;
  const hasConnections = !pending && !isolated && visibleConnections({
    has:id=>{
      const s=parts.get(id)?.system;
      return !!s && wanted.has(s) && loaded.current.get(s)==='full' && !hidden.has(id);
    },
  }).length>0;
  const viewport = isolated || fitLayers ? 'fit' : preset;
  const split = !custom && preset === 'torso' && body === 'male' && !isolated;
  const refit = () => { scene.current?.fit(viewport); setAngle(0); };

  function select(t: Target | undefined, solo = false) {
    setTarget(t);
    setIsolated(solo);
    setQuery('');
    setExpanded(false);
  }
  function reset(p: Preset) {
    setFull(false);
    setPreset(p);
    setActive(presetLayers(available,p));
    setCustom(false);
    setFitLayers(false);
    select(undefined);
    setPan(false);
    setAngle(0);
    scene.current?.fit(p);
  }
  function layer(id: string, toggle: boolean) {
    setFull(false);
    const current = [...wanted];
    if (!toggle && current.length === 1 && current[0] === id && !isolated) return reset(preset);
    const next = !toggle ? [id] : wanted.has(id) ? current.filter(key => key !== id) : [...current, id];
    if (!toggle || isolated || !current.length) setFitLayers(true);
    setCustom(true);
    setActive(next);
    select(undefined);
  }

  useEffect(() => {
    const params = new URLSearchParams();
    if (body === 'female') params.set('model',body);
    if (preset !== 'torso') params.set('view',preset);
    if (custom && active.length) params.set('layers',active.join(','));
    if (target) params.set('part',target.id);
    if (isolated) params.set('solo','1');
    updateUrl(params);
  }, [body,preset,custom,active,target,isolated]);

  useLayoutEffect(() => {
    let viewer: ReturnType<typeof makeScene>;
    try {
      viewer = makeScene(canvas.current!, id => {
        setTarget(targets.find(t => t.id === id));
        setExpanded(false);
        setQuery('');
      }, (id,x,y) => {
        const node = tip.current;
        if (!node) return;
        const part = parts.get(id);
        node.hidden = !part;
        if (part) {
          node.textContent = name(part);
          node.style.left = Math.max(6, Math.min(x + 16, canvas.current!.clientWidth - node.offsetWidth - 8)) + 'px';
          node.style.top = Math.max(4, y - node.offsetHeight - 12) + 'px';
        }
      });
    } catch {
      setError(tr('3B görünüm için tarayıcıda WebGL 2 ve donanım hızlandırma gerekiyor.','WebGL 2 and hardware acceleration are required.'));
      return;
    }
    scene.current = viewer;
    const cache = loaded.current;
    return () => { scene.current = null; viewer.dispose(); cache.clear(); fitted.current=''; };
  }, [parts,targets,recreate]);

  useLayoutEffect(() => {
    if (!scene.current) return;
    const pins: Pin[] = tags.flatMap(({ anchor,part,side },i) => {
      const element = labels.current?.children[i] as HTMLElement;
      return element ? [{ element, anchor, side, system:part.system }] : [];
    });
    scene.current.show({layers:wanted, selected, hidden, isolate:isolated, split,
      connections:hasConnections && showConnections, connectionLayers:new Set([...wanted].filter(s=>loaded.current.get(s)==='full')),
      labels:showNames && !target && !custom}, pins);
    scene.current.pan(pan);
  },[wanted,selected,hidden,isolated,split,showNames,tags,pan,target,custom,recreate,hasConnections,showConnections,arrivals]);

  useEffect(() => {
    const viewer = scene.current;
    if (!viewer) return;
    const ctrl = new AbortController();
    const touch = matchMedia('(pointer: coarse)').matches;
    if (touch) {
      viewer.retain(wanted);
      for (const layer of loaded.current.keys()) if (!wanted.has(layer)) loaded.current.delete(layer);
    }
    setError('');
    const queue = [...detailed].filter(s => loaded.current.get(s)!=='full');
    async function load() {
      while (queue.length && !ctrl.signal.aborted) {
        const sys = queue.shift()!;
        const path=body+'/'+sys+'.bin', parts=groups.get(sys)!;
        const data=remoteAnatomy
          ? unpack(parts,await decodeBundle(await remoteDetail(path,ctrl.signal),ctrl.signal))
          : await loadLayer(assets+path,parts,ctrl.signal);
        if (ctrl.signal.aborted) return;
        viewer!.add(sys, data);
        loaded.current.set(sys,'full');
        setArrivals(v => v + 1);
      }
    }
    async function start() {
      // A requested structure takes priority over the rest of the body.
      const upgrade=()=>Promise.all(Array.from({length:touch ? 1 : 3},load));
      if (queue.length) await upgrade();
      for (const first of [true,false]) {
        const group=[...basic].filter(s=>previewLayers.includes(s)===first);
        const required=group.filter(s=>wanted.has(s) && !loaded.current.has(s) && !detailed.has(s));
        if (!required.length) continue;
        try {
          const path=first ? body+'/preview.bin' : 'overview/'+body+'.bin';
          const bytes=await fetchBundle(assets+path,ctrl.signal);
          if (ctrl.signal.aborted) return;
          const ids=group.flatMap(system=>groups.get(system)!.map(p=>p.id));
          for (const {system,batch} of readSpecimen(bytes,ids)) {
            if (!required.includes(system))continue;
            viewer!.add(system,batch);
            loaded.current.set(system,'overview');
          }
          setArrivals(v=>v+1);
        } catch(e) {
          if (ctrl.signal.aborted || remoteAnatomy) throw e;
          queue.push(...required);
        }
      }
      if (queue.length) await upgrade();
      if(remoteAnatomy && !ctrl.signal.aborted) setStored(await detailSize());
    }
    start().catch(() => {
      if (!ctrl.signal.aborted) setError(tr('Model verisi yüklenemedi. Bağlantıyı kontrol edin.','Could not load model data. Check the connection.'));
    });
    return () => ctrl.abort();
  }, [wanted,body,groups,retry,recreate,detailed,basic]);

  useLayoutEffect(() => {
    // Upgrading geometry in place must not reset a zoomed or rotated view.
    const frame=JSON.stringify([viewport,active,isolated ? target?.id : '']);
    if (!pending && fitted.current!==frame) {
      fitted.current=frame;
      scene.current?.fit(viewport);
      setAngle(0);
    }
  }, [viewport, pending, active, isolated ? target : undefined, arrivals]);

  const controls = [
    {icon:Minus, text:tr('Uzaklaştır','Zoom out'), action:() => scene.current?.zoom(.8)},
    {icon:Plus, text:tr('Yakınlaştır','Zoom in'), action:() => scene.current?.zoom(1.25)},
    {icon:Hand, text:tr('Kaydır','Pan'), action:() => setPan(!pan), pressed:pan},
    {icon:Orbit, text:tr('90° döndür','Rotate 90°'), action:() => { scene.current?.turn(angle + Math.PI/2); setAngle(angle+Math.PI/2); }},
    {icon:Tags, text:tr('Etiketler','Labels'), action:() => setShowNames(!showNames), pressed:showNames, hide:!!target || custom},
    {icon:RotateCcw, text:tr('Görünümü sıfırla','Reset view'), action:refit},
  ];

  const mb=(bytes:number)=>(bytes/1e6).toLocaleString(formatLocale,{maximumFractionDigits:1})+' MB';
  return <main className="an-work" data-quality={error?'failed':pending?'loading':missingBytes?'overview':'ready'}>
    <div className="an-mobile-row">
    <button className="an-open" onClick={() => setExpanded(true)} aria-expanded={expanded}>
      <Layers3 size={17}/>{tr('Sistemler ve arama','Layers and search')}<Search size={16}/>
    </button>
    <a href={studyLink(studyFor(body))} onClick={rememberView} className="an-learn"><BookOpen size={16}/>{tr('Pratik yap','Practise')}</a>
    </div>
    {expanded && <button className="an-shade" aria-label={tr('Paneli kapat','Close panel')} onClick={()=>setExpanded(false)}/>}
    <aside className="an-menu" data-open={expanded} onKeyDown={e=>{
      if (e.key === 'Escape' && !query.trim()) setExpanded(false);
    }}>
      <div className="an-heading">
        <h1>{tr('Anatomi','Anatomy')}</h1>
        <span>{count(catalog.parts.length)} {tr('yapı','parts')}</span>
        <button className="an-close" aria-label={tr('Kapat','Close')} onClick={()=>setExpanded(false)}><X size={18}/></button>
      </div>
      <div className="an-switch">
        {(['male','female'] as Body[]).map(key => <button key={key} aria-pressed={body===key} onClick={()=>setBody(key)}>
          {body===key && <Check size={15}/>}{key === 'male' ? tr('Erkek','Male') : tr('Kadın','Female')}
        </button>)}
      </div>
      <a className="an-learn" onClick={rememberView} href={studyLink(studyFor(body))}><BookOpen size={16}/>{tr('Anatomi pratiği','Anatomy practice')}<ChevronRight size={16}/></a>
      <label className="an-search"><Search size={17}/>
        <input type="search" placeholder={tr('Yapı ara','Search structures')} aria-label={tr('Yapı ara','Search structures')} value={query}
          onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{
            if(e.key==='Enter' && results.length) select(results[0],true);
            if(e.key==='Escape') setQuery('');
          }}/>
      </label>
      <div className="an-scroll" key={query}>
      {query.trim() ? <>
        <div className="an-section">{count(results.length)} {tr('sonuç','results')}</div>
        <div className="an-list">
          {results.length ? results.slice(0,100).map(t => <button className="an-result" key={t.id} onClick={()=>select(t,true)}>
            <span>{name(t)}<small>{t.elements.length > 1 ? count(t.elements.length)+tr(' parça',' parts') : parts.get(t.id)?.conceptId}</small></span><ChevronRight size={16}/>
          </button>) : <p>{tr('Yapı bulunamadı. Türkçe veya İngilizce adını deneyin.','No matches. Try another name or source ID.')}</p>}
          {results.length > 100 && <p>{tr('İlk 100 sonuç gösteriliyor. Aramayı daraltın.','Showing the first 100 results. Refine your search.')}</p>}
        </div>
      </> : <>
        <div className="an-section">{tr('Sistemler','Systems')}<button onClick={()=>reset('torso')}>{tr('Sıfırla','Reset')}</button></div>
        <div className="an-list">
          {systems.map(s => {
            const on = wanted.has(s.id);
            return <div key={s.id} className="an-row" data-system={s.id} data-on={on}>
              <button aria-pressed={on && wanted.size === 1 && !isolated}
                title={on && wanted.size === 1 && !isolated ? tr('Önceki görünüme dön','Restore preset') :
                  tr('Tek başına göster','Isolate layer') + ' – ' + label(s)} onClick={()=>layer(s.id,false)}>
                <i style={{backgroundColor:s.color}}/>{label(s)}<span>{groups.get(s.id)!.length}</span>
              </button>
              <button className="an-eye" aria-label={label(s) + (on ? tr(' katmanını gizle',' – hide') : tr(' katmanını göster',' – show'))}
                aria-pressed={on} onClick={()=>layer(s.id,true)}>{on ? <Eye size={17}/> : <EyeOff size={16}/>}</button>
            </div>;
          })}
        </div>
      </>}
      <div className="an-source">
        {remoteAnatomy && stored>0 && <button className="pr-target" onClick={async()=>{
          try {await clearDetails();setStored(0);setStorageError(false);}catch{setStorageError(true);}
        }}>{tr('İndirilen katmanları sil','Clear downloaded layers')} · {mb(stored)}</button>}
        {storageError && <span role="alert">{tr('Katmanlar silinemedi.','Could not clear layers.')}</span>}
        {hasConnections && <button className="pr-target" aria-pressed={showConnections} onClick={()=>setShowConnections(!showConnections)}>
          {showConnections ? <Eye size={16}/> : <EyeOff size={16}/>}
          {tr('Temsilî bağlantılar','Illustrative connections')}
        </button>}
        {body === 'female' && <p>{tr('Ek kemikler erkek referansından, ek bacak kasları ayrı bir kadın referansından uyarlanmıştır.','Extra bones come from the male reference and leg muscles from a separate female reference.')}</p>}
        <a href={assets+'credits.txt'} target="_blank" rel="noreferrer"><Info size={14}/>{tr('Kaynaklar ve lisanslar','Sources and licenses')}<ArrowUpRight size={14}/></a>
      </div>
      </div>
    </aside>
    <div className="an-stage">
      {pending && !error && !ready && !custom && !isolated && preset==='torso' &&
        <img className="an-standin" src={assets+'posters/torso-'+body+'.webp'} alt=""/>}
      <canvas ref={canvas} aria-label={tr('Etkileşimli 3B anatomi modeli','Interactive 3D anatomy model')}/>
      <div className="an-presets">{views.map(([key,title])=>
        <button key={key} aria-pressed={!custom && !isolated && preset===key} onClick={()=>reset(key)}>{title}</button>)}</div>
      <div className="an-pins" ref={labels}>{tags.map(({part,target:t,side})=>
        <button key={part.id} data-side={side} onClick={()=>select(t,true)}>{name(t)}</button>)}</div>
      <div ref={tip} hidden className="an-hover"/>
      {!pending && !error && missingBytes>0 && <button className="an-detail-load" onClick={()=>setFull(true)}>
        <ScanLine size={15}/>{tr('Tam ayrıntı','Full detail')} · {mb(missingBytes)}
      </button>}
      {error ? <div role="alert" className="an-notice">{error}
        <button onClick={()=>{setError(''); if(scene.current)setRetry(r=>r+1);else setRecreate(r=>r+1);}}>{tr('Yeniden dene','Try again')}</button>
        {remoteAnatomy && <button onClick={()=>reset(preset)}>{tr('Genel görünüme dön','Return to overview')}</button>}</div> :
        pending ? <div role="status" className="an-notice an-pending">{detailed.size?tr('Ayrıntılı katmanlar yükleniyor','Loading detailed layers'):tr('Genel görünüm yükleniyor','Loading overview')} {ready}/{wanted.size}
          <progress value={ready} max={wanted.size}/></div> :
        !wanted.size && <div className="an-notice">{tr('Tüm katmanlar gizli.','All layers are hidden.')}
          <button onClick={()=>reset(preset)}>{tr('Katmanları göster','Restore layers')}</button></div>}
      <div className="an-tools">{controls.map(({icon:Icon,text,action,pressed,hide})=> !hide &&
        <button key={text} onClick={action} aria-pressed={pressed} aria-label={text} title={text}><Icon size={18}/></button>)}</div>
      <div className="an-caption"><Box size={14}/>{split ? tr('Kaslar vücudun sağ yarısında','Muscles on anatomical right') :
        tr('Sürükle ve döndür','Drag to rotate')}</div>
    </div>
    {target && <Inspector body={body} target={target} part={parts.get(target.id)} isolated={isolated}
      onClose={()=>select(undefined)} onFocus={()=>{
        if (isolated) {
          setPreset('body');
          setActive(presetLayers(available,'body'));
          setCustom(false);
          setFitLayers(false);
        }
        setIsolated(!isolated);
      }}/>}
  </main>;
}

function subscribe(listener: () => void) {
  window.addEventListener('hashchange',listener);
  return ()=>window.removeEventListener('hashchange',listener);
}
const route = () => location.hash;
export default function Systems() {
  const hash = useSyncExternalStore(subscribe,route);
  const params = new URLSearchParams(hash.split('?')[1]);
  const station = practicals.find(p=>p.id === params.get('study'));
  const compare=params.get('compare');
  const from=params.get('from') ?? '';
  const body: Body = params.get('model') === 'female' ? 'female':'male';
  const [catalog, setCatalog] = useState<{body:Body;data:Catalog}>();
  const [failed,setFailed] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const [light,setLight] = useState(() => {
    try { return localStorage.getItem('vitruvian-theme') === 'light'; } catch { return false; }
  });
  useLayoutEffect(()=>{
    document.title = 'Vitruvian | ' + tr('3B Anatomi','3D Anatomy');
    document.documentElement.dataset.theme = light ? 'light':'dark';
    try { localStorage.setItem('vitruvian-theme',light?'light':'dark'); } catch { /* optional */ }
  },[light]);
  useEffect(()=>{
    if (station || isComparison(compare) || catalog?.body===body) return;
    const ctrl = new AbortController();
    loadCatalog(body,ctrl.signal).then(data=>{
      if(!ctrl.signal.aborted)setCatalog({body,data});
    }).catch(()=>{if(!ctrl.signal.aborted)setFailed(true);});
    return ()=>ctrl.abort();
  },[body,attempt,station,compare,catalog?.body]);
  function change(next: Body) {
    if (body===next) return;
    const newParams=initial();
    const id=newParams.get('part');
    if (id && catalog) {
      const target=buildTargets(catalog.data).find(t=>t.id===id);
      if (target) {
        newParams.set('match',target.name);
        newParams.set('layer',catalog.data.parts.find(p=>p.id===id)?.system ?? 'group');
      }
    }
    newParams.delete('part');
    if (next==='female') newParams.set('model',next);
    else newParams.delete('model');
    setCatalog(undefined);
    updateUrl(newParams);
    window.dispatchEvent(new Event('hashchange'));
  }
  return <div className="an-shell">
    <header className="command">
      <div className="command-inner">
        <a className="hud-brand" href="./" aria-label={tr('Vitruvian ana ekran','Vitruvian home')}>
          <img className="brand-icon" fetchPriority="low" src={import.meta.env.BASE_URL + 'vitruvian-emblem-96.webp'} width="41" height="41" alt=""/>
          <strong>VITRUVIAN</strong>
        </a>
        <nav className="command-tabs" aria-label={tr('Çalışma modu','Workspace')}>
          <a href="#telemetri"><Activity size={17}/>{tr('Canlı telemetri','Telemetry')}</a>
          <a href="#atlas"><Layers3 size={17}/>{tr('Hastalık Atlası','Disease Atlas')}</a>
          <a href="#anatomi" aria-current="page"><ScanLine size={17}/>{tr('3B Anatomi','3D Anatomy')}</a>
        </nav>
        <div className="command-status">
          <a className="icon-button language-toggle" aria-label={english ? 'Türkçe' : 'English'} href={languageUrl(english ? 'tr' : 'en')}
            onClick={()=>rememberLanguage(english?'tr':'en')}><Languages size={16}/>{english?'TR':'EN'}</a>
          <button className="icon-button" aria-label={tr('Açık tema','Light theme')} aria-pressed={light} onClick={()=>setLight(!light)}>
            {light ? <Moon size={17}/> : <Sun size={17}/>}</button>
        </div>
      </div>
    </header>
    {isComparison(compare) ? <Suspense fallback={<p role="status">{tr('Kalp hazırlanıyor…','Loading the heart…')}</p>}>
      <HeartComparison key={compare} kind={compare} back={/^#anatomi\?study=[a-z0-9-]+(?:&from=[^#]*)?$/.test(from)?from:undefined}/>
    </Suspense> : station ? <Practice key={station.id} station={station} assets={assets}/> :
      catalog?.body===body ? <Viewer key={body} catalog={catalog.data} body={body} setBody={change}/> :
      <div className="an-notice" role="status">{failed ? tr('Katalog yüklenemedi.','Catalog unavailable.') : tr('Anatomi yükleniyor…','Loading anatomy…')}
        {failed && <button onClick={()=>{setFailed(false);setAttempt(a=>a+1);}}>{tr('Yeniden dene','Try again')}</button>}</div>}
  </div>;
}
