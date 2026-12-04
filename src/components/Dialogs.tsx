import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Activity, BookOpen, Check, Download, ExternalLink, FileUp, FolderOpen, Layers3, ShieldCheck, X } from 'lucide-react';
import { cardiacCycleSource, cases, heartAnatomySource } from '../atlas/data';
import { RecordFeedback, type PulseState } from './RecordPanel';

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement;
    element?.showModal();
    return () => {
      element?.close();
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, []);
  return (
    <dialog ref={dialog} className="dialog" aria-labelledby="dialog-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === dialog.current) onClose(); }}>
      <div className="dialog-body">
        <div className="dialog-title"><h2 id="dialog-title">{title}</h2>
          <button className="icon-button" aria-label="Kapat" onClick={onClose}><X size={19} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function ImportDialog({ pulse, onClose }: { pulse: PulseState; onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  async function load(file?: File) {
    if (!file || loading) return;
    setLoading(true);
    const loaded = await pulse.importFile(file);
    setLoading(false);
    if (loaded) onClose();
  }
  return (
    <Dialog title="Nabız kaydı yükle" onClose={onClose}>
      <p>CSV veya JSON biçimindeki zaman damgalı nabız ölçümlerini aç.</p>
      <div className={`drop-area${dragging ? ' drag-over' : ''}`}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => { event.preventDefault(); setDragging(false); void load(event.dataTransfer.files[0]); }}>
        <FileUp size={29} /><strong>Dosyanı buraya bırak</strong>
        <button className="primary-btn" disabled={loading} onClick={() => input.current?.click()}><FolderOpen size={17} />
          {loading ? 'Dosya okunuyor…' : 'Dosya seç'}
        </button>
        <input ref={input} type="file" accept=".csv,.json,text/csv,application/json" aria-label="Nabız kayıt dosyası"
          className="sr-only" tabIndex={-1} onChange={(event) => {
            void load(event.currentTarget.files?.[0]);
            event.currentTarget.value = '';
          }} />
      </div>
      {pulse.importFeedback?.kind === 'error' && <RecordFeedback pulse={pulse} />}
      <div className="format-example">
        <div><strong>CSV biçimi</strong><a download="ornek-nabiz.csv" href="./ornek-nabiz.csv"><Download size={14} />Örneği indir</a></div>
        <pre>timestamp,bpm{'\n'}2026-12-04T12:00:00Z,78</pre>
        <p>JSON için aynı iki alanı içeren nesneleri bir diziye yerleştir.</p>
      </div>
      <div className="privacy-note"><ShieldCheck size={17} />Dosya yalnızca bu tarayıcıda işlenir.</div>
      {pulse.record.source === 'file' && <button className="secondary-btn restore-demo" onClick={() => {
        pulse.resetDemo(); onClose();
      }}>Sentetik örneği aç</button>}
    </Dialog>
  );
}

function AnatomySources() {
  const references = [heartAnatomySource, cardiacCycleSource, ...cases.map((item) => item.source)];
  return (
    <ul className="source-list">{references.map((source) => <li key={source.url}>
      <a href={source.url} target="_blank" rel="noreferrer">{source.label}<ExternalLink size={13} /></a>
    </li>)}</ul>
  );
}

export function SourcesDialog({ onClose }: { onClose: () => void }) {
  return <Dialog title="Anatomi kaynakları" onClose={onClose}><AnatomySources /></Dialog>;
}

export function GuideDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Görüntüleme rehberi" onClose={onClose}>
      <div className="guide-section"><Layers3 /><div><h3>Kalbi içeriden incele</h3>
        <p>Tam vücut hologramındaki kalbi seç. Saydam modelde odacıkları incele. Tekerlekle yaklaşabilir, sürükleyerek kalbi döndürebilirsin.</p>
      </div></div>
      <div className="guide-section"><Activity /><div><h3>Nabzı modelde izle</h3>
        <p>Grafikte bir ana dokun veya bir kayıt bölümü seç. Kalp, o ölçümün BPM değerinde atar. Modelin altındaki Atım düğmesi hareketi duraklatır.</p>
      </div></div>
      <div className="guide-section"><Layers3 /><div><h3>Vaka ve evreyi karşılaştır</h3>
        <p>Hastalık Atlası’nda bir vaka aç. Dolum veya Pompalama düğmesi o evreyi sabitler. Şematik kesitte aynı evredeki normal kalple karşılaştırabilir, oynat düğmesiyle döngüyü sürdürebilirsin.</p>
      </div></div>
      <div className="guide-section"><BookOpen /><div><h3>Anatomi kaynakları</h3>
        <AnatomySources />
      </div></div>
      <p className="guide-keys">Klavyede Tab ile aracı seç. Modelde yön tuşları kamerayı, grafikte yön tuşları zamanı değiştirir.</p>
      <p>Üç boyutlu anatomi modelleri ve şematik kesitler Vitruvian için özgün olarak çizildi.</p>
      <button className="primary-btn" onClick={onClose}><Check size={16} />Anladım</button>
    </Dialog>
  );
}
