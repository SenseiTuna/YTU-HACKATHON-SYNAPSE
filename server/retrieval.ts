import { clinicalProfiles } from '../src/v2/clinicalProfiles.ts';
import { organCases } from '../src/v2/organCatalog.ts';
import { caseGuides } from '../src/v2/caseGuides.ts';

const aliases: Partial<Record<string, string[]>> = {
  parkinson: ['dopamin azalması', 'dopaminerjik hücre', 'substantia nigra', 'nigrostriatal'],
  aortic: ['aort darlığı', 'aortic stenosis', 'valva aortae'],
  mitral: ['mitral yetersizliği', 'mitral regurgitation', 'valva mitralis'],
  hypertension: ['yüksek tansiyon', 'hypertension'],
  stroke: ['inme', 'stroke', 'felç'],
  asthma: ['astım', 'asthma'],
  pneumonia: ['zatürre', 'pneumonia'],
};

const normalize = (text: string) => text.toLocaleLowerCase('tr').normalize('NFKD')
  .replace(/\p{M}/gu, '').replaceAll('ı', 'i').replace(/[^a-z0-9]+/g, ' ').trim();
const caseSuffix = '(?:da|de|ta|te|nda|nde|dan|den|tan|ten|ndan|nden|nin|nun|in|un|na|ne)?';

const catalog = Object.entries(clinicalProfiles).map(([id, profile]) => {
  const organCase = organCases.find(entry => entry.id === id);
  const guide = caseGuides[id];
  const title = guide?.title ?? organCase?.name ?? id;
  const names = new Set([title, organCase?.name ?? '', id.replaceAll('-', ' '), ...(aliases[id] ?? [])]
    .flatMap(name => [name, ...name.split(/[·()/]/)]).map(normalize).filter(name => name.length >= 4));
  const queries = [...names].map(name => ({ length: name.length, pattern: new RegExp('(?:^| )' + name + caseSuffix + '(?: |$)') }));
  return { id, title, queries, structures: organCase?.structures ?? guide?.structures, profile };
});

export function retrieveCases(question: string, currentCase?: string) {
  const query = normalize(question);
  const matches = catalog.flatMap(entry => {
    const lengths = entry.queries.filter(match => match.pattern.test(query)).map(match => match.length);
    return lengths.length ? [{ entry, score: Math.max(...lengths) }] : [];
  }).sort((a, b) => b.score - a.score).slice(0, 1).map(match => match.entry);
  const current = catalog.find(entry => entry.id === currentCase);
  if (current && !matches.includes(current)) matches.push(current);
  return matches;
}

export function formatSources(text: string, sources: { title: string; url: string }[]) {
  const references: (typeof sources[number] & { end: number })[] = [];
  let clean = '';
  let cursor = 0;
  for (const match of text.matchAll(/\[K(\d+)\]/g)) {
    clean += text.slice(cursor, match.index);
    const source = sources[Number(match[1]) - 1];
    if (source) references.push({ ...source, end: Array.from(clean).length });
    cursor = match.index + match[0].length;
  }
  return { text: clean + text.slice(cursor), sources: references };
}
