import { ArrowUpRight, BookOpen, Terminal } from 'lucide-react';
import { caseGuides } from './caseGuides';
import { clinicalProfiles } from './clinicalProfiles';
import type { Pathology } from './pathologies';

export function CaseReading({ pathology, onAsk }: { pathology: Pathology; onAsk: () => void }) {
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
    <ClinicalReading caseId={pathology.id} onAsk={onAsk} />
  </section>;
}

export function ClinicalReading({ caseId, onAsk }: { caseId: string; onAsk: () => void }) {
  const clinical = clinicalProfiles[caseId];
  return <section className="clinical-reading" aria-labelledby="clinical-heading">
    <h3 id="clinical-heading" tabIndex={-1}>Klinik değerlendirme</h3>
    <button type="button" className="motion-button" onClick={onAsk}><Terminal size={15} /> Bu vakayı asistana sor</button>
    <dl>
      <dt>Nedenler ve risk etkenleri</dt><dd>{clinical.causes}</dd>
      <dt>Hastalık nasıl gelişir?</dt><dd>{clinical.mechanism}</dd>
      <dt>Belirtiler ve muayene bulguları</dt><dd>{clinical.presentation}</dd>
      <dt>Tanıya nasıl gidilir?</dt><dd>{clinical.diagnosis}</dd>
      <dt>Seyir ve komplikasyonlar</dt><dd>{clinical.complications}</dd>
    </dl>
    <h4>Klinik kaynaklar</h4>
    <div className="case-sources">{clinical.sources.map(([label, href]) =>
      <a key={href} className="source-link" href={href} target="_blank" rel="noreferrer">{label} <ArrowUpRight size={14} /></a>)}</div>
  </section>;
}
