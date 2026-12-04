import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronDown, CircleHelp, Pause, Play, RotateCcw } from 'lucide-react';
import { MuseLesson } from '../components/MuseLesson';
import { AnatomyStage } from '../components/AnatomyStage';
import {
  answerOptions,
  cardiacCycleSource,
  cases,
  correctAnswer,
  lessonRequest,
  heartAnatomySource,
  phaseLabels,
  questions,
  type AnswerId,
  type CaseId,
  type Phase,
  type Flow,
} from './data';
import { SectionDiagram } from './SectionDiagram';
import './atlas.css';

export type { CaseId } from './data';

interface AtlasPanelProps {
  initialCase?: CaseId;
  showModel: boolean;
  onCaseChange?: (id: CaseId) => void;
}

interface LessonState {
  caseId: CaseId;
  phase: Phase;
  playing: boolean;
  answers: Partial<Record<Phase, AnswerId>>;
  mobileView: 'reference' | 'case';
  museOpen: boolean;
}

const phases: Phase[] = ['filling', 'pumping'];
const flowLabels: Record<Flow, string> = {
  'atrium-to-ventricle': 'Sol kulakçık → Sol karıncık',
  'ventricle-to-aorta': 'Sol karıncık → Aort',
  'ventricle-to-atrium': 'Geri kaçış · Sol karıncık → Sol kulakçık',
};

function changeCase(state: LessonState, caseId: CaseId): LessonState {
  return { ...state, caseId, playing: false, answers: {}, mobileView: 'case', museOpen: false };
}

