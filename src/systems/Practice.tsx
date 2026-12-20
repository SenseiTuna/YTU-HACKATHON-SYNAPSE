import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowUpRight, BookOpen, Check, ChevronLeft, ChevronRight, CircleHelp, Eye, EyeOff,
  Hand, Layers3, Lightbulb, Minus, Plus, RotateCcw, ScanLine, Tags, Target, Columns2, LocateFixed,
} from 'lucide-react';
import { english } from '../v2/locale';
import { makeScene, type Section } from './scene';
import { studyBundles } from './assets';
import { loadStudy } from './loadStudy';
import { connectionView, members, visibleConnections, type Connection } from './connections';
import { practicals, type Aspect, type Bilingual, type Practical, type Structure } from './practicals';
import type { CaseReference } from './caseReferences';

const t = (tr:string,en:string) => english ? en : tr;
const local = (pair:Readonly<Bilingual>) => pair[english ? 1 : 0];
const jointBounds:Partial<Record<string,string[]>>={
  knee:['HRAF0397','HRAF0904','HRAF0908','HRAF0909','HRAF0929'],
  elbow:['FJ1485','FJ1505','FJ1474','FJ1516'],
};
export const studyLink = (station=practicals[0]) => '#anatomi?study=' + station.id;
const aspects: [Aspect,string][] = [
  ['front',t('Ön','Front')], ['back',t('Arka','Back')], ['right',t('Sağ','Right')], ['left',t('Sol','Left')], ['superior',t('Üst','Top')],
];
const sections: [Section,string][] = [
  ['off',t('Kesit kapalı','No cut')],['coronal',t('Koronal','Coronal')],['sagittal',t('Sagital','Sagittal')],['axial',t('Aksiyel','Axial')],
];

