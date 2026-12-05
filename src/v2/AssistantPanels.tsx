import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react';
import { Activity, ArrowUpRight, ChevronDown, Send, Terminal, X } from 'lucide-react';
import { askAssistant, assistantEnabled, type AssistantAnswer, type AssistantMessage, type TelemetrySummary } from './assistantClient';
import { findCaseScene, findFocusedScene, readSceneLink } from './scenePresets';
import { declinesScene, findDiseaseMentions } from './caseMatching';
import './assistant.css';

const emergencySource = 'https://orduiasb.saglik.gov.tr/TR-178704/112-acil-yardim-hangi-durumlarda-aranmali.html';
const labels = { bpm: 'Nabız', activityBpm: 'Etkinlik nabzı', systolic: 'Sistolik', diastolic: 'Diyastolik', spo2: 'SpO₂', hrv: 'HRV' };
const units = { bpm: 'atım/dk', activityBpm: 'atım/dk', systolic: 'mmHg', diastolic: 'mmHg', spo2: '%', hrv: 'ms' };
const number = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });

function Answer({ answer }: { answer: AssistantAnswer }) {
  const scene = readSceneLink(answer.scene);
  const chars = Array.from(answer.text);
  const inline = answer.sources.map((source, index) => ({ ...source, index }))
    .filter(source => typeof source.end === 'number' && source.end > 0 && source.end <= chars.length)
    .sort((first, second) => first.end! - second.end!);
  let cursor = 0;
  return <>
    <p className="assistant-answer">
      {inline.map(({ end, index, url, title }) => {
        const excerpt = chars.slice(cursor, end).join('');
        cursor = end!;
        return <Fragment key={index}>{excerpt}<a className="assistant-citation" href={url} title={title}
          aria-label={'Kaynak ' + (index + 1) + ' · ' + title} target="_blank" rel="noreferrer">[{index + 1}]</a></Fragment>;
      })}
      {chars.slice(cursor).join('')}
    </p>
    {scene && <a className="motion-button" href={scene.href}>
      {scene.title} <ArrowUpRight size={14} /></a>}
    {answer.sources.length > 0 && <ul className="assistant-sources" aria-label="Yanıt kaynakları">
      {answer.sources.map(({ title, url }, index) => <li key={url + index}><a href={url} target="_blank" rel="noreferrer">
        {index + 1}. {title} <ArrowUpRight size={13} /></a></li>)}
    </ul>}
    {answer.model && <small className="assistant-note" title={answer.model}>
      {answer.model === '@cf/meta/llama-3.3-70b-instruct-fp8-fast' ? 'Meta Llama 3.3 70B · Cloudflare Workers AI' : answer.model}
    </small>}
  </>;
}

export function TelemetryReview({ summary, automatic, hidden }: { summary: TelemetrySummary; automatic: boolean; hidden: boolean }) {
  const [attempt, setAttempt] = useState(automatic ? 1 : 0);
  const [answer, setAnswer] = useState<AssistantAnswer>();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(automatic && assistantEnabled && summary.metrics.length > 0);
  useEffect(() => {
    if (!attempt || !assistantEnabled || !summary.metrics.length) return;
    const controller = new AbortController();
    const start = window.setTimeout(() => {
      askAssistant({ kind: 'review', telemetry: summary }, controller.signal)
        .then(data => { if (!controller.signal.aborted) setAnswer(data); })
        .catch(failure => { if (!controller.signal.aborted) setError((failure as Error).message); })
        .finally(() => { if (!controller.signal.aborted) setPending(false); });
    }, 0);
    return () => { window.clearTimeout(start); controller.abort(); };
  }, [attempt, summary]);
  return <section hidden={hidden} className="hud-panel review-panel" aria-labelledby="telemetry-review-title">
    <div className="panel-strip"><h2 id="telemetry-review-title"><Activity size={16} /> Dolaşımsal ön değerlendirme</h2></div>
    <div className="assistant-body">
      {!!summary.metrics.length && <dl className="review-metrics" aria-label="Ölçüm aralıkları">
        {summary.metrics.map(metric => <div key={metric.channel}><dt>{labels[metric.channel]}</dt>
          <dd>{number.format(metric.min)}{metric.min !== metric.max && '–' + number.format(metric.max)} {units[metric.channel]}</dd></div>)}
      </dl>}
      <div aria-live="polite" aria-busy={pending}>
        {pending && <Thinking label="Ölçüm özeti değerlendiriliyor…" />}
        {error && <p role="alert">{error}</p>}
        {answer && <Answer answer={answer} />}
      </div>
      {!summary.metrics.length ? <p>Bu dosyada değerlendirilebilecek nabız, tansiyon, SpO₂ veya HRV özeti yok.</p>
        : !assistantEnabled ? <p>Yerel ölçüm özeti hazır. Yapay zekâ bağlantısı henüz yapılandırılmadı.</p>
        : !pending && !answer && <><p>Onayladığında yalnızca ölçüm özeti Cloudflare Workers AI’ya gönderilir.</p>
          <button className="motion-button" onClick={() => { setPending(true); setError(''); setAttempt(value => value + 1); }}>
            {error ? 'Tekrar dene' : 'Özeti gönder ve değerlendir'} <ArrowUpRight size={15} />
          </button></>}
    </div>
  </section>;
}

type Turn = {
  question: string;
  answer: AssistantAnswer;
  navigation?: { href: string; from: string };
};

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

