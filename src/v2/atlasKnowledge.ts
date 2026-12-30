import { organs, type OrganId, type OriginalOrganId } from './organCatalog.ts';

const sourceBase = 'https://openstax.org/books/anatomy-and-physiology-2e/pages/';
const bile = ['23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder', 'Liver, pancreas, and gallbladder'];
const urine = ['25-2-gross-anatomy-of-urine-transport', 'Urine transport'];
const central = ['13-2-the-central-nervous-system', 'Central nervous system'];
const sections: Partial<Record<OrganId, readonly string[]>> & Record<OriginalOrganId, string[]> = {
  heart: ['19-1-heart-anatomy', 'Heart anatomy'],
  lungs: ['22-2-the-lungs', 'The lungs'],
  airways: ['22-1-organs-and-structures-of-the-respiratory-system', 'Respiratory structures'],
  pleura: ['22-2-the-lungs', 'The lungs'],
  esophagus: ['23-3-the-mouth-pharynx-and-esophagus', 'Mouth, pharynx, and esophagus'],
  stomach: ['23-4-the-stomach', 'The stomach'],
  liver: bile, gallbladder: bile,
  intestines: ['23-5-the-small-and-large-intestines', 'Small and large intestines'],
  kidneys: ['25-4-microscopic-anatomy-of-the-kidney', 'Microscopic anatomy of the kidney'],
  ureters: urine, bladder: urine,
  brain: central, 'spinal-cord': central,
  nerves: ['13-4-the-peripheral-nervous-system', 'Peripheral nervous system'],
};

