import { Fragment, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type MouseEvent } from 'react';
import { Activity, ArrowUpRight, ChevronDown, GripVertical, Maximize2, Minimize2, Send, Terminal, X } from 'lucide-react';
import { askAssistant, assistantEnabled, type AssistantAnswer, type AssistantMessage, type TelemetrySummary } from './assistantClient';
import { findCaseScene, readSceneLink } from './scenePresets';
import { declinesScene, findDiseaseMentions } from './caseMatching';
import { relatedAtlasOrgans } from './AtlasSearch';
import { english, formatLocale, formatPercent, sourceTitle } from './locale';
import { getTelemetryOrgan, telemetryChannels, telemetryOrgans, type TelemetryOrgan } from './telemetryChannels';
import { clearHistory, listHistory, saveHistoryTurn, type AccountSession, type ChatSession, type SessionTurn, type SavedTurn } from './accountLibrary';
import { ExplanationLevelSelect } from './ExplanationLevelSelect';
import { readExplanationLevel, type ExplanationLevel } from './explanationLevel';
import { isControlledModel, readSceneCommands, type SceneCommand } from './sceneControls';
import { groupAssistantSources } from './assistantSources';
import { ConversationSessions } from './ConversationSessions';
import './assistant.css';

const emergencySource = 'https://orduiasb.saglik.gov.tr/TR-178704/112-acil-yardim-hangi-durumlarda-aranmali.html';
const number = new Intl.NumberFormat(formatLocale, { maximumFractionDigits: 1 });
type FocusTelemetry = (organ: TelemetryOrgan, reveal?: boolean) => void;

function Answer({ answer, question }: { answer: AssistantAnswer; question?: string }) {
  const scene = readSceneLink(answer.scene);
  const organs = question ? relatedAtlasOrgans(question) : [];
  const chars = Array.from(answer.text);
  const { positions, cited, furtherReading } = groupAssistantSources(answer.text, answer.sources, answer.furtherReading);
  let cursor = 0;
  return <>
    <p className="assistant-answer">
      {positions.map(({ end, number, url, title }, index) => {
        const excerpt = chars.slice(cursor, end).join('');
        cursor = end!;
        return <Fragment key={index}>{excerpt}<a className="assistant-citation" href={url} title={sourceTitle(title)}
          aria-label={'Kaynak ' + number + ' · ' + sourceTitle(title)} target="_blank" rel="noreferrer">[{number}]</a></Fragment>;
      })}
      {chars.slice(cursor).join('')}
    </p>
    {scene && <a className="motion-button" href={scene.href}>
      {scene.title} <ArrowUpRight size={14} /></a>}
    {organs.length > 0 && <nav className="assistant-organ-links" aria-label="İlgili organlar">
      {organs.map(organ => <a className="motion-button" key={organ.id} href={organ.href}>{organ.title} <ArrowUpRight size={14} /></a>)}
    </nav>}
    {cited.length > 0 && <section className="assistant-source-group" aria-label="Atıf yapılan kaynaklar">
      <strong>Atıf yapılan kaynaklar</strong>
      <ol className="assistant-sources">
        {cited.map(({ title, url, number }) => <li key={url}><a href={url} target="_blank" rel="noreferrer">
          {number}. {sourceTitle(title)} <ArrowUpRight size={13} /></a></li>)}
      </ol>
    </section>}
    {furtherReading.length > 0 && <section className="assistant-source-group" aria-label="Ek okuma">
      <strong>Ek okuma</strong>
      <ul className="assistant-sources">
        {furtherReading.map(({ title, url }) => <li key={url}><a href={url} target="_blank" rel="noreferrer">
          {sourceTitle(title)} <ArrowUpRight size={13} /></a></li>)}
      </ul>
    </section>}
    {answer.model && <small className="assistant-note" title={answer.model}>
      {answer.model === '@cf/meta/llama-3.3-70b-instruct-fp8-fast' ? 'Meta Llama 3.3 70B · Cloudflare Workers AI' : answer.model}
    </small>}
  </>;
}

function TelemetryOrganLinks({ summary, onFocus }: { summary: TelemetrySummary; onFocus: FocusTelemetry }) {
  const organs = [...new Set(summary.metrics.map(({ channel }) => telemetryChannels[channel].organ))];
  return <div className="assistant-organ-links" aria-label="Ölçümle ilgili organlar">
    {organs.map(organ => <button key={organ} type="button" className="motion-button" onClick={() => onFocus(organ, true)}>
      {telemetryOrgans[organ].name} · Hologramda göster <ArrowUpRight size={14} />
    </button>)}
  </div>;
}

