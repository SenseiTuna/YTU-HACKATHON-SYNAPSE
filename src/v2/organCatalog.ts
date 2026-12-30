import { caseGuides } from './caseGuides.ts';
import { expansionCases } from './expansionCases.ts';
import { expansionOrgans, type ExpansionOrganId } from './expansionOrgans.ts';
import type { OrganSystem } from './organSystems.ts';

export type { OrganSystem } from './organSystems.ts';
export type OriginalOrganId = 'heart' | 'lungs' | 'airways' | 'pleura' | 'esophagus' | 'stomach'
  | 'liver' | 'gallbladder' | 'intestines' | 'kidneys' | 'ureters' | 'bladder'
  | 'brain' | 'spinal-cord' | 'nerves';
export type OrganId = OriginalOrganId | ExpansionOrganId;

export interface Organ {
  id: OrganId;
  name: string;
  latin: string;
  system: OrganSystem;
  description: string;
  structures: readonly string[];
  sourceSection?: readonly [string, string];
}

export interface OrganCase {
  id: string;
  name: string;
  organs: readonly OrganId[];
  structures: readonly string[];
  existing?: boolean;
  /** Open the five-stage scene directly without a separate HTML model. */
  nativeModel?: boolean;
  system?: OrganSystem;
  aliases?: readonly string[];
  anatomyNote?: string;
}

