import { useId } from 'react';
import { ChevronDown, ExternalLink, Sparkles } from 'lucide-react';
import type { LessonRequest } from '../lessons/teacher';

interface Props {
  request: LessonRequest;
  revealed: boolean;
  open: boolean;
  onToggle: () => void;
}

export function MuseLesson({ request, revealed, open, onToggle }: Props) {
  const id = useId();
  const summary = request.kaynaklıDersÖzeti;
  return (
    <section className="muse-lesson" aria-label="Muse Glimmer">
      <div className="muse-heading"><h3><Sparkles size={17} />Muse Glimmer</h3><span>Hazır ders açıklaması</span></div>
      <button className="muse-action" disabled={!revealed} aria-expanded={revealed && open} aria-controls={id} onClick={onToggle}>
        {revealed && open ? 'Açıklamayı gizle' : 'Açıklamayı göster'}<ChevronDown size={16} />
      </button>
      <div id={id}>
        {revealed && open && <div className="muse-explanation"><p>{summary.metin}</p>
          <a href={summary.kaynak.url} target="_blank" rel="noreferrer">{summary.kaynak.label}<ExternalLink size={13} /></a>
        </div>}
      </div>
    </section>
  );
}
