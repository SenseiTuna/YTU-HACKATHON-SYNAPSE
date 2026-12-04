import { BookOpen } from 'lucide-react';
import { caseGuides } from './caseGuides';
import type { Pathology } from './pathologies';

export function CaseReading({ pathology }: { pathology: Pathology }) {
  const guide = caseGuides[pathology.id];
  if (!guide) return null;
  return <section className="case-reading" aria-label="Vaka incelemesi">
    <header><h2>{guide.title}</h2></header>
    <p>{guide.question}</p>
    <dl className="case-compare">
      <div><dt>Sağlıklı dolaşım</dt><dd>{guide.healthy}</dd></div>
      <div><dt>Bu vakada</dt><dd>{guide.altered}</dd></div>
    </dl>
    <details className="case-terms">
      <summary><BookOpen size={15} /> Anatomik yapılar <span>Latince / Türkçe</span></summary>
      <dl>{guide.structures.map(([latin, turkish]) => <div key={latin}><dt lang="la">{latin}</dt><dd>{turkish}</dd></div>)}</dl>
    </details>
  </section>;
}
