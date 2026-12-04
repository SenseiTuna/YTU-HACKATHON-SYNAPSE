import { useState } from 'react';
import { BookOpen, ChevronRight, Search, X } from 'lucide-react';
import type { CaseId } from '../atlas/data';
import type { GeneralSystemId, SystemId } from '../lessons/systems';
import { catalog, getLessonsForSystem, systemName, systemOrder, type CatalogEntry } from '../catalog';

// Original en-face valve sketches. They identify a lesson without revealing a flow direction.
function ValveStudy({ kind }: { kind: CaseId }) {
  const isMitral = kind === 'mitral';
  const tight = kind === 'aortic';
  return (
    <svg viewBox="0 0 84 74" className={`valve-study art-${kind}`} fill="none" aria-hidden="true">
      <g transform={isMitral ? 'rotate(-18 42 37)' : 'rotate(13 42 37)'} stroke="currentColor">
        <ellipse cx="42" cy="37" rx="28" ry={isMitral ? '19' : '24'} strokeWidth="1.1" opacity=".5" />
        <ellipse cx="42" cy="37" rx="25.5" ry={isMitral ? '16.8' : '21.6'} strokeWidth="2" />
        {isMitral ? <>
          <path d="M17 35c7-9 19-13 32-11 6 1 12 5 16 10-7-3-12-3-18 1-8 5-15 8-30 0Z" fill="var(--valve-ink-fill)" />
          <path d="M18 37c10 5 16 7 25 5 8-2 14-8 23-6-3 11-15 18-29 16-10-1-16-6-19-15Z" fill="var(--valve-ink-fill)" />
          <path d="M21 33q13-9 22-8m-13 8q12-8 22-6m-18 7q11-6 23-5m-32 13q12 10 25 5m-19-4q11 6 27-2" opacity=".54" strokeWidth=".8" />
        </> : <>
          <path d={tight ? 'M20 28q7-16 24-12c8 1 16 6 19 15-8-2-14-2-19 4-6-7-15-7-24-7Z' : 'M20 28q8-16 24-12c8 1 16 6 19 15-8-4-13-5-19-1-6-4-14-5-24-2Z'} fill="var(--valve-ink-fill)" />
          <path d={tight ? 'M18 30c6 0 16 0 23 7-5 6-8 13-7 20C21 54 13 43 18 30Z' : 'M18 30c7-1 12 0 17 4-5 8-6 14-1 23C21 54 13 43 18 30Z'} fill="var(--valve-ink-fill)" />
          <path d={tight ? 'M64 32c5 15-8 28-27 26 1-9 4-16 7-20 6-6 13-6 20-6Z' : 'M64 32c5 15-8 28-27 26 7-7 9-12 10-18 6-5 10-8 17-8Z'} fill="var(--valve-ink-fill)" />
          <path d="M24 25q14-11 29-3m-24 2q12-6 19-3m-27 14q-2 8 8 16m-5-17q0 8 6 12m11 8q12-2 18-14m-16 10q11-4 14-11" opacity=".56" strokeWidth=".9" />
        </>}
        <path d="M15 28l-3-2m4 12-4 1m6 7-3 2m6 5-2 3m10 0-1 4m11-2v4m10-5 2 3m7-7 3 2m2-9 4 1m-2-12h4m-8-10 3-2m-12-4 1-4m-10 2v-4m-10 4-1-3m-7 8-2-3" opacity=".55" strokeWidth=".9" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function OrganStudy({ kind }: { kind: GeneralSystemId }) {
  return (
    <svg viewBox="0 0 84 74" className="valve-study" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {kind === 'respiratory' && <g>
        <path d="M38 12c-3 0-9 5-13 11-5 7-11 22-10 33 0 4 3 5 9 3l12-4q5-2 5-9V21q0-9-3-9Zm9 1c3 0 10 7 13 11 7 9 11 22 10 33-1 5-7 3-11 1l-10-4q-5-2-5-9V22q0-8 3-9Z" fill="var(--valve-ink-fill)" />
        <path d="M41 8v20l-8 9m11-29v20l9 8M32 35l-5 7-4 1m10-6 1 9-4 7m22-19 5 9 5 3m-9-12-1 10 3 7m-25-10-5 9m7-5 5 3m21-7 5 1m-7 3 5 7" />
        <path d="M19 48q7-6 12-6m21-3q9 1 14 7M41 13h3m-3 4h3m-3 4h3" opacity=".55" />
      </g>}
      {kind === 'nervous' && <g>
        <path d="M19 43c-6-3-7-10-3-15 0-6 4-13 11-14 4-5 9-6 15-3 5-4 12-1 14 2 8 0 13 6 13 12 5 4 5 10 2 14 0 6-6 11-12 10-1 5-5 8-11 8l-2 8-6-1-1-11c-7 2-12-2-13-6-4 2-7 0-7-4Z" fill="var(--valve-ink-fill)" />
        <path d="M17 32q6-7 13-3c1-5 4-8 9-7m-14-6q7 2 7 7m9-11q7 4 3 10m10-6q-5 5-1 9 5 4 10 0m7 3q-7 3-10 11m-34 5q4-8 11-7m1-10q-4 8 2 10 6 1 6 7m3-16q6 5 0 11m-7 8q9 0 11-5m-4 11q6 1 11-5m-4-3q4 2 9-2" />
      </g>}
      {kind === 'urinary' && <g>
        <path d="M29 14c-8-4-18 4-20 14-2 10 2 19 9 22 6 3 12-1 13-8 0-4-6-5-5-10 0-4 6-6 8-10 1-3-1-6-5-8Zm26 4c8-5 18 1 20 11 3 10-1 19-8 23-6 3-13-1-14-7-1-5 5-6 5-11-1-4-6-5-8-9-2-4 1-6 5-7Z" fill="var(--valve-ink-fill)" />
        <path d="M26 32q5 5 9 5c3 5 1 14 5 22m16-25q-7 5-8 9l-1 16m-7-2q3 5 7 2M14 31q1-11 12-13m31 5q8-6 14 8" />
        <path d="m14 36 8-2m-7 7 7-5m-4 10 6-7m35-10 9 2m-9 3 11 3m-11 1 9 5m-11-1 7 6" opacity=".72" />
      </g>}
      {kind === 'digestive' && <g>
        <path d="M38 9c-1 11-1 19 2 22 1-6 4-12 13-13 10-1 17 7 17 18 0 15-12 26-26 25-7 0-12-6-17-7-4-1-8 2-9 6l-6-3c2-8 8-12 15-11 6 1 9 2 11-2 4-7-7-12-7-23V9Z" fill="var(--valve-ink-fill)" />
        <path d="M50 23q12-7 16 8m-7-4c6 12 0 22-13 26m9-24c5 9-1 19-11 21m7-15q0 8-7 12m-9-33v12m-8 24q8 3 13 1" />
      </g>}
    </svg>
  );
}

function StudyArt({ entry }: { entry: CatalogEntry }) {
  return <div className={`case-art case-${entry.system === 'circulatory' ? entry.id : entry.system}`}>
    {entry.system === 'circulatory' ? <ValveStudy kind={entry.id as CaseId} /> : <OrganStudy kind={entry.system} />}
  </div>;
}

export function CaseLibrary() {
  return (
    <section className="case-library" aria-labelledby="cases-heading">
      <div className="library-heading">
        <div><BookOpen size={21} /><h2 id="cases-heading">Vücut sistemleri</h2></div>
        <a className="text-link" href="#atlas">Tüm dersler<ChevronRight size={16} /></a>
      </div>
      <div className="case-grid">
        {systemOrder.map((id) => {
          const entries = getLessonsForSystem(id);
          return <a key={id} className="case-link" href={`#atlas/sistem/${id}`}>
            <StudyArt entry={entries[0]} />
            <div className="case-copy"><strong>{systemName(id)}</strong><span>{entries.length} ders</span></div>
            <ChevronRight className="case-chevron" size={16} />
          </a>;
        })}
      </div>
    </section>
  );
}

function normalizeSearch(text: string) {
  return text.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');
}

export function LessonDirectory({ system }: { system?: SystemId }) {
  const [search, setSearch] = useState('');
  const query = normalizeSearch(search.trim());
  const entries = catalog.filter((entry) => (!system || entry.system === system)
    && normalizeSearch([entry.name, entry.structure, systemName(entry.system), entry.id === 'ms' ? 'MS' : ''].join(' ')).includes(query));
  return (
    <section className="directory" aria-label="Ders kataloğu">
      <div className="page-heading">
        <div><h1>Hastalık Atlası</h1><p>Bir ders seç, normal işleyişi incele ve hastalığın mekanizmasını tahmin et.</p></div>
        <label className="catalog-search"><Search size={17} />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
            placeholder="Hastalık veya yapı ara" aria-label="Hastalık veya yapı ara" />
        </label>
      </div>
      <nav className="system-filters" aria-label="Sisteme göre filtrele">
        <a href="#atlas" aria-current={!system ? 'true' : undefined}>Tüm sistemler</a>
        {systemOrder.map((id) => <a key={id} href={`#atlas/sistem/${id}`}
          aria-current={id === system ? 'true' : undefined}>{systemName(id)}</a>)}
      </nav>
      <div className="directory-heading"><h2>{system ? systemName(system) : 'Dersler'}</h2>
        <span aria-live="polite">{entries.length} ders</span></div>
      <div className="directory-grid">
        {entries.map((entry) => <a key={entry.id} className="directory-card" href={`#atlas/${entry.id}`}>
          <StudyArt entry={entry} />
          <div className="directory-copy"><span>{systemName(entry.system)}</span><h3>{entry.name}</h3>
            <p>{entry.structure}</p></div>
          <ChevronRight size={17} />
        </a>)}
      </div>
      {entries.length === 0 && <div className="empty-search"><Search size={23} />
        <h3>Eşleşen ders bulunamadı</h3><p>Başka bir hastalık, yapı veya sistem adı deneyebilirsin.</p>
        <button className="secondary-btn" onClick={() => { setSearch(''); window.location.hash = 'atlas'; }}><X size={15} />Aramayı temizle</button>
      </div>}
    </section>
  );
}