function shuffled(indices:number[]) {
  const order = [...indices];
  for (let i=order.length-1; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  return order;
}

type Session = { order:number[]; at:number; review:number[]; wrong?:number; hint?:boolean; result?:'correct'|'shown' };
export function Practice({station,assets,reference}:{station:Practical; assets:string; reference?:CaseReference}) {
  const {items} = station;
  const start=items.findIndex(item=>reference?.mesh && item.ids.includes(reference.mesh));
  const canvas = useRef<HTMLCanvasElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const pinGroup = useRef<HTMLDivElement>(null);
  const [labelled,setLabelled]=useState(true);
  const [clearEye,setClearEye]=useState(true);
  const panel = useRef<HTMLElement>(null);
  const scene = useRef<ReturnType<typeof makeScene> | null>(null);
  const onPick = useRef<(id:string)=>void>(()=>{});
  const hideNames = useRef(false);
  const [state,setState] = useState<'loading'|'preview'|'ready'|'failed'|'webgl'>('loading');
  const [percent,setPercent] = useState(0);
  const [retry,setRetry] = useState(0);
  const [layers,setLayers] = useState(new Set<string>());
  const [side,setSide] = useState<Aspect|'other'>(station.aspect ?? 'front');
  const [pose,setPose] = useState({side:station.aspect ?? 'front'});
  const joint=jointBounds[station.id];
  const [close,setClose]=useState(Boolean(joint));
  const [pan,setPan] = useState(false);
  const [plane,setPlane] = useState<Section>('off');
  const [distance,setDistance] = useState(50);
  const [current,setCurrent] = useState(start);
  const [hidden,setHidden] = useState(new Set<string>());
  const [solo,setSolo] = useState(false);
  const [emphasize,setEmphasize] = useState(true);
  const [session,setSession] = useState<Session>();
  const [returnHash] = useState(()=>new URLSearchParams(location.hash.split('?')[1]).get('from'));
  const question = session?.order[session.at];
  const finished = session && question===undefined;
  const asking = !!session && !finished && !session.result;
  const active = items[current];
  const eyeView=station.id==='eye-female' && !session && !active && !solo && plane==='off' && !hidden.size;
  const selected = useMemo(()=>new Set(emphasize || solo ? active?.ids : []),[active,emphasize,solo]);
  const step = (side:Aspect) => setPose({side});
  const byId = useMemo(()=>new Map(items.flatMap((s,i)=>s.ids.map(id=>[id,i] as const))),[items]);
  const links=useMemo(()=>visibleConnections(byId),[byId]);
  const [guides,setGuides]=useState(true);
  const [detail,setDetail]=useState<Connection>();
  const ready = state==='ready';
  const visible = ready || state==='preview';
  const all = items.map((_,i)=>i);
  const numHidden = items.filter(i=>hidden.has(i.ids[0])).length;

  function view(i:number, quiz=false) {
    const item = items[i];
    setDetail(undefined);
    setCurrent(quiz ? -1 : i);
    setSolo(false);
    setEmphasize(true);
    setHidden(new Set(item?.uncover));
    setPlane('off');
    setDistance(50);
    setPan(false);
    setClose(false);
    step(item?.aspect ?? station.aspect ?? 'front');
    if (panel.current) panel.current.scrollTop = 0;
  }
  function inspectConnection(link:Connection) {
    view(-1);
    setGuides(true);
    setDetail(link);
    const visible=new Set(members(link));
    setHidden(new Set([...byId.keys()].filter(id=>!visible.has(id))));
    step(connectionView[link.id]);
  }
  function toggle(item:Structure) {
    const next = new Set(hidden);
    const show = next.has(item.ids[0]);
    if (!show && numHidden===items.length-1) return;
    if (detail) { setDetail(undefined); step(pose.side); }
    for (const id of item.ids) {
      if (show) next.delete(id); else next.add(id);
    }
    if (!show && item===active) setCurrent(-1);
    setHidden(next);
    setSolo(false);
  }
  function quiz(ids:number[]) {
    const order=shuffled(ids);
    setSession({order,at:0,review:[]});
    view(order[0],true);
  }
  function inspect(i=-1) { setSession(undefined); view(i); }
  function answer(i:number) {
    if (panel.current) panel.current.scrollTop=0;
    if (!asking || !session || question===undefined) return;
    if (i!==question && i>=0) {
      setSession({...session,wrong:i});
      return;
    }
    const retry = i===-1 || session.wrong!==undefined || session.hint;
    setSession({...session,result:i===-1 ? 'shown' : 'correct',
      review:retry ? [...session.review,question] : session.review});
    if (i===-1) view(question); else setCurrent(question);
  }
  function next() {
    if (!session) return;
    const at=session.at+1;
    setSession({at,order:session.order,review:session.review});
    view(session.order[at] ?? -1,true);
  }
  useLayoutEffect(()=>{
    hideNames.current=!!session || !ready;
    onPick.current=(id:string)=>{
      if (!ready) return;
      const link=links.find(l=>'connection:'+l.id===id);
      if (link && !session) { inspectConnection(link); return; }
      const i=byId.get(id);
      if (i===undefined) return;
      if (session) { answer(i); return; }
      if (detail) { view(i); return; }
      setClose(false);
      setCurrent(i);
      setEmphasize(true);
      if (panel.current) panel.current.scrollTop=0;
    };
  });

  useEffect(()=>{
    const controller=new AbortController();
    const {signal}=controller;
    let viewer:ReturnType<typeof makeScene>;
    try {
      viewer=makeScene(canvas.current!,id=>onPick.current(id),(id,x,y)=>{
        const node=tip.current;
        if (!node) return;
        const index=byId.get(id);
        const title=index===undefined ? links.find(l=>'connection:'+l.id===id)?.name : items[index].title;
        node.hidden=hideNames.current || !title;
        if (!node.hidden && title) {
          node.textContent=local(title);
          node.style.left=Math.min(x+14,canvas.current!.clientWidth-node.offsetWidth-6)+'px';
          node.style.top=Math.max(0,y-node.offsetHeight-14)+'px';
        }
      }, setSide);
    } catch { setState('webgl'); return; }
    scene.current=viewer;
    setPercent(0);
    loadStudy(assets,station.id,[...byId.keys()],studyBundles[station.id],signal,(data,quality)=>{
      if (signal.aborted) return;
      for(const {system,batch} of data) viewer.add(system,batch);
      setLayers(new Set(data.map(b=>b.system)));
      setState(quality);
    },setPercent).catch(()=>{ if (!signal.aborted) setState('failed'); });
    return ()=>{ controller.abort(); scene.current=null; viewer.dispose(); };
  },[station,assets,retry,byId,items,links]);
  useLayoutEffect(()=>{
    if (!visible) return;
    const pins=items.flatMap(({ids},i)=>{
      const element=pinGroup.current?.children[i] as HTMLElement | undefined;
      return element && (!active || i===current) ? [{element,ids}] : [];
    });
    scene.current?.show({layers,selected,hidden,isolate:solo,split:false,labels:ready && labelled && !session && !detail && plane==='off',
      connections:ready && !session && guides,detail,
      study:true,clearCornea:eyeView && clearEye},[], pins);
  },[visible,ready,layers,selected,hidden,solo,labelled,session,plane,current,active,items,eyeView,clearEye,guides,detail]);
  useLayoutEffect(()=>{ scene.current?.section(plane,distance/100); },[visible,ready,plane,distance,hidden,solo,selected]);
  useLayoutEffect(()=>{
    if (visible) scene.current?.fit('fit', pose.side, close && !solo && !session ? (active?.ids ?? joint) : undefined);
  },[visible,pose,solo,close,joint,close ? active : undefined,Boolean(session)]);
  useLayoutEffect(()=>{ scene.current?.pan(pan); },[pan,visible]);

  const organ=active?.organ ?? station.organ;
  const selectedTitle=active && local(active.title);
  const namedReturn = returnHash && /^#anatomi\?[^#]+$/.test(returnHash) ? returnHash : '#anatomi';
  const Container = reference ? 'section' : 'main';
  return <Container className={'an-work pr-work'+(reference?' pr-inline':'')} data-quality={state}>
    {reference ? <header className="pr-inline-bar">
      <label>{local(station.title)}
        <select value={current} aria-label={t('Anatomik yapı','Anatomical structure')} onChange={e=>view(Number(e.target.value))}>
          <option value={-1}>{t('Tüm bölge','Whole region')}</option>
          {items.map((item,i)=><option value={i} key={item.latin}>{local(item.title)}</option>)}
        </select>
      </label>
      <button className="pr-return" disabled={!ready} onClick={()=>view(start)}><Target size={16}/>{t('İlgili yapılar','Related structures')}</button>
    </header> : <header className="pr-bar">
      <a href={namedReturn}><ArrowLeft size={17}/>{t('Tüm anatomi','Full anatomy')}</a>
      <label className="pr-chooser"><BookOpen size={17}/>
        <select value={station.id} aria-label={t('Çalışma bölgesi','Study region')} onChange={e=>{
          const region=practicals.find(s=>s.id===e.target.value)!;
          location.hash=studyLink(region)+(returnHash?'&from='+encodeURIComponent(namedReturn):'');
        }}>
          {(['male','female'] as const).map(body=><optgroup key={body}
            label={body==='male'?t('Erkek referansı','Male reference'):t('Kadın referansı','Female reference')}>
            {practicals.filter(s=>s.body===body).map(s=><option key={s.id} value={s.id}>{local(s.title)}</option>)}
          </optgroup>)}
        </select>
      </label>
      <div className="an-switch pr-modes">
        <button aria-pressed={!session} onClick={()=>inspect()}><Layers3 size={16}/>{t('İncele','Explore')}</button>
        <button aria-pressed={!!session} disabled={!ready} onClick={()=>{if(!session)quiz(all);}}><Target size={16}/>{t('Kendini sına','Test yourself')}</button>
      </div>
    </header>}
    <div className="pr-body">
      <div className="an-stage">
        {state==='loading' && <img className="an-standin" src={assets+'posters/'+station.id+'.webp'} alt=""/>}
        <canvas ref={canvas} aria-label={local(station.title)+' '+t('3B modeli','3D model')}/>
        <div className="an-presets" aria-label={t('Bakış yönü','View direction')}>
          {aspects.map(([id,name])=><button key={id} aria-pressed={side===id} onClick={()=>step(id)}>{name}</button>)}
        </div>
        <div className="an-pins" ref={pinGroup}>{!session && items.map((item,i)=>
          <button key={item.latin} hidden lang="la" title={local(item.title)} onClick={()=>view(i)}>{item.latin}</button>
        )}</div>
        <div ref={tip} hidden className="an-hover"/>
        {!ready && (state==='loading' || state==='preview' ?
          <div className="an-notice an-pending" role="status">
            {visible ? t('Önizleme · Ayrıntılar yükleniyor','Preview · Loading detail') : t('Bölge yükleniyor…','Loading region…')}
            <progress aria-label={t('Model yükleniyor','Loading model')} value={percent || undefined} max={100}/>
          </div> :
          <div className="an-notice" role="alert">{state==='webgl'?t('WebGL 2 desteği gerekiyor.','WebGL 2 is required.'):
            t('Bölge yüklenemedi.','Could not load region.')}
            <button onClick={()=>{setState('loading'); setRetry(r=>r+1);}}>{t('Yeniden dene','Try again')}</button></div>)}
        <div className="an-tools">
          <button aria-label={t('Uzaklaştır','Zoom out')} onClick={()=>scene.current?.zoom(.8)}><Minus size={18}/></button>
          <button aria-label={t('Yakınlaştır','Zoom in')} onClick={()=>scene.current?.zoom(1.25)}><Plus size={18}/></button>
          <button aria-label={t('Kaydır','Pan')} title={t('Kaydır','Pan')} aria-pressed={pan} onClick={()=>setPan(!pan)}><Hand size={18}/></button>
          {!session && <button className="pr-label-toggle" aria-label={t('Latince etiketler','Latin labels')}
            title={t('Latince etiketler','Latin labels')} aria-pressed={labelled} onClick={()=>setLabelled(!labelled)}><Tags size={18}/></button>}
          {!session && <label className="pr-plane"><ScanLine size={17}/>
            <select aria-label={t('Kesit düzlemi','Cut plane')} value={plane} onChange={e=>{
              const axis=e.target.value as Section;
              setPlane(axis);
              setDistance(50);
              if(axis!=='off') step(axis==='coronal'?'front':axis==='sagittal'?'left':'superior');
            }}>{sections.map(([id,text])=><option key={id} value={id}>{text}</option>)}</select>
          </label>}
          <button aria-label={t('Görünümü sıfırla','Reset view')} title={t('Görünümü sıfırla','Reset view')}
            onClick={()=>session ? view(session.order[session.at] ?? -1, !session.result) : view(-1)}><RotateCcw size={18}/></button>
        </div>
        {plane!=='off' && <label className="pr-depth">
          <span>{t('Kesit derinliği','Cut depth')}</span>
          <input aria-label={t('Kesit derinliği','Cut depth')} type="range" min="1" max="99" value={distance} onChange={e=>setDistance(Number(e.target.value))}/>
        </label>}
        <div className="pr-orientation">{side==='front' ? t('Önden bakışta vücudun sağı ekranın solundadır.','In front view, anatomical right is on screen left.') :
          side==='back' ? t('Arkadan bakışta vücudun sağı ekranın sağındadır.','In back view, anatomical right is on screen right.') :
          side==='superior' ? t('Üstten bakışta ön taraf aşağıdadır.','In top view, anterior points down.') :
          side==='right' ? t('Vücudun sağından bakış','View from the patient’s right') :
          side==='left' ? t('Vücudun solundan bakış','View from the patient’s left') : t('Serbest bakış','Free rotation')}</div>
      </div>
      <aside className="an-details pr-panel" ref={panel} aria-label={reference ? t('Referans anatomi','Reference anatomy') : t('Anatomi pratiği','Anatomy practice')}>
        {reference && <p className="pr-guide">{active && emphasize && !solo
          ? t('Normal anatomi. Seçilen yapı, önündeki dokuların içinden görünür. Gerçek derinliği görmek için “Öne çıkar”ı kapat.','Normal anatomy. The highlighted structure shows through overlying tissues. Turn off Highlight to see its true depth.')
          : t('Seçilen bölgenin referans anatomisi gösteriliyor. Bu görünümde hastalık bulgusu işaretlenmez.','This reference shows the selected region. No disease findings are marked in this view.')}</p>}
        {session ? <div className="pr-exam" aria-live="polite">
          {finished ? <>
            <h2>{t('Tur tamamlandı','Round complete')}</h2>
            <p>{t('İlk denemede, ipucu almadan doğru bulduğun yapı sayısı','Correct on the first attempt without hints')} <strong>{session.order.length-session.review.length} / {session.order.length}</strong></p>
            {!!session.review.length && <>
              <h3>{t('Tekrar çalış','Review')}</h3>
              {session.review.map(i=><button key={i} className="pr-review" onClick={()=>inspect(i)}>{local(items[i].title)}<ChevronRight size={16}/></button>)}
              <button className="an-focus" onClick={()=>quiz(session.review)}>{t('Bu yapılarla tekrar dene','Retry these structures')}</button>
            </>}
            <button className="an-focus" onClick={()=>quiz(all)}>{t('Yeni tur','New round')}</button>
          </> : <>
            <div className="pr-step"><span>{t('Soru','Question')} {session.at+1} / {session.order.length}</span>
              <progress value={session.at+Number(!!session.result)} max={session.order.length}/></div>
            <h2>{local(items[session.order[session.at]].question)}</h2>
            {!session.result ? <>
              {session.wrong!==undefined ? <div className="pr-wrong">
                <strong>{t('Seçtiğin yapı','You picked')} ({local(items[session.wrong].title)})</strong>
                <p>{local(items[session.wrong].explain)}</p>
                <p>{t('Model üzerinde tekrar dene.','Try again on the model.')}</p>
              </div> : <p>{t('Yanıtını modelde seç. Küçük yapılar için iki parmakla veya + düğmesiyle yakınlaş.','Pick your answer on the model. Pinch or use + to zoom in on smaller structures.')}</p>}
              {session.hint && <p className="pr-hint">{local(items[session.order[session.at]].locate)}</p>}
              <div className="pr-actions">
                <button aria-pressed={!!session.hint} disabled={!!session.hint} onClick={()=>setSession({...session,hint:true})}>
                  <Lightbulb size={16}/>{t('İpucu','Hint')}</button>
                <button onClick={()=>answer(-1)}>{t('Yanıtı göster','Show answer')}</button>
              </div>
            </> : <>
              <div className="pr-feedback">{session.result==='correct' ? <><Check size={18}/>{t('Doğru','Correct')}</> : t('Doğru yanıt','Answer')}</div>
              <h3>{selectedTitle}</h3>
              <p className="pr-latin" lang="la">{active.latin}</p>
              <p>{local(active.explain)}</p>
              <button className="an-focus" onClick={next}>{session.at===session.order.length-1 ? t('Sonuçları gör','View results') : t('Sonraki soru','Next question')}<ChevronRight size={16}/></button>
            </>}
          </>}
        </div> : <>
          <div className="pr-step">
            <span>{active ? t('Yapı','Structure')+' '+(current+1)+' / '+items.length : t('Bölgeyi incele','Explore the region')}</span>
            <div>
              {eyeView && <button className="pr-target" aria-pressed={clearEye} onClick={()=>setClearEye(!clearEye)}>
                {t('Saydam kornea','Clear cornea')}</button>}
              {(active || joint) && <button className="pr-target" disabled={solo} aria-pressed={close && !solo}
                onClick={()=>{setClose(!close);step(side==='other'?pose.side:side);}}>
                <LocateFixed size={16}/>{close && !solo ? t('Tümü','Fit all') : t('Odakla','Focus')}</button>}
              <button aria-label={t('Önceki yapı','Previous structure')} disabled={current<0} onClick={()=>view(current-1)}><ChevronLeft size={17}/></button>
              <button aria-label={t('Sonraki yapı','Next structure')} onClick={()=>view((current+1)%items.length)}><ChevronRight size={17}/></button>
            </div>
          </div>
          <h2>{detail ? local(detail.name) : selectedTitle ?? local(station.title)}</h2>
          {detail ? <div className="pr-link-detail">
            <div className="pr-actions">
              <button aria-pressed={guides} onClick={()=>setGuides(!guides)}>
                {guides ? <Eye size={16}/> : <EyeOff size={16}/>}
                {detail.kind==='guide' ? t('Kılavuz','Guide') : t('Ek yüzey','Added surface')}
              </button>
              <button onClick={()=>view(-1)}>{t('Bölgeye dön','Back to region')}</button>
            </div>
            <p className="pr-guide">{guides ? (detail.kind==='guide'
              ? t('Turkuaz çizgi yalnızca yönü gösterir. Kalınlığı temsilîdir.','The turquoise line shows direction only. Its width is illustrative.')
              : t('Turkuaz bant, uç kesitinden oluşturulan ek yüzeyi işaretler.','The turquoise band marks a surface reconstructed from the terminal cross-section.'))
              : t('Yalnızca kaynak model gösteriliyor.','Showing only the source model.')}</p>
            <p>{local(detail.note)}</p>
            <a className="pr-cases" href={detail.source[1]} target="_blank" rel="noreferrer">{detail.source[0]}<ArrowUpRight size={14}/></a>
          </div> : active ? <>
            <div className="pr-latin" lang="la">{active.latin}</div>
            <p>{local(active.locate)}</p>
            <p>{local(active.explain)}</p>
            <div className="pr-actions">
              {reference && !!active.uncover?.length && <button onClick={()=>{
                if (active.uncover?.every(id=>hidden.has(id))) setHidden(new Set());
                else view(current);
              }} disabled={solo}>
                {active.uncover.every(id=>hidden.has(id)) ? t('Katmanları geri getir','Restore layers') : t('Üst dokuları kaldır','Expose structure')}</button>}
              <button aria-pressed={emphasize && !solo} disabled={solo} onClick={()=>setEmphasize(!emphasize)}>
                <Target size={16}/>{t('Öne çıkar','Highlight')}</button>
              <button aria-pressed={solo} onClick={()=>{setSolo(!solo);setPlane('off');step(active.aspect ?? station.aspect ?? 'front');}}>
                {solo ? t('Komşuları göster','Show neighbours') : t('Tek başına','Isolate')}</button>
            </div>
          </> : <>
            <p>{local(station.intro)}</p>
            <p className="pr-guide">{t('Bir yapıya dokun veya listeden seç. Üstteki dokuları göz simgesiyle kaldır.','Tap a structure or choose it below. Use the eye icons to remove overlying tissue.')}</p>
          </>}
          {links.length>0 && !detail && <div className="pr-links">
            <div className="pr-step"><h3>{t('Bağlantılar','Connections')}</h3>
              <button className="pr-target" aria-pressed={guides} disabled={!ready || solo} onClick={()=>setGuides(!guides)}>
                {guides && !solo ? <Eye size={16}/> : <EyeOff size={16}/>}
                {t('Temsilî katman','Illustrative layer')}
              </button>
            </div>
            {links.map(link=><button className="pr-review" key={link.id} data-link={link.id} disabled={!ready} onClick={()=>inspectConnection(link)}>
              {local(link.name)}<LocateFixed size={16}/>
            </button>)}
          </div>}
          {!reference && station.organ==='heart' && <a className="pr-cases"
            href={'#anatomi?compare='+(active?.latin.includes('mitral')?'mitral':active?.latin.includes('coronari')?'infarction':'aortic')+
              '&from='+encodeURIComponent(location.hash)}>
            {t('Sağlıklı kalple karşılaştır','Compare with a healthy heart')}<Columns2 size={16}/>
          </a>}
          <div className="pr-structures">
            <div className="pr-step">
              <h3>{t('Yapılar','Structures')}</h3>
              <button disabled={!numHidden && !solo && !active && plane==='off'} onClick={()=>view(-1)}>{t('Tümünü göster','Show all')}</button>
            </div>
            {items.map((item,i)=>{
              const shown=solo ? i===current : !hidden.has(item.ids[0]);
              return <div key={item.latin} className="an-row" data-on={shown}>
                <button aria-pressed={i===current} onClick={()=>view(i)}>{local(item.title)}</button>
                <button className="an-eye" aria-pressed={shown} disabled={!solo && shown && numHidden===items.length-1}
                  aria-label={local(item.title)+(shown ? t(' gizle',' – hide'):t(' göster',' – show'))}
                  onClick={()=>{
                    if (solo) {
                      setSolo(false);
                      setHidden(new Set(items.filter((_,k)=>i!==k && k!==current).flatMap(s=>s.ids)));
                      if(shown) view(-1);
                    } else toggle(item);
                  }}>{shown ? <Eye size={17}/> : <EyeOff size={17}/>}</button>
              </div>;
            })}
          </div>
          {!reference && organ && <a href={'#atlas/organ/'+organ} className="pr-cases">{t('İlgili hastalıkları aç','Open related conditions')}<ArrowUpRight size={16}/></a>}
        </>}
        {(!session || session.result || finished) && <details className="pr-sources">
          <summary><CircleHelp size={16}/>{t('Kaynaklar ve model kapsamı','Sources and model scope')}</summary>
          <p>{station.body==='male' ? 'BodyParts3D' : 'HuBMAP HRA'} / {station.body==='male'? t('Erkek referansı','Male reference') : t('Kadın referansı','Female reference')}</p>
          <p>{t('Seçilmiş yapılar gösterilir. Renk ve doku temsildir. Öne çıkarma, seçilen yapıyı komşularının önünde gösterir. Kesit aracı yüzeyi açar, açık kenarlar gerçek doku sınırı göstermez.',
            'Only selected structures are included. Colours and textures are illustrative. Highlight displays a structure in front of its neighbours. Cutting opens surfaces. Exposed edges do not represent tissue boundaries.')}</p>
          {station.sources.map(([title,href])=><a key={href} href={href} target="_blank" rel="noreferrer">{title.replace(/^Anatomy, (Thorax|Abdomen and Pelvis|Shoulder and Upper Limb)[,:] /,'').replace(/^Neuroanatomy, /,'')}<ArrowUpRight size={14}/></a>)}
          <a href={assets+'credits.txt'} rel="noreferrer" target="_blank">{t('3B veri ve lisanslar','3D data and licences')}<ArrowUpRight size={14}/></a>
        </details>}
      </aside>
    </div>
  </Container>;
}