export const organs: Organ[] = [
  { id: 'heart', name: 'Kalp', latin: 'Cor', system: 'Dolaşım',
    description: 'Sağ karıncık kanı akciğerlere, sol karıncık ise aort yoluyla vücuda pompalar. Kapaklar kanın geri kaçmasını önler.',
    structures: ['Atria cordis (kulakçıklar)', 'Ventriculi cordis (karıncıklar)', 'Valvae cordis (kalp kapakları)', 'Arteriae coronariae (koroner atardamarlar)'] },
  { id: 'lungs', name: 'Akciğerler', latin: 'Pulmones', system: 'Solunum',
    description: 'Alveollerde oksijen solunan havadan kana, karbondioksit ise kandan dışarı verilen havaya geçer.',
    structures: ['Lobi pulmonis (akciğer lobları)', 'Alveoli pulmonis (hava kesecikleri)', 'Arteriae pulmonales (akciğer atardamarları)'] },
  { id: 'airways', name: 'Soluk borusu ve bronşlar', latin: 'Trachea et bronchi', system: 'Solunum',
    description: 'Soluk borusu iki ana bronşa ayrılır. Bronşlar ve daha küçük bronşçuklar havayı akciğerlerin derinindeki alveollere taşır.',
    structures: ['Trachea (soluk borusu)', 'Carina tracheae (soluk borusunun çatallanma sırtı)', 'Bronchi principales (ana bronşlar)', 'Bronchioli (bronşçuklar)'] },
  { id: 'pleura', name: 'Akciğer zarı', latin: 'Pleura', system: 'Solunum',
    description: 'İki yaprak arasındaki ince sıvı tabakası, soluk alıp verirken akciğer yüzeyinin göğüs duvarına karşı düşük sürtünmeyle kaymasını sağlar.',
    structures: ['Pleura visceralis (akciğeri örten yaprak)', 'Pleura parietalis (göğüs duvarını döşeyen yaprak)', 'Cavitas pleuralis (plevra boşluğu)'] },
  { id: 'esophagus', name: 'Yemek borusu', latin: 'Oesophagus', system: 'Sindirim',
    description: 'Kasların dalga biçimindeki kasılması lokmayı mideye taşır. Alt uçtaki sfinkter mide içeriğinin yukarı kaçmasını sınırlar.',
    structures: ['Oesophagus (yemek borusu)', 'Hiatus oesophageus (diyaframdaki geçiş)', 'Cardia (mide girişi)'] },
  { id: 'stomach', name: 'Mide', latin: 'Gaster', system: 'Sindirim',
    description: 'Mide besinleri kas hareketleriyle karıştırır. Asit ve pepsin protein sindirimini başlatır, pilor ise içeriğin ince bağırsağa geçişini düzenler.',
    structures: ['Cardia (mide girişi)', 'Corpus gastricum (mide gövdesi)', 'Antrum pyloricum (pilor antrumu)', 'Pylorus (mide çıkışı)'] },
  { id: 'liver', name: 'Karaciğer', latin: 'Hepar', system: 'Sindirim',
    description: 'Karaciğer emilen besinleri işler, bazı plazma proteinlerini üretir ve yağların sindirimine yardımcı olan safrayı salgılar.',
    structures: ['Lobulus hepatis (karaciğer lobülü)', 'Hepatocytus (karaciğer hücresi)', 'Ductus hepaticus communis (ortak karaciğer kanalı)'] },
  { id: 'gallbladder', name: 'Safra kesesi ve yolları', latin: 'Vesica biliaris', system: 'Sindirim',
    description: 'Safra kesesi karaciğerin ürettiği safrayı depolar ve yoğunlaştırır. Safra kanalları safrayı onikiparmak bağırsağına taşır.',
    structures: ['Vesica biliaris (safra kesesi)', 'Ductus cysticus (kese kanalı)', 'Ductus choledochus (ana safra kanalı)', 'Duodenum (onikiparmak bağırsağı)'] },
  { id: 'intestines', name: 'Bağırsaklar', latin: 'Intestinum tenue et intestinum crassum', system: 'Sindirim',
    description: 'İnce bağırsakta sindirimin ve besin emiliminin büyük bölümü gerçekleşir. Kalın bağırsak kalan içeriğin suyunu emer ve dışkıyı şekillendirir.',
    structures: ['Duodenum (onikiparmak bağırsağı)', 'Jejunum ve ileum (ince bağırsak bölümleri)', 'Colon (kolon)', 'Plexus myentericus (bağırsak duvarındaki sinir ağı)'] },
  { id: 'kidneys', name: 'Böbrekler', latin: 'Renes', system: 'Boşaltım',
    description: 'Nefronlar kanı süzer, gerekli maddelerin bir bölümünü geri emer ve idrarı oluşturur. Böbrekler sıvı, elektrolit ve asit-baz dengesine katkı sağlar.',
    structures: ['Cortex renalis (böbrek kabuğu)', 'Medulla renalis (böbrek özü)', 'Nephron (nefron)', 'Pelvis renalis (böbrek havuzcuğu)'] },
  { id: 'ureters', name: 'Üreterler', latin: 'Ureteres', system: 'Boşaltım',
    description: 'Üreterlerin kas duvarı idrarı böbrek havuzcuğundan mesaneye taşır. Mesane duvarı içindeki eğimli geçiş, idrarın geri akmasını sınırlar.',
    structures: ['Pelvis renalis (böbrek havuzcuğu)', 'Ureter (böbrekten mesaneye uzanan kanal)', 'Pars intramuralis ureteris (üreterin mesane duvarından geçen bölümü)'] },
  { id: 'bladder', name: 'Mesane', latin: 'Vesica urinaria', system: 'Boşaltım',
    description: 'Mesane idrarı depolar. İdrar yaparken duvarındaki detrusor kası kasılır ve idrar üretradan dışarı çıkar.',
    structures: ['Trigonum vesicae (mesane üçgeni)', 'Ostia ureterum (üreter ağızları)', 'Musculus detrusor vesicae (mesane kası)', 'Urethra (idrarı dışarı taşıyan kanal)'] },
  { id: 'brain', name: 'Beyin', latin: 'Encephalon', system: 'Sinir',
    description: 'Beyin duyusal bilgiyi işler, hareketleri planlar ve düzenler. Beyin sapı solunum gibi yaşamsal işlevlerin kontrolüne katılır.',
    structures: ['Cortex cerebri (beyin kabuğu)', 'Substantia alba (beyaz cevher)', 'Substantia nigra (kara madde)', 'Striatum (çizgili cisim)'] },
  { id: 'spinal-cord', name: 'Omurilik', latin: 'Medulla spinalis', system: 'Sinir',
    description: 'Omurilik beyinle vücut arasında duyu ve hareket sinyallerini iletir. Bazı refleks yanıtlarını da kendi devreleri içinde düzenler.',
    structures: ['Medulla spinalis (omurilik)', 'Substantia alba (beyaz cevher)', 'Conus medullaris (omuriliğin alt ucu)', 'Cauda equina (alt uçtan aşağı uzanan sinir kökleri)'] },
  { id: 'nerves', name: 'Sinir kökleri ve çevresel sinirler', latin: 'Radices nervorum spinalium et nervi peripherici', system: 'Sinir',
    description: 'Duyu lifleri çevreden omuriliğe bilgi taşır. Motor lifler ise merkezî sinir sisteminin komutlarını kaslara iletir.',
    structures: ['Radices nervorum spinalium (spinal sinir kökleri)', 'Plexus brachialis (kol sinir ağı)', 'Plexus lumbosacralis (bel ve sakrum sinir ağı)', 'Nervus ischiadicus (siyatik sinir)'] },
  ...expansionOrgans,
];

