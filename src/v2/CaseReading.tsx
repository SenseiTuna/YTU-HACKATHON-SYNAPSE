import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, Box, X } from 'lucide-react';
import { caseGuides } from './caseGuides';
import type { Pathology } from './pathologies';

declare const __MODEL_PAGES__: Partial<Record<string, string>>;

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
  if (!guide && !page) return null;
  const title = guide?.title ?? pathology.name;
  return <section className="case-reading" aria-label="Vaka incelemesi">
    <header>
      <h2>{title}</h2>
      {page && <button className="hud-button primary" onClick={() => setModelOpen(true)}><Box size={16} /> Modeli incele</button>}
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
