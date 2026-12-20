import type { OrganId } from '../v2/organCatalog.ts';

export type Body = 'male' | 'female';
export type Preset = 'torso' | 'body' | 'organs' | 'head';
export interface Part {
  id: string;
  conceptId: string;
  name: string;
  system: string;
  bounds: number[];
  vertexCount: number;
  indexCount: number;
}
export interface Group { name: string; id: string; elements: string[] }
export interface Catalog { source: string; parts: Part[]; groups: Group[] }
export type Target = Group & { organ?: OrganId };
export type Layer = { id: string; tr: string; en: string; color: string };

export const layers: Layer[] = [
  { id: 'skeletal', tr: 'İskelet', en: 'Skeleton', color: '#f2dec1' },
  { id: 'borrowed', tr: 'Ek kemikler', en: 'Supplemental bones', color: '#cbbda5' },
  { id: 'muscular', tr: 'Kaslar', en: 'Muscles', color: '#cd6053' },
  { id: 'donor-muscle', tr: 'Ek bacak kasları', en: 'Donor leg muscles', color: '#b56a64' },
  { id: 'connective', tr: 'Bağ dokusu', en: 'Connective tissue', color: '#c5cfd1' },
  { id: 'cardiac', tr: 'Kalp', en: 'Heart', color: '#e14b54' },
  { id: 'arterial', tr: 'Atardamarlar', en: 'Arteries', color: '#f63d46' },
  { id: 'venous', tr: 'Toplardamarlar', en: 'Veins', color: '#468cdf' },
  { id: 'respiratory', tr: 'Solunum', en: 'Respiratory', color: '#db9297' },
  { id: 'digestive', tr: 'Sindirim', en: 'Digestive', color: '#de9170' },
  { id: 'brain', tr: 'Beyin', en: 'Brain', color: '#e2ada5' },
  { id: 'nervous', tr: 'Sinir sistemi', en: 'Nervous system', color: '#ffd17c' },
  { id: 'sensory', tr: 'Duyu organları', en: 'Sensory organs', color: '#88c9d4' },
  { id: 'urinary', tr: 'İdrar yolları', en: 'Urinary system', color: '#d18261' },
  { id: 'lymphatic', tr: 'Lenf sistemi', en: 'Lymphatic', color: '#66cea5' },
  { id: 'endocrine', tr: 'Endokrin', en: 'Endocrine', color: '#c3a2e5' },
  { id: 'reproductive', tr: 'Üreme', en: 'Reproductive', color: '#ce7798' },
  { id: 'pregnancy', tr: 'Gebelik', en: 'Pregnancy', color: '#e8a59b' },
  { id: 'integumentary', tr: 'Deri ve ekleri', en: 'Integumentary', color: '#c4a38a' },
];

export function presetLayers(available: string[], preset: Preset) {
  const skip = new Set(['integumentary', 'pregnancy', 'reproductive']);
  if (preset === 'organs') for (const key of ['muscular','skeletal','connective','borrowed','donor-muscle','venous','arterial']) skip.add(key);
  if (preset === 'head') return available.filter(key => ['nervous','brain','sensory','skeletal','borrowed','arterial','venous','endocrine'].includes(key));
  return available.filter(key => !skip.has(key));
}