const newCases: OrganCase[] = [
  { id: 'pneumonia', name: 'Lober pnömoni (zatürre)', organs: ['lungs'],
    structures: ['Lobus inferior pulmonis dextri (sağ akciğer alt lobu)', 'Alveoli pulmonis (hava kesecikleri)', 'Septa interalveolaria (alveoller arası bölmeler)'] },
  { id: 'asthma', name: 'Astım', organs: ['airways', 'lungs'],
    structures: ['Bronchus (bronş)', 'Bronchiolus (bronşçuk)', 'Hava yolu düz kası', 'Mukoza ve hava yolu lümeni'] },
  { id: 'emphysema', name: 'KOAH · Amfizem', organs: ['lungs', 'airways'],
    structures: ['Bronchiolus respiratorius (solunumsal bronşçuk)', 'Ductus alveolaris (alveol kanalı)', 'Septa interalveolaria (alveoller arası bölmeler)', 'Elastik lifler'] },
  { id: 'pneumothorax', name: 'Pnömotoraks', organs: ['pleura', 'lungs'],
    structures: ['Pleura parietalis (göğüs duvarı yaprağı)', 'Cavitas pleuralis (havanın biriktiği boşluk)', 'Pleura visceralis (akciğer yüzeyindeki yaprak)', 'Pulmo (akciğer)'] },
  { id: 'pulmonary-embolism', name: 'Pulmoner emboli', organs: ['lungs', 'heart'],
    structures: ['Ventriculus dexter (sağ karıncık)', 'Truncus pulmonalis (akciğer atardamarı gövdesi)', 'Segmental pulmoner arter dalı', 'İlgili alveoller ve kılcal damar yatağı'] },
  { id: 'gerd', name: 'Gastroözofageal reflü hastalığı', organs: ['esophagus', 'stomach'],
    structures: ['Distal oesophagus (yemek borusunun alt bölümü)', 'Alt özofagus sfinkter bölgesi', 'Cardia (mide girişi)', 'Crura diaphragmatis (diyafram krusları)'] },
  { id: 'gastritis-ulcer', name: 'Gastrit ve peptik ülser', organs: ['stomach', 'intestines'],
    structures: ['Tunica mucosa gastris (mide mukozası)', 'Antrum pyloricum (pilor antrumu)', 'Duodenumun ilk bölümü (bulbus duodeni)', 'Lamina muscularis mucosae (mukozanın kas tabakası)'] },
  { id: 'gallstones', name: 'Safra taşı ve safra kanalı tıkanıklığı', organs: ['gallbladder', 'liver'],
    structures: ['Vesica biliaris (kesede taş)', 'Ductus cysticus (kese çıkışı)', 'Ductus hepaticus communis (ortak karaciğer kanalı)', 'Ductus choledochus (ana safra kanalı)'] },
  { id: 'fatty-liver', name: 'Karaciğer yağlanması (hepatosteatoz)', organs: ['liver'],
    structures: ['Lobulus hepatis (karaciğer lobülü)', 'Hepatocytus (karaciğer hücresi)', 'Hücre içi yağ damlacıkları', 'Karaciğer sinüzoidleri'] },
  { id: 'ibs', name: 'İrritabl bağırsak sendromu (İBS)', organs: ['intestines'],
    structures: ['Colon (kolon)', 'Tunica muscularis (bağırsak kas tabakası)', 'Plexus myentericus (enterik sinir ağı)', 'Viseral duyu yolları', 'Ganglion spinale (arka kök gangliyonu)', 'Omuriliğin arka boynuzu'] },
  { id: 'bowel-obstruction', name: 'Bağırsak tıkanıklığı ve paralitik ileus', organs: ['intestines'],
    structures: ['Mekanik tıkanıklıkta geçiş noktası', 'Proksimal ve distal bağırsak ansları', 'Paralitik ileusta peristaltizmi azalmış bağırsak segmentleri'] },
  { id: 'kidney-stone', name: 'Böbrek taşı ve üreter tıkanıklığı', organs: ['kidneys', 'ureters'],
    structures: ['Calices renales (böbrek çanakları)', 'Pelvis renalis (böbrek havuzcuğu)', 'Ureter (taşın takılabildiği kanal)'] },
  { id: 'uti', name: 'İdrar yolu enfeksiyonu · Sistit ve piyelonefrit', organs: ['bladder', 'ureters', 'kidneys'],
    structures: ['Vesica urinaria (sistitte mesane)', 'Ureter (yukarı ilerleyebilen enfeksiyon yolu)', 'Pelvis renalis (böbrek havuzcuğu)', 'Böbrek parankimi (piyelonefrit odağı)'] },
  { id: 'chronic-kidney-disease', name: 'Kronik böbrek hastalığı · Nefron kaybı', organs: ['kidneys'],
    structures: ['Nephron (nefron)', 'Glomerulus (süzme yapan kılcal damar yumağı)', 'Tubulus renalis (böbrek tübülü)', 'Cortex renalis (böbrek kabuğu)'] },
  { id: 'polycystic-kidney', name: 'Polikistik böbrek hastalığı', organs: ['kidneys'],
    structures: ['Cortex renalis (böbrek kabuğu)', 'Medulla renalis (böbrek özü)', 'Sıvı dolu kistler', 'Kistler arasındaki böbrek parankimi'] },
  { id: 'vesicoureteral-reflux', name: 'Vezikoüreteral reflü', organs: ['bladder', 'ureters', 'kidneys'],
    structures: ['Vesica urinaria (mesane)', 'Pars intramuralis ureteris (mesane duvarındaki üreter bölümü)', 'Ureter (geri kaçış yolu)', 'Pelvis renalis (derece II ve üzeri reflüde ulaşılan böbrek havuzcuğu)'] },
  { id: 'epilepsy', name: 'Epilepsi · Fokal başlangıçlı nöbet', organs: ['brain'],
    structures: ['Cortex cerebri (beyin kabuğu)', 'Kortikal odak', 'Sol temporal korteks', 'Odağa bağlı kortikal ağlar'] },
  { id: 'multiple-sclerosis', name: 'Multipl skleroz (MS)', organs: ['brain', 'spinal-cord'],
    structures: ['Substantia alba (beyin ve omuriliğin beyaz cevheri)', 'Merkezî sinir sistemi aksonu', 'Miyelin kılıfı', 'Ranvier düğümleri'] },
  { id: 'parkinson', name: 'Parkinson hastalığı', organs: ['brain'],
    structures: ['Substantia nigra pars compacta (kara maddenin kompakt bölümü)', 'Nigrostriatal yol', 'Putamen ve nucleus caudatus (kaudat çekirdek)', 'Striatum (çizgili cisim)', 'Bazal gangliyonların motor devresi'] },
  { id: 'radiculopathy', name: 'Disk fıtığına bağlı radikülopati', organs: ['nerves', 'spinal-cord'],
    structures: ['Discus intervertebralis (omurlar arası disk)', 'Boyun örneği: C5–C6 diski ve C6 kökü', 'Bel örneği: L4–L5 posterolateral fıtık ve L5 kökü', 'Tutulan kökün uzuvdaki duyu ve motor dağılımı'] },
];

