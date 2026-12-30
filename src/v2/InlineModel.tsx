import { lazy, Suspense, useEffect, useRef, useState, type Ref } from 'react';
import { Box, Columns2, Film, ScanLine } from 'lucide-react';
import { isComparison } from '../systems/heartCycle';
import { english } from './locale';
import { caseReferences, leftRenalPelvis } from '../systems/caseReferences';
import embeddedStyles from './embeddedModel.css?inline';
import type { SceneLink } from './scenePresets';
import mitralClip from '../../teslim/mitral/sessiz-onizleme.webm?url';
import aorticClip from '../../artifacts/aortic/sessiz.webm?url';
import coronaryClip from '../../models/coronary/media/silent.mp4?url';
import infarctionClip from '../../deliverables/infarction/sessiz-onizleme.webm?url';
import failureClip from '../../deliverables/failure/sessiz-onizleme.webm?url';
import congenitalClip from '../../model-assets/congenital/sessiz-onizleme.mp4?url';
import plaqueClip from '../../teslim/atherosclerosis/sessiz.webm?url';
import padClip from '../../models/pad/media/silent.mp4?url';
import aneurysmClip from '../../artifacts/aneurysm/sessiz.webm?url';
import asthmaClip from '../../teslim/asthma/sessiz.webm?url';
import emphysemaClip from '../../models/emphysema/media/silent.mp4?url';
import pneumothoraxClip from '../../artifacts/pneumothorax/sessiz.webm?url';
import gastritisClip from '../../artifacts/gastritis-ulcer/gastritis/sessiz.webm?url';
import ulcerClip from '../../artifacts/gastritis-ulcer/ulcer/sessiz.webm?url';
import gallstonesClip from '../../models/gallstones/media/silent.webm?url';
import fattyLiverClip from '../../teslim/fatty-liver/sessiz.webm?url';
import kidneyStoneClip from '../../teslim/kidney-stone/sessiz.webm?url';
import utiClip from '../../models/uti/media/silent.mp4?url';
import kidneyDiseaseClip from '../../artifacts/chronic-kidney-disease/sessiz.webm?url';
import refluxClip from '../../artifacts/vesicoureteral-reflux/mild/sessiz.webm?url';
import upperRefluxClip from '../../artifacts/vesicoureteral-reflux/upper/sessiz.webm?url';
import msClip from '../../models/multiple-sclerosis/media/silent.mp4?url';
import parkinsonClip from '../../teslim/parkinson/sessiz.webm?url';
import diabetesClip from '../../deliverables/type-2-diabetes/silent.webm?url';
import kneeClip from '../../teslim/knee-osteoarthritis/sessiz.webm?url';
import cariesClip from '../../models/dental-caries/media/silent.mp4?url';
import ironClip from '../../deliverables/iron-deficiency-anemia/sessiz.webm?url';
import myopiaClip from '../../artifacts/axial-myopia/preview.webm?url';
import ldlClip from '../../deliverables/primary-hypercholesterolemia/sessiz.webm?url';
import orthostaticClip from '../../artifacts/orthostatic-hypotension/blind-comparison.webm?url';
import bicuspidClip from '../../models/bicuspid-aortic-valve/media/silent.mp4?url';
import coldClip from '../../teslim/common-cold/sessiz.webm?url';
import apneaClip from '../../deliverables/obstructive-sleep-apnea/silent.webm?url';
import bronchitisClip from '../../deliverables/acute-bronchitis/silent.webm?url';
import transitClip from '../../teslim/slow-transit-constipation/sessiz.webm?url';
import appendixClip from '../../models/acute-appendicitis/media/silent.mp4?url';
import urethralSupportClip from '../../artifacts/stress-urinary-incontinence/blind-comparison.webm?url';
import renalPerfusionClip from '../../deliverables/acute-kidney-injury/sessiz.webm?url';
import tensionHeadacheClip from '../../deliverables/tension-type-headache/sessiz.webm?url';
import visualAuraClip from '../../artifacts/migraine-with-aura/sessiz.webm?url';
import osteoporosisClip from '../../teslim/osteoporosis/sessiz.webm?url';
import lowBackClip from '../../deliverables/nonspecific-low-back-pain/silent.webm?url';
import cuffClip from '../../deliverables/rotator-cuff-tear/silent.webm?url';
import lateralElbowClip from '../../teslim/lateral-elbow-tendinopathy/sessiz.webm?url';
import acneClip from '../../models/acne-vulgaris/media/silent.mp4?url';
import dermatitisClip from '../../artifacts/atopic-dermatitis/blind-comparison.webm?url';
import obesityClip from '../../models/obesity/media/silent.webm?url';
import hashimotoClip from '../../models/hashimoto-hypothyroidism/media/silent.webm?url';
import b12Clip from '../../models/b12-deficiency-anemia/media/silent.webm?url';
import rhinitisClip from '../../models/allergic-rhinitis/media/silent.webm?url';
import lymphedemaClip from '../../models/secondary-lymphedema/media/silent.webm?url';
import periodontitisClip from '../../models/periodontitis/media/silent.webm?url';
import dysmenorrheaClip from '../../models/primary-dysmenorrhea/media/silent.webm?url';
import endometriosisClip from '../../models/endometriosis/media/silent.webm?url';
import pcosClip from '../../models/polycystic-ovary-syndrome/media/silent.webm?url';
import bphClip from '../../models/benign-prostatic-hyperplasia/media/silent.webm?url';
import varicoceleClip from '../../models/varicocele/media/silent.webm?url';
import cataractClip from '../../models/age-related-cataract/media/silent.webm?url';
import otitisClip from '../../models/acute-otitis-media/media/silent.webm?url';
import bppvClip from '../../models/posterior-canal-bppv/media/silent.webm?url';
import gestationalDiabetesClip from '../../models/gestational-diabetes/media/silent.webm?url';
import jaundiceClip from '../../models/neonatal-jaundice/media/silent.webm?url';
import depressiveEpisodeClip from '../../models/depressive-episode/media/silent.webm?url';
import panicDisorderClip from '../../models/panic-disorder/media/silent.webm?url';
import breastCarcinomaClip from '../../models/invasive-breast-carcinoma/media/silent.webm?url';
import colorectalCarcinomaClip from '../../models/colorectal-adenocarcinoma/media/silent.webm?url';
import influenzaClip from '../../models/seasonal-influenza/media/silent.webm?url';
import gastroenteritisClip from '../../models/viral-gastroenteritis/media/silent.webm?url';
import wristClip from '../../models/carpal-tunnel-syndrome/media/silent.mp4?url';

