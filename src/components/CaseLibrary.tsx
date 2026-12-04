import { useState } from 'react';
import { BookOpen, ChevronRight, Search, X } from 'lucide-react';
import { cases, type CaseId } from '../atlas/data';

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

function StudyArt({ id }: { id: CaseId }) {
  return <div className={`case-art case-${id}`}><ValveStudy kind={id} /></div>;
}

export function CaseLibrary() {
  return (
    <section className="case-library" aria-labelledby="cases-heading">
      <div className="library-heading">
        <div><BookOpen size={21} /><h2 id="cases-heading">Dolaşım dersleri</h2></div>
        <a className="text-link" href="#atlas">Atlası aç<ChevronRight size={16} /></a>
      </div>
      <div className="case-grid">
        {cases.map((item) => <a key={item.id} className="case-link" href={`#atlas/${item.id}`}>
          <StudyArt id={item.id} />
          <div className="case-copy"><strong>{item.name}</strong><span>{item.structure}</span></div>
          <ChevronRight className="case-chevron" size={16} />
        </a>)}
      </div>
    </section>
  );
}

function normalizeSearch(text: string) {
  return text.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');
}

export function LessonDirectory() {
  const [search, setSearch] = useState('');
  const query = normalizeSearch(search.trim());
  const entries = cases.filter((item) => normalizeSearch([item.name, item.structure, item.short].join(' ')).includes(query));
  return (
    <section className="directory" aria-label="Dolaşım ders kataloğu">
      <div className="page-heading">
        <div><h1>Hastalık Atlası</h1><p>Kalbin dolumunu ve pompalamasını incelemek için bir dolaşım dersi seç.</p></div>
        <label className="catalog-search"><Search size={17} />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
            placeholder="Hastalık veya kapak ara" aria-label="Hastalık veya kapak ara" />
        </label>
      </div>
      <div className="directory-heading"><h2>Dolaşım sistemi</h2>
        <span aria-live="polite">{entries.length} ders</span></div>
      <div className="directory-grid">
        {entries.map((item) => <a key={item.id} className="directory-card" href={`#atlas/${item.id}`}>
          <StudyArt id={item.id} />
          <div className="directory-copy"><h3>{item.name}</h3><p>{item.structure}</p></div>
          <ChevronRight size={17} />
        </a>)}
      </div>
      {entries.length === 0 && <div className="empty-search"><Search size={23} />
        <h3>Eşleşen ders bulunamadı</h3>
        <button className="secondary-btn" onClick={() => setSearch('')}><X size={15} />Aramayı temizle</button>
      </div>}
    </section>
  );
}
