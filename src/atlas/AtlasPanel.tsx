import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, ChevronDown, CircleHelp, Pause, Play, RotateCcw } from 'lucide-react';
import { AnatomyStage } from '../components/AnatomyStage';
import {
  answerOptions,
  cardiacCycleSource,
  cases,
  correctAnswer,
  getValveStates,
  heartAnatomySource,
  phaseLabels,
  questions,
  type AnswerId,
  type AtlasCase,
  type CaseId,
  type Phase,
  type Flow,
  type Valve,
  type ValveState,
} from './data';
import { SectionDiagram } from './SectionDiagram';
import { useCardiacCycle } from './useCardiacCycle';
import './atlas.css';

export type { CaseId } from './data';

interface AtlasPanelProps {
  initialCase?: CaseId;
  showModel: boolean;
  onCaseChange?: (id: CaseId) => void;
}

const phases: Phase[] = ['filling', 'pumping'];
const valves: { id: Valve; label: string }[] = [
  { id: 'mitral', label: 'Mitral kapak' },
  { id: 'aortic', label: 'Aort kapağı' },
];

const valveLabels: Record<ValveState, string> = {
  neutral: 'Gizli',
  open: 'Açık',
  closed: 'Kapalı',
  narrow: 'Dar açıklık',
  leak: 'Tam kapanmıyor',
};

const flowLabels: Record<Flow, string> = {
  'atrium-to-ventricle': 'Sol kulakçık → Sol karıncık',
  'ventricle-to-aorta': 'Sol karıncık → Aort',
  'ventricle-to-atrium': 'Geri kaçış · Sol karıncık → Sol kulakçık',
};

function CaseObservation({ item, phase, source }: { item: AtlasCase; phase: Phase; source: AtlasCase['source'] }) {
  const states = getValveStates(item, phase, true);

  return (
    <div className="atlas-card atlas-observation">
      <div className="atlas-observation-head">
        <h3>Kapak durumu</h3>
        <span>{phaseLabels[phase]}</span>
      </div>
      <dl className="atlas-valves">
        {valves.map(({ id, label }) => (
          <div className="atlas-valve-status" key={id} data-valve={id} data-state={states[id]}>
            <dt>{label}</dt>
            <dd>{valveLabels[states[id]]}</dd>
          </div>
        ))}
      </dl>
      <p>{item.phaseFindings[phase]}</p>
      <a className="atlas-observation-source" href={source.url} target="_blank" rel="noreferrer">
        {source.label}<ArrowUpRight size={14} aria-hidden="true" />
      </a>
    </div>
  );
}