const aliases: Record<OrganId, string[]> = {
  heart: ['heart', 'heart valve', 'heart valves', 'aortic valve', 'valva aortae', 'aort kapağı', 'atrium', 'ventricle', 'karıncık', 'kulakçık', 'mitral valve', 'tricuspid valve', 'pulmonary valve', 'interventricular septum', 'septum interventriculare', 'sol ventrikül çıkış yolu', 'left ventricular outflow tract', 'mitral komissürler', 'mitral commissures', 'chordae tendineae'],
  lungs: ['akciğer', 'lung', 'lungs', 'alveol', 'alveoller', 'alveolus', 'alveoli'],
  airways: ['trachea', 'windpipe', 'bronchus', 'bronchi', 'bronchiole', 'bronş', 'bronşçuk', 'airway'],
  pleura: ['pleura', 'plevra', 'pleural cavity'],
  esophagus: ['esophagus', 'oesophagus', 'peristaltizm', 'özofagus'],
  stomach: ['stomach', 'gastric mucosa', 'pylorus', 'pilor', 'pilor kanalı', 'pyloric canal', 'canalis pyloricus', 'pyloric antrum'],
  liver: ['liver', 'hepatocyte', 'hepatosit'],
  gallbladder: ['gallbladder', 'bile duct', 'cystic duct', 'common bile duct'],
  intestines: ['bağırsak', 'intestine', 'intestines', 'small intestine', 'large intestine', 'colon', 'ileum', 'duodenum'],
  kidneys: ['böbrek', 'kidney', 'kidneys', 'nephron', 'glomerulus', 'glomerül', 'renal cortex', 'renal medulla', 'renal pelvis', 'Bowman boşluğu', 'Bowman’s space', 'podosit', 'podocyte', 'üreteropelvik bileşke', 'ureteropelvic junction', 'pelvis renalis', 'renal calyces'],
  ureters: ['üreter', 'ureter', 'ureters'],
  bladder: ['bladder', 'detrusor', 'urethra', 'üretra'],
  brain: ['brain', 'brainstem', 'cerebral cortex', 'beyin sapı', 'serebral korteks', 'striatum', 'substantia nigra'],
  'spinal-cord': ['spinal cord', 'spinal reflex'],
  nerves: ['peripheral nerve', 'peripheral nerves', 'axons', 'axon', 'akson', 'neuron', 'nöron', 'nerve root'],
  pancreas: ['pancreas', 'pancreatic islets', 'pankreas adacıkları'],
  knee: ['knee', 'knee joint', 'diz', 'meniscus', 'articulatio genus', 'diz eklemi', 'knee synovium'],
  teeth: ['diş', 'dişler', 'teeth', 'tooth', 'gums', 'periodontium'],
  'bone-marrow': ['kemik iliği', 'bone marrow', 'red marrow'],
  eyes: ['göz', 'eye', 'eyes', 'eyeball', 'retina', 'gözyaşı kesesi', 'lacrimal sac', 'gözyaşı kanalı', 'nazolakrimal kanal', 'nasolacrimal duct', 'ductus nasolacrimalis'],
  vessels: ['kan damarları', 'blood vessels', 'atardamar', 'toplardamar', 'arteries', 'veins'],
  nose: ['burun', 'nose', 'nasal cavity', 'burun bölmesi', 'septum nasi', 'nasal septum', 'inferior turbinate', 'alt burun konkası'], pharynx: ['yutak', 'farenks', 'pharynx', 'nazofarenks', 'nasopharynx', 'tonsilla pharyngealis', 'geniz eti', 'adenoid'],
  'pelvic-floor': ['pelvik taban', 'pelvic floor'], wrist: ['el bileği', 'wrist', 'carpal tunnel'],
  'lumbar-spine': ['bel omuru', 'bel omurları', 'lumbar spine', 'lumbar vertebra'],
  shoulder: ['omuz', 'shoulder', 'rotator cuff', 'glenoid', 'labrum glenoidale', 'glenoid labrum'], elbow: ['dirsek', 'elbow'],
  skin: ['deri', 'cilt', 'skin', 'hair follicles', 'keratinosit', 'keratinocyte', 'rete çıkıntıları', 'rete ridges'], adipose: ['yağ dokusu', 'adipose tissue', 'fat cells'],
  thyroid: ['tiroid', 'thyroid gland', 'thyroid'], lymphatics: ['lenf', 'lenf düğümü', 'lymph nodes', 'lymphatic vessels'],
  uterus: ['uterus', 'rahim', 'womb', 'fallopian tube', 'uterine tube', 'rahim tüpü'], ovaries: ['yumurtalık', 'ovary', 'ovaries'],
  prostate: ['prostat', 'prostate'], testes: ['testis', 'testes', 'testicle'],
  ears: ['kulak', 'ear', 'inner ear', 'middle ear', 'eardrum', 'tympanic membrane', 'pars tensa'], placenta: ['plasenta', 'placenta'],
  breast: ['meme', 'meme dokusu', 'breast'], 'skeletal-muscle': ['iskelet kası', 'skeletal muscle'],
};

