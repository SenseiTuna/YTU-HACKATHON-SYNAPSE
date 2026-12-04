import { Activity, Check, CircleAlert, Clock3, FlaskConical, Footprints, Heart, Pause, Play, RotateCcw, Timer, Wind, X } from 'lucide-react';
import { PulseChart } from '../pulse/PulseChart';
import { formatMeasurementTime, formatPulseTime } from '../pulse/pulseData';
import type { usePulseRecord } from '../pulse/usePulseRecord';

export type PulseState = ReturnType<typeof usePulseRecord>;
const clock = new Intl.DateTimeFormat('tr-TR', {
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'UTC',
});
const phaseIcons = [Wind, Footprints, RotateCcw];

export function RecordFeedback({ pulse }: { pulse: PulseState }) {
  const feedback = pulse.importFeedback;
  if (!feedback) return null;
  return (
    <div className={`notice ${feedback.kind}`} role={feedback.kind === 'error' ? 'alert' : 'status'}>
      {feedback.kind === 'success' ? <Check size={17} /> : <CircleAlert size={17} />}
      <span>{feedback.message}</span>
      <button aria-label="Bildirimi kapat" onClick={pulse.clearImportFeedback}><X size={15} /></button>
    </div>
  );
}

export function RecordPanel({ pulse }: { pulse: PulseState }) {
  const { record, selectedMeasurement, elapsed, duration, playing } = pulse;
  const last = record.measurements[record.measurements.length - 1];
  return (
    <section className="record-panel" aria-labelledby="record-title">
      <div className="record-topline">
        <div className="panel-title"><Activity size={21} /><h2 id="record-title">Benim Nabzım</h2></div>
        <span className="source-badge">
          {record.source === 'demo' ? <FlaskConical size={13} /> : <Check size={13} />}{record.label}
        </span>
      </div>
      <div className="measurement">
        <div>
          <span className="quiet-label">Seçili nabız</span>
          <div className="bpm-line">
            <strong data-testid="selected-bpm">{selectedMeasurement?.bpm.toLocaleString('tr-TR') ?? '—'}</strong>
            <span>BPM</span><Heart className="reading-heart" size={19} strokeWidth={2} />
          </div>
        </div>
        <div className="measurement-time">
          <span className="quiet-label"><Clock3 size={14} />Ölçüm zamanı</span>
          {selectedMeasurement ? <time dateTime={selectedMeasurement.timestamp}
            title={formatMeasurementTime(selectedMeasurement.timestamp)}>
            {clock.format(new Date(selectedMeasurement.timestamp))} <small>UTC</small>
          </time> : <strong>Ölçüm yok</strong>}
        </div>
      </div>
      {pulse.selectedGap && <p className="gap-message">Seçilen aralıkta ölçüm yok.</p>}
      <div className="chart-wrap">
        <h3 className="sr-only">Nabız grafiği</h3>
        <PulseChart record={record} selectedTime={pulse.selectedTime} onSeek={pulse.seek} />
      </div>
      {record.phases.length > 0 && <div className="phase-legend" role="group" aria-label="Kayıt bölümleri">
        {record.phases.map((phase, index) => {
          const Icon = phaseIcons[index];
          const selected = elapsed >= phase.start && (elapsed < phase.end || index === record.phases.length - 1);
          return <button key={phase.start} onClick={() => pulse.seek(phase.start)} className={`phase-${index}`}
            aria-pressed={selected} aria-label={phase.label} title={`${phase.label}, ${formatPulseTime(phase.start)} ile ${formatPulseTime(phase.end)} arası`}>
            <Icon size={14} /><span>{phase.label}<small>{formatPulseTime(phase.start)} - {formatPulseTime(phase.end)}</small></span>
          </button>;
        })}
      </div>}
      <div className="playback">
        <button className="play-key" onClick={pulse.toggle} disabled={!duration}
          aria-label={playing ? 'Kaydı duraklat' : 'Kaydı oynat'} title={playing ? 'Kaydı duraklat' : 'Kaydı oynat'}>
          {playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
        </button>
        <div className="playback-time"><strong>{formatPulseTime(elapsed)}</strong><span>/ {formatPulseTime(duration)}</span></div>
        <input type="range" min="0" max={duration || 1} value={elapsed} step="any" disabled={!duration}
          aria-label="Kayıt zaman çizgisi" aria-valuetext={formatPulseTime(elapsed)}
          style={{ '--progress': `${duration ? elapsed / duration * 100 : 0}%` } as React.CSSProperties}
          onChange={(event) => pulse.seek(Number(event.target.value))} />
      </div>
      <div className="record-end"><span><Timer size={14} />Son ölçüm</span>
        <time dateTime={last.timestamp}>{formatMeasurementTime(last.timestamp)}</time>
      </div>
    </section>
  );
}
