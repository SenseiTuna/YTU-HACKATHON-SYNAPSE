import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { BookOpen, Box, ChevronLeft, FileUp, Layers3, ShieldCheck, Watch } from 'lucide-react';
import { cases, type AtlasCase } from './atlas/data';
import { usePulseRecord } from './pulse/usePulseRecord';
import { formatMeasurementTime } from './pulse/pulseData';
import { AnatomyStage } from './components/AnatomyStage';
import { CaseLibrary, CaseDirectory } from './components/CaseLibrary';
import { GuideDialog, ImportDialog, SourcesDialog } from './components/Dialogs';
import { RecordFeedback, RecordPanel } from './components/RecordPanel';
import { SiteHeader } from './components/SiteHeader';

const AtlasPanel = lazy(() => import('./atlas/AtlasPanel'));

function subscribeRoute(notify: () => void) {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
}
function getHash() { return window.location.hash; }

function AtlasWorkspace({ entry }: { entry: AtlasCase }) {
  const [showModel, setShowModel] = useState(true);
  return (
    <>
      <a className="back-link" href="#atlas"><ChevronLeft size={16} />Hastalık Atlası</a>
      <div className="page-heading case-heading">
        <div><h1>{entry.name}</h1><p>Dolaşım sistemi <span className="case-divider" aria-hidden="true" /> {entry.structure}</p></div>
        <div className="atlas-view-switch" role="group" aria-label="Atlas görünümü">
          <button aria-pressed={showModel} onClick={() => setShowModel(true)}><Box size={16} />3B hologram</button>
          <button aria-pressed={!showModel} onClick={() => setShowModel(false)}><Layers3 size={16} />Şematik kesit</button>
        </div>
      </div>
      <Suspense fallback={<p className="loading-line">Vaka yükleniyor…</p>}>
        <AtlasPanel initialCase={entry.id} showModel={showModel}
          onCaseChange={(id) => { window.location.hash = 'atlas/' + id; }} />
      </Suspense>
    </>
  );
}

export default function App() {
  const hash = useSyncExternalStore(subscribeRoute, getHash);
  const [page, caseParam] = hash.slice(1).split('/');
  const screen = page === 'atlas' ? 'atlas' : 'pulse';
  const entry = cases.find((item) => item.id === caseParam);
  const [dialog, setDialog] = useState<'guide' | 'import' | 'sources' | null>(null);
  const pulse = usePulseRecord();

  useEffect(() => {
    document.title = `${screen === 'pulse' ? 'Dolaşım görünümü' : entry?.name ?? 'Hastalık Atlası'} | Vitruvian`;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [screen, entry]);

  return (
    <>
      <a className="skip-link" href="#main" onClick={(event) => {
        event.preventDefault(); document.getElementById('main')?.focus();
      }}>İçeriğe geç</a>
      <SiteHeader screen={screen} openGuide={() => setDialog('guide')} />
      <main id="main" tabIndex={-1} className="page">
        {screen === 'pulse' ? <>
          <div className="page-heading">
            <div><h1>Dolaşım görünümü</h1><p>Nabız kaydını izle veya kalbi seçerek odacıkları ve kapakları incele.</p></div>
            <div className="heading-actions">
              <div className="watch-status"><Watch size={17} /><span>{pulse.live.connected ? 'Saat bağlı'
                : pulse.live.lastMeasurement ? 'Saat bağlantısı kesildi' : 'Saat bağlı değil'}</span>
              </div>
              <button className="primary-btn" onClick={() => {
                pulse.clearImportFeedback(); setDialog('import');
              }}><FileUp size={17} />Kayıt yükle</button>
            </div>
          </div>
          {pulse.live.lastMeasurement && <p className="watch-last">
            Saatin son ölçümü <time dateTime={pulse.live.lastMeasurement.timestamp}>{formatMeasurementTime(pulse.live.lastMeasurement.timestamp)}</time>
            {' — '}{pulse.live.lastMeasurement.bpm} BPM
          </p>}
          {dialog !== 'import' && <RecordFeedback pulse={pulse} />}
          <div className="workspace-grid">
            <AnatomyStage bpm={pulse.selectedMeasurement?.bpm ?? null} />
            <RecordPanel pulse={pulse} />
          </div>
          <CaseLibrary />
        </> : entry ? <AtlasWorkspace entry={entry} /> : <CaseDirectory />}
        <footer className="page-footer">
          {screen === 'pulse' && <span><ShieldCheck size={15} />Nabız dosyaları bu cihazda işlenir.</span>}
          <button onClick={() => setDialog('sources')}><BookOpen size={15} />Anatomi kaynakları</button>
        </footer>
      </main>
      {dialog === 'guide' && <GuideDialog onClose={() => setDialog(null)} />}
      {dialog === 'sources' && <SourcesDialog onClose={() => setDialog(null)} />}
      {dialog === 'import' && <ImportDialog pulse={pulse} onClose={() => setDialog(null)} />}
    </>
  );
}