const mechanisms: { id: string; organ: OrganId; terms: string[]; description: string; section: string[] }[] = [
  { id: 'cardiac-cycle', organ: 'heart', terms: ['kalp döngüsü', 'sistol', 'diyastol', 'cardiac cycle', 'systole', 'diastole', 'kapakları', 'aort kapağı', 'aortic valve', 'heart valves', 'valva aortae'],
    description: 'Kalp kapakları iki yanındaki basınç farkına göre açılıp kapanır. Sol karıncık basıncı aort basıncını aşınca aort kapağı açılır. Karıncık gevşerken basınç ilişkisi tersine döner ve kapak kapanır.',
    section: ['19-3-cardiac-cycle', 'Cardiac cycle'] },
  { id: 'gas-exchange', organ: 'lungs', terms: ['gaz değişimi', 'gaz alışverişi', 'gas exchange', 'oksijen kana', 'oksijen kanda', 'oxygen enters the blood', 'respiratory membrane'],
    description: 'Alveol ve kılcal damar arasında gazlar kısmi basınç farklarına göre difüzyonla geçer. Akciğerde oksijen alveolden kana, karbondioksit kandan alveole geçer.',
    section: ['22-4-gas-exchange', 'Gas exchange'] },
  { id: 'filtration', organ: 'kidneys', terms: ['glomerüler filtrasyon', 'glomerul filtrasyon', 'glomerular filtration', 'idrar nasıl oluşur', 'böbrek kanı nasıl süzer', 'urine formation', 'glomerulus', 'glomerül'],
    description: 'Glomerülde kılcal damar basıncı suyu ve küçük çözünenleri Bowman kapsülüne iter. Kan hücreleri ve büyük proteinlerin çoğu damarda kalır. Tübüllerde geri emilim ve salgılama süzüntünün bileşimini değiştirir.',
    section: ['25-5-physiology-of-urine-formation', 'Physiology of urine formation'] },
  { id: 'bile', organ: 'gallbladder', terms: ['safra ne işe yarar', 'yağların sindirimi', 'how does bile', 'bile and fat', 'bile production'],
    description: 'Safra karaciğerde üretilir, safra kesesinde depolanıp yoğunlaşır ve onikiparmak bağırsağına boşalır. Safra tuzları yağ damlalarının dağılmasına yardımcı olur.',
    section: bile },
  { id: 'peristalsis', organ: 'esophagus', terms: ['peristaltizm', 'peristalsis', 'yutma nasıl', 'swallowing'],
    description: 'Yemek borusu duvarındaki kasların sıralı kasılması lokmayı mideye iter. Alt özofagus sfinkteri geçiş sırasında gevşer ve daha sonra geri kaçışı sınırlar.',
    section: sections.esophagus },
  { id: 'synapse', organ: 'nerves', terms: ['sinaptik iletim', 'synaptic transmission', 'chemical synapse', 'sinaps', 'synapse', 'nörotransmitter salınımı'],
    description: 'Kimyasal sinapsta aksiyon potansiyeli sinir ucuna ulaşınca kalsiyum girişi artar. Salınan nörotransmitter karşı hücredeki reseptörleri etkiler.',
    section: ['12-5-communication-between-neurons', 'Communication between neurons'] },
];

const normalize = (text: string) => text.toLocaleLowerCase('tr').normalize('NFKD')
  .replace(/\p{M}/gu, '').replaceAll('ı', 'i').replace(/[^a-z0-9]+/g, ' ').trim();

function matcher(terms: string[]) {
  return [...new Set(terms.map(normalize))].filter(term => term.length >= 3).map(term => ({
    term, pattern: new RegExp('(?:^| )' + term +
      '(?:s|ler|lar|in|un|nin|nun|i|u|a|e|da|de|ta|te|nda|nde|dan|den|yi|yu|ni|nu)?(?: |$)'),
  }));
}
const entries = organs.map(organ => ({
  organ,
  terms: matcher([organ.name, organ.latin, ...aliases[organ.id], ...organ.structures.flatMap(label => label.split(/[()]/))]),
}));
const mechanismEntries = mechanisms.map(mechanism => ({ ...mechanism, matches: matcher(mechanism.terms) }));
const citation = ([slug, title]: readonly string[]) => ({ title: 'OpenStax · ' + title, url: sourceBase + slug });

export function findAtlasKnowledge(question: string) {
  const query = normalize(question);
  const scores = (terms: ReturnType<typeof matcher>) => terms.reduce((best, term) =>
    term.pattern.test(query) ? Math.max(best, term.term.length) : best, 0);
  const processes = mechanismEntries.map(item => ({ item, score: scores(item.matches) }))
    .filter(entry => entry.score).sort((a, b) => b.score - a.score).slice(0, 2)
    .map(({ item }) => ({ id: item.id, organ: item.organ, description: item.description, source: citation(item.section) }));
  const organIds = [...new Set([...processes.map(item => item.organ), ...entries.map(entry => ({
    id: entry.organ.id, score: scores(entry.terms),
  })).filter(entry => entry.score).sort((a, b) => b.score - a.score).map(entry => entry.id)])].slice(0, 3);
  return {
    processes,
    organs: organIds.flatMap(id => {
      const organ = organs.find(item => item.id === id);
      const section = organ?.sourceSection ?? sections[id];
      return organ && section ? [{ ...organ, source: citation(section) }] : [];
    }),
  };
}
