import { useEffect, useRef } from 'react';
import { Activity, ArrowDownRight, Gauge, HeartPulse, Waves } from 'lucide-react';
import { profiles, pulsePressure, type TelemetrySample } from './telemetry';
import { formatLocale, formatPercent } from './locale';

export const number = new Intl.NumberFormat(formatLocale, { maximumFractionDigits: 1 });

function demoTrace(bpm: number) {
  const beatLength = 180 * 68 / bpm;
  const wave = (at: number, center: number, width: number) => Math.exp(-Math.pow((at - center) / width, 2));
  return Array.from({ length: 530 }, (_, x) => {
    const at = x % beatLength / beatLength;
    const current = 5 * wave(at, .17, .047) - 6 * wave(at, .35, .017) + 37 * wave(at, .392, .016)
      - 12 * wave(at, .432, .019) + 11 * wave(at, .65, .063);
    return (x ? 'L' : 'M') + x + ' ' + (67 - current).toFixed(2);
  }).join(' ');
}

type ChartPoint = { x: number; y: number };
function recordedTrace(samples: TelemetrySample[], selected: number, electrical: boolean) {
  const last = electrical ? Math.min(samples.length, selected + 1) : samples.length;
  const available = samples.slice(electrical ? Math.max(0, last - 400) : 0, last);
  const valid = available.flatMap((sample, index) => {
    const y = electrical ? sample.ecg : sample.bpm;
    return y === undefined ? [] : [{ x: Date.parse(sample.timestamp), y, index }];
  });
  if (valid.length === 0) return { path: '', points: [] as ChartPoint[], cursor: null };
  const minimum = valid.reduce((value, point) => Math.min(value, point.y), Infinity);
  const maximum = valid.reduce((value, point) => Math.max(value, point.y), -Infinity);
  const start = Date.parse(available[0].timestamp);
  const span = Date.parse(available[available.length - 1].timestamp) - start;
  const xAt = (time: number) => span ? 9 + (time - start) * 306 / span : 162;
  const points = valid.map(({ x, y }) => ({ x: xAt(x), y: maximum === minimum ? 54 : 93 - (y - minimum) * 76 / (maximum - minimum) }));
  const intervals = valid.slice(1).map((point, i) => point.x - valid[i].x).sort((a, b) => a - b);
  const expected = intervals[Math.floor((intervals.length - 1) / 2)] ?? 1000;
  const path = points.map(({ x, y }, index) => {
    const continuous = index > 0 && valid[index].x - valid[index - 1].x <= expected * 3;
    return (continuous ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2);
  }).join(' ');
  return { path, points, cursor: xAt(Date.parse(samples[selected].timestamp)) };
}

