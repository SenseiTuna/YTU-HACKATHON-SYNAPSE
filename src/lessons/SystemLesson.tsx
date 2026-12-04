import { useId, useState } from 'react';
import { generalLessons, type GeneralLesson } from './systems';
import { MuseLesson } from '../components/MuseLesson';
import type { LessonRequest } from './teacher';
import './systems.css';

function Diagram({ lesson, variant, revealed }: { lesson: GeneralLesson; variant: 'normal' | 'case'; revealed: boolean }) {
  const id = lesson.id;
  const marker = useId().replace(/:/g, '');
  const abnormal = revealed && variant === 'case';
  return (
    <div className="system-diagram">
      <div className="system-diagram-heading">
        <strong>{variant === 'normal' ? 'Normal' : 'Vaka'}</strong>
        <span>Şematik çizim</span>
      </div>
      <svg viewBox="0 0 380 260" role="img" aria-label={revealed ? (abnormal ? lesson.explanation : lesson.normal) : `${lesson.structure} için yönü gizlenmiş şematik çizim`}>
        <defs>
          <marker id={marker} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0 L10 5 L0 10 Z" fill="#65d7c7" />
          </marker>
          <marker id={`${marker}-back`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0 L10 5 L0 10 Z" fill="#ffae72" />
          </marker>
        </defs>
        {id === 'asthma' && <g>
          <text x="190" y="32" textAnchor="middle">Bronş kesiti</text>
          <circle cx="190" cy="135" r="87" fill="#3c6570" stroke="#9ac6c3" strokeWidth="4" />
          <circle cx="190" cy="135" r={abnormal ? 38 : 64} fill="#0b252f" stroke="#efaa91" strokeWidth={abnormal ? 15 : 7} />
          {revealed && <g>
            <path d={abnormal ? 'M152 135 H228' : 'M126 135 H254'} stroke="#65d7c7" strokeWidth="2" />
            <path d={abnormal ? 'M152 128 V142 M228 128 V142' : 'M126 128 V142 M254 128 V142'} stroke="#65d7c7" strokeWidth="2" />
          </g>}
          <text x="190" y="244" textAnchor="middle">{revealed ? (abnormal ? 'Dar lümen çapı' : 'Açık lümen çapı') : 'Bronş lümeni'}</text>
        </g>}
        {id === 'ms' && <g>
          <text x="190" y="45" textAnchor="middle">Sinir lifi</text>
          <path d="M35 128 H345" stroke="#92c8c6" strokeWidth="12" strokeLinecap="round" />
          {[56, 116, 176, 236, 296].map((x, i) => (
            <rect key={x} x={x} y="98" width="44" height="60" rx="19" fill={abnormal && i === 2 ? '#e8977e' : '#357c80'} stroke="#a4d9d4" strokeWidth="2" opacity={abnormal && i === 2 ? .5 : 1} />
          ))}
          {revealed && <path className="system-arrow" d={abnormal ? 'M48 128 H176' : 'M48 128 H330'} markerEnd={`url(#${marker})`} />}
          {abnormal && <g>
            <path d="M198 94 L198 73" stroke="#f3ad82" strokeWidth="2" />
            <text x="198" y="66" textAnchor="middle">Miyelin hasarı</text>
          </g>}
          <text x="190" y="210" textAnchor="middle">{revealed ? (abnormal ? 'İletim aksayabilir' : 'Miyelin iletimi destekler') : 'Sinir lifi ve miyelin'}</text>
        </g>}
        {id === 'stone' && <g>
          <path d="M155 45 C105 33 92 67 106 101 C117 127 146 128 161 108 C150 94 151 78 165 69 C170 60 166 50 155 45Z" fill="#357c80" stroke="#a4d9d4" strokeWidth="3" />
          <path d="M161 101 C198 113 186 153 190 179" fill="none" stroke="#a4d9d4" strokeWidth="18" />
          <path d="M144 189 Q190 165 236 189 L229 220 Q190 245 151 220 Z" fill="#357c80" stroke="#a4d9d4" strokeWidth="3" />
          {abnormal && <circle cx="188" cy="148" r="10" fill="#f3ad82" />}
          {revealed && <path className="system-arrow" d={abnormal ? 'M168 104 Q184 115 185 132' : 'M168 104 Q190 120 190 202'} markerEnd={`url(#${marker})`} />}
          <text x="55" y="65">Böbrek</text><text x="210" y="152">Üreter</text><text x="245" y="218">Mesane</text>
        </g>}
        {id === 'reflux' && <g>
          <path d="M160 30 L160 139 Q160 150 148 153 C109 167 118 226 178 228 C237 230 253 192 234 164 Q225 150 211 145 L211 30" fill="#357c80" stroke="#a4d9d4" strokeWidth="4" />
          <path d={revealed ? 'M162 143 L177 143 M196 143 L209 143' : 'M162 143 H209'} stroke="#efaa91" strokeWidth="6" />
          {revealed && <path className={abnormal ? 'system-arrow system-arrow-back' : 'system-arrow'} d={abnormal ? 'M188 198 L188 83' : 'M188 63 L188 185'} markerEnd={`url(#${abnormal ? `${marker}-back` : marker})`} />}
          <text x="220" y="70">Yemek borusu</text><text x="246" y="201">Mide</text>
        </g>}
      </svg>
      <p>{!revealed ? 'Tahmininden sonra gösterilir.' : variant === 'normal' ? 'Normal işleyiş' : 'Vaka mekanizması'}</p>
    </div>
  );
}

function LessonContent({ lesson }: { lesson: GeneralLesson }) {
  const [answer, setAnswer] = useState<string | null>(null);
  const [view, setView] = useState<'normal' | 'case'>('case');
  const [explanationOpen, setExplanationOpen] = useState(false);
  const revealed = answer !== null;
  const request: LessonRequest = {
    vaka: lesson.name, evre: 'Vaka karşılaştırması', yapı: lesson.structure, soru: lesson.question,
    kaynaklıDersÖzeti: { metin: `${lesson.normal} ${lesson.explanation}`, kaynak: lesson.source },
  };
  function reset() {
    setAnswer(null);
    setExplanationOpen(false);
  }
  return (
    <section className="system-lesson" aria-label={`${lesson.name} dersi`}>
      <div className="system-lesson-layout">
        <div className="system-visual-card">
          <h2>Normal yapı ve vaka</h2>
          <p>{lesson.objective}</p>
          <div className="system-view-toggle" role="group" aria-label="Karşılaştırma görünümü">
            <button aria-pressed={view === 'normal'} onClick={() => setView('normal')}>Normal</button>
            <button aria-pressed={view === 'case'} onClick={() => setView('case')}>Vaka</button>
          </div>
          <div className="system-diagrams">
            <div className={view === 'normal' ? 'system-visible' : ''}><Diagram lesson={lesson} variant="normal" revealed={revealed} /></div>
            <div className={view === 'case' ? 'system-visible' : ''}><Diagram lesson={lesson} variant="case" revealed={revealed} /></div>
          </div>
        </div>
        <aside className="system-lesson-side">
          <div className="system-card">
            <h2>Önce tahmin et</h2>
            <p>{lesson.question}</p>
            <div className="system-options">
              {lesson.choices.map(choice => <button key={choice.id} disabled={revealed} className={answer === choice.id ? 'selected' : ''} onClick={() => setAnswer(choice.id)}>{choice.text}</button>)}
            </div>
            {revealed && <div className="system-result" role="status">
              <strong>{answer === lesson.correct ? 'Doğru tahmin!' : 'Birlikte inceleyelim'}</strong>
              <p>Doğru yanıt: {lesson.choices.find(choice => choice.id === lesson.correct)?.text}</p>
              <p>{lesson.explanation}</p>
              <button onClick={reset}>Tekrar dene</button>
            </div>}
          </div>
          <MuseLesson request={request} revealed={revealed} open={explanationOpen}
            onToggle={() => setExplanationOpen(!explanationOpen)} />
          <p className="system-source"><a href={lesson.source.url} target="_blank" rel="noreferrer">{lesson.source.label}</a></p>
        </aside>
      </div>
    </section>
  );
}

export default function SystemLesson({ lessonId }: { lessonId: string }) {
  const lesson = generalLessons.find(item => item.id === lessonId);
  if (!lesson) return <p>Bu ders bulunamadı.</p>;
  return <LessonContent key={lesson.id} lesson={lesson} />;
}