export function TelemetryReview({ summary, automatic, hidden, onFocus }: {
  summary: TelemetrySummary; automatic: boolean; hidden: boolean; onFocus: FocusTelemetry;
}) {
  const [attempt, setAttempt] = useState(automatic ? 1 : 0);
  const [answer, setAnswer] = useState<AssistantAnswer>();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(automatic && assistantEnabled && summary.metrics.length > 0);
  const origin = useRef('');
  const showOrgan = useEffectEvent(() => {
    const organ = getTelemetryOrgan(summary.metrics);
    if (organ && !hidden && origin.current === window.location.hash) onFocus(organ);
  });
  useEffect(() => {
    if (!attempt || !assistantEnabled || !summary.metrics.length) return;
    const controller = new AbortController();
    const start = window.setTimeout(() => {
      origin.current = window.location.hash;
      askAssistant({ kind: 'review', telemetry: summary }, controller.signal)
        .then(data => { if (!controller.signal.aborted) setAnswer(data); })
        .catch(failure => { if (!controller.signal.aborted) setError((failure as Error).message); })
        .finally(() => { if (!controller.signal.aborted) setPending(false); });
    }, 0);
    return () => { window.clearTimeout(start); controller.abort(); };
  }, [attempt, summary]);
  useEffect(() => {
    if (!answer) return;
    let secondFrame = 0;
    const firstFrame = requestAnimationFrame(() => { secondFrame = requestAnimationFrame(() => showOrgan()); });
    return () => { cancelAnimationFrame(firstFrame); cancelAnimationFrame(secondFrame); };
  }, [answer]);
  return <section hidden={hidden} className="hud-panel review-panel" aria-labelledby="telemetry-review-title">
    <div className="panel-strip"><h2 id="telemetry-review-title"><Activity size={16} /> Ölçüm açıklaması</h2></div>
    <div className="assistant-body">
      {!!summary.metrics.length && <dl className="review-metrics" aria-label="Dosyadaki ölçüm özeti">
        {summary.metrics.map(metric => <div key={metric.channel}><dt>{telemetryChannels[metric.channel].label}</dt>
          <dd>{(metric.channel === 'spo2' ? formatPercent(metric.mean) : number.format(metric.mean) + ' ' + telemetryChannels[metric.channel].unit)}{metric.count > 1 && ' ort.'}
            <small>{number.format(metric.count)}{' '}{english ? (metric.count === 1 ? 'recording' : 'recordings') : 'kayıt'}{metric.min !== metric.max && ' · ' + (
              metric.channel === 'spo2'
                ? formatPercent(metric.min) + '–' + formatPercent(metric.max)
                : number.format(metric.min) + '–' + number.format(metric.max)
            )}</small>
          </dd></div>)}
      </dl>}
      <div aria-live="polite" aria-busy={pending}>
        {pending && <Thinking label="Ölçüm özeti değerlendiriliyor…" />}
        {error && <p role="alert">{error}</p>}
        {answer && <><Answer answer={answer} /><TelemetryOrganLinks summary={summary} onFocus={onFocus} /></>}
      </div>
      {!summary.metrics.length ? <p>Bu dosyada değerlendirilebilecek nabız, tansiyon, SpO₂ veya HRV özeti yok.</p>
        : !assistantEnabled ? <p>Yerel ölçüm özeti hazır. Yapay zekâ bağlantısı henüz yapılandırılmadı.</p>
        : !pending && !answer && <><p>Yalnızca kayıt sayısı, ortalama ve ölçüm aralığı Cloudflare’a gönderilir.</p>
          <button className="motion-button" onClick={() => { setPending(true); setError(''); setAttempt(value => value + 1); }}>
            {error ? 'Tekrar dene' : 'Ölçüm özetini açıkla'} <ArrowUpRight size={15} />
          </button></>}
    </div>
  </section>;
}

type Turn = {
  question: string;
  answer: AssistantAnswer;
  caseIdAtSend?: string;
  startsModelContext?: boolean;
  telemetry?: TelemetrySummary;
  navigation?: { from: string } & ({ href: string } | { organ: TelemetryOrgan });
};

const historyDate = new Intl.DateTimeFormat(formatLocale, { dateStyle: 'medium', timeStyle: 'short' });

