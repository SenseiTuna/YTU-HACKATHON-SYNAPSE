import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { BookOpen, Box, ChevronLeft, ChevronRight, FileUp, Layers3, ShieldCheck, Watch } from 'lucide-react';
import type { CaseId } from './atlas/data';
import { catalog, getLessonsForSystem, systemName, systemOrder, type CatalogEntry } from './catalog';
import { usePulseRecord } from './pulse/usePulseRecord';
import { formatMeasurementTime } from './pulse/pulseData';
import { AnatomyStage } from './components/AnatomyStage';
import { CaseLibrary, LessonDirectory } from './components/CaseLibrary';
import { GuideDialog, ImportDialog } from './components/Dialogs';
import { RecordFeedback, RecordPanel } from './components/RecordPanel';
import { SiteHeader } from './components/SiteHeader';

const AtlasPanel = lazy(() => import('./atlas/AtlasPanel'));
const SystemLesson = lazy(() => import('./lessons/SystemLesson'));

function subscribeRoute(notify: () => void) {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
}
function getHash() { return window.location.hash; }

function AtlasWorkspace({ entry }: { entry: CatalogEntry }) {
  const [showModel, setShowModel] = useState(false);
  const cardiac = entry.system === 'circulatory';
  return (
    <>
      <a className="back-link" href={`#atlas/sistem/${entry.system}`}><ChevronLeft size={16} />Hastalık Atlası</a>
      <div className="page-heading lesson-heading">
        <div><h1>{entry.name}</h1><p>{systemName(entry.system)} <span className="lesson-divider" aria-hidden="true" /> {entry.structure}</p></div>
        <div className="atlas-view-switch" role="group" aria-label="Atlas görünümü">
          <button aria-pressed={!showModel} onClick={() => setShowModel(false)}><Layers3 size={16} />{cardiac ? 'Kapak kesiti' : 'Şematik ders'}</button>
          <button aria-pressed={showModel} onClick={() => setShowModel(true)}><Box size={16} />3B anatomi</button>
        </div>
      </div>
      <div hidden={showModel}>
        <Suspense fallback={<p className="loading-line">Vaka yükleniyor…</p>}>
          {cardiac
            ? <AtlasPanel initialCase={entry.id as CaseId} onCaseChange={(id) => { window.location.hash = 'atlas/' + id; }} />
            : <SystemLesson lessonId={entry.id} />}
        </Suspense>
      </div>
      {showModel && <div className="workspace-grid anatomy-lesson">
        <AnatomyStage bpm={null} educational initialSystem={entry.system} onOpenSystem={(id) => {
          setShowModel(false); window.location.hash = 'atlas/' + getLessonsForSystem(id)[0].id;
        }} />
        <section className="lesson-inset"><BookOpen size={24} />
          <h2>{systemName(entry.system)}</h2><p>Modeli döndürerek yapının vücuttaki konumunu incele. Şematik kesitte normal işleyişi seçtiğin vakayla karşılaştırabilirsin.</p>
          <button className="primary-btn" onClick={() => setShowModel(false)}>Derse dön<ChevronRight size={16} /></button>
        </section>
      </div>}
    </>
  );
}

export default function App() {
  const hash = useSyncExternalStore(subscribeRoute, getHash);
  const [page, lessonParam, systemParam] = hash.slice(1).split('/');
  const screen = page === 'atlas' ? 'atlas' : 'pulse';
  const entry = catalog.find((item) => item.id === lessonParam);
  const system = lessonParam === 'sistem' ? systemOrder.find((id) => id === systemParam) : undefined;
  const [dialog, setDialog] = useState<'guide' | 'import' | null>(null);
  const pulse = usePulseRecord();

  useEffect(() => {
    document.title = `${screen === 'pulse' ? 'Anatomi laboratuvarı' : entry?.name ?? 'Hastalık Atlası'} | Vitruvian`;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [screen, entry, system]);

  return (
    <>
      <a className="skip-link" href="#main" onClick={(event) => {
        event.preventDefault(); document.getElementById('main')?.focus();
      }}>İçeriğe geç</a>
      <SiteHeader screen={screen} openGuide={() => setDialog('guide')} />
      <main id="main" tabIndex={-1} className="page">
        {screen === 'pulse' ? <>
          <div className="page-heading">
            <div><h1>Anatomi laboratuvarı</h1><p>Modelde bir organ seçerek dersini aç veya nabız kaydını kalp üzerinde izle.</p></div>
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
        </> : entry ? <AtlasWorkspace entry={entry} /> : <LessonDirectory system={system} />}
        <footer className="page-footer"><span><ShieldCheck size={15} />Eğitim amaçlı anatomi ve fizyoloji modeli</span>
          <button onClick={() => setDialog('guide')}><BookOpen size={15} />Ders kaynakları</button>
        </footer>
      </main>
      {dialog === 'guide' && <GuideDialog onClose={() => setDialog(null)} />}
      {dialog === 'import' && <ImportDialog pulse={pulse} onClose={() => setDialog(null)} />}
    </>
  );
}
