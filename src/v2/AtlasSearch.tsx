import { ArrowUpRight, Search, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { findAtlasKnowledge } from './atlasKnowledge';
import { findNamedCase } from './caseMatching';
import { caseGuides } from './caseGuides';
import { organRoute } from './OrganExplorer';
import { organCases, organs } from './organCatalog';
import { pathologies } from './pathologies';
import { findCaseScene, findFocusedScene } from './scenePresets';
import { modelPages } from './InlineModel';

const normalize = (text: string) => text.toLocaleLowerCase('tr').normalize('NFKD')
  .replace(/\p{M}/gu, '').replaceAll('ı', 'i').replace(/[^a-z0-9]+/g, ' ').trim();

const organEntries = organs.map(organ => ({
  id: organ.id, title: organ.name, label: organ.system + ' · Organ', href: organRoute(organ.id),
  names: [organ.name, organ.latin, ...organ.structures.flatMap(name => name.split(/[()]/))].map(normalize).filter(Boolean),
}));

export function relatedAtlasOrgans(question: string) {
  return findAtlasKnowledge(question).organs.slice(0, 2)
    .flatMap(organ => organEntries.find(entry => entry.id === organ.id) ?? []);
}
const remainingCases = pathologies.filter(item => !organCases.some(organCase => organCase.id === item.id));
const caseEntries = [...organCases, ...remainingCases].flatMap(item => {
  const scene = findCaseScene(item.id);
  if (!scene) return [];
  const title = caseGuides[item.id]?.title ?? item.name;
  return [{
    id: item.id, title, label: modelPages[item.id] || ('nativeModel' in item && item.nativeModel) ? 'Hastalık modeli' : 'Klinik vaka', href: scene.href,
    names: [title, item.name, ...('structures' in item ? item.structures : []),
      ...('aliases' in item ? item.aliases ?? [] : [])].map(normalize),
  }];
});

function search(text: string) {
  const query = normalize(text);
  if (query.length < 2) return [];
  const named = findNamedCase(text)?.id;
  const related = new Set<string>(relatedAtlasOrgans(text).map(organ => organ.id));
  return [...organEntries, ...caseEntries].flatMap(item => {
    const names = item.names;
    // A partial term can start at any word, but "direct" must not match "indirect".
    const rank = item.id === named || names[0] === query ? 0
      : names[0].startsWith(query) ? 1 : names.some(name => name.startsWith(query) || name.includes(' ' + query)) ? 2 : related.has(item.id) ? 3 : undefined;
    return rank === undefined ? [] : [{ item, rank }];
  }).sort((a, b) => a.rank - b.rank || a.item.title.localeCompare(b.item.title, 'tr')).map(({ item }) => {
    const focus = findFocusedScene(item.id, text);
    return focus ? { ...item, href: focus.href } : item;
  });
}

export function AtlasSearch() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const results = search(query);
  return <>
    <button className="hud-button atlas-search-trigger" type="button" onClick={() => {
      dialog.current?.showModal();
      input.current?.focus();
    }}>
      <Search size={16} /> Atlasta ara
    </button>
    <dialog ref={dialog} className="hud-dialog atlas-search" aria-labelledby="atlas-search-title" onClose={() => setQuery('')}>
      <div className="panel-strip">
        <strong id="atlas-search-title">Atlasta ara</strong>
        <button className="icon-button" type="button" aria-label="Aramayı kapat" onClick={() => dialog.current?.close()}><X size={17} /></button>
      </div>
      <form onSubmit={event => {
        event.preventDefault();
        if (!results[0]) return;
        window.location.hash = results[0].href;
        dialog.current?.close();
      }}>
        <input ref={input} type="search" aria-label="Organ, yapı veya hastalık ara" placeholder="Organ, yapı veya hastalık" maxLength={120}
          value={query} onChange={event => setQuery(event.target.value)} />
        {query.trim().length >= 2 && <p role="status">{results.length ? results.length + ' sonuç' : 'Eşleşen organ veya model bulunamadı.'}</p>}
        {results.length > 0 && <ul aria-label="Atlas arama sonuçları">
          {results.map(item => <li key={item.id}><a href={item.href} onClick={() => dialog.current?.close()}>
            <span>{item.title}<small>{item.label}</small></span><ArrowUpRight size={15} />
          </a></li>)}
        </ul>}
      </form>
    </dialog>
  </>;
}