const terms: Record<string, string> = {
  heart: 'Kalp', brain: 'Beyin', skull: 'Kafatası', 'frontal bone': 'Alın kemiği',
  'parietal bone': 'Duvar kemiği', 'temporal bone': 'Şakak kemiği', mandible: 'Alt çene kemiği',
  'occipital bone': 'Art kafa kemiği', 'nasal bone': 'Burun kemiği', 'zygomatic bone': 'Elmacık kemiği',
  maxilla: 'Üst çene', 'external ear': 'Dış kulak', 'optic nerve': 'Görme siniri',
  'spinal cord': 'Omurilik', 'vertebral column': 'Omurga', cerebellum: 'Beyincik',
  'lateral ventricle': 'Yan ventrikül', 'third ventricle': 'Üçüncü ventrikül', 'fourth ventricle': 'Dördüncü ventrikül',
  lungs: 'Akciğerler', lung: 'Akciğer', 'left lungs (left)': 'Sol akciğer', 'lungs (right)': 'Sağ akciğer',
  trachea: 'Soluk borusu', 'main bronchus': 'Ana bronş', 'tracheal cartilage': 'Trakea kıkırdağı',
  eye: 'Göz', eyes: 'Gözler', eyeball: 'Göz küresi', retina: 'Retina', cornea: 'Kornea', nose: 'Burun',
  tooth: 'Diş', teeth: 'Dişler', tongue: 'Dil', 'aortic valve': 'Aort kapağı', 'mitral valve': 'Mitral kapak',
  'tricuspid valve': 'Triküspit kapak', 'pulmonary valve': 'Pulmoner kapak', 'pulmonary trunk': 'Akciğer atardamarı gövdesi',
  'anterior cusp of aortic valve': 'Aort kapağının ön yaprakçığı', 'wall of ventricle': 'Karıncık duvarı',
  'left ventricle': 'Sol karıncık', 'right ventricle': 'Sağ karıncık', 'left cardiac atrium': 'Sol kulakçık',
  'right cardiac atrium': 'Sağ kulakçık', 'wall of left atrium': 'Sol kulakçık duvarı',
  'wall of right atrium': 'Sağ kulakçık duvarı', 'interventricular septum': 'Karıncıklar arası bölme',
  aorta: 'Aort', 'aortic arch': 'Aort yayı', 'arch of aorta': 'Aort yayı', 'ascending aorta': 'Çıkan aort',
  'abdominal aorta': 'Karın aortu', 'inferior vena cava': 'Alt ana toplardamar', 'superior vena cava': 'Üst ana toplardamar',
  'common carotid artery': 'Ortak şah damarı', 'brachial artery': 'Kol atardamarı', 'femoral artery': 'Uyluk atardamarı',
  stomach: 'Mide', liver: 'Karaciğer', 'capsule of the liver': 'Karaciğer kapsülü', 'caudate lobe of liver': 'Karaciğerin kaudat lobu',
  gallbladder: 'Safra kesesi', pancreas: 'Pankreas', spleen: 'Dalak', esophagus: 'Yemek borusu',
  'small intestine': 'İnce bağırsak', 'large intestine': 'Kalın bağırsak', colon: 'Kolon', rectum: 'Rektum',
  'ascending colon': 'Çıkan kolon', 'descending colon': 'İnen kolon', 'transverse colon': 'Enine kolon',
  ileum: 'İleum', duodenum: 'Onikiparmak bağırsağı', 'mesentery of small intestine': 'İnce bağırsak mezenteri',
  kidney: 'Böbrek', ureter: 'Üreter', urethra: 'Üretra', 'urinary bladder': 'Mesane',
  'adrenal gland': 'Böbreküstü bezi', 'pituitary gland': 'Hipofiz bezi', 'pineal body': 'Epifiz bezi',
  skin: 'Deri', prostate: 'Prostat', testis: 'Testis', ovary: 'Yumurtalık', uterus: 'Rahim',
  'mammary gland': 'Meme bezi', 'anterior wall of uterus': 'Rahmin ön duvarı',
  clavicle: 'Köprücük kemiği', scapula: 'Kürek kemiği', humerus: 'Kol kemiği', radius: 'Radius', ulna: 'Ulna',
  sternum: 'Göğüs kemiği', 'body of sternum': 'Göğüs kemiği gövdesi', rib: 'Kaburga', 'first rib': 'Birinci kaburga',
  'hip bone': 'Kalça kemiği', pelvis: 'Pelvis', femur: 'Uyluk kemiği', tibia: 'Kaval kemiği',
  fibula: 'Kamış kemiği', patella: 'Diz kapağı', sacrum: 'Sağrı kemiği', diaphragm: 'Diyafram',
  'deltoid': 'Deltoid kası', 'acromial part of right deltoid': 'Sağ deltoid kası, orta bölüm',
  'skull and face (male-derived)': 'Kafatası ve yüz (ek kemikler)', 'shoulder': 'Omuz',
  'shoulder, arm and hand (male-derived)': 'Omuz, kol ve el (ek kemikler)',
  'knee': 'Diz', 'knee joint': 'Diz eklemi', 'ligaments of knee': 'Diz bağları',
  'articular cartilage of knee': 'Diz eklem kıkırdağı', 'coronary artery': 'Koroner atardamar',
  'lumbar vertebral column': 'Bel omurları', 'thoracic vertebral column': 'Göğüs omurları',
  'cervical vertebral column': 'Boyun omurları', 'upper limb': 'Üst ekstremite',
  'lower limb': 'Alt ekstremite', 'vertebra': 'Omur', 'joint': 'Eklem',
  'omentum': 'Omentum', 'choroid plexus of cerebral hemisphere': 'Koroid pleksus',
  'flexor retinaculum of right wrist': 'Sağ el bileği fleksör retinakulumu',
  'flexor retinaculum of left wrist': 'Sol el bileği fleksör retinakulumu',
  'brachialis': 'Brakiyalis kası', 'sartorius': 'Terzi kası', 'soleus': 'Soleus kası',
  'tibialis anterior': 'Ön tibial kas', 'tibialis posterior': 'Arka tibial kas',
  'external intercostal muscle': 'Dış interkostal kas', 'internal intercostal muscle': 'İç interkostal kas',
  'corpus callosum': 'Korpus kallozum', 'medulla oblongata': 'Omurilik soğanı',
  'ilium': 'İlium', 'hippocampus': 'Hipokampus', 'rectus abdominis': 'Düz karın kası',
  'biceps brachii': 'Pazı kası', 'pectoralis major': 'Büyük göğüs kası', 'pectoralis minor': 'Küçük göğüs kası',
  'sternocostal part of right pectoralis major': 'Sağ büyük göğüs kasının sternokostal bölümü',
  trapezius: 'Trapez kası', 'latissimus dorsi': 'Geniş sırt kası', 'external oblique': 'Dış oblik kas',
  'gluteus maximus': 'Büyük kalça kası', 'rectus femoris': 'Düz uyluk kası', masseter: 'Çiğneme kası',
  'sternocleidomastoid': 'Sternokleidomastoid kası', 'supraspinatus': 'Supraspinatus kası',
};