function LegacyConversationHistory({ account, goBack }: { account: AccountSession; goBack: () => void }) {
  const [items, setItems] = useState<SavedTurn[]>();
  const [more, setMore] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);

  async function load(before?: SavedTurn) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError('');
    try {
      const result = await listHistory(account, before, controller.signal);
      if (controller.signal.aborted) return;
      setItems(previous => before && previous ? [...previous, ...result.items] : result.items);
      setMore(result.more);
    } catch {
      if (!controller.signal.aborted) setError('Sohbet geçmişi yüklenemedi.');
    } finally {
      if (request.current === controller) request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  useEffect(() => {
    void load();
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [account]);

  async function remove(turnId?: string) {
    if (pending || (!turnId && !window.confirm('Hesabındaki eski sohbet kayıtlarının tümü silinsin mi?'))) return;
    setPending(true);
    setError('');
    try {
      await clearHistory(account, turnId);
      setItems(previous => turnId ? previous?.filter(item => item.id !== turnId) : []);
      if (!turnId) setMore(false);
    } catch { setError('Sohbet geçmişi silinemedi. Tekrar dene.'); }
    finally { setPending(false); }
  }

  return <section className="assistant-history" aria-label="Eski sohbet kayıtları" aria-busy={pending}>
    <button type="button" className="motion-button" onClick={goBack}>Kayıtlı sohbetlere dön</button>
    {error && <p role="alert">{error}</p>}
    {!items ? pending ? <p role="status">Sohbet geçmişi yükleniyor…</p>
      : <button className="motion-button" onClick={() => void load()}>Tekrar yükle</button>
      : <>
        {items.length === 0 && !more && <p>Kayıtlı sohbet yok. Kaydetmeyi açtığında yeni yanıtlar burada görünür.</p>}
        {(items.length > 0 || more) && <button className="motion-button" disabled={pending}
          onClick={() => void remove()}>Tüm eski kayıtları sil</button>}
        <div className="assistant-history-list">
          {items.map(item => <article className="assistant-turn" key={item.id}>
            <div className="assistant-history-meta">
              <time dateTime={item.created_at}>{historyDate.format(new Date(item.created_at))}</time>
              <button className="motion-button" aria-label="Bu sohbet kaydını sil" disabled={pending}
                onClick={() => void remove(item.id)}>Sil</button>
            </div>
            <p className="assistant-question">{item.question}</p><Answer answer={item.answer} question={item.question} />
          </article>)}
        </div>
        {more && <button className="motion-button" disabled={pending} onClick={() => void load(items.at(-1))}>
          Daha eski kayıtlar
        </button>}
      </>}
  </section>;
}

function openAtlasScene(href: string) {
  if (window.location.hash === href) return;
  window.location.hash = href;
  requestAnimationFrame(() => document.querySelector('.scanner')?.scrollIntoView({ block: 'start' }));
}

function Thinking({ label = 'Düşünüyor…' }: { label?: string }) {
  return <div className="assistant-thinking" role="status">
    <span>{label}</span>
    <div className="assistant-skeleton" aria-hidden="true"><i /><i /><i /></div>
  </div>;
}

const minimumPanelWidth = 320;
const maximumPanelWidth = 500;
const guestLevelKey = 'vitruvian-explanation-level';

const clampPanelWidth = (width: number) => Math.min(maximumPanelWidth, Math.max(minimumPanelWidth, width));

export function AssistantTerminal({ caseId, caseName, telemetry, launch, account, onTelemetryFocus, onSceneControl }: {
  caseId?: string; caseName?: string; telemetry?: TelemetrySummary; launch: number; account?: AccountSession; onTelemetryFocus: FocusTelemetry;
  onSceneControl: (commands: SceneCommand[], signal: AbortSignal) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(380);
  const [levelOverride, setLevelOverride] = useState<ExplanationLevel | undefined>(() => {
    if (account) return undefined;
    try { return readExplanationLevel(localStorage.getItem(guestLevelKey)); }
    catch { return undefined; }
  });
  const explanationLevel = levelOverride ?? account?.explanationLevel ?? 'standard';
  const [expanded, setExpanded] = useState(false);
  const resize = useRef<{ x: number; width: number; pointer: number } | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [share, setShare] = useState(false);
  const [hadMeasurements, setHadMeasurements] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [legacyHistory, setLegacyHistory] = useState(false);
  const [activeSession, setActiveSession] = useState<ChatSession>();
  const [olderPage, setOlderPage] = useState<SavedTurn>();
  const [loadingOlder, setLoadingOlder] = useState(false);
  const olderRequest = useRef<AbortController | null>(null);
  const scrollBeforePrepend = useRef<{ top: number; height: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [unsaved, setUnsaved] = useState<SessionTurn>();
  const historyPreference = account && 'vitruvian-save-chat/' + account.id;
  const [historyEnabled, setHistoryEnabled] = useState(() => {
    try { return Boolean(historyPreference && localStorage.getItem(historyPreference) === 'yes'); }
    catch { return false; }
  });
  const controller = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const firstLaunch = useRef(launch);
  const attached = Boolean(share && telemetry?.metrics.length);
  const navigation = turns.at(-1)?.navigation;
  const applyTelemetryFocus = useEffectEvent((organ: TelemetryOrgan) => onTelemetryFocus(organ));
  useEffect(() => {
    if (launch && launch !== firstLaunch.current) {
      setOpen(true);
      setHistoryOpen(false);
      requestAnimationFrame(() => (input.current ?? toggle.current)?.focus());
    }
  }, [launch]);
  useEffect(() => () => { controller.current?.abort(); olderRequest.current?.abort(); }, []);
  useEffect(() => { if (!telemetry) setShare(false); }, [telemetry]);
  useLayoutEffect(() => {
    const panel = log.current;
    const latest = panel?.lastElementChild;
    if (!panel || !latest) return;
    const previous = scrollBeforePrepend.current;
    scrollBeforePrepend.current = null;
    if (previous) {
      panel.scrollTop = previous.top + panel.scrollHeight - previous.height;
      return;
    }
    // Keep the start of the newest reply in view even after a long question.
    const firstLine = latest.querySelector('.assistant-answer, .assistant-thinking') ?? latest;
    const top = latest.getBoundingClientRect().top;
    const textTop = firstLine.getBoundingClientRect().top;
    const anchor = textTop - top > panel.clientHeight / 2 ? textTop - 8 : top;
    panel.scrollTop += anchor - panel.getBoundingClientRect().top;
    const container = panel.parentElement;
    if (container) {
      const offset = panel.getBoundingClientRect().top - container.getBoundingClientRect().top;
      container.scrollTop += offset - Math.max(0, container.clientHeight - panel.clientHeight);
    }
  }, [turns, pending, open, historyOpen]);
  useEffect(() => {
    if (!navigation) return;
    let nextFrame = 0;
    // Let the browser paint the answer before switching the atlas scene.
    const firstFrame = requestAnimationFrame(() => {
      nextFrame = requestAnimationFrame(() => {
        if (controller.current || window.location.hash !== navigation.from) return;
        if ('organ' in navigation) applyTelemetryFocus(navigation.organ);
        else openAtlasScene(navigation.href);
      });
    });
    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(nextFrame);
    };
  }, [navigation]);

  function changeHistoryPreference(enabled: boolean) {
    setHistoryEnabled(enabled);
    if (!enabled) setUnsaved(undefined);
    try { if (historyPreference) localStorage.setItem(historyPreference, enabled ? 'yes' : 'no'); }
    catch { /* This choice still applies for the current session. */ }
  }

  async function persistTurn(saved: SessionTurn) {
    if (!account) return;
    setSaving(true);
    setUnsaved(undefined);
    try {
      await saveHistoryTurn(account, saved);
      if (saved.newTitle) setActiveSession({ id: saved.sessionId, title: saved.newTitle, updated_at: new Date().toISOString() });
    }
    catch { setUnsaved(saved); }
    finally { setSaving(false); }
  }

  function resetChat() {
    olderRequest.current?.abort();
    olderRequest.current = null;
    setLoadingOlder(false);
    setOlderPage(undefined);
    scrollBeforePrepend.current = null;
    setActiveSession(undefined);
    setTurns([]);
    setDraft('');
    setError('');
    setShare(false);
    setHadMeasurements(false);
    setUnsaved(undefined);
  }

  function resumeChat(session: ChatSession, items: SavedTurn[], more: boolean) {
    resetChat();
    setActiveSession(session);
    setOlderPage(more ? items.at(-1) : undefined);
    setTurns(items.slice().reverse().map(({ question, answer }) => ({ question, answer, caseIdAtSend: caseId })));
    setHistoryOpen(false);
  }

  async function loadOlder() {
    if (!account || !activeSession || !olderPage || olderRequest.current) return;
    const work = new AbortController();
    olderRequest.current = work;
    setLoadingOlder(true);
    setError('');
    try {
      const result = await listHistory(account, olderPage, work.signal, activeSession.id);
      if (work.signal.aborted) return;
      setOlderPage(result.more ? result.items.at(-1) : undefined);
      const panel = log.current;
      if (panel) scrollBeforePrepend.current = { top: panel.scrollTop, height: panel.scrollHeight };
      setTurns(previous => [
        ...result.items.slice().reverse().map(({ question, answer }) => ({ question, answer, caseIdAtSend: caseId })),
        ...previous,
      ]);
    } catch {
      if (!work.signal.aborted) setError('Eski mesajlar yüklenemedi.');
    } finally {
      if (olderRequest.current === work) {
        olderRequest.current = null;
        setLoadingOlder(false);
      }
    }
  }

  function stopAnswer(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    controller.current?.abort();
    controller.current = null;
    setPending(false);
    requestAnimationFrame(() => input.current?.focus());
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || controller.current || saving || unsaved) return;
    const commands = readSceneCommands(question);
    if (!assistantEnabled && !commands) {
      setError('Asistan bağlantısı henüz yapılandırılmadı.');
      return;
    }
    const request = new AbortController();
    const routeAtSend = window.location.hash;
    const mentions = findDiseaseMentions(question);
    const telemetryForTurn = attached ? telemetry : undefined;
    if (commands) {
      controller.current = request;
      setPending(true);
      setError('');
      try {
        const available = isControlledModel(caseId) && mentions.every(mention => mention.id === caseId);
        const success = available && await onSceneControl(commands, request.signal);
        if (request.signal.aborted || window.location.hash !== routeAtSend) return;
        const text = !available
          ? 'Bu komut için Parkinson, aort darlığı veya astımın ilgili 3B modelini aç.'
          : !success ? 'Sahne komutu uygulanamadı. Etkileşimli 3B görünümün açık olduğunu kontrol et.'
          : commands.map(command => ({
            'zoom-in': 'Kamera yakınlaştırıldı.',
            pause: 'Animasyon duraklatıldı.',
            compare: 'Sağlıklı ve hastalıklı görünümler yan yana gösteriliyor.',
          })[command]).join(' ');
        setTurns(previous => [...previous, { question, answer: { text, sources: [] } }].slice(activeSession ? 0 : -12));
        setDraft('');
      } finally {
        if (!request.signal.aborted) { setPending(false); controller.current = null; }
      }
      return;
    }
    if (telemetryForTurn) setHadMeasurements(true);
    const skipFocus = declinesScene(question);
    const localScene = !skipFocus && !telemetryForTurn && mentions.length === 1
      ? findCaseScene(mentions[0].id, question) : undefined;
    controller.current = request;
    setError('');
    setPending(true);
    const priorTurns = turns.filter(turn => !readSceneCommands(turn.question));
    const latest = priorTurns.at(-1);
    const changedModel = Boolean(latest && caseId && latest.caseIdAtSend !== caseId
      && readSceneLink(latest.answer.scene)?.model !== caseId);
    const boundary = priorTurns.map(turn => turn.startsModelContext).lastIndexOf(true);
    const lastMeasurement = priorTurns.map(turn => Boolean(turn.telemetry)).lastIndexOf(true);
    const recentTurns = changedModel || telemetryForTurn
      ? [] : priorTurns.slice(Math.max(boundary, lastMeasurement + 1, priorTurns.length - 3));
    const messages: AssistantMessage[] = recentTurns.flatMap(turn => [
      { role: 'user', content: turn.question },
      { role: 'assistant', content: turn.answer.text.slice(0, 2600) },
    ]);
    messages.push({ role: 'user', content: question });
    try {
      const answer = await askAssistant({
        kind: 'chat', caseId, messages, explanationLevel,
        ...(telemetryForTurn ? { telemetry: telemetryForTurn } : {}),
      }, request.signal);
      if (request.signal.aborted) return;
      const scene = telemetryForTurn || skipFocus ? undefined : localScene ?? readSceneLink(answer.scene);
      const organ = !skipFocus && telemetryForTurn ? getTelemetryOrgan(telemetryForTurn.metrics, question) : undefined;
      const destination = organ ? { organ } : scene ? { href: scene.href } : undefined;
      const navigation = destination && window.location.hash === routeAtSend ? { ...destination, from: routeAtSend } : undefined;
      const displayedAnswer = scene ? { ...answer, scene: scene.id } : answer;
      setTurns(previous => [...previous, {
        question, answer: telemetryForTurn ? { ...answer, scene: undefined } : displayedAnswer,
        navigation, caseIdAtSend: caseId, startsModelContext: changedModel,
        telemetry: telemetryForTurn,
      }].slice(activeSession ? 0 : -12));
      setDraft('');
      if (historyEnabled && !hadMeasurements && !telemetryForTurn) {
        void persistTurn({
          sessionId: activeSession?.id ?? crypto.randomUUID(),
          newTitle: activeSession ? null : Array.from(question).slice(0, 80).join('').trim(),
          turn: { id: crypto.randomUUID(), question, answer: displayedAnswer },
        });
      }
    } catch (failure) {
      if (!request.signal.aborted) setError((failure as Error).message);
    } finally {
      if (!request.signal.aborted) {
        setPending(false);
        controller.current = null;
      }
    }
  }

  return <>
    {open && <button className="assistant-dismiss" type="button" aria-controls="assistant-panel"
      aria-label={english ? 'Close chat' : 'Sohbeti kapat'} onClick={()=>setOpen(false)}>
      <X size={17}/><span>Sağlık Asistanı</span>
    </button>}
    <section className="hud-panel assistant-terminal" aria-labelledby="assistant-title" id="assistant-terminal"
    data-open={open} data-expanded={expanded} data-conversation={!historyOpen && (turns.length>0 || pending)}
    style={{ '--assistant-width': width + 'px' } as CSSProperties}
    onKeyDown={event => {
      if (event.key !== 'Escape' || !open) return;
      setOpen(false);
      toggle.current?.focus({preventScroll:true});
    }}>
    {open && <div className="assistant-resize" role="separator" tabIndex={0} aria-orientation="vertical" aria-controls="assistant-panel"
      aria-label="Asistan paneli genişliği" aria-valuemin={minimumPanelWidth} aria-valuemax={maximumPanelWidth} aria-valuenow={width}
      onPointerDown={event => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        resize.current = { x: event.clientX, width, pointer: event.pointerId };
      }}
      onPointerMove={event => {
        const start = resize.current;
        if (start?.pointer === event.pointerId) setWidth(clampPanelWidth(start.width + start.x - event.clientX));
      }}
      onLostPointerCapture={() => { resize.current = null; }}
      onKeyDown={event => {
        const step = { ArrowLeft: 20, ArrowRight: -20, Home: -maximumPanelWidth, End: maximumPanelWidth }[event.key];
        if (step === undefined) return;
        event.preventDefault();
        setWidth(value => clampPanelWidth(value + step));
      }}><GripVertical size={16} aria-hidden="true" /></div>}
    <div className="assistant-header">
    <button ref={toggle} type="button" className="assistant-toggle" aria-expanded={open} aria-controls="assistant-panel"
      onClick={() => setOpen(value => !value)}>
      <Terminal size={17} /><span id="assistant-title">Sağlık Asistanı</span>{open ? <X size={16} /> : <ChevronDown size={16} />}
    </button>
    {open && <button className="icon-button assistant-expand" type="button" aria-label={expanded ? 'Paneli alçalt' : 'Paneli genişlet'}
      aria-controls="assistant-panel" aria-pressed={expanded} onClick={() => setExpanded(value => !value)}>
      {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
    </button>}
    </div>
    {open && <div id="assistant-panel" className="assistant-body">
      {(account || turns.length > 0) && <div className="assistant-history-meta">
        {account && <button type="button" className="motion-button" aria-pressed={historyOpen} disabled={pending || saving}
          onClick={() => { setLegacyHistory(false); setHistoryOpen(value => !value); }}>{historyOpen ? 'Sohbete dön' : 'Sohbet geçmişi'}</button>}
        {!historyOpen && turns.length > 0 && <button type="button" className="motion-button" disabled={pending || saving}
          onClick={resetChat}>Yeni sohbet</button>}
      </div>}
      {historyOpen && account ? legacyHistory
        ? <LegacyConversationHistory account={account} goBack={() => setLegacyHistory(false)} />
        : <ConversationSessions account={account} onOpen={resumeChat} showLegacy={() => setLegacyHistory(true)}
          onDelete={id => { if (id === activeSession?.id) resetChat(); }}
          onRename={(id, title) => setActiveSession(previous => previous?.id === id ? { ...previous, title } : previous)} />
        : <>
      {activeSession && <p className="assistant-context">{activeSession.title}</p>}
      {caseName && <p className="assistant-context">Açık vaka · <strong>{caseName}</strong></p>}
      <p className="assistant-safety">Bilgi amaçlıdır. Acil bir durumda <a href={emergencySource} target="_blank" rel="noreferrer">Türkiye’de 112’yi ara</a>.</p>
      {olderPage && <button type="button" className="motion-button" disabled={loadingOlder || pending}
        onClick={() => void loadOlder()}>Daha eski mesajları yükle</button>}
      <div className="assistant-log" ref={log} role="log" aria-label="Asistan konuşması">
        {turns.map(({ question, answer, telemetry }, index) => <div className="assistant-turn" key={index}>
          <p className="assistant-question">{question}</p><Answer answer={answer} question={telemetry ? undefined : question} />
          {telemetry && <TelemetryOrganLinks summary={telemetry} onFocus={onTelemetryFocus} />}
        </div>)}
        {pending && <div className="assistant-turn">
          <p className="assistant-question">{draft.trim()}</p>
          <Thinking />
        </div>}
      </div>
      {error && <p role="alert">{error}</p>}
      {unsaved && <div className="assistant-history-meta">
        <p role="alert">Yanıt geldi, ancak hesaba kaydedilemedi.</p>
        <button className="motion-button" onClick={() => void persistTurn(unsaved)}>Tekrar kaydet</button>
        <button className="motion-button" onClick={() => setUnsaved(undefined)}>Kaydetmeden devam et</button>
      </div>}
      {assistantEnabled || isControlledModel(caseId) ? <form className="assistant-form" onSubmit={send}>
        <ExplanationLevelSelect value={explanationLevel} disabled={pending} onChange={level => {
          setLevelOverride(level);
          if (!account) {
            try { localStorage.setItem(guestLevelKey, level); }
            catch { /* Storage is optional for guests. */ }
          }
        }} />
        {caseName && !turns.length && <button type="button" className="motion-button" onClick={() => {
          setDraft('Bu hastalığın nasıl geliştiğini, belirtilerini ve tanı sürecini adım adım anlatır mısın?');
          input.current?.focus();
        }}>Bu vakayı açıkla <ArrowUpRight size={14} /></button>}
        <label htmlFor="assistant-question">Sorunu yaz</label>
        <textarea id="assistant-question" ref={input} rows={2} maxLength={1200} required disabled={pending}
          value={draft} onChange={event => setDraft(event.target.value)} placeholder={caseName ? 'Bu hastalık nasıl gelişiyor?' : 'Bir hastalık, belirti veya test hakkında sor…'} />
        {!!telemetry?.metrics.length && <label className="assistant-option"><input type="checkbox" checked={share} disabled={pending}
          onChange={event => setShare(event.target.checked)} /> Ölçüm özetini bu sohbete ekle</label>}
        {hadMeasurements && !attached && <p className="assistant-note">
          Ölçüm paylaşımı kapalı. Önceki ölçüm konuşması yeni isteklere eklenmez.
        </p>}
        {account && <label className="assistant-option"><input type="checkbox" checked={historyEnabled} disabled={pending || saving}
          onChange={event => changeHistoryPreference(event.target.checked)} /> Yeni sohbetleri hesabıma kaydet</label>}
        {account && historyEnabled && <p className="assistant-note">Yazdığın soru ve asistanın yanıtı hesabına kaydedilir. Ölçüm özeti kullanıldıktan sonra bu sohbetteki yeni mesajlar hesaba kaydedilmez.</p>}
        <p className="assistant-note">Soru ve sohbet bağlamı Cloudflare Workers AI’ya gider. İsim, kimlik veya iletişim bilgisi yazma.</p>
        {pending
          ? <button type="button" className="hud-button" onClick={stopAnswer}>Yanıtı durdur</button>
          : <button className="hud-button primary" disabled={saving || Boolean(unsaved) || !draft.trim()}><Send size={15} /> Gönder</button>}
      </form> : <p role="status">Asistan bağlantısı henüz yapılandırılmadı. Vaka kaynaklarını klinik açıklamanın altında bulabilirsin.</p>}
      </>}
    </div>}
    </section>
  </>;
}