function Waveform({ samples, position, bpm, moving }: { samples: TelemetrySample[]; position: number; bpm?: number; moving: boolean }) {
  const line = useRef<SVGPathElement>(null);
  const playhead = useRef(0);
  const demo = samples.length === 0;
  const electrical = !demo && samples.some(({ ecg }) => ecg !== undefined);
  const reading = demo ? null : recordedTrace(samples, position, electrical);

  useEffect(() => {
    if (!demo || !bpm || !moving) return;
    const period = 180 * 68 / bpm;
    let last: number | null = null;
    let frame: number;
    const draw = (now: number) => {
      if (last !== null && !document.hidden) playhead.current = (playhead.current + Math.min(now - last, 50) * (180 * 68 / 60_000)) % period;
      line.current?.setAttribute('transform', 'translate(' + (-playhead.current) + ' 0)');
      last = now;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [bpm, demo, moving]);

  const label = demo ? 'Sentetik EKG dalgası' : electrical ? 'Kayıtlı EKG' : 'Nabız zaman serisi';
  return (
    <div className="signal">
      <div className="signal-title"><span><Activity size={15} />{label}</span><span>{demo ? 'Şematik sinyal' : electrical ? 'mV' : 'atım/dk'}</span></div>
      <svg className="signal-chart" viewBox="0 0 324 110" preserveAspectRatio="none" role="img" aria-label={label}>
        <path d="M0 27H324 M0 54H324 M0 81H324 M54 0V110 M108 0V110 M162 0V110 M216 0V110 M270 0V110" className="signal-grid" />
        {demo && <path ref={line} d={demoTrace(bpm ?? 68)} className="signal-line" />}
        {reading && <>
          <path d={reading.path} className="signal-line" />
          {reading.points.length <= 24 && reading.points.map(({ x, y }, index) => <circle cx={x} cy={y} r="2" key={index} className="signal-dot" />)}
          {reading.cursor !== null && <line x1={reading.cursor} x2={reading.cursor} y1="0" y2="110" className="signal-cursor" />}
        </>}
      </svg>
      {reading && !reading.path && <span className="signal-empty">Bu aralıkta kanal örneği yok</span>}
    </div>
  );
}

export function TelemetryPanel({ profile, setProfile, samples, cursor, setCursor, moving, restoreRecord }: {
  profile: number; setProfile: (index: number) => void; samples: TelemetrySample[]; cursor: number;
  setCursor: (index: number) => void; moving: boolean; restoreRecord?: () => void;
}) {
  const demo = samples.length === 0;
  const reference = profiles[profile];
  const current = demo ? reference : samples[cursor];
  const delta = reference.bpm - profiles[0].bpm;
  const pressure = pulsePressure(current);
  const bpmValues = demo ? [] : samples.slice(0, cursor + 1).flatMap(({ bpm }) => bpm === undefined ? [] : [bpm]);
  const range = bpmValues.reduce(({ low, high }, bpm) => ({ low: Math.min(low, bpm), high: Math.max(high, bpm) }), { low: Infinity, high: -Infinity });
  return <div className="hud-side hud-data">
    <section className="hud-panel">
      <div className="panel-strip"><h2><HeartPulse size={16} /> Biyometrik akış</h2><span className={demo ? 'tag-demo' : 'tag-record'}>{demo ? 'Sentetik profil' : 'Dosya kaydı'}</span></div>
      <div className="hero-metric">
        <span>{demo ? 'Anlık nabız' : 'bpmKind' in current && current.bpmKind ? 'Etkinlikte ortalama nabız' : 'Kayıtlı nabız'}</span>
        <strong data-testid="bpm">{current.bpm === undefined ? '—' : number.format(current.bpm)} <small>atım/dk</small></strong>
        <span className="beat-icon" aria-hidden="true"><Activity size={52} strokeWidth={1} /></span>
      </div>
      <Waveform samples={samples} position={cursor} bpm={current.bpm} moving={moving} />
      {!demo && <label className="record-scrub">Ölçüm zamanı
        <time dateTime={samples[cursor].timestamp}>{new Date(samples[cursor].timestamp).toLocaleString(formatLocale)}</time>
        <input type="range" min={0} max={samples.length - 1} value={cursor} disabled={samples.length < 2}
          onChange={(event) => setCursor(Number(event.target.value))} />
      </label>}
      <dl className="telemetry-grid">
        <div><dt>Kan basıncı <small>NIBP</small></dt><dd data-testid="nibp">{current.systolic !== undefined && current.diastolic !== undefined ? number.format(current.systolic) + '/' + number.format(current.diastolic) : '—'} <small>mmHg</small></dd></div>
        <div><dt>Oksijen satürasyonu <small>SpO₂</small></dt><dd>{current.spo2 === undefined ? '—' : formatPercent(current.spo2)}</dd></div>
        <div><dt>Atım değişkenliği <small>HRV</small></dt><dd>{current.hrv === undefined ? '—' : number.format(current.hrv)} <small>ms</small></dd></div>
        <div><dt>Damar direnci <small>SVR</small></dt><dd>{current.resistance === undefined ? '—' : number.format(current.resistance)} <small>dyn·s/cm⁵</small></dd></div>
      </dl>
    </section>

    <section className="hud-panel">
      <div className="panel-strip"><h2><Gauge size={16} /> Telemetri profilleri</h2><span>Simülasyon</span></div>
      <div className="profile-list">
        {profiles.map((item, index) => <button key={item.title} type="button" aria-pressed={demo && profile === index} onClick={() => setProfile(index)}>
          <span className="profile-id">0{index + 1}</span><span>{item.title}</span><strong>{item.bpm} <small>atım/dk</small></strong>
        </button>)}
        {restoreRecord && <button type="button" onClick={restoreRecord}><ArrowDownRight size={14} /><span>Dosya kaydına dön</span></button>}
      </div>
    </section>

    <section className={'hud-panel report' + (demo && profile > 0 ? ' report-warm' : '')}>
      <div className="panel-strip"><h2><Waves size={16} /> Hemodinamik geri bildirim</h2></div>
      <div className="report-body">
        <strong><ArrowDownRight size={16} />{demo ? reference.title : 'Ölçüm özeti'}</strong>
        <p>{demo ? reference.note : bpmValues.length
          ? 'Seçili ana kadarki nabız aralığı ' + number.format(range.low) + '–' + number.format(range.high) + ' atım/dk.'
          : 'Seçili ana kadar nabız verisi kaydedilmemiş.'}</p>
        <div className="report-metrics">
          {demo && <span>Referansa göre <b>{delta > 0 ? '+' : ''}{delta} atım/dk</b></span>}
          {pressure !== null && <span>Nabız basıncı <b>{number.format(pressure)} mmHg</b></span>}
          {!demo && <span>Ölçüm <b>{cursor + 1}/{samples.length}</b></span>}
        </div>
      </div>
    </section>
  </div>;
}