// Do not guess at translations of, for example, numbered vessel branches.
export function nameOf(name: string, english: boolean) {
  const key = name.toLowerCase();
  if (!english) {
    if (Object.hasOwn(terms, key)) return terms[key];
    const prefix = key.match(/^(left|right) (.+)$/);
    const suffix = key.match(/^(.*) \((left|right)\)$/);
    const direction = prefix?.[1] ?? suffix?.[2];
    const stem = prefix?.[2] ?? suffix?.[1];
    if (direction && stem) {
      if (Object.hasOwn(terms, stem)) return (direction === 'left' ? 'Sol ' : 'Sağ ') + terms[stem].toLocaleLowerCase('tr');
    }
    if (/^hepatovenous segment /.test(key)) return 'Karaciğer segmenti ' + name.split(' ').at(-1);
  }
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function normalize(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i').trim();
}

const organPatterns: [OrganId, RegExp][] = [
  ['heart', /^(heart|aortic valve|mitral valve|tricuspid valve|pulmonary valve)$|coronary artery/],
  ['brain', /^brain$|cerebr|cerebell|gyrus|thalamus|hippocampus|medulla oblongata|(?:lateral|third|fourth) ventricle/],
  ['spinal-cord', /spinal cord/], ['eyes', /\beye(s|ball)?\b|\bretina(?:l)?\b|macula|cornea|optic nerve/],
  ['lungs', /\blungs?\b|bronchopulmonary/], ['airways', /trachea|bronch/],
  ['breast', /mammary|lactiferous|areola|nipple/], ['nose', /nasal|\bnose\b/],
  ['pharynx', /pharyn/], ['teeth', /tooth|teeth|gingiva/], ['ears', /external ear/],
  ['gallbladder', /gallbladder|bile duct/], ['liver', /liver|hepatic|hepatovenous/],
  ['pancreas', /pancrea/], ['esophagus', /^esophagus$/], ['stomach', /^stomach$/],
  ['intestines', /intestine|colon|duodenum|ileum|jejunum|rectum|cecum/],
  ['kidneys', /kidney|\brenal /], ['bladder', /bladder/], ['ureters', /ureter/],
  ['uterus', /uterus|myometrium|endometrium/], ['ovaries', /ovar(y|ian)/],
  ['testes', /testis|pampiniform/], ['prostate', /prostate/], ['adipose', /adipose/],
  ['knee', /patella|meniscus|cruciate|\bknee\b/], ['shoulder', /shoulder|supraspinatus|deltoid|rotator cuff/],
  ['wrist', /\bcarpal\b|\bwrist\b/], ['elbow', /elbow|extensor carpi radialis brevis/],
  ['lumbar-spine', /lumbar vertebra/], ['vessels', /artery|vein|aorta\b|vena cava/],
];
export function organFor(t: Group, part?: Part): OrganId | undefined {
  const byLayer: Record<string, OrganId> = {
    cardiac: 'heart', arterial: 'vessels', venous: 'vessels', brain: 'brain', pregnancy: 'placenta',
  };
  if (part && byLayer[part.system]) return byLayer[part.system];
  const key = t.name.toLowerCase();
  const organ = organPatterns.find(([, test]) => test.test(key))?.[0];
  if (organ) return organ;
  if (part?.system === 'lymphatic') return 'lymphatics';
  if (part?.system === 'integumentary') return 'skin';
  if (part?.system === 'muscular' || part?.system === 'donor-muscle') return 'skeletal-muscle';
  if (part?.system === 'nervous' && /nerve/.test(key)) return 'nerves';
}
export function buildTargets(catalog: Catalog) {
  const partOrgans = new Map<string,OrganId>();
  for (const group of catalog.groups) {
    const organ = organFor(group);
    if (organ && /^(liver|brain|uterus|pancreas|urinary bladder|lungs|spinal cord|kidney|mammary gland)$/i.test(group.name)) {
      for (const id of group.elements) partOrgans.set(id,organ);
    }
  }
  const targets: Target[] = catalog.groups.map(g => ({ ...g, organ: organFor(g) }));
  for (const p of catalog.parts) {
    const g = { id: p.id, name: p.name, elements: [p.id] };
    const region = partOrgans.get(p.id);
    targets.push({ ...g, organ: region && !['venous','arterial'].includes(p.system) ? region : organFor(g,p) });
  }
  return targets;
}

export function searchIndex(targets: Target[], parts: Map<string, Part>, extra = new Map<string,string[]>()) {
  const aliases: Record<string,string[]> = {
    lungs:['akciğer','lung','pulmones'], brain:['beyin','encephalon'], heart:['kalp','cor'],
    kidney:['böbrekler','kidneys','ren'], 'aortic valve':['aort kapağı','valva aortae'],
    'urinary bladder':['mesane','vesica urinaria'], liver:['karaciğer','hepar'],
  };
  const rows = targets.map(t => {
    const concept = parts.get(t.id)?.conceptId ?? '';
    return { t, keys: [t.name, nameOf(t.name, false), t.id, concept,...(aliases[t.name.toLowerCase()] ?? []),
      ...(extra.get(t.id) ?? [])].map(normalize) };
  });
  return (query: string) => {
    const q = normalize(query);
    if (!q) return [];
    return rows.flatMap(({ t, keys }) => {
      const score = keys.includes(q) ? 0 : keys.some(s => s.startsWith(q)) ? 1 : keys.some(s => s.includes(q)) ? 2 : 3;
      return score === 3 ? [] : [{ t, score }];
    }).sort((a,b) => a.score - b.score || a.t.name.length - b.t.name.length).map(r => r.t);
  };
}