export default function AtlasPanel({ initialCase = 'aortic', showModel, onCaseChange }: AtlasPanelProps) {
  const { clock, phase, playing, pause, resumeAutoplay, toggle, choosePhase, reset, subscribe } = useCardiacCycle();
  const [caseId, setCaseId] = useState(initialCase);
  const [mobileView, setMobileView] = useState<'reference' | 'case'>('case');
  const [quizOpen, setQuizOpen] = useState(false);
  const [answer, setAnswer] = useState<AnswerId | null>(null);
  const activeCase = useRef(initialCase);
  const preQuizPlayback = useRef(false);
  const firstOption = useRef<HTMLButtonElement>(null);
  const quizButton = useRef<HTMLButtonElement>(null);
  const caseSelectId = useId();
  const quizId = useId();
  const item = cases.find((candidate) => candidate.id === caseId) ?? cases[0];
  const revealed = !quizOpen || answer !== null;
  const correct = answer === correctAnswer(item, phase);
  const compare = caseId !== 'normal';
  const observationSource = phase === 'pumping' && compare ? item.source : cardiacCycleSource;

  const changeCase = useCallback((nextCase: CaseId) => {
    if (activeCase.current === nextCase) return;
    activeCase.current = nextCase;
    setCaseId(nextCase);
    setMobileView('case');
    setQuizOpen(false);
    setAnswer(null);
    reset();
  }, [reset]);

  useLayoutEffect(() => changeCase(initialCase), [changeCase, initialCase]);

  useLayoutEffect(() => {
    if (quizOpen) firstOption.current?.focus({ preventScroll: true });
  }, [quizOpen]);

  function chooseCase(nextCase: CaseId) {
    changeCase(nextCase);
    onCaseChange?.(nextCase);
  }

  function selectPhase(nextPhase: Phase) {
    if (phase !== nextPhase) setAnswer(null);
    choosePhase(nextPhase);
  }

  function toggleQuiz() {
    setAnswer(null);

    if (quizOpen) {
      setQuizOpen(false);
      if (preQuizPlayback.current) resumeAutoplay();
      quizButton.current?.focus({ preventScroll: true });
    } else {
      preQuizPlayback.current = playing;
      pause();
      setQuizOpen(true);
    }
  }

  function retry() {
    setAnswer(null);
    firstOption.current?.focus({ preventScroll: true });
  }

  return (
    <section className="atlas-root" aria-label="Dolaşım vakası" data-phase={phase}>
      <div className="atlas-layout">
        <div className="atlas-visual-col">
          <div className="atlas-toolbar">
            <h2>Yavaşlatılmış döngü</h2>
            <div className="atlas-cycle-controls">
              <div className="atlas-phase" role="group" aria-label="Kalp evresi">
                {phases.map((value) => (
                  <button key={value} type="button" aria-pressed={phase === value} onClick={() => selectPhase(value)}>
                    {phaseLabels[value]}
                  </button>
                ))}
              </div>
              <button className="atlas-play" type="button" disabled={quizOpen} onClick={toggle}>
                {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                {playing ? 'Döngüyü duraklat' : 'Döngüyü oynat'}
              </button>
            </div>
          </div>

          {!showModel && compare && (
            <div className="atlas-mobile-toggle" role="group" aria-label="Karşılaştırma görünümü">
              <button type="button" aria-pressed={mobileView === 'reference'} onClick={() => setMobileView('reference')}>Normal</button>
              <button type="button" aria-pressed={mobileView === 'case'} onClick={() => setMobileView('case')}>Seçili vaka</button>
            </div>
          )}

          {showModel ? (
            <AnatomyStage bpm={null} lessonFlow={{ caseId, phase, revealed }} cycleClock={clock} casePlaying={playing}
              subscribeCycle={subscribe} onToggleCase={quizOpen ? undefined : toggle} />
          ) : (
            <div className={`atlas-diagrams${compare ? '' : ' atlas-single'}`}>
              <div className={!compare || mobileView === 'reference' ? 'atlas-visible' : undefined}>
                <SectionDiagram item={cases[0]} focusValves={item.focusValves} phase={phase} revealed={revealed}
                  clock={clock} subscribeCycle={subscribe} />
              </div>
              {compare && (
                <div className={mobileView === 'case' ? 'atlas-visible' : undefined}>
                  <SectionDiagram item={item} focusValves={item.focusValves} phase={phase} revealed={revealed}
                    clock={clock} subscribeCycle={subscribe} />
                </div>
              )}
            </div>
          )}

          {!revealed && <p className="atlas-caption">Bir yön seçince kapak durumu ve akış görünür.</p>}
          {showModel && revealed && (
            <ul className="flow-key" aria-label="Modeldeki akış yolları">
              {item.flows[phase].map((flow) => <li key={flow} data-flow={flow}>{flowLabels[flow]}</li>)}
            </ul>
          )}
        </div>

        <aside className="atlas-side" aria-label="Vaka bulguları">
          <div className="atlas-card atlas-case-card">
            <div className="atlas-case-select">
              <label htmlFor={caseSelectId}>Vaka</label>
              <div className="atlas-select-wrap">
                <select id={caseSelectId} aria-label="Vaka seç" value={caseId} onChange={(event) => chooseCase(event.target.value as CaseId)}>
                  {cases.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name}</option>)}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </div>
            </div>
            <div className="atlas-focus"><span>Odak yapı</span><strong>{item.structure}</strong></div>
          </div>

          {revealed && <CaseObservation item={item} phase={phase} source={observationSource} />}

          <div className={quizOpen ? 'atlas-card atlas-activity atlas-quiz' : 'atlas-activity'}>
            <button className="atlas-quiz-toggle" type="button" ref={quizButton}
              aria-expanded={quizOpen} aria-controls={quizId} onClick={toggleQuiz}>
              <CircleHelp size={17} aria-hidden="true" />
              {quizOpen ? 'Tahmini kapat' : 'Akış yönünü tahmin et'}
            </button>
            <div id={quizId} hidden={!quizOpen}>
              {quizOpen && (
                <>
                  <p>{questions[phase]}</p>
                  <div className="atlas-options">
                    {answerOptions[phase].map(({ id, label }, index) => (
                      <button key={id} ref={index === 0 ? firstOption : undefined} type="button"
                        aria-disabled={answer !== null} aria-pressed={answer === id}
                        onClick={() => { if (answer === null) setAnswer(id); }}>
                        {label}
                      </button>
                    ))}
                  </div>
                  {answer !== null && (
                    <div className="atlas-result" data-correct={correct}>
                      <strong role="status">
                        {correct ? <Check size={16} aria-hidden="true" /> : <CircleHelp size={16} aria-hidden="true" />}
                        {correct ? 'Doğru tahmin!' : 'Akış yönü modelde gösteriliyor'}
                      </strong>
                      <button className="atlas-retry" type="button" onClick={retry}>
                        <RotateCcw size={14} aria-hidden="true" /> Tekrar dene
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {revealed && (
            <nav className="atlas-sources" aria-label="Dolaşım kaynakları">
              {[heartAnatomySource, cardiacCycleSource, item.source]
                .filter((source) => source.url !== observationSource.url)
                .map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label}</a>)}
            </nav>
          )}
        </aside>
      </div>
    </section>
  );
}