declare const __MODEL_PAGES__: Partial<Record<string, string>>;

const recordings: Partial<Record<string, string>> = {
  'orthostatic-hypotension': orthostaticClip,
  'bicuspid-aortic-valve': bicuspidClip,
  'common-cold': coldClip,
  'obstructive-sleep-apnea': apneaClip,
  'acute-bronchitis': bronchitisClip,
  'slow-transit-constipation': transitClip,
  'acute-appendicitis': appendixClip,
  'stress-urinary-incontinence': urethralSupportClip,
  'acute-kidney-injury': renalPerfusionClip,
  'tension-type-headache': tensionHeadacheClip,
  'migraine-with-aura': visualAuraClip,
  'carpal-tunnel-syndrome': wristClip,
  'osteoporosis': osteoporosisClip,
  'nonspecific-low-back-pain': lowBackClip,
  'rotator-cuff-tear': cuffClip,
  'lateral-elbow-tendinopathy': lateralElbowClip,
  'acne-vulgaris': acneClip,
  'atopic-dermatitis': dermatitisClip,
  obesity: obesityClip,
  'hashimoto-hypothyroidism': hashimotoClip,
  'b12-deficiency-anemia': b12Clip,
  'allergic-rhinitis': rhinitisClip,
  'secondary-lymphedema': lymphedemaClip,
  periodontitis: periodontitisClip,
  'primary-dysmenorrhea': dysmenorrheaClip,
  endometriosis: endometriosisClip,
  'polycystic-ovary-syndrome': pcosClip,
  'benign-prostatic-hyperplasia': bphClip,
  varicocele: varicoceleClip,
  'age-related-cataract': cataractClip,
  'acute-otitis-media': otitisClip,
  'posterior-canal-bppv': bppvClip,
  'gestational-diabetes': gestationalDiabetesClip,
  'neonatal-jaundice': jaundiceClip,
  'depressive-episode': depressiveEpisodeClip,
  'panic-disorder': panicDisorderClip,
  'invasive-breast-carcinoma': breastCarcinomaClip,
  'colorectal-adenocarcinoma': colorectalCarcinomaClip,
  'seasonal-influenza': influenzaClip,
  'viral-gastroenteritis': gastroenteritisClip,
  'type-2-diabetes': diabetesClip, 'knee-osteoarthritis': kneeClip, 'dental-caries': cariesClip,
  'iron-deficiency-anemia': ironClip, 'axial-myopia': myopiaClip, 'primary-hypercholesterolemia': ldlClip,
  mitral: mitralClip, aortic: aorticClip, coronary: coronaryClip, infarction: infarctionClip,
  failure: failureClip, congenital: congenitalClip, arrhythmia: './models/arrhythmia/media/walls.mp4',
  hypertension: './evidence/hypertension/silent.webm',
  atherosclerosis: plaqueClip, pad: padClip, aneurysm: aneurysmClip,
  varicose: './models/varicose/sessiz.webm', venous: './models/venous/sessiz-onizleme.webm',
  dvt: './models/dvt/media/local.mp4', stroke: './models/stroke/sessiz-onizleme.mp4',
  pneumonia: './evidence/pneumonia/silent.webm', asthma: asthmaClip, emphysema: emphysemaClip,
  pneumothorax: pneumothoraxClip, 'pulmonary-embolism': './evidence/pulmonary-embolism/sessiz.webm',
  gerd: './evidence/gerd/sessiz.webm', 'gastritis-ulcer': gastritisClip, gallstones: gallstonesClip,
  'fatty-liver': fattyLiverClip, ibs: './evidence/ibs/silent.webm', 'bowel-obstruction': './evidence/bowel-obstruction/silent.webm',
  'kidney-stone': kidneyStoneClip, uti: utiClip, 'chronic-kidney-disease': kidneyDiseaseClip,
  'polycystic-kidney': './evidence/polycystic-kidney/sessiz.webm', 'vesicoureteral-reflux': refluxClip,
  epilepsy: './evidence/epilepsy/sessiz.webm', 'multiple-sclerosis': msClip, parkinson: parkinsonClip,
  radiculopathy: './evidence/radiculopathy/silent.webm',
};

