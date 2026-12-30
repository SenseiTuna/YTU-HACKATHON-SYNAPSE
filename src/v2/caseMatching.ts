import { organCases } from './organCatalog.ts';
import { caseGuides } from './caseGuides.ts';
import { pathologies } from './pathologies.ts';

const aliases: Partial<Record<string, string[]>> = {
  aortic: ['aort darlığı', 'aortic stenosis', 'aortic valve stenosis'],
  mitral: ['mitral yetersizliği', 'mitral yetmezliği', 'mitral kapak yetmezliği', 'mitral kapak yetersizliği',
    'mitral yetmezlik', 'mitral kapak kaçağı', 'mitral kaçak', 'mitral regurgitation', 'mitral valve regurgitation',
    'mitral insufficiency', 'mitral valve insufficiency', 'mitral kapak prolapsusu', 'mitral prolapsus', 'mitral valve prolapse'],
  coronary: ['koroner damar hastalığı', 'koroner kalp hastalığı', 'coronary artery disease'],
  infarction: ['miyokard enfarktüsü', 'miyokart enfarktüsü', 'myocardial infarction', 'heart attack'],
  failure: ['kalp yetersizliği', 'heart failure'],
  arrhythmia: ['atriyal fibrilasyon', 'atrial fibrillation', 'ritim bozukluğu', 'cardiac arrhythmia'],
  congenital: ['doğuştan kalp hastalığı', 'konjenital kalp hastalığı', 'congenital heart disease', 'ventriküler septal defekt', 'vsd'],
  hypertension: ['yüksek tansiyon', 'hypertension', 'high blood pressure'],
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
  'gastritis-ulcer': ['gastrit', 'mide ülseri', 'peptik ülser', 'peptic ulcer', 'gastritis', 'gastric ulcer'],
  gallstones: ['safra kesesi taşı', 'kolelitiazis', 'cholelithiasis', 'koledok taşı', 'ana safra kanalı taşı', 'common bile duct stone', 'choledocholithiasis'],
  'fatty-liver': ['karaciğer yağlanması', 'hepatik steatoz', 'fatty liver disease', 'masld'],
  ibs: ['huzursuz bağırsak sendromu', 'irritable bowel syndrome', 'ibs', 'İBS viseral duyarlılık', 'IBS visceral hypersensitivity'],
  'bowel-obstruction': ['bağırsak tıkanması', 'ileus', 'paralitik ileus', 'paralytic ileus', 'intestinal obstruction', 'bowel obstruction'],
  'kidney-stone': ['böbrek taşı', 'nefrolitiazis', 'nephrolithiasis', 'kidney stone', 'renal calculus'],
  uti: ['idrar yolu iltihabı', 'sistit', 'piyelonefrit', 'pyelonefrit', 'böbrek enfeksiyonu', 'kidney infection', 'urinary tract infection', 'uti', 'cystitis', 'pyelonephritis'],
  'chronic-kidney-disease': ['kronik böbrek yetmezliği', 'chronic kidney disease', 'ckd'],
  'polycystic-kidney': ['polikistik böbrek', 'polycystic kidney disease', 'adpkd'],
  'vesicoureteral-reflux': ['idrar reflüsü', 'üriner reflü', 'vezikoüreteral reflü', 'vesicoureteral reflux'],
  epilepsy: ['sara hastalığı', 'sara', 'fokal nöbet', 'epilepsy'],
  parkinson: ['parkinson disease', 'parkinson s disease'],
  'multiple-sclerosis': ['multipl skleroz', 'multiple sclerosis', 'ms'],
  radiculopathy: ['radikülopati', 'bel fıtığı', 'boyun fıtığı', 'servikal radikülopati', 'lomber radikülopati', 'radiculopathy', 'cervical radiculopathy', 'lumbar radiculopathy'],
};

const anatomyTerms: Partial<Record<string, string[]>> = {
  parkinson: ['dopamin azalması', 'dopaminerjik hücre', 'substantia nigra', 'nigrostriatal'],
  aortic: ['valva aortae'],
  mitral: ['valva mitralis'],
};

