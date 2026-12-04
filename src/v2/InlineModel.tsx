import { useEffect, useRef, useState } from 'react';
import { Box, Film } from 'lucide-react';
import embeddedStyles from './embeddedModel.css?inline';
import mitralClip from '../../teslim/mitral/sessiz-onizleme.webm?url';
import aorticClip from '../../artifacts/aortic/sessiz.webm?url';
import coronaryClip from '../../models/coronary/media/silent.mp4?url';
import infarctionClip from '../../deliverables/infarction/sessiz-onizleme.webm?url';
import failureClip from '../../deliverables/failure/sessiz-onizleme.webm?url';
import congenitalClip from '../../model-assets/congenital/sessiz-onizleme.mp4?url';
import plaqueClip from '../../teslim/atherosclerosis/sessiz.webm?url';
import padClip from '../../models/pad/media/silent.mp4?url';
import aneurysmClip from '../../artifacts/aneurysm/sessiz.webm?url';

declare const __MODEL_PAGES__: Partial<Record<string, string>>;

const recordings: Partial<Record<string, string>> = {
  mitral: mitralClip, aortic: aorticClip, coronary: coronaryClip, infarction: infarctionClip,
  failure: failureClip, congenital: congenitalClip, arrhythmia: './models/arrhythmia/media/walls.mp4',
  hypertension: './evidence/hypertension/silent.webm',
  atherosclerosis: plaqueClip, pad: padClip, aneurysm: aneurysmClip,
  varicose: './models/varicose/sessiz.webm', venous: './models/venous/sessiz-onizleme.webm',
  dvt: './models/dvt/media/local.mp4', stroke: './models/stroke/sessiz-onizleme.mp4',
};

export const modelPages = __MODEL_PAGES__;

const openingViews: Partial<Record<string, string>> = {
  arrhythmia: '&view=both', hypertension: '&view=section', congenital: '&view=septum',
  infarction: '&frame=0.603',
};

function ModelFrame({ src, title }: { src: string; title: string }) {
  const observer = useRef<ResizeObserver | null>(null);
  useEffect(() => () => observer.current?.disconnect(), []);

  return <iframe className="case-model-frame" src={src} title={title + ' etkileşimli modeli'}
    onLoad={({ currentTarget: frame }) => {
      observer.current?.disconnect();
      const doc = frame.contentDocument;
      const root = doc?.getElementById('root');
      if (!doc || !root) return;
      const sheet = doc.createElement('style');
      sheet.textContent = embeddedStyles;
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

export function InlineModel({ id, page, title, embolismView = false }: { id: string; page: string; title: string; embolismView?: boolean }) {
  const recording = recordings[id];
  const available = typeof window.WebGL2RenderingContext !== 'undefined';
  const [video, setVideo] = useState(!available && Boolean(recording));
  const [embolicRoute, setEmbolicRoute] = useState(embolismView);
  return <>
    <div className="panel-strip">
      <h2><Box size={16} /> {title}</h2>
      {recording && available && <button className="motion-button" aria-pressed={video} onClick={() => setVideo(!video)}>
        {video ? <Box size={15} /> : <Film size={15} />}{video ? '3B modele dön' : 'Sessiz kayıt'}
      </button>}
    </div>
    {video && recording
      ? <>{id === 'dvt' && <div className="phase-switch" role="group" aria-label="Kayıt seçimi">
          <button aria-pressed={!embolicRoute} onClick={() => setEmbolicRoute(false)}>Bacakta trombüs</button>
          <button aria-pressed={embolicRoute} onClick={() => setEmbolicRoute(true)}>Pulmoner emboli rotası</button>
        </div>}
        <video className="case-model-video" aria-label={title + ' sessiz kaydı'} controls playsInline muted preload="metadata"
          src={embolicRoute ? './models/dvt/media/route.mp4' : recording} /></>
      : <ModelFrame src={page + '?inline=1' + (embolismView ? '&mode=route' : openingViews[id] ?? '')} title={title} />}
  </>;
}
