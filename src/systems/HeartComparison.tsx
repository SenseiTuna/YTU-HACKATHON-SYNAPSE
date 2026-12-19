import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { english } from '../v2/locale';
import { fetchBundle } from './geometry';
import { anatomyAssets } from './assets';
import { cachedStudy, rememberStudy } from './loadStudy';
import { comparisons, type Comparison } from './heartCycle';
import { heartRenderer } from './heartRenderer';
import './systems.css';

const t=(tr:string,en:string)=>english ? en : tr;
const descriptions = {
  aortic:{
    name:t('Aort darlığı','Aortic stenosis'),
    focus:'Valva aortae',
    detail:t('Üç yaprakçığı aort tarafından izle. Darlıkta yaprakçıklar daha az açılır. Aynı kan akışını sürdürebilmek için sol karıncığın daha yüksek basınç üretmesi gerekebilir.',
      'Look at the three cusps from the aortic side. Restricted opening means the left ventricle may need to generate more pressure to maintain flow.'),
    source:['American Heart Association','https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-aortic-valve-stenosis'],
  },
  mitral:{
    name:t('Mitral yetersizliği','Mitral regurgitation'),
    focus:'Valva mitralis',
    detail:t('Sol kulakçık tarafından bak. Sistolde iki yaprakçığın kenarları buluşur. Bu yetersizlik örneğinde arada kalan açıklık, kanın bir kısmının sol kulakçığa geri kaçmasına izin verir.',
      'Look from the left atrium. The two leaflet margins meet during systole. In this example, a residual gap allows some blood to flow back into the left atrium.'),
    source:['American Heart Association','https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-mitral-valve-regurgitation'],
  },
  infarction:{
    name:t('Kalp krizi','Myocardial infarction'),
    focus:'Ramus interventricularis anterior',
    detail:t('Sarı işaret sol ön inen koroner arterdeki örnek tıkanma noktasını gösterir. Akım azalınca oksijensiz kalan kas dokusu uzayan iskemide hasar görebilir. Mor alan, değişken olan etkilenme bölgesinin bir örneğidir.',
      'The gold mark locates an example blockage of the left anterior descending artery. Sustained loss of blood supply can injure the muscle. The purple area illustrates one possible territory, which varies between individuals.'),
    source:['NHLBI','https://www.nhlbi.nih.gov/health/heart-attack/causes'],
  },
};