// Reuse the titles and labelled structures from the published circulation models.
const circulationLinks: Partial<Record<string, OrganId[]>> = {
  mitral: ['heart'], aortic: ['heart'], coronary: ['heart'], infarction: ['heart'],
  failure: ['heart'], arrhythmia: ['heart'], congenital: ['heart'],
  hypertension: ['vessels', 'heart', 'kidneys'], atherosclerosis: ['vessels'], pad: ['vessels'],
  aneurysm: ['vessels'], varicose: ['vessels'], venous: ['vessels'],
  dvt: ['lungs', 'vessels'], stroke: ['brain', 'vessels'],
};

const existingCases: OrganCase[] = Object.entries(caseGuides).flatMap(([id, guide]) => {
  const related = circulationLinks[id];
  if (!related || !guide) return [];
  return [{
    id, name: id === 'dvt' ? 'Derin ven trombozu · Olası pulmoner emboli rotası' : guide.title,
    organs: related, system: 'Dolaşım', existing: true,
    structures: guide.structures.map(([latin, turkish]) => latin + ' (' + turkish + ')'),
  }];
});

export const organCases: OrganCase[] = [...newCases, ...existingCases, ...expansionCases];

export function caseSystem(entry: OrganCase) {
  return entry.system ?? organs.find(organ => organ.id === entry.organs[0])?.system;
}

export function organInSystem(organ: Organ, system: string) {
  return organ.system === system || organCases.some(entry =>
    caseSystem(entry) === system && entry.organs.includes(organ.id));
}

// Broad tissue layers and alternative pelvic anatomies open with their system or case.
const contextualLayers = new Set<OrganId>([
  'skin', 'skeletal-muscle', 'adipose', 'breast', 'vessels', 'lymphatics', 'bone-marrow',
  'uterus', 'ovaries', 'testes', 'prostate', 'placenta',
]);

export function visibleOrganIds(system: string, selected?: OrganId, entry?: OrganCase) {
  return organs.filter(organ => organ.id === selected || entry?.organs.includes(organ.id) ||
    (system ? organInSystem(organ, system) : !contextualLayers.has(organ.id))).map(organ => organ.id);
}
