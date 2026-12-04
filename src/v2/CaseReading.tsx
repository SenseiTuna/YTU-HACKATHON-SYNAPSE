import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, Box, X } from 'lucide-react';
import { caseGuides } from './caseGuides';
import type { Pathology } from './pathologies';
import mitralClip from '../../teslim/mitral/sessiz-onizleme.webm?url';
import aorticClip from '../../artifacts/aortic/sessiz.webm?url';
import coronaryClip from '../../models/coronary/media/silent.mp4?url';
import infarctionClip from '../../deliverables/infarction/sessiz-onizleme.webm?url';
import failureClip from '../../deliverables/failure/sessiz-onizleme.webm?url';
import congenitalClip from '../../model-assets/congenital/sessiz-onizleme.mp4?url';

declare const __MODEL_PAGES__: Partial<Record<string, string>>;

const recordings: Partial<Record<string, string>> = {
  mitral: mitralClip, aortic: aorticClip, coronary: coronaryClip, infarction: infarctionClip,
  failure: failureClip, congenital: congenitalClip, arrhythmia: './models/arrhythmia/media/walls.mp4',
  hypertension: './evidence/hypertension/silent.webm',
};

function ModelDialog({ title, page, close }: { title: string; page: string; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    const trigger = document.activeElement;
    node?.showModal();
    return () => {
      node?.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);

  return <dialog ref={dialog} className="case-model-dialog" aria-labelledby="case-model-title"
    onCancel={(event) => { event.preventDefault(); close(); }}>
    <div className="panel-strip">
      <h2 id="case-model-title">{title}</h2>
      <a className="source-link" target="_blank" rel="noreferrer" href={page}>Ayrı aç <ArrowUpRight size={14} /></a>
      <button className="icon-button" autoFocus aria-label="Modeli kapat" onClick={close}><X size={18} /></button>
    </div>
    <iframe src={page} title={title + ' etkileşimli modeli'} allowFullScreen />
  </dialog>;
}

export function CaseReading({ pathology }: { pathology: Pathology }) {
  const [modelOpen, setModelOpen] = useState(false);
  const guide = caseGuides[pathology.id];
  const page = __MODEL_PAGES__[pathology.id];
  const recording = recordings[pathology.id];
  if (!guide && !page) return null;
  const title = guide?.title ?? pathology.name;
  return <section className="case-reading" aria-label="Vaka incelemesi">
    <header>
      <h2>{title}</h2>
      {page && <div className="case-model-actions">
        <button className="hud-button primary" onClick={() => setModelOpen(true)}><Box size={16} /> Modeli incele</button>
        {recording && <a className="source-link" href={recording} target="_blank" rel="noreferrer">Sessiz kayıt <ArrowUpRight size={14} /></a>}
      </div>}
    </header>
    {guide && <>
      <p>{guide.question}</p>
      <dl className="case-compare">
        <div><dt>Sağlıklı dolaşım</dt><dd>{guide.healthy}</dd></div>
        <div><dt>Bu vakada</dt><dd>{guide.altered}</dd></div>
      </dl>
      <details className="case-terms">
        <summary><BookOpen size={15} /> Anatomik yapılar <span>Latince / Türkçe</span></summary>
        <dl>{guide.structures.map(([latin, turkish]) => <div key={latin}><dt lang="la">{latin}</dt><dd>{turkish}</dd></div>)}</dl>
      </details>
    </>}
    {modelOpen && page && <ModelDialog title={title} page={page} close={() => setModelOpen(false)} />}
  </section>;
}