export function AssistantTerminal({ caseId, caseName, telemetry, launch }: {
  caseId?: string; caseName?: string; telemetry?: TelemetrySummary; launch: number;
}) {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [share, setShare] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const controller = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const firstLaunch = useRef(launch);
  const attached = Boolean(share && telemetry?.metrics.length);
  const navigation = turns.at(-1)?.navigation;
  useEffect(() => {
    if (launch && launch !== firstLaunch.current) {
      setOpen(true);
      requestAnimationFrame(() => (input.current ?? toggle.current)?.focus());
    }
  }, [launch]);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [turns, pending]);
  useEffect(() => {
    if (!navigation) return;
    let nextFrame = 0;
    // Let the browser paint the answer before switching the atlas scene.
    const firstFrame = requestAnimationFrame(() => {
      nextFrame = requestAnimationFrame(() => {
        if (!controller.current && window.location.hash === navigation.from) openAtlasScene(navigation.href);
      });
    });
    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(nextFrame);
    };
  }, [navigation]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = draft.trim();
    if (!assistantEnabled || !question || controller.current) return;
    const request = new AbortController();
    const routeAtSend = window.location.hash;
    const mentions = findDiseaseMentions(question);
    const localScene = declinesScene(question) ? undefined :
      mentions.length === 1 ? findCaseScene(mentions[0].id, question) :
        !mentions.length && caseId ? findFocusedScene(caseId, question) : undefined;
    controller.current = request;
    setError('');
    setPending(true);
    const messages: AssistantMessage[] = turns.slice(-3).flatMap(turn => [
      { role: 'user', content: turn.question },
      { role: 'assistant', content: turn.answer.text.slice(0, 2600) },
    ]);
    messages.push({ role: 'user', content: question });
    try {
      const answer = await askAssistant({
        kind: 'chat', caseId, messages,
        ...(attached && telemetry ? { telemetry } : {}),
      }, request.signal);
      if (request.signal.aborted) return;
      const scene = localScene ?? readSceneLink(answer.scene);
      const navigation = scene && window.location.hash === routeAtSend
        ? { href: scene.href, from: routeAtSend }
        : undefined;
      setTurns(previous => [...previous, { question, answer, navigation }].slice(-12));
      setDraft('');
    } catch (failure) {
      if (!request.signal.aborted) setError((failure as Error).message);
    } finally {
      if (!request.signal.aborted) {
        setPending(false);
        controller.current = null;
      }
    }
  }

  return <section className="hud-panel assistant-terminal" aria-labelledby="assistant-title" id="assistant-terminal" data-open={open}
    onKeyDown={event => {
      if (event.key !== 'Escape' || !open) return;
      setOpen(false);
      toggle.current?.focus();
    }}>
    <button ref={toggle} type="button" className="assistant-toggle" aria-expanded={open} aria-controls="assistant-panel"
      onClick={() => setOpen(value => !value)}>
      <Terminal size={17} /><span id="assistant-title">Sağlık Asistanı</span>{open ? <X size={16} /> : <ChevronDown size={16} />}
    </button>
    {open && <div id="assistant-panel" className="assistant-body">
      {caseName && <p className="assistant-context">Açık vaka · <strong>{caseName}</strong></p>}
      <p className="assistant-safety">Bilgi amaçlıdır. Acil bir durumda <a href={emergencySource} target="_blank" rel="noreferrer">Türkiye’de 112’yi ara</a>.</p>
      <div className="assistant-log" ref={log} role="log" aria-label="Asistan konuşması">
        {turns.map(({ question, answer }, index) => <div className="assistant-turn" key={index}><p className="assistant-question">{question}</p><Answer answer={answer} /></div>)}
        {pending && <div className="assistant-turn">
          <p className="assistant-question">{draft.trim()}</p>
          <Thinking />
        </div>}
      </div>
      {error && <p role="alert">{error}</p>}
      {assistantEnabled ? <form className="assistant-form" onSubmit={send}>
        {caseName && !turns.length && <button type="button" className="motion-button" onClick={() => {
          setDraft('Bu hastalığın nasıl geliştiğini, belirtilerini ve tanı sürecini adım adım anlatır mısın?');
          input.current?.focus();
        }}>Bu vakayı açıkla <ArrowUpRight size={14} /></button>}
        <label htmlFor="assistant-question">Sorunu yaz</label>
        <textarea id="assistant-question" ref={input} rows={2} maxLength={1200} required disabled={pending}
          value={draft} onChange={event => setDraft(event.target.value)} placeholder={caseName ? 'Bu hastalık modelinde ne oluyor?' : 'Bir hastalık, belirti veya test hakkında sor…'} />
        {!!telemetry?.metrics.length && <label className="assistant-option"><input type="checkbox" checked={share} disabled={pending}
          onChange={event => setShare(event.target.checked)} /> Ölçüm özetini bu sohbete ekle</label>}
        <p className="assistant-note">Soru ve sohbet bağlamı Cloudflare Workers AI’ya gider. İsim, kimlik veya iletişim bilgisi yazma.</p>
        <button className="hud-button primary" disabled={pending || !draft.trim()}><Send size={15} /> Gönder</button>
      </form> : <p role="status">Asistan bağlantısı henüz yapılandırılmadı. Vaka kaynaklarını klinik açıklamanın altında bulabilirsin.</p>}
    </div>}
  </section>;
}