const normalize = (text: string) => text.toLocaleLowerCase('tr').normalize('NFKD')
  .replace(/\p{M}/gu, '').replaceAll('ı', 'i').replace(/[^a-z0-9]+/g, ' ').replace(/\bb (?=\d)/g, 'b').trim();
const caseEndings = [
  'ndan', 'nden', 'nda', 'nde', 'dan', 'den', 'tan', 'ten', 'nin', 'nun',
  'da', 'de', 'ta', 'te', 'in', 'un', 'na', 'ne', 'ni', 'nu', 'ya', 'ye', 'yi', 'yu', 'a', 'e', 'i', 'u',
];
const caseSuffix = '(?:' + caseEndings.join('|') + ')?';

export function declinesScene(question: string) {
  return /\b(gösterme(?:den)?|açma(?:dan)?|do not (?:show|open)|don['’]t (?:show|open))\b/.test(question.toLocaleLowerCase('tr'));
}

const caseIds = new Set([...pathologies, ...organCases].map(entry => entry.id));
const catalog = [...caseIds].map(id => {
  const organCase = organCases.find(entry => entry.id === id);
  const pathology = pathologies.find(entry => entry.id === id);
  const guide = caseGuides[id];
  const title = guide?.title ?? organCase?.name ?? id;
  const names = new Set([title, organCase?.name ?? '', pathology?.name ?? '', id.replaceAll('-', ' ')]
    .flatMap(name => organCase?.aliases ? [name, name.split('·')[0]] : [name, ...name.split(/[·()/]/)])
    .map(normalize).filter(name => name.length >= 4));
  // These legacy route names are also adjectives in other diagnoses.
  if (id === 'aortic' || id === 'mitral' || id === 'congenital') names.delete(id);
  for (const alias of [...(aliases[id] ?? []), ...(organCase?.aliases ?? [])]) names.add(normalize(alias));
  const queries = [...new Set([...names, ...(anatomyTerms[id] ?? []).map(normalize)])]
    .map(name => ({ length: name.length, pattern: new RegExp('(?:^| )' + name + caseSuffix + '(?: |$)') }));
  const mentions = [...names].map(name => new RegExp('(?:^| )(' + name + caseSuffix + ')(?= |$)', 'g'));
  return { id, names, queries, mentions };
});

// Keep vitamin codes and numbered disease types intact when tolerating typos.
const numericTerms = (text: string) => text.match(/[a-z]*\d+/g)?.join(' ');

function differsByOneEdit(first: string, second: string) {
  if (Math.abs(first.length - second.length) > 1) return false;
  if (/\d/.test(first) && numericTerms(first) !== numericTerms(second)) return false;
  if (first.length < second.length) [first, second] = [second, first];
  let offset = 0;
  while (offset < second.length && first[offset] === second[offset]) offset++;
  if (first.length > second.length) return first.slice(offset + 1) === second.slice(offset);
  if (offset === first.length) return false;
  return first.slice(offset + 1) === second.slice(offset + 1) ||
    (first[offset] === second[offset + 1] && first[offset + 1] === second[offset] &&
      first.slice(offset + 2) === second.slice(offset + 2));
}

function fuzzyForms(text: string) {
  return [text, ...caseEndings.flatMap(ending => {
    const stem = text.slice(0, -ending.length);
    return text.endsWith(ending) && stem.length >= 5 && !stem.endsWith(' ') ? [stem] : [];
  })];
}

// A qualifier can change the diagnosis. Exclude only that phrase before
// both exact and typo-tolerant searches, keeping other mentions intact.
const eyeQualifier = /\b(?:goz(?: ?ici(?:nde(?:ki)?)?|(?:um|un)?de(?:ki)?)?|(?:intra)?okuler|(?:intra)?ocular|eye) (high blood pressure|yuksek tansiyon[a-z]*|[a-z]+)\b/g;
// Exclude only conflicting subtypes so comparisons keep other mentions.
const otherSubtypes = [
  /\b(?:acquired|adult|edinsel|sonradan kazanilmis|eriskinlerde?) (?:tear duct|nasolacrimal duct|nazolakrimal kanal|goz ?yasi kanali) (?:obstruction|tikan[a-z]*|darli[a-z]*)\b/g,
  /\b(?:adult|acquired) (?:blocked tear duct|(?:hypertrophic )?pyloric stenosis)\b/g,
  /\b(?:eriskin[a-z]*|yetiskin[a-z]*) (?:hipertrofik )?pilor (?:stenoz[a-z]*|darli[a-z]*)\b/g,
  /\b(?:yalanci|pseudo|psodo) (?:gut|gout)\b/g,
  // In English, "gut" often refers to the digestive tract.
  /\bgut (?=health|flora|bacteria|microbi|brain|motility|lining|inflammation|dysbiosis|infection|issues|problems|pain|wall|function|symptoms|barrier|disorders|disease)/g,
  /\b(?:what is|leaky|my|the|human|healthy|your) gut\b/g,
  /\b(?:non ?obstructive|non ?obstruktif|obstruktif olmayan) (?:hypertrophic cardiomyopathy|hipertrofik kardiyomi?yopati[a-z]*|hcm|hkm)\b/g,
  /\bgeniz eti(?:nin)? (?:iltihab|enfeksiyon)[a-z]*\b/g,
  /\b(?:direct|direkt|dogrudan) (?:inguinal|kasik) (?:herni[a-z]*|fiti[kg][a-z]*)\b/g,
  /\b(?:chronic|rapidly progressive|kronik|hizli ilerleyen|hizli progresif) (?:glomerulonephritis|glomerulonefri[td][a-z]*)\b/g,
  /\b(?:guttate?|damla(?: tipi)?|pustular|pustuler|inverse?|ters|eritrodermik|erythrodermic) (?:psoriasis|psoriazis|psoriyazis|sedef)[a-z]*\b/g,
  /\bsedef (?:romatizma|artrit)[a-z]*\b/g,
];

function caseQuery(question: string) {
  const text = otherSubtypes.reduce((query, pattern) => query.replace(pattern, ' '), normalize(question));
  return text
    .replace(eyeQualifier, (phrase, term: string) => {
      if (term === 'high blood pressure' || term.startsWith('yuksek tansiyon')) return '';
      const pressure = fuzzyForms(term).some(form =>
        ['hipertansiyon', 'hypertension'].some(word => word === form || differsByOneEdit(word, form)));
      return pressure ? '' : phrase;
    })
    .replace(/\b(?:hypertension|high blood pressure) (?:of|in) (?:(?:the|my|both) )?eyes?\b/g, '')
    .replace(/\b(?:secondary open angle glaucoma|(?:sekonder|ikincil) acik acili glokom[a-z]*)\b/g, '')
    .replace(/\b(?:chronic|subacute|kronik|subakut) subdural (?:ha?ematoma?|hematom[a-z]*|bleed|ha?emorrhage|kanama[a-z]*)\b/g, '')
    .replace(/\b(?:posterior|inferior|arka|arkaya) (?:glenohumeral|shoulder|omuz) (?:dislocation|ciki[kg][a-z]*|cikma[a-z]*|dislokasyon[a-z]*)\b/g, '')
    .replace(/\b(?:non ?(?:infective|infectious|bacterial)(?: thrombotic)?|marantic|libman sacks) endocarditis\b/g, '')
    .replace(/\b(?:(?:infektif|enfektif|enfeksiyoz) olmayan|non ?bakteriyel(?: trombotik)?|marantik|libman sacks) endokardi[td][a-z]*\b/g, '')
    .trim();
}

function differsAcrossTwoWords(alias: string, form: string) {
  const expected = alias.split(' ');
  const actual = form.split(' ');
  if (expected.length !== actual.length) return false;
  let changes = 0;
  for (const [index, word] of expected.entries()) {
    const typed = actual[index];
    if (word === typed) continue;
    if (Math.min(word.length, typed.length) < 5 || ++changes > 2 || !differsByOneEdit(word, typed)) return false;
  }
  return changes === 2;
}

// A single letter can identify a different syndrome or ligament. Restrict
// only approximate matching for that candidate, even in mixed questions.
const distinctTerms = new Map([
  ['upj-obstruction', /\b(?:uvj|uvb|uvjo|vuj|ureterovesical|ureterovezikal)\b/],
  ['nephrotic-syndrome', /\b(?:nefritik|nephritic)\b/],
  ['acl-tear', /\b(?:pcl|mcl|lcl|acb|arka|posterior|collateral)\b/],
]);

function findNearCases(forms: string[], minimumLength: number, excluded: typeof catalog = []) {
  const entries = catalog.filter(entry => !excluded.includes(entry));
  function matches(minimum: number, similar: (a: string, b: string) => boolean) {
    return entries.filter(entry => {
      const otherDiagnosis = distinctTerms.get(entry.id);
      const candidates = otherDiagnosis ? forms.filter(form => !otherDiagnosis.test(form)) : forms;
      return [...entry.names].some(name => name.length >= minimum && candidates.some(form => similar(name, form)));
    });
  }
  const near = matches(minimumLength, (name, form) => name === form || differsByOneEdit(name, form));
  return near.length ? near : matches(11, differsAcrossTwoWords);
}

export function findNamedCase(question: string) {
  const name = caseQuery(question);
  const exact = catalog.filter(entry => entry.names.has(name));
  if (exact.length) return exact.length === 1 ? exact[0] : undefined;
  if (name.length < 5 || name.length > 55) return;
  const near = findNearCases(fuzzyForms(name), 5);
  return near.length === 1 ? near[0] : undefined;
}

export function findDiseaseMentions(question: string) {
  const text = caseQuery(question);
  if (!text) return [];
  const exact = catalog.flatMap(entry => entry.mentions.flatMap(pattern => [...text.matchAll(pattern)].map(match => {
    const start = match.index + match[0].length - match[1].length;
    return { entry, start, end: start + match[1].length };
  })));
  const longest = exact.filter(hit => !exact.some(other =>
    other.start <= hit.start && other.end >= hit.end && (other.start < hit.start || other.end > hit.end)));
  const matched = [...new Set(longest.map(hit => hit.entry))];
  if (matched.length > 1) return matched;
  const named = matched.length ? undefined : findNamedCase(text);
  if (named) return [named];
  const words = [...text.matchAll(/[^ ]+/g)];
  if (words.length > 20 || text.length > 180) return matched;
  const phrases = [...new Set(words.flatMap((word, start) => words.slice(start, start + 5).flatMap(last => {
    const end = last.index + last[0].length;
    const overlaps = longest.some(hit => word.index < hit.end && end > hit.start);
    return overlaps || end - word.index < 5 ? [] : [text.slice(word.index, end)];
  })))];
  const forms = [...new Set(phrases.flatMap(fuzzyForms))];
  const near = findNearCases(forms, 6, matched);
  return near.length === 1 ? [...matched, ...near] : matched;
}

export function findContextCase(question: string) {
  const query = caseQuery(question);
  const nameInModelRequest = query.replace(/ (?:model(?:ini|lemesini|de)|3b modelini|3d modelini) (?:ac|goster)(?:ir misin)?$/, '');
  const named = nameInModelRequest !== query ? findNamedCase(nameInModelRequest) : undefined;
  if (named) return named.id;
  const matches = catalog.flatMap(entry => {
    const lengths = entry.queries.filter(match => match.pattern.test(query)).map(match => match.length);
    return lengths.length ? [{ entry, score: Math.max(...lengths) }] : [];
  }).sort((a, b) => b.score - a.score).slice(0, 1).map(match => match.entry);
  return matches[0]?.id;
}