export default function HeartComparison({kind,inline=false,back='#anatomi?study=heart'}:{
  kind:Comparison; inline?:boolean; back?:string;
}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const scene=useRef<ReturnType<typeof heartRenderer> | undefined>(undefined);
  const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
  const [attempt,retry]=useState(0);
  const infarct=kind==='infarction';
  const [fraction,setFraction]=useState(infarct?1:.32);
  const [running,setRunning]=useState(()=>!infarct&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
  const time=useRef(fraction);
  const ready=status==='ready';
  const desc=descriptions[kind];
  const selected=(!infarct && fraction>=.075 && fraction<.56);
  const phase=infarct ? (fraction<.32?t('Akış kesildi','Flow interrupted'):
    fraction<.88?t('Uzayan iskemi','Prolonged ischaemia'):t('Doku hasarı','Tissue injury')) :
    (selected?t('Sistol','Systole'):t('Diyastol','Diastole'));
  function seek(t:number) {
    time.current=t;
    setFraction(t);
    scene.current?.progress(t);
  }
  useEffect(()=>{
    const abort=new AbortController();
    const {signal}=abort;
    const url=anatomyAssets+'study/heart-cycle.bin';
    Promise.resolve(cachedStudy(url) ?? fetchBundle(url,signal)).then(data=>{
      if(signal.aborted) return;
      scene.current=heartRenderer(canvas.current!,data,kind);
      rememberStudy(url,data);
      scene.current.progress(time.current);
      setStatus('ready');
    }).catch(()=>{ if (!signal.aborted) setStatus('error'); });
    return ()=>{abort.abort();scene.current?.dispose();scene.current=undefined;};
  },[kind,attempt]);
  useEffect(()=>{
    if (!ready || !running) return;
    let frame=0,last=0;
    function tick(now:number) {
      if (!document.hidden && (!last || now-last>=32)) {
        const next=time.current+Math.min(100,last?now-last:0)/(infarct?6200:4100);
        last=now;
        if (infarct && next>=1) {seek(1);setRunning(false);return;}
        seek(next%1);
      }
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[infarct,running,ready]);

  const Root=inline?'section':'main';
  return <Root className={'an-work pr-work hc-work'+(inline?' hc-inline':'')} aria-label={t('Kalp karşılaştırması','Heart comparison')}>
    {!inline && <header className="pr-bar">
      <a href={back}><ArrowLeft size={17}/>{t('Anatomiye dön','Back to anatomy')}</a>
      <label className="pr-chooser">
        <select value={kind} aria-label={t('Klinik örnek','Clinical example')}
          onChange={e=>{location.hash='#anatomi?compare='+e.target.value+'&from='+encodeURIComponent(back);}}>
          {comparisons.map(k=><option key={k} value={k}>{descriptions[k].name}</option>)}
        </select>
      </label>
    </header>}
    <div className="pr-body">
      <div className="an-stage hc-stage">
        <canvas ref={canvas} aria-label={t('Aynı açıdan iki kalp modeli. Döndürmek için sürükle.','Two cardiac models from the same viewpoint. Drag to rotate.')}/>
        <span className="hc-normal">{t('Sağlıklı','Healthy')}</span>
        <span className="hc-case">{desc.name}</span>
        {!ready && <div className="an-notice" role="status">{status==='error'?<>
          {t('Model açılamadı. WebGL 2 desteğini kontrol et.','Cannot open the model. Check WebGL 2 support.')}
          <button onClick={()=>{setStatus('loading');retry(n=>n+1);}}>{t('Yeniden dene','Try again')}</button></>:
          t('Kalp hazırlanıyor…','Loading the heart…')}</div>}
      </div>
      <aside className="an-details pr-panel hc-info">
        <div className="pr-step">
          <span>{phase}</span>
          <div>
            <button disabled={!ready} aria-label={t('Uzaklaştır','Zoom out')} onClick={()=>scene.current?.zoom(.8)}><Minus size={16}/></button>
            <button disabled={!ready} aria-label={t('Yakınlaştır','Zoom in')} onClick={()=>scene.current?.zoom(1.25)}><Plus size={16}/></button>
            <button disabled={!ready} aria-label={t('Görünümü sıfırla','Reset view')} onClick={()=>scene.current?.reset()}><RotateCcw size={16}/></button>
          </div>
        </div>
        <div className="hc-timeline">
          <button disabled={!ready} aria-label={running?t('Duraklat','Pause'):t('Oynat','Play')}
            onClick={()=>{if(!running&&fraction>=1) seek(0);setRunning(!running);}}>
            {running?<Pause size={18}/>:<Play size={18}/>}
          </button>
          <input type="range" min="0" max="1000" value={Math.round(fraction*1000)}
            aria-label={t('Karşılaştırma evresi','Comparison phase')} aria-valuetext={phase} disabled={!ready}
            onChange={e=>{setRunning(false);seek(Number(e.target.value)/1000);}}/>
        </div>
        <div className="pr-actions">
          <button disabled={!ready} onClick={()=>{setRunning(false);seek(infarct?0:.32);}}>
            {infarct?t('Tıkanma','Occlusion'):t('Kasılma','Contraction')}</button>
          <button disabled={!ready} onClick={()=>{setRunning(false);seek(infarct?1:.85);}}>
            {infarct?t('Hasar','Injury'):t('Gevşeme','Relaxation')}</button>
        </div>
        <h2>{desc.name}</h2>
        <p className="pr-latin" lang="la">{desc.focus}</p>
        <p>{desc.detail}</p>
        <p className="pr-guide">{t('Her iki görünüm aynı BodyParts3D kalbini kullanır. Hareket, süre ve renkler açıklama amaçlıdır.','Both views share the same BodyParts3D heart. Motion, timing and colours are illustrative.')}</p>
        {!inline && <a className="pr-cases" href={'#anatomi?study='+(infarct?'coronary-male':'heart-male')}>
          {t('Tüm kalpte incele','Explore the whole heart')}<ArrowUpRight size={15}/></a>}
        {!inline && <a className="pr-cases" href={'#atlas/'+kind}>{t('Hastalık atlasında aç','Open in Disease Atlas')}<ArrowUpRight size={15}/></a>}
        <details className="pr-sources">
          <summary>{t('Kaynaklar ve model kapsamı','Sources and model scope')}</summary>
          <p>{infarct?t('Ön yüz ve seçilmiş koroner dallar gösterilir. Sağ koroner kökünde kaynak yüzeyleri birleşmez. Bu aralık tıkanmayı göstermez. Hasar sınırı ve süre kişiye göre değişir.','Anterior view with selected coronary branches. A source gap at the right coronary origin does not represent a blockage. Extent of injury and time course vary.') :
            t('Ayrı yaprakçıkları olan erkek referansı kullanıldı. Çevre dokular kaldırıldı. Temas çizgisindeki küçük yüzey aralıklarından kaçak miktarı çıkarılamaz.','The male specimen provides separate leaflets. Surrounding tissues are hidden. Small surface gaps along the contact line cannot be used to measure leakage.')}</p>
          <a href={desc.source[1]} target="_blank" rel="noreferrer">{desc.source[0]}<ArrowUpRight size={14}/></a>
          {infarct && <a href="https://www.ncbi.nlm.nih.gov/books/NBK482375/" target="_blank" rel="noreferrer">NCBI Bookshelf <ArrowUpRight size={14}/></a>}
          <a href={anatomyAssets+'credits.txt'} target="_blank" rel="noreferrer">{t('3B veri ve lisanslar','3D data and licences')}<ArrowUpRight size={14}/></a>
        </details>
      </aside>
    </div>
  </Root>;
}
