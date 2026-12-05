import { clinicalProfiles } from '../src/v2/clinicalProfiles.ts';
import { organCases } from '../src/v2/organCatalog.ts';
import { caseGuides } from '../src/v2/caseGuides.ts';
import { pathologies } from '../src/v2/pathologies.ts';

const aliases: Partial<Record<string, string[]>> = {
  parkinson: ['dopamin azalması', 'dopaminerjik hücre', 'substantia nigra', 'nigrostriatal'],
  aortic: ['aort darlığı', 'aortic stenosis', 'valva aortae'],
  mitral: ['mitral yetersizliği', 'mitral regurgitation', 'valva mitralis'],
  coronary: ['koroner damar hastalığı', 'koroner kalp hastalığı', 'coronary artery disease'],
  infarction: ['miyokard enfarktüsü', 'miyokart enfarktüsü', 'myocardial infarction', 'heart attack'],
  failure: ['kalp yetersizliği', 'heart failure'],
  arrhythmia: ['atriyal fibrilasyon', 'atrial fibrillation', 'ritim bozukluğu'],
  congenital: ['doğuştan kalp hastalığı', 'konjenital kalp hastalığı', 'congenital heart disease', 'ventriküler septal defekt', 'vsd'],
  hypertension: ['yüksek tansiyon', 'hypertension'],
  atherosclerosis: ['damar sertliği', 'atherosclerosis'],
  pad: ['periferik damar hastalığı', 'peripheral artery disease', 'bacak atardamar darlığı'],
  aneurysm: ['aort anevrizması', 'aort balonlaşması', 'aortic aneurysm'],
  varicose: ['varisli damar', 'varicose veins'],
  venous: ['toplardamar yetmezliği', 'chronic venous insufficiency'],
  dvt: ['derin ven trombozu', 'deep vein thrombosis', 'dvt'],
  stroke: ['inme', 'stroke', 'felç'],
  asthma: ['astım', 'asthma'],
  pneumonia: ['zatürre', 'pneumonia'],
  emphysema: ['amfizem', 'koah', 'copd', 'emphysema'],
  pneumothorax: ['akciğer sönmesi', 'pneumothorax'],
  'pulmonary-embolism': ['akciğer embolisi', 'akciğere pıhtı atması', 'pulmonary embolism'],
  gerd: ['mide reflüsü', 'reflü', 'gerd', 'gastroesophageal reflux'],
  'gastritis-ulcer': ['gastrit', 'mide ülseri', 'peptik ülser', 'peptic ulcer'],
  gallstones: ['safra kesesi taşı', 'kolelitiazis', 'cholelithiasis'],
  'fatty-liver': ['karaciğer yağlanması', 'hepatik steatoz', 'fatty liver disease', 'masld'],
  ibs: ['huzursuz bağırsak sendromu', 'irritable bowel syndrome', 'ibs'],
  'bowel-obstruction': ['bağırsak tıkanması', 'ileus', 'intestinal obstruction'],
  'kidney-stone': ['böbrek taşı', 'nefrolitiazis', 'nephrolithiasis'],
  uti: ['idrar yolu iltihabı', 'sistit', 'piyelonefrit', 'urinary tract infection', 'uti'],
  'chronic-kidney-disease': ['kronik böbrek yetmezliği', 'chronic kidney disease', 'ckd'],
  'polycystic-kidney': ['polikistik böbrek', 'polycystic kidney disease', 'adpkd'],
  'vesicoureteral-reflux': ['idrar reflüsü', 'vezikoüreteral reflü', 'vesicoureteral reflux'],
  epilepsy: ['sara hastalığı', 'sara', 'fokal nöbet', 'epilepsy'],
  'multiple-sclerosis': ['multipl skleroz', 'multiple sclerosis', 'ms'],
  radiculopathy: ['radikülopati', 'bel fıtığı', 'boyun fıtığı', 'radiculopathy'],
};

const normalize = (text: string) => text.toLocaleLowerCase('tr').normalize('NFKD')
  .replace(/\p{M}/gu, '').replaceAll('ı', 'i').replace(/[^a-z0-9]+/g, ' ').trim();
const caseSuffix = '(?:da|de|ta|te|nda|nde|dan|den|tan|ten|ndan|nden|nin|nun|in|un|na|ne|ni|nu|yi|yu)?';

const catalog = Object.entries(clinicalProfiles).map(([id, profile]) => {
  const organCase = organCases.find(entry => entry.id === id);
  const pathology = pathologies.find(entry => entry.id === id);
  const guide = caseGuides[id];
  const title = guide?.title ?? organCase?.name ?? id;
  const names = new Set([title, organCase?.name ?? '', pathology?.name ?? '', id.replaceAll('-', ' ')]
    .flatMap(name => [name, ...name.split(/[·()/]/)]).map(normalize).filter(name => name.length >= 4));
  for (const alias of aliases[id] ?? []) names.add(normalize(alias));
  const queries = [...names].map(name => ({ length: name.length, pattern: new RegExp('(?:^| )' + name + caseSuffix + '(?: |$)') }));
  return { id, title, names, queries, structures: organCase?.structures ?? guide?.structures, profile };
});

function differsByOneEdit(first: string, second: string) {
  if (Math.abs(first.length - second.length) > 1) return false;
  if (first.length < second.length) [first, second] = [second, first];
  let offset = 0;
  while (offset < second.length && first[offset] === second[offset]) offset++;
  if (first.length > second.length) return first.slice(offset + 1) === second.slice(offset);
  if (offset === first.length) return false;
  return first.slice(offset + 1) === second.slice(offset + 1) ||
    (first[offset] === second[offset + 1] && first[offset + 1] === second[offset] &&
      first.slice(offset + 2) === second.slice(offset + 2));
}

export function findNamedCase(question: string) {
  const name = normalize(question);
  const exact = catalog.filter(entry => entry.names.has(name));
  if (exact.length) return exact.length === 1 ? exact[0] : undefined;
  if (name.length < 5 || name.length > 55) return;
  const near = catalog.filter(entry => [...entry.names].some(alias => alias.length >= 5 && differsByOneEdit(name, alias)));
  return near.length === 1 ? near[0] : undefined;
}

export function retrieveCases(question: string, currentCase?: string) {
  const query = normalize(question);
  const nameInModelRequest = query.replace(/ (?:model(?:ini|lemesini|de)|3b modelini|3d modelini) (?:ac|goster)(?:ir misin)?$/, '');
  const named = nameInModelRequest !== query ? findNamedCase(nameInModelRequest) : undefined;
  if (named) return [named];
  const matches = catalog.flatMap(entry => {
    const lengths = entry.queries.filter(match => match.pattern.test(query)).map(match => match.length);
    return lengths.length ? [{ entry, score: Math.max(...lengths) }] : [];
  }).sort((a, b) => b.score - a.score).slice(0, 1).map(match => match.entry);
  if (matches.length) return matches;
  const current = catalog.find(entry => entry.id === currentCase);
  return current ? [current] : [];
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