const recordingVariants: Partial<Record<string, [string, string, string]>> = {
  dvt: ['Bacakta trombüs', 'Pulmoner emboli rotası', './models/dvt/media/route.mp4'],
  'gastritis-ulcer': ['Gastrit', 'Ülser', ulcerClip],
  'vesicoureteral-reflux': ['Üreterle sınırlı', 'Üst sisteme ulaşan', upperRefluxClip],
};

export const modelPages = __MODEL_PAGES__;
const SpecimenView=lazy(()=>import('../systems/pathology/SpecimenView'));
const CaseReferenceView=lazy(()=>import('../systems/CaseReferenceView'));
const HeartComparison=lazy(()=>import('../systems/HeartComparison'));

let webGLAvailable: boolean | undefined;
function hasWebGL2() {
  if (webGLAvailable === undefined) {
    const context = typeof window.WebGL2RenderingContext === 'undefined'
      ? null : document.createElement('canvas').getContext('webgl2');
    webGLAvailable = Boolean(context);
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return webGLAvailable;
}

const openingViews: Partial<Record<string, string>> = {
  arrhythmia: '&view=both', hypertension: '&view=section', congenital: '&view=septum',
  infarction: '&frame=0.603',
  'orthostatic-hypotension': '&mode=pair',
  'stress-urinary-incontinence': '&mode=pair',
  'migraine-with-aura': '&mode=pair',
  'atopic-dermatitis': '&mode=pair',
};

function ModelFrame({ src, title, organModel, frameRef }: { src: string; title: string; organModel: boolean; frameRef?: Ref<HTMLIFrameElement> }) {
  const observer = useRef<ResizeObserver | null>(null);
  useEffect(() => () => observer.current?.disconnect(), []);

  return <iframe ref={frameRef} className="case-model-frame" src={src} title={title + ' etkileşimli modeli'}
    onLoad={({ currentTarget: frame }) => {
      observer.current?.disconnect();
      const doc = frame.contentDocument;
      const root = doc?.getElementById('root');
      if (!doc || !root) return;
      const sheet = doc.createElement('style');
      sheet.textContent = organModel
        ? 'html,body,#root {margin:0; min-height:0; height:auto} #root {display:flow-root}'
        : embeddedStyles;
      doc.head.append(sheet);
      const fit = () => {
        const height = Math.ceil(root.getBoundingClientRect().height);
        if (height > 0) frame.style.height = height + 'px';
      };
      observer.current = new ResizeObserver(fit);
      observer.current.observe(root);
      fit();
    }} />;
}

// scripts/uti-capture.mjs records two 8s studies with a 2s still after each.
// End within the first still so a delayed media event can't flash the next study.
type RecordingPart = { start: number; stop?: number };
const recordingParts: Partial<Record<string, RecordingPart>> = {
  'uti-bladder': { start: 0, stop: 9.7 },
  'uti-kidney': { start: 10 },
  // First cervical frame is number 199 at 16 fps (WebM timestamp in ms).
  'radiculopathy-cervical': { start: 12.438 },
  // scripts/gallstones-capture.mjs has a 4s overview and three 6s sites.
  'gallstones-common': { start: 16 },
  'gallstones-free': { start: 0, stop: 10 - 1 / 15 },
  // First frames of the sensory and paralytic studies at 16 fps.
  'ibs-sensation': { start: 126 / 16 },
  'bowel-obstruction-ileus': { start: 351 / 16 },
};

function Recording({ clip, title, guided, part, onError }: {
  clip: string; title: string; guided: boolean; part?: RecordingPart; onError: () => void;
}) {
  const autoplay = guided && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [waiting, setWaiting] = useState(autoplay);
  const [coverage, setCoverage] = useState(0);
  const source = part ? clip + '#t=' + part.start + (part.stop === undefined ? '' : ',' + part.stop) : clip;
  // Native controls may seek outside the media fragment, including on replay.
  function limitPlayback(video: HTMLVideoElement, replay = false) {
    if (!part) return;
    if (video.currentTime < part.start) video.currentTime = part.start;
    if (part.stop !== undefined && video.currentTime >= part.stop) {
      if (replay) video.currentTime = part.start;
      else {
        video.pause();
        if (video.currentTime > part.stop) video.currentTime = part.stop;
      }
    }
  }
  function updateCoverage(video: HTMLVideoElement) {
    if (!Number.isFinite(video.duration) || !video.duration) return;
    // A seek can leave gaps. Show the buffered share of the timeline, not bytes.
    let seconds = 0;
    const ranges = video.buffered;
    for (let i = 0; i < ranges.length; i++) seconds += ranges.end(i) - ranges.start(i);
    setCoverage(Math.min(100, Math.floor(100 * seconds / video.duration)));
  }
  return <div className="case-recording">
    <video className="case-model-video" aria-label={title + (english ? ' recording' : ' sessiz kaydı')}
      controls playsInline muted preload={autoplay ? 'auto' : 'metadata'} autoPlay={autoplay} src={source}
      onLoadedMetadata={e => limitPlayback(e.currentTarget)}
      onPlay={e => limitPlayback(e.currentTarget, true)}
      onSeeking={e => limitPlayback(e.currentTarget)}
      onTimeUpdate={e => limitPlayback(e.currentTarget)}
      onWaiting={e => { if (!e.currentTarget.paused) setWaiting(true); }}
      onProgress={e => updateCoverage(e.currentTarget)}
      onPlaying={() => setWaiting(false)} onPause={() => setWaiting(false)}
      onEnded={() => setWaiting(false)} onError={onError} />
    {waiting && <div className="case-buffer">
      <span role="status">{english ? 'Buffering video…' : 'Video yükleniyor…'}</span>
      {coverage > 0 && <span>{english ? coverage + '% ready' : '%' + coverage + ' hazır'}</span>}
    </div>}
  </div>;
}

export function InlineModel({ id, page, title, showSpecimen = false, embolismView = false, organModel = false, guidance, frameRef }: {
  id: string; page?: string; title: string; showSpecimen?: boolean; embolismView?: boolean; organModel?: boolean; guidance?: SceneLink & { id: string }; frameRef?: Ref<HTMLIFrameElement>;
}) {
  const recording = recordings[id];
  const available = hasWebGL2();
  const [video, setVideo] = useState(!available && Boolean(recording));
  const [failedClip,setFailedClip]=useState('');
  const [retry,setRetry]=useState(0);
  const [anatomy,setAnatomy]=useState(false);
  const [specimen,setSpecimen]=useState(showSpecimen && available);
  const [compare,setCompare]=useState(false);
  const upper = guidance?.id === 'uti-kidney' || guidance?.id === 'vesicoureteral-reflux-upper';
  const reference = available ? (upper ? leftRenalPelvis : caseReferences[id]) : undefined;
  const [alternate, setAlternate] = useState(embolismView || guidance?.params?.mode === 'route' || guidance?.params?.scene === 'ulcer' || guidance?.params?.scene === 'upper');
  if (!page) return <>
    <div className="panel-strip case-tools"><h2><Box size={16} /> {title}</h2></div>
    {available ? <Suspense fallback={<p role="status">{english?'Loading the 3D view…':'3B görünüm hazırlanıyor…'}</p>}>
      <SpecimenView id={id} title={title} scene={guidance?.id} />
    </Suspense> : <p className="case-video-error" role="status">{english
      ? 'The 3D scene requires WebGL 2. You can still read the case details.'
      : '3B sahne için WebGL 2 gerekiyor. Vaka açıklamalarını okumaya devam edebilirsin.'}</p>}
  </>;
  const variant = recordingVariants[id];
  const clip=alternate && variant ? variant[2] : recording;
  const params = new URLSearchParams('inline=1' + (embolismView ? '&mode=route' : openingViews[id] ?? ''));
  if (guidance) {
    params.set('guided', '1');
    if (guidance.view) params.set('scene', guidance.view);
    for (const [key, value] of Object.entries(guidance.params ?? {})) params.set(key, value);
  }
  return <>
    <div className="panel-strip case-tools">
      <h2><Box size={16} /> {title}</h2>
      {available && <button className="motion-button vt-open" aria-pressed={specimen}
        onClick={()=>{setAnatomy(false);setCompare(false);setVideo(false);setSpecimen(!specimen);}}>
        <Box size={15}/>{specimen ? (english?'Disease model':'Hastalık modeli') : (english?'3D anatomy':'Anatomik model')}
        {!specimen && !upper && guidance?.id !== 'radiculopathy-cervical' && <span className="vt-stage-count">{english?'5 stages':'5 aşama'}</span>}
      </button>}
      {reference && <button className="motion-button case-reference-toggle" aria-pressed={anatomy}
        onClick={()=>{setSpecimen(false);setCompare(false);setVideo(false);setAnatomy(!anatomy);}}>
        {anatomy ? <><Box size={15}/>{english?'Disease model':'Hastalık modeli'}</> :
          <><ScanLine size={15}/>{english?'Normal anatomy':'Normal anatomi'}</>}
      </button>}
      {available && isComparison(id) && <button className="motion-button" aria-pressed={compare}
        onClick={()=>{setSpecimen(false);setVideo(false);setAnatomy(false);setCompare(!compare);}}>
        <Columns2 size={15}/>{compare ? (english?'Disease model':'Hastalık modeli') : (english?'Compare in 3D':'3B karşılaştır')}
      </button>}
      {recording && available && <button className="motion-button" aria-pressed={video} onClick={() => {setSpecimen(false);setCompare(false);setAnatomy(false);setVideo(!video);}}>
        {video ? <Box size={15} /> : <Film size={15} />}{video ? '3B modele dön' : 'Sessiz kayıt'}
      </button>}
    </div>
    {!specimen && !anatomy && !video && !compare && guidance?.focus && <p className="model-focus-caption"><Box size={14} aria-hidden="true" /><span>Model odağı</span> {guidance.focus}</p>}
    {specimen ? <Suspense fallback={<p role="status">{english?'Loading the 3D view…':'3B görünüm hazırlanıyor…'}</p>}>
      <SpecimenView scene={guidance?.id} id={id} title={title} back={()=>setSpecimen(false)}/>
    </Suspense> : compare && isComparison(id) ? <Suspense fallback={<p role="status">{english?'Loading the heart…':'Kalp hazırlanıyor…'}</p>}>
      <HeartComparison kind={id} inline/>
    </Suspense> : anatomy && reference ? <Suspense fallback={<p role="status">{english?'Loading region…':'Bölge yükleniyor…'}</p>}>
      {id==='knee-osteoarthritis'&&<p className="model-focus-caption">{english?'Right knee reference. The case shows the left knee.':'Sağ diz referansı. Olguda sol diz gösteriliyor.'}</p>}
      <CaseReferenceView reference={reference}/>
    </Suspense> : video && clip
      ? <>{variant && <div className="phase-switch" role="group" aria-label="Kayıt seçimi">
          <button aria-pressed={!alternate} onClick={() => setAlternate(false)}>{variant[0]}</button>
          <button aria-pressed={alternate} onClick={() => setAlternate(true)}>{variant[1]}</button>
        </div>}
        {failedClip && failedClip===clip ? <div className="case-video-error" role="alert">
          <p>{english?'The recording could not be loaded. Check your connection and try again.':'Kayıt yüklenemedi. İnternet bağlantını kontrol edip yeniden dene.'}</p>
          <button className="motion-button" onClick={()=>{setFailedClip('');setRetry(v=>v+1);}}>
            {english?'Try again':'Yeniden dene'}</button>
        </div> : <Recording key={clip + ':' + retry} clip={clip} title={title}
          guided={Boolean(guidance)} part={guidance && recordingParts[guidance.id]} onError={()=>setFailedClip(clip)} />}</>
      : <ModelFrame src={page + '?' + params} title={title} organModel={organModel} frameRef={frameRef} />}
  </>;
}