export default function AtlasPanel({ initialCase = 'aortic', showModel, onCaseChange }: AtlasPanelProps) {
  const [lesson, setLesson] = useState<LessonState>({
    caseId: initialCase,
    phase: 'pumping',
    playing: false,
    answers: {},
    mobileView: 'case',
    museOpen: false,
  });
  const firstOption = useRef<HTMLButtonElement>(null);
  const explanationId = useId();
  const { caseId, phase, playing, mobileView, museOpen } = lesson;
  const item = cases.find((candidate) => candidate.id === caseId) ?? cases[0];
  const answer = lesson.answers[phase];
  const revealed = answer !== undefined;
  const correct = answer === correctAnswer(item, phase);
  const compare = caseId !== 'normal';
  const request = lessonRequest(item, phase, questions[phase]);

  useLayoutEffect(() => {
    setLesson((current) => current.caseId === initialCase ? current : changeCase(current, initialCase));
  }, [initialCase]);

  useEffect(() => {
    if (!playing) return;
    const timeout = window.setTimeout(() => {
      setLesson((current) => current.playing ? {
        ...current,
        phase: current.phase === 'filling' ? 'pumping' : 'filling',
        museOpen: false,
      } : current);
    }, 2800);
    return () => window.clearTimeout(timeout);
  }, [phase, playing]);

  function choosePhase(nextPhase: Phase) {
    setLesson((current) => ({ ...current, phase: nextPhase, playing: false, museOpen: false }));
  }

  function chooseCase(nextCase: CaseId) {
    setLesson((current) => changeCase(current, nextCase));
    onCaseChange?.(nextCase);
  }

  function chooseAnswer(choice: AnswerId) {
    if (revealed) return;
    setLesson((current) => ({
      ...current,
      phase,
      playing: false,
      answers: { ...current.answers, [phase]: choice },
    }));
  }

  function retry() {
    setLesson((current) => {
      const answers = { ...current.answers };
      delete answers[phase];
      return { ...current, phase, answers, playing: false, museOpen: false };
    });
    firstOption.current?.focus();
  }

  return (
    <section className="atlas-root" aria-label="Hastalık Atlası eğitim alanı">
      <div className="atlas-layout">
        <div className="atlas-visual-col">
          <div className="atlas-toolbar">
            <h2>Kalp döngüsü</h2>
            <div className="atlas-cycle-controls">
              <div className="atlas-phase" role="group" aria-label="Kalp evresi">
                {phases.map((value) => (
                  <button key={value} type="button" aria-pressed={phase === value} onClick={() => choosePhase(value)}>
                    {phaseLabels[value]}
                  </button>
                ))}
              </div>
              <button
                className="atlas-play"
                type="button"
                onClick={() => setLesson((current) => ({ ...current, playing: !current.playing, museOpen: false }))}
              >
                {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                {playing ? 'Döngüyü duraklat' : 'Döngüyü oynat'}
              </button>
            </div>
          </div>

          {!showModel && compare && (
            <div className="atlas-mobile-toggle" role="group" aria-label="Karşılaştırma görünümü">
              <button type="button" aria-pressed={mobileView === 'reference'} onClick={() => setLesson((current) => ({ ...current, mobileView: 'reference' }))}>
                Normal
              </button>
              <button type="button" aria-pressed={mobileView === 'case'} onClick={() => setLesson((current) => ({ ...current, mobileView: 'case' }))}>
                Seçili vaka
              </button>
            </div>
          )}

          {showModel ? <AnatomyStage bpm={null} lessonFlow={{ caseId, phase, revealed }} />
          : <div className={`atlas-diagrams${compare ? '' : ' atlas-single'}`}>
            <div className={!compare || mobileView === 'reference' ? 'atlas-visible' : undefined}>
              <SectionDiagram item={cases[0]} focusValves={item.focusValves} phase={phase} revealed={revealed} />
            </div>
            {compare && (
              <div className={mobileView === 'case' ? 'atlas-visible' : undefined}>
                <SectionDiagram item={item} focusValves={item.focusValves} phase={phase} revealed={revealed} />
              </div>
            )}
          </div>}
          {!revealed && <p className="atlas-caption">Akış ve kapak hareketi tahminden sonra görünür.</p>}
          {showModel && revealed && <ul className="flow-key" aria-label="Modeldeki akış yolları">
            {item.flows[phase].map((flow) => <li key={flow} data-flow={flow}>{flowLabels[flow]}</li>)}
          </ul>}
        </div>

        <aside className="atlas-side" aria-label="Dolaşım dersi">
          <div className="atlas-card atlas-case-card">
            <div className="atlas-case-select">
              <label htmlFor={`${explanationId}-case`}>Vaka</label>
              <div className="atlas-select-wrap">
                <select id={`${explanationId}-case`} aria-label="Vaka seç" value={caseId} onChange={(event) => chooseCase(event.target.value as CaseId)}>
                  {cases.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name}</option>)}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </div>
            </div>
            <div className="atlas-focus"><span>Odak yapı</span><strong>{item.structure}</strong></div>
          </div>

          <div className="atlas-card atlas-quiz">
            <h3>Önce tahmin et</h3>
            <p>{questions[phase]}</p>
            <div className="atlas-options">
              {answerOptions[phase].map(({ id, label }, index) => (
                <button
                  key={id}
                  ref={index === 0 ? firstOption : undefined}
                  type="button"
                  aria-disabled={revealed}
                  aria-pressed={answer === id}
                  onClick={() => chooseAnswer(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            {revealed && (
              <div className="atlas-result" data-correct={correct}>
                <div role="status">
                  <strong>
                    {correct ? <Check size={16} aria-hidden="true" /> : <CircleHelp size={16} aria-hidden="true" />}
                    {correct ? 'Doğru tahmin!' : 'Birlikte inceleyelim'}
                  </strong>
                  <p>{item.lessons[phase]}</p>
                </div>
                <button className="atlas-retry" type="button" onClick={retry}>
                  <RotateCcw size={14} aria-hidden="true" /> Tekrar dene
                </button>
              </div>
            )}
          </div>

          <MuseLesson request={request} revealed={revealed} open={museOpen}
            onToggle={() => setLesson((current) => ({ ...current, museOpen: !current.museOpen }))} />

          <nav className="atlas-sources" aria-label="Dolaşım dersi kaynakları">
            {[heartAnatomySource, cardiacCycleSource, item.source]
              .filter((source) => !museOpen || !revealed || source.url !== request.kaynaklıDersÖzeti.kaynak.url)
              .map((source) => (
                <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label}</a>
              ))}
          </nav>
        </aside>
      </div>
    </section>
  );
}
