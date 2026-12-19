import type { Aspect, Bilingual, Practical, Structure } from '../practicals.ts';
import { book, fj, hra, series, structure } from './shared.ts';

const thorax: Practical['sources'] = [
  book('Anatomy, Thorax, Bronchial', 537353),
  book('Anatomy, Thorax, Lungs', 470197),
  book('Segmental Lung Resection', 567722),
  ['Bronchopulmonary segments', 'https://www.kenhub.com/en/library/anatomy/bronchopulmonary-segments'],
];

// Each row links names, not coordinate systems. FJ branches belong only to the male
// study. HRA supplies the segment surface and its namesake bronchus in the other two.
type Segment = {
  n: number;
  name: Bilingual;
  latin: string;
  segmentLatin: string;
  tree: string[];
  surface: number;
  bronchus: number;
  view: Aspect;
  branchView: Aspect;
  locate: Bilingual;
  trace: Bilingual;
  question: Bilingual;
  askBranch: Bilingual;
};

const right: Segment[] = [
  {
    n: 1, name: ['Apikal', 'Apical'], latin: 'apicalis', segmentLatin: 'apicale',
    tree: fj(2454, ...series(2520,2526)), surface: 763, bronchus: 807, view: 'front', branchView: 'front',
    locate: ['Sağ üst lobun tepesinde, ön ve arka segmentlerin üzerinde ara.', 'Look at the right apex above the anterior and posterior segments.'],
    trace: ['Sağ üst lob bronşundan tepeye doğru yükselen dalı izle.', 'Follow the ascending branch of the right upper lobe bronchus towards the apex.'],
    question: ['Sağ akciğerin tepesini hangi segment oluşturur?', 'Which segment forms the apex of the right lung?'],
    askBranch: ['Sağ üst lobda en yukarı uzanan bronş dallarını bul.', 'Find the highest branches in the right upper lobe.'],
  },
  {
    n: 2, name: ['Posterior', 'Posterior'], latin: 'posterior', segmentLatin: 'posterius',
    tree: fj(2458, ...series(2515,2519)), surface: 764, bronchus: 805, view: 'back', branchView: 'back',
    locate: ['Arkadan bak. Sağ üst lobda tepenin altında, eğik fissürün üzerinde ara.', 'From behind, look below the right apex and above the oblique fissure.'],
    trace: ['Sağ üst lobun tepe dalının arkasına ve dışına yönelen kolu izle.', 'Trace the branch running behind and lateral to the right apical branch.'],
    question: ['Sağ üst lobun sırta bakan bölümünde, S6’nın üzerinde hangi segment var?', 'Which segment lies above S6 on the back of the right upper lobe?'],
    askBranch: ['Sağ üst lobda sırta doğru dallanan bronşu seç.', 'Which right upper lobe bronchus branches towards the back?'],
  },
  {
    n: 3, name: ['Anterior', 'Anterior'], latin: 'anterior', segmentLatin: 'anterius',
    tree: fj(2453, ...series(2509,2514)), surface: 762, bronchus: 799, view: 'front', branchView: 'front',
    locate: ['Sağ üst lobun önünde, tepe ile yatay fissür arasına bak.', 'Look between the apex and the horizontal fissure on the front of the right upper lobe.'],
    trace: ['Sağ üst lobda tepe dalının önüne uzanan kolu bul.', 'Find the right upper lobe branch passing in front of the apical branch.'],
    question: ['Sağda yatay fissürün hemen üstünde öne bakan segment hangisi?', 'Which segment faces forward just above the right horizontal fissure?'],
    askBranch: ['Sağ üst lobda ön göğüs duvarına yönelen dalı bul.', 'Find the right upper lobe branch running towards the anterior chest wall.'],
  },
  {
    n: 4, name: ['Lateral', 'Lateral'], latin: 'lateralis', segmentLatin: 'laterale',
    tree: fj(2449, ...series(2503,2505)), surface: 760, bronchus: 801, view: 'right', branchView: 'front',
    locate: ['Sağ yandan iki fissür arasındaki kamanın dış bölümüne bak.', 'From the right, look at the outer part of the wedge between the two fissures.'],
    trace: ['Orta lobun iki dalından sağ kaburgalara doğru yayılanı izle.', 'Of the two middle lobe branches, follow the one spreading towards the right ribs.'],
    question: ['Orta lobun kaburgalara bakan dış segmentini seç.', 'Select the outer segment of the middle lobe facing the ribs.'],
    askBranch: ['Sağ orta lobda B5’in dışından geçen dal hangisi?', 'Which right middle lobe branch runs lateral to B5?'],
  },
  {
    n: 5, name: ['Medial', 'Medial'], latin: 'medialis', segmentLatin: 'mediale',
    tree: fj(2451, ...series(2506,2508)), surface: 759, bronchus: 802, view: 'front', branchView: 'right',
    locate: ['Önden bakınca orta lobun kalbe yakın iç kenarını bul.', 'From the front, find the medial edge of the middle lobe next to the heart.'],
    trace: ['Orta lobun öne ve aşağıya uzanan, orta hatta daha yakın dalını izle.', 'Follow the more medial middle lobe branch as it runs forwards and down.'],
    question: ['Sağ orta lobun kalbe komşu bölümünü hangi segment oluşturur?', 'Which segment of the right middle lobe borders the heart?'],
    askBranch: ['Sağda orta lobun iç kısmına hava taşıyan bronşu bul.', 'Find the branch ventilating the medial part of the right middle lobe.'],
  },
  {
    n: 6, name: ['Süperior', 'Superior'], latin: 'superior', segmentLatin: 'superius',
    tree: fj(2459, ...series(2495,2502)), surface: 757, bronchus: 806, view: 'back', branchView: 'back',
    locate: ['Sağ alt lobun arka yüzünde, bazal segmentlerin üstüne bak.', 'Look above the basal segments on the back of the right lower lobe.'],
    trace: ['Sağ alt lob bronşundan bazal dallardan önce arkaya ayrılan kolu bul.', 'Find the posterior branch leaving the right lower lobe bronchus before the basal branches.'],
    question: ['Sağ alt lobda tabanın üzerinde, S2’ye komşu segmenti seç.', 'Select the right lower lobe segment above the base next to S2.'],
    askBranch: ['Sağ alt lobun bazal gruba girmeyen üst dalı hangisi?', 'Which right lower lobe branch lies above the basal group?'],
  },
  {
    n: 7, name: ['Medial bazal', 'Medial basal'], latin: 'basalis medialis', segmentLatin: 'basale mediale',
    tree: fj(2456,2488), surface: 753, bronchus: 803, view: 'left', branchView: 'front',
    locate: ['Sağ akciğerin iç yüzünde, hilusun altındaki küçük alana bak.', 'Look for a small area below the hilum on the medial surface of the right lung.'],
    trace: ['Sağ alt lobun tabanında orta hatta yönelen kısa dalı ara.', 'Look for the short branch directed medially at the base of the right lower lobe.'],
    question: ['Sağ tabanda mediastene en yakın segment hangisi?', 'Which right basal segment lies closest to the mediastinum?'],
    askBranch: ['Sağ alt lobda omurganın önüne, iç yana yönelen bazal dalı bul.', 'Find the right basal branch directed medially in front of the spine.'],
  },
  {
    n: 8, name: ['Anterior bazal', 'Anterior basal'], latin: 'basalis anterior', segmentLatin: 'basale anterius',
    tree: fj(2452,2493,2494), surface: 755, bronchus: 808, view: 'right', branchView: 'front',
    locate: ['Sağ alt lobda eğik fissürün altından öne uzanan bölgeyi bul.', 'Find the part of the right lower lobe extending forwards below the oblique fissure.'],
    trace: ['Sağ alt lobda B7 ile B9 arasındaki bazal dalı izle.', 'Trace the basal branch between B7 and B9 in the right lower lobe.'],
    question: ['Sağ alt lobda orta loba komşu ön bazal segmenti seç.', 'Select the anterior part of the right lung base next to the middle lobe.'],
    askBranch: ['Sağ tabanın ön kesimine dağılan alt lob dalı hangisi?', 'Which lower lobe branch supplies the front of the right base?'],
  },
  {
    n: 9, name: ['Lateral bazal', 'Lateral basal'], latin: 'basalis lateralis', segmentLatin: 'basale laterale',
    tree: fj(2455,2490,2491,2492), surface: 756, bronchus: 800, view: 'right', branchView: 'back',
    locate: ['Sağ tabanın dış yüzünde ön ve arka bazal segmentlerin arasına bak.', 'Look between the anterior and posterior basal segments on the outer right base.'],
    trace: ['Sağ bazal grupta dışa ve aşağıya uzanan dalı izle.', 'Trace the right basal branch running down and out towards the chest wall.'],
    question: ['Sağda S8 ve S10 arasından yan göğüs duvarına ulaşan segmenti bul.', 'Find the right segment facing the lateral chest wall between S8 and S10.'],
    askBranch: ['Sağ alt lobda dış yana inen bazal dalı seç.', 'Select the descending lateral branch at the right base.'],
  },
  {
    n: 10, name: ['Posterior bazal', 'Posterior basal'], latin: 'basalis posterior', segmentLatin: 'basale posterius',
    tree: fj(2457,2470,2481,2486,2487,2489), surface: 754, bronchus: 804, view: 'back', branchView: 'back',
    locate: ['Arkadan sağ alt lobu S6’dan diyaframa doğru takip et.', 'From behind, follow the right lower lobe from S6 towards the diaphragm.'],
    trace: ['Sağ alt lobda üst dalın altında, arkaya doğru inen dalı bul.', 'Look below the superior branch of the right lower lobe for a descending posterior branch.'],
    question: ['Sağ akciğerde arka kenarın tabanla birleştiği bölgeyi seç.', 'Select the segment where the right posterior border meets the base.'],
    askBranch: ['Sağda B6’nın altında arka tabana uzanan dalı bul.', 'Find the branch descending below B6 to the back of the right base.'],
  },
];

const left: Segment[] = [
  {
    n: 1, name: ['Apikal', 'Apical'], latin: 'apicalis', segmentLatin: 'apicale',
    tree: fj(2444, ...series(2460,2464)), surface: 743, bronchus: 786, view: 'left', branchView: 'superior',
    locate: ['Sol üst lobun tepeye bakan bölümünü S2’nin önünde bul.', 'Find the apex of the left upper lobe in front of S2.'],
    trace: ['Sol üst lobun tepesine çıkan dalı arkaya giden daldan ayır.', 'Distinguish the branch ascending to the left apex from the one running backwards.'],
    question: ['Sol üst lobda apikoposterior bölgenin tepeye bakan parçasını seç.', 'Pick the apical component of the left apicoposterior region.'],
    askBranch: ['Solda üst kaburgalara doğru yükselen tepe dalı hangisi?', 'Which branch rises to the apex of the left upper lobe?'],
  },
  {
    n: 2, name: ['Posterior', 'Posterior'], latin: 'posterior', segmentLatin: 'posterius',
    tree: fj(2447,2465,2466), surface: 744, bronchus: 791, view: 'back', branchView: 'back',
    locate: ['Sol üst lobun arkaya bakan bölümünü S1 ve S6 arasında bul.', 'Look between S1 and S6 on the back of the left upper lobe.'],
    trace: ['Sol üst lobda tepe dalının arkasına ayrılan kolu izle.', 'Trace the left upper lobe branch passing behind the apical branch.'],
    question: ['Solda S1 ile birlikte apikoposterior bölgeyi oluşturan arka segmenti bul.', 'Find the posterior segment often grouped with S1 in the left upper lobe.'],
    askBranch: ['Sol üst lobda tepeye çıkan dalın arkasındaki dalı seç.', 'Select the branch behind the ascending apical branch in the left upper lobe.'],
  },
  {
    n: 3, name: ['Anterior', 'Anterior'], latin: 'anterior', segmentLatin: 'anterius',
    tree: fj(2443,2467,2468,2469,2471,2472,2473,2474), surface: 742, bronchus: 790, view: 'front', branchView: 'left',
    locate: ['Sol akciğerin ön yüzünde tepe ile lingula arasını incele.', 'On the front of the left lung, look between the apex and the lingula.'],
    trace: ['Sol üst lobda lingula dallarının yukarısından öne uzanan kolu bul.', 'Look above the lingular branches for the branch running forwards in the left upper lobe.'],
    question: ['Sol üst lobda lingulanın hemen üstündeki ön segmenti seç.', 'Which anterior segment sits just above the lingula?'],
    askBranch: ['Solda lingulaya girmeden öne uzanan üst lob dalını bul.', 'Which anterior branch of the left upper lobe passes above the lingula?'],
  },
  {
    n: 4, name: ['Üst lingular', 'Superior lingular'], latin: 'lingularis superior', segmentLatin: 'lingulare superius',
    tree: fj(2476,2477,2478,2540), surface: 741, bronchus: 785, view: 'left', branchView: 'left',
    locate: ['Sol üst lobun ön kenarında S3 ile alt lingular segmentin arasına bak.', 'Look between S3 and the inferior lingular segment at the front of the left upper lobe.'],
    trace: ['Sol üst lobda öne giden iki lingula dalından üsttekini izle.', 'Follow the higher of the two forward lingular branches in the left upper lobe.'],
    question: ['Sol üst lobda lingulanın S3’e komşu yarısını bul.', 'Find the part of the lingula bordering S3 in the left upper lobe.'],
    askBranch: ['Solda B3’ün altında, B5’in üstünde kalan lingula dalı hangisi?', 'Which lingular branch lies below B3 and above B5 on the left?'],
  },
  {
    n: 5, name: ['Alt lingular', 'Inferior lingular'], latin: 'lingularis inferior', segmentLatin: 'lingulare inferius',
    tree: fj(2441,2475), surface: 745, bronchus: 793, view: 'front', branchView: 'left',
    locate: ['Sol üst lobun dil biçimli çıkıntısının alt ucunu bul.', 'Find the lower tip of the tongue-shaped projection of the left upper lobe.'],
    trace: ['Sol üst lobdan lingulanın alt ucuna inen uzun kolu izle.', 'Trace the long descending branch towards the inferior tip of the lingula.'],
    question: ['Sol üst lobun ön kenarında S4’ün altına uzanan segment hangisi?', 'Which segment extends below S4 at the front of the left upper lobe?'],
    askBranch: ['Lingulanın alt ucuna hava taşıyan dalı göster.', 'Find the branch ventilating the lower tip of the lingula.'],
  },
  {
    n: 6, name: ['Süperior', 'Superior'], latin: 'superior', segmentLatin: 'superius',
    tree: fj(2448,2479,2480, ...series(2482,2485)), surface: 746, bronchus: 789, view: 'back', branchView: 'back',
    locate: ['Sol alt lobun arkasında, eğik fissürün hemen altına bak.', 'Look just below the oblique fissure on the back of the left lower lobe.'],
    trace: ['Sol alt lob bronşunda bazal dalların üstünden arkaya ayrılan kolu ara.', 'Find the posterior branch above the basal group of the left lower lobe bronchus.'],
    question: ['Sol alt lobun arkada en yukarı uzanan segmentini bul.', 'Find the highest segment on the back of the left lower lobe.'],
    askBranch: ['Sol alt lobda bazal dallardan önce arkaya ayrılan dal hangisi?', 'Which left lower lobe branch turns backwards before the basal group?'],
  },
  {
    n: 7, name: ['Medial bazal', 'Medial basal'], latin: 'basalis medialis', segmentLatin: 'basale mediale',
    tree: fj(2442,2537), surface: 750, bronchus: 788, view: 'right', branchView: 'front',
    locate: ['Sol alt lobun iç yüzünde, hilusun aşağısında ve S8’in iç yanında ara.', 'Look on the inner left lower lobe below the hilum and medial to S8.'],
    trace: ['Sol bazal grupta B8’e komşu, iç taraftaki dalı bul.', 'Find the medial branch next to B8 in the left basal group.'],
    question: ['Solda S8 ile birlikte anteromedial bazal bölgeyi oluşturan iç segment hangisi?', 'Which medial segment is often grouped with S8 at the left base?'],
    askBranch: ['Sol alt lobda medial bazal alana dağılan dalları seç.', 'Select the branches to the medial basal territory of the left lower lobe.'],
  },
  {
    n: 8, name: ['Anterior bazal', 'Anterior basal'], latin: 'basalis anterior', segmentLatin: 'basale anterius',
    tree: fj(2535,2536,2538), surface: 748, bronchus: 784, view: 'left', branchView: 'back',
    locate: ['Sol yandan bak. Lingulanın altında ve S9’un önündeki bölgeyi ara.', 'From the left, look below the lingula and in front of S9.'],
    trace: ['Sol alt lobda B7 ile B9 arasındaki dalı izle.', 'Trace the branch between B7 and B9 in the left lower lobe.'],
    question: ['Sol tabanda S9’un önündeki, S7 ile birlikte de adlandırılan segmenti seç.', 'Pick the segment anterior to left S9 that is sometimes grouped with S7.'],
    askBranch: ['Sol tabanda B7 ile birlikte anılabilen ön dalı bul.', 'Find the anterior branch sometimes grouped with B7 at the left base.'],
  },
  {
    n: 9, name: ['Lateral bazal', 'Lateral basal'], latin: 'basalis lateralis', segmentLatin: 'basale laterale',
    tree: fj(2445,2532,2533,2534), surface: 749, bronchus: 792, view: 'left', branchView: 'back',
    locate: ['Sol akciğer tabanının dış kenarında, S8 ile S10 arasına bak.', 'Look between S8 and S10 along the outer edge of the left base.'],
    trace: ['Sol alt lobun tabana inen dallarından dışa doğru uzananı bul.', 'Find the branch descending laterally towards the left lung base.'],
    question: ['Sol tabanda ön ve arka bazal segmentlerin arasındaki dış segment hangisi?', 'Which segment lies laterally between the anterior and posterior parts of the left base?'],
    askBranch: ['Sol bazal grupta yan göğüs duvarına giden dalı seç.', 'Select the left basal branch directed towards the lateral chest wall.'],
  },
  {
    n: 10, name: ['Posterior bazal', 'Posterior basal'], latin: 'basalis posterior', segmentLatin: 'basale posterius',
    tree: fj(2446, ...series(2527,2531)), surface: 747, bronchus: 787, view: 'back', branchView: 'back',
    locate: ['Sol akciğerin arka yüzünde S6’nın altından tabana in.', 'Follow the back of the left lung from below S6 to the base.'],
    trace: ['Sol alt lobda arkaya ve aşağıya inen dalı B6’nın altında bul.', 'Find the branch descending posteriorly below B6 in the left lower lobe.'],
    question: ['Sol akciğerin arka kenarını diyaframa kadar izleyince hangi bazal segmente ulaşırsın?', 'Which basal segment meets the diaphragm at the back of the left lung?'],
    askBranch: ['Sol tabanın en arka bölümünü havalandıran dalı bul.', 'Find the branch supplying the back of the left base.'],
  },
];

const nasal = fj(3272,3378,2556,2558,2557,3395,3263,3369,3273,3379);
const constrictors = fj(2747,2754,2740);
const neck = fj(2772,2770,2807,2808,2775,2792,2769);
const upper = [...nasal, ...constrictors, ...neck];
const tree = fj(...series(2441,2541));
const noseView = { aspect: 'right', uncover: [...tree, ...neck, ...constrictors] } as const;
const throatView = { aspect: 'left', uncover: [...tree, ...nasal] } as const;
const larynxView = { aspect: 'back', uncover: [...tree, ...nasal, ...constrictors] } as const;

const passage = [
  structure(fj(3272,3378), ['Burun kemikleri','Nasal bones'], 'Ossa nasalia',
    ['Burun sırtında, yan kıkırdakların üzerindeki kemik çiftini bul.', 'Look for the paired bones of the nasal bridge above the lateral cartilages.'],
    ['Burun sırtının üst bölümüne sert destek sağlarlar.', 'They support the upper part of the nasal bridge.'],
    ['Burnun üstteki kemik çatısını oluşturan çifti seç.', 'Which paired bones support the upper bridge of the nose?'],
    { ...noseView, aspect: 'front' }),
  structure(fj(2556,2558), ['Yan burun kıkırdakları','Lateral nasal cartilages'], 'Cartilagines nasi laterales',
    ['Burun kemiklerinin altında, septumun iki yanına bak.', 'Look below the nasal bones on either side of the septum.'],
    ['Burun sırtının orta kısmını destekler ve hava girişinin açık kalmasına yardım ederler.', 'They support the middle of the nasal bridge and help keep the nasal inlet open.'],
    ['Burun kemiklerinin altında dış duvarlara destek veren kıkırdakları bul.', 'Find the paired cartilages supporting the side walls below the nasal bones.'], noseView),
  structure(fj(2557), ['Septum kıkırdağı','Septal cartilage'], 'Cartilago septi nasi',
    ['Yandan bakınca vomerin önündeki ince levhayı bul.', 'In profile, find the thin plate in front of the vomer.'],
    ['Burun boşluğunu ikiye ayıran septumun ön bölümünü oluşturur.', 'It forms the front of the septum separating the nasal passages.'],
    ['İki burun yolunu önde ayıran tek kıkırdağı seç.', 'Which single cartilage separates the two nasal passages anteriorly?'],
    { ...noseView, uncover: [...noseView.uncover, ...fj(2556,2558)] }),
  structure(fj(3395), ['Vomer','Vomer'], 'Vomer',
    ['Septum kıkırdağının arkasında damak kemiklerine uzanan orta hat kemiğine bak.', 'Look behind the septal cartilage for the midline bone reaching the palatine bones.'],
    ['Kemik septumun arka ve alt kısmını yapar. Septumun üstündeki etmoid kemik bu görünümde yoktur.', 'It forms the posteroinferior bony septum. The ethmoid above it is omitted here.'],
    ['Burun bölmesinin arka alt bölümünü oluşturan kemiği göster.', 'Find the bone forming the lower rear part of the nasal septum.'],
    { ...noseView, uncover: [...noseView.uncover, ...fj(3263,3369,3273,3379)] }),
  structure(fj(3263,3369), ['Alt burun konkaları','Inferior nasal conchae'], 'Conchae nasales inferiores',
    ['Septumun iki yanında burun yan duvarından içe kıvrılan kemiklere bak.', 'Look for curved bones projecting inwards from the lateral nasal walls on either side of the septum.'],
    ['Üzerlerini örten mukoza için geniş bir yüzey sağlarlar. Solunan hava bu yüzeyde ısınır ve nemlenir.', 'They increase the area of mucosa available to warm and humidify inhaled air.'],
    ['Burun boşluğunun iki yanında hava ile mukoza temasını artıran kıvrımları bul.', 'Find the scrolls that increase contact between air and the nasal lining.'], noseView),
  structure(fj(3273,3379), ['Damak kemikleri','Palatine bones'], 'Ossa palatina',
    ['Konkaların arka uçlarında, vomerin altına doğru uzanan kemik çiftini bul.', 'Find the paired bones extending under the vomer at the rear of the conchae.'],
    ['Yatay plakları sert damağın arkasını ve burun tabanının bir bölümünü oluşturur.', 'Their horizontal plates form the posterior hard palate and part of the nasal floor.'],
    ['Burun tabanını arkada ağız boşluğundan ayıran kemik çiftini seç.', 'Which paired bones separate the posterior nasal floor from the mouth?'], noseView),
  structure(fj(2747), ['Sol üst yutak daraltıcısı','Left superior constrictor'], 'M. constrictor pharyngis superior sinister',
    ['Sol yutak duvarının en üstünde, burun boşluğunun arkasına bak.', 'Look at the top of the left pharyngeal wall behind the nasal cavity.'],
    ['Yutma sırasında üst yutağı daraltır. Bu modelde giriş yolunu görebilmen için daraltıcı kasların yalnızca sol yarısı gösterilir.', 'It narrows the upper pharynx during swallowing. Only the left constrictors are shown to expose the passage.'],
    ['Üç yutak daraltıcısından burun boşluğuna en yakın olanı seç.', 'Which pharyngeal constrictor is nearest the nasal cavity?'],
    { aspect: 'left', uncover: tree }),
  structure(fj(2754), ['Sol orta yutak daraltıcısı','Left middle constrictor'], 'M. constrictor pharyngis medius sinister',
    ['Dil kemiği düzeyinde üst ve alt daraltıcıların arasına bak.', 'Look between the other constrictors at the level of the hyoid.'],
    ['Yutma sırasında yutağın orta kısmını daraltarak lokmanın aşağı ilerlemesine yardım eder.', 'It narrows the middle pharynx to help move the bolus down during swallowing.'],
    ['Dil kemiği hizasında iki komşusunun arasına giren daraltıcı kas hangisi?', 'Which constrictor lies between its neighbours at hyoid level?'], throatView),
  structure(fj(2740), ['Sol alt yutak daraltıcısı','Left inferior constrictor'], 'M. constrictor pharyngis inferior sinister',
    ['Gırtlağın yanında ve arkasında, krikoid kıkırdağa inen kası izle.', 'Trace the muscle beside and behind the larynx down to the cricoid.'],
    ['Alt yutakta lokmayı yemek borusuna yönlendirir. Krikofaringeal bölümü üst özofagus sfinkterine katılır.', 'It propels the bolus towards the oesophagus. Its cricopharyngeal part contributes to the upper oesophageal sphincter.'],
    ['Yemek borusunun girişine en yakın yutak daraltıcısını bul.', 'Find the pharyngeal constrictor closest to the oesophageal inlet.'], throatView),
  structure(fj(2772), ['Dil kemiği','Hyoid bone'], 'Os hyoideum',
    ['Tiroid kıkırdağının üstündeki at nalı biçimli kemiği bul.', 'Look for a horseshoe-shaped bone above the thyroid cartilage.'],
    ['Gırtlağın asılmasına ve yutma sırasında yükselmesine katkıda bulunan kas ve bağlara tutunma yeri sağlar.', 'It anchors muscles and ligaments that suspend and elevate the larynx during swallowing.'],
    ['Gırtlağın üzerinde, uçları arkaya bakan U biçimli kemik hangisi?', 'Which U-shaped bone above the larynx has horns pointing backwards?'],
    { ...throatView, aspect: 'front' }),
  structure(fj(2770,2807), ['Epiglot ve bağı','Epiglottis and its ligament'], 'Epiglottis et lig. thyroepiglotticum',
    ['Dil kemiğinin arkasında yaprağa benzeyen kıkırdağı sapına kadar izle.', 'Trace the leaf-shaped cartilage behind the hyoid down to its stalk.'],
    ['Epiglot yutarken gırtlak girişinin korunmasına yardım eder. Tiroepiglottik bağ sapını tiroid kıkırdağına bağlar.', 'The epiglottis helps protect the laryngeal inlet during swallowing. Its stalk attaches to the thyroid cartilage by the thyroepiglottic ligament.'],
    ['Yutma sırasında gırtlak girişini örten yaprak biçimli yapıyı seç.', 'Select the leaf-shaped structure that covers the laryngeal inlet during swallowing.'], larynxView),
  structure(fj(2808), ['Tiroid kıkırdağı','Thyroid cartilage'], 'Cartilago thyroidea',
    ['Dil kemiği ile krikoid arasında önde birleşen iki geniş plakayı bul.', 'Find two broad plates meeting in front between the hyoid and the cricoid.'],
    ['Gırtlağı önden korur. Plakaların birleştiği yerde gırtlak çıkıntısı oluşur.', 'It shields the larynx anteriorly. The plates meet at the laryngeal prominence.'],
    ['Gırtlak çıkıntısını hangi büyük kıkırdak oluşturur?', 'Which large cartilage forms the laryngeal prominence?'],
    { ...throatView, aspect: 'front' }),
  structure(fj(2775,2792), ['Aritenoid kıkırdaklar','Arytenoid cartilages'], 'Cartilagines arytenoideae',
    ['Arkadan krikoidin geniş plakası üzerindeki iki küçük piramidi bul.', 'From behind, find two small pyramids on the broad cricoid plate.'],
    ['Krikoid üzerinde hareket ederek ses kıvrımlarını birbirine yaklaştırır veya uzaklaştırırlar.', 'Their movements on the cricoid bring the vocal folds together or move them apart.'],
    ['Ses kıvrımlarının açıklığını ayarlayan çift kıkırdağı bul.', 'Find the paired cartilages that adjust the gap between the vocal folds.'], larynxView),
  structure(fj(2769), ['Krikoid kıkırdak','Cricoid cartilage'], 'Cartilago cricoidea',
    ['Tiroid kıkırdağının altındaki halkanın geniş arka plakasına bak.', 'Look for the wide posterior plate of the ring below the thyroid cartilage.'],
    ['Hava yolunu tam bir halka gibi sarar ve gırtlak ile trakea arasındaki geçişi destekler.', 'It forms a complete ring supporting the transition from the larynx to the trachea.'],
    ['Gırtlakta tam halka oluşturan tek kıkırdak hangisi?', 'Which laryngeal cartilage forms a complete ring?'], larynxView),
];

type Side = 'right' | 'left';
const sides = {
  right: { segments: right, tr: 'Sağ', en: 'Right', lung: 'dextri', airway: 'dexter', hilum: 752, cartilage: [794,795] },
  left: { segments: left, tr: 'Sol', en: 'Left', lung: 'sinistri', airway: 'sinister', hilum: 739, cartilage: [780,781] },
};

function lobeOf(side: Side, n: number) {
  if (n > 5) return 'lower';
  return side === 'right' && n > 3 ? 'middle' : 'upper';
}

function ventilation(side: Side, n: number): Bilingual {
  const { tr, en } = sides[side];
  const lobeEn = lobeOf(side,n);
  const lobe = { upper: 'üst', middle: 'orta', lower: 'alt' }[lobeEn];
  const variant = side === 'left' && (n <= 2 || n === 7 || n === 8)
    ? n <= 2 ? ['S1 ve S2 sıklıkla apikoposterior segment olarak birlikte tanımlanır.', 'S1 and S2 are often grouped as the apicoposterior segment.']
      : ['S7 ve S8 birlikte anteromedial bazal segment olarak da adlandırılır.', 'S7 and S8 may be grouped as the anteromedial basal segment.']
    : undefined;
  return [
    `${tr} ${lobe} lobda B${n} bronşu S${n} segmentine hava taşır.` + (variant ? ' ' + variant[0] : ''),
    `In the ${en.toLowerCase()} ${lobeEn} lobe, B${n} carries air to segment S${n}.` + (variant ? ' ' + variant[1] : ''),
  ];
}

function maleBranches(side: Side): Structure[] {
  const { segments, tr, en, airway } = sides[side];
  const opposite = side === 'right' ? left : right;
  const otherSide = [...fj(side === 'right' ? 2450 : 2539), ...opposite.flatMap(s => s.tree)];
  return segments.map(s => {
    // Keep the ipsilateral central trunk intact. The source does not split it by lobe.
    const otherLobes = segments.filter(t => lobeOf(side,t.n) !== lobeOf(side,s.n));
    const uncover = [...upper, ...fj(2541), ...otherSide, ...otherLobes.flatMap(t => t.tree)];
    const aspect = [2,7,8,9].includes(s.n) ? 'superior' : s.branchView;
    return structure(s.tree, [`${tr} B${s.n} – ${s.name[0]} dallar`, `${en} B${s.n} – ${s.name[1]} branches`],
      `Bronchus ${s.latin} ${airway} (B${s.n})`, s.trace, ventilation(side,s.n), s.askBranch, { uncover, aspect });
  });
}

const airways: Practical = {
  id: 'airways-male', body: 'male', organ: 'airways', title: ['Solunum yolları ve bronş ağacı','Airways and bronchial tree'],
  intro: ['Burundan gırtlağa, oradan trakeanın iki ana bronşa ayrıldığı yere ilerle. Yutakta sol duvar gösterilir. Listeden bir B dalı seçip aynı lobun diğer dallarıyla karşılaştır.',
    'Follow the nose and larynx down to the tracheal fork. Only the left pharyngeal wall is shown. Choose a B branch from the list to compare branches of the same lobe.'],
  sources: [
    book('Anatomy, Head and Neck, Nasal Cavity',544232), book('Anatomy, Head and Neck, Palate',557817),
    book('Anatomy, Head and Neck: Laryngopharynx',549913), book('Anatomy, Head and Neck: Larynx',538202),
    book('Anatomy, Head and Neck, Trachea',448070), ...thorax,
  ],
  items: [
    structure(fj(2541), ['Trakea','Trachea'], 'Trachea',
      ['Krikoid kıkırdaktan aşağı inen tüpü iki ana bronşun ayrıldığı yere kadar izle.', 'Trace the tube from the cricoid cartilage to the fork of the two main bronchi.'],
      ['Gırtlak ile ana bronşlar arasında hava taşır. Çatallanmanın içindeki karina bu kaynakta ayrı bir parça değildir.', 'It conducts air between the larynx and the main bronchi. The carina at the fork has no separate mesh here.'],
      ['Gırtlağın altında başlayıp sağ ve sol bronşların ayrımında sonlanan tüpü bul.', 'Find the tube extending from below the larynx to the right and left bronchial origins.']),
    ...passage,
    structure(fj(2539), ['Sağ ana bronş ve devamı','Right main bronchus and branches'], 'Bronchus principalis dexter et rami',
      ['Önden bakınca çatallanmanın ekranın soluna inen kalın kolunu izle.', 'From the front, follow the thick limb descending on screen left.'],
      ['Sağ üst lob dalı ayrıldıktan sonra ara bronş orta ve alt loba hava iletir. Kaynak bu merkezi yolları tek parçada gösterir.', 'After the upper lobe branch leaves, the bronchus intermedius conducts air to the middle and lower lobes. The central passages share one mesh.'],
      ['Üst lob dalından sonra ara bronşla devam eden ana yolu seç.', 'Which main airway continues as the bronchus intermedius after giving off an upper lobe branch?'],
      { uncover: upper }),
    structure(fj(2450), ['Sol ana bronş ve devamı','Left main bronchus and branches'], 'Bronchus principalis sinister et rami',
      ['Çatallanmadan modelin soluna, önden bakınca ekranın sağına giden gövdeyi bul.', 'From the fork, look towards the anatomical left, on screen right in front view.'],
      ['Üst ve alt loba hava iletir. Bu örnekte ana bronş ve merkezi dalları birlikte seçilir.', 'It conducts air to the upper and lower lobes. This reference groups the main bronchus and its central branches.'],
      ['Lingulaya giden havanın trakeadan sonra ilk geçtiği ana bronş hangisi?', 'Which main bronchus receives air from the trachea on its way to the lingula?'],
      { uncover: upper }),
    ...maleBranches('right'), ...maleBranches('left'),
  ],
};

function segments(side: Side): Practical {
  const { segments: rows, tr, en, lung, airway, hilum, cartilage } = sides[side];
  const isRight = side === 'right';
  const shell = hra(hilum, ...rows.map(s => s.surface));
  const uncover = [...shell, ...hra(...cartilage)];
  const deep = { organ: 'airways', aspect: 'front', uncover } as const;
  const medial = isRight ? 'left' : 'right';
  const base = isRight ? hra(776,777) : hra(778,779);
  const surfaces = rows.map(s => structure(hra(s.surface),
    [`S${s.n} – ${s.name[0]} segment`, `S${s.n} – ${s.name[1]} segment`],
    `Segmentum ${s.segmentLatin} (S${s.n})`, s.locate, ventilation(side,s.n), s.question, { aspect: s.view }));
  const bronchi = rows.map(s => structure(hra(s.bronchus),
    [`B${s.n} – ${s.name[0]} bronş`, `B${s.n} – ${s.name[1]} bronchus`],
    `Bronchus ${s.latin} (B${s.n})`, s.trace, ventilation(side,s.n),
    [`${tr} akciğerde S${s.n} segmentine hava taşıyan bronşu bul.`,
      `Which bronchus ventilates S${s.n} in the ${en.toLowerCase()} lung?`],
    { ...deep, aspect: s.branchView }));

  const lobar = isRight ? [
    structure(hra(797), ['Sağ üst lob bronşu','Right upper lobe bronchus'], 'Bronchus lobaris superior dexter',
      ['Ana bronşun üstteki kısa dalını tepe, arka ve ön dalların birleştiği yerde bul.', 'Find the short upper branch where the apical, posterior and anterior branches meet.'],
      ['Sağ üst lobun üç segmentine giden havayı dağıtır. Sağ ana bronşun ilk lob dalıdır.', 'The first lobar branch of the right main bronchus distributes air to the three upper lobe segments.'],
      ['Sağ B1, B2 ve B3’ün ortak kökünü seç.', 'Pick the common origin of right B1, B2 and B3.'], deep),
    structure(hra(796), ['Sağ orta lob bronşu','Right middle lobe bronchus'], 'Bronchus lobaris medius dexter',
      ['Üst lob dalının altında öne doğru çıkan kısa gövdeye bak.', 'Look for the short forward trunk below the upper lobe branch.'],
      ['Ara bronştan ayrılır. Lateral ve medial dallarıyla orta lobun iki segmentini havalandırır.', 'It arises from the bronchus intermedius and supplies both middle lobe segments through lateral and medial branches.'],
      ['Sağda lateral ve medial orta lob dalları hangi kısa gövdeden ayrılır?', 'Which short trunk gives rise to the lateral and medial middle lobe branches?'],
      deep),
    structure(hra(798), ['Sağ alt lob bronşu','Right lower lobe bronchus'], 'Bronchus lobaris inferior dexter',
      ['Arkadan sağda B6 ile bazal dalların birleştiği kalın yolu bul.', 'From behind, find the large right airway where B6 meets the basal branches.'],
      ['Orta lob dalından sonra aşağı uzanır. Alt lobun süperior ve bazal segmentlerine hava dağıtır.', 'It descends beyond the middle lobe branch and supplies the superior and basal segments of the lower lobe.'],
      ['Sağda B6 ve dört bazal dala hava dağıtan lob bronşu hangisi?', 'Which lobar bronchus supplies right B6 and the four basal branches?'],
      { ...deep, aspect: 'back' }),
  ] : [
    structure(hra(782), ['Sol üst lob bronşu','Left upper lobe bronchus'], 'Bronchus lobaris superior sinister',
      ['Sol ana bronşun ayrımında öne ve yukarı çıkan gövdeye bak.', 'At the left main bronchial fork, look for the trunk running forwards and upwards.'],
      ['Üst bölüm ve lingula dalları üzerinden hem tepeyi hem de lingulayı havalandırır.', 'It ventilates both the apex and the lingula through the upper division and the lingular branches.'],
      ['Sol tepe ve lingula dallarına birlikte hava taşıyan lob bronşunu seç.', 'Pick the lobar airway supplying both the left apex and the lingula.'], deep),
    structure(hra(783), ['Sol alt lob bronşu','Left lower lobe bronchus'], 'Bronchus lobaris inferior sinister',
      ['Sol ana bronştan arkaya ve aşağıya inen kalın yolu izle.', 'Follow the thick airway descending posteriorly from the left main bronchus.'],
      ['Süperior dalı arkaya verir ve bazal dallarla sol akciğerin tabanına hava iletir.', 'It gives off the superior branch posteriorly and carries air to the left base through the basal branches.'],
      ['Solda süperior ve bazal segment bronşlarını birleştiren ana lob dalını bul.', 'Find the left lobar branch shared by the superior and basal segmental bronchi.'],
      { ...deep, aspect: 'back' }),
  ];

  return {
    id: `segments-${side}`, body: 'female', organ: 'lungs', aspect: side,
    title: [`${tr} akciğer segmentleri`, `${en} lung segments`],
    intro: isRight
      ? ['Üst lobda S1–3, orta lobda S4–5, alt lobda S6–10’u bul. Seçilen yüzey segmentin dışını gösterir. Listeden B numarasını seçip bronşunu incele.',
        'Find S1–3 in the upper lobe, S4–5 in the middle and S6–10 in the lower. The surfaces mark segment territories. Choose a B number to reveal the matching bronchus.']
      : ['Lingulayı üst lobda bul. Bu örnekte S1 ve S2 ile S7 ve S8 ayrı yüzeylerdir. Listede B numarası aynı segmentin bronşunu açar.',
        'Find the lingula in the upper lobe. Here S1 and S2 have separate surfaces, as do S7 and S8. Choose a B number to expose the corresponding bronchus.'],
    sources: [...thorax, ['Bronchi', 'https://www.kenhub.com/en/library/anatomy/bronchi']],
    items: [
      ...surfaces,
      structure(hra(hilum), [tr+' akciğer hilusu',en+' lung hilum'], `Hilum pulmonis ${lung}`,
        ['İç yüzün ortasında ana bronşun akciğere girdiği bölgeyi bul.', 'Look centrally on the medial surface where the main bronchus enters the lung.'],
        ['Bronş, damar ve sinirlerin akciğerle bağlantı kurduğu alandır. Bu görünümde yalnız hilus ve bronşlar gösterilir.', 'The hilum transmits the bronchus, vessels and nerves. This view includes only the hilum and bronchial tree.'],
        [`${tr} akciğerin iç yüzünde bronş ve damarların geçiş alanı hangisi?`,
          `Find the gateway for the bronchus and vessels on the medial surface of the ${en.toLowerCase()} lung.`],
        { aspect: medial, uncover: shell.slice(1) }),
      structure(base, [tr+' ana bronş',en+' main bronchus'], `Bronchus principalis ${airway}`,
        ['Hilusa iç yandan yaklaşan ve lob bronşlarına ayrılan kalın yolu bul.', 'Look for the thick airway approaching the hilum medially before the lobar branches.'],
        isRight
          ? ['Sağ üst lob bronşunu verir. Hava ara bronştan orta ve alt loblara ilerler.', 'It gives off the right upper lobe bronchus. Air continues through the bronchus intermedius to the middle and lower lobes.']
          : ['Sol akciğere hava getirir ve hilusta üst ve alt lob bronşlarına ayrılır.', 'It conducts air into the left lung and divides into upper and lower lobar bronchi at the hilum.'],
        isRight
          ? ['Sağdaki üç lobun ortak hava girişini seç.', 'Select the common air inlet for all three right lobes.']
          : ['Sol lob bronşlarının birleştiği en kalın hava yolunu seç.', 'Select the largest airway where the left lobar bronchi join.'],
        { ...deep, aspect: 'front' }),
      ...lobar, ...bronchi,
      structure(hra(cartilage[0]), [tr+' lob bronşlarının kıkırdakları',en+' lobar bronchial cartilages'],
        `Cartilagines bronchorum lobarium pulmonis ${lung}`,
        ['Ana bronşun hemen ötesinde, loblara ayrılan kalın yolları saran plakları bul.', 'Look just beyond the main bronchus for plates around the thick lobar airways.'],
        ['Kıkırdak plaklar lob bronşlarının duvarını destekler. Kaynak tüm lobların bu plaklarını bir arada gruplar.', 'The plates support the walls of the lobar bronchi. This reference groups the plates for all lobes together.'],
        [`${tr} akciğerde lob bronşlarını destekleyen kıkırdak grubunu seç.`, `Pick the cartilages supporting the ${en.toLowerCase()} lobar bronchi.`],
        { organ: 'airways', aspect: isRight ? 'back' : 'left', uncover: [...shell, ...hra(cartilage[1])] }),
      structure(hra(cartilage[1]), [tr+' segment bronşlarının kıkırdakları',en+' segmental bronchial cartilages'],
        `Cartilagines bronchorum segmentalium pulmonis ${lung}`,
        ['Lob bronşlarının uçlarından daha ince dallara yayılan küçük plakları izle.', 'Follow the small plates spreading along the finer branches beyond the lobar bronchi.'],
        ['Segment bronşlarının açık kalmasına yardım ederler. Bu kıkırdaklar kaynakta tek parça olarak kayıtlıdır.', 'They help keep the segmental bronchi open. The source stores these cartilages as one mesh.'],
        [`${tr} akciğerde segmentlere giden ince bronşları saran plakları bul.`, `Find the plates on the finer branches to the ${en.toLowerCase()} lung segments.`],
        { organ: 'airways', aspect: 'superior', uncover: shell }),
    ],
  };
}


// This closer dissection restores both pharyngeal walls and the bones surrounding
// the nasal passages. Reuse the same mesh IDs wherever the two views overlap.
const maxillae = fj(3269,3375);
const floor = [...maxillae, ...fj(3273,3379)];
const wall = [...constrictors, ...fj(2759,2742,2752)];
const palate = fj(2741,2753);
const membrane = fj(2786,2804);
const skull = [...nasal, ...maxillae, ...fj(3199)];
const inside = [...wall, ...palate, ...neck, ...membrane];
const fromSide = { aspect: 'right', uncover: [...inside, ...maxillae] } as const;
const fromBehind = { aspect: 'back', uncover: [...skull, ...wall, ...palate] } as const;

const pharynx: Practical = {
  id: 'pharynx-male', body: 'male', organ: 'airways', aspect: 'right',
  title: ['Burun, yutak ve gırtlak','Nose, pharynx and larynx'],
  intro: ['Burun boşluğunu çevreleyen kemikleri ve yutağın iki yanındaki kasları incele. Arkadan bakınca üst üste binen üç çift daraltıcı kası karşılaştır.',
    'Inspect the bony walls of the nose and the muscles on both sides of the pharynx. Compare the three overlapping pairs of constrictors from behind.'],
  sources: [
    book('Anatomy, Head and Neck, Nasal Cavity',544232), book('Anatomy, Head and Neck, Ethmoid Bone',544328),
    book('Anatomy, Head and Neck, Palate',557817), book('Anatomy, Head and Neck: Laryngopharynx',549913),
    book('Anatomy, Head and Neck: Larynx',538202), book('Anatomy, Head and Neck, Thyrohyoid Membrane',532995),
  ],
  items: [
    structure(fj(2747,2759), ['Üst yutak daraltıcıları','Superior pharyngeal constrictors'], 'Mm. constrictores pharyngis superiores',
      ['Arkadan iki tarafta orta daraltıcıların üzerinde genişleyen kaslara bak.', 'Look from behind for the muscles spreading above the middle constrictors on either side.'],
      ['Yutak duvarının üst kısmını daraltır ve lokmanın ağızdan aşağı ilerlemesine yardım ederler.', 'They narrow the upper pharynx to help move the bolus down from the mouth.'],
      ['Yutak arka duvarında kafatası tabanına en yakın kas çiftini bul.', 'Which pair of constrictors on the posterior pharynx is closest to the skull base?'], { aspect: 'back' }),
    structure(fj(2754,2742), ['Orta yutak daraltıcıları','Middle pharyngeal constrictors'], 'Mm. constrictores pharyngis medii',
      ['Yutağın arka yüzünde üst kasların alt kenarını örten orta çifti bul.', 'Find the middle pair overlapping the lower edge of the superior muscles on the back of the pharynx.'],
      ['Dil kemiğinden arkaya doğru yayılır ve yutarken yutağın orta bölümünü daraltırlar.', 'They fan back from the hyoid and constrict the middle pharynx during swallowing.'],
      ['Yutağın arka yüzünde üst ve alt çiftlerin arasındaki iki kası göster.', 'Select the two muscles between the upper and lower pairs on the back of the pharynx.'],
      { aspect: 'back', uncover: skull }),
    structure(fj(2740,2752), ['Alt yutak daraltıcıları','Inferior pharyngeal constrictors'], 'Mm. constrictores pharyngis inferiores',
      ['Gırtlağın arkasında orta çiftin alt kenarına kadar yükselen geniş kasları bul.', 'Look behind the larynx for the broad muscles reaching the lower margin of the middle pair.'],
      ['Tiroid ve krikoid kıkırdaklardan başlarlar. Yutmanın son yutak evresinde lokmayı yemek borusuna doğru iterler.', 'They arise from the thyroid and cricoid cartilages and propel the bolus towards the oesophagus late in the pharyngeal phase.'],
      ['Gırtlak kıkırdaklarından başlayıp arkayı saran daraltıcı çiftini bul.', 'Find the constrictor pair that arises on the laryngeal cartilages and wraps around the back.'],
      { aspect: 'back', uncover: skull }),
    structure(palate, ['Yumuşak damak kaldırıcıları','Levators of the soft palate'], 'Mm. levatores veli palatini',
      ['Damak kemiklerinin arkasında yukarı ve dışa uzanan kasları izle.', 'Trace the muscles ascending laterally behind the palatine bones.'],
      ['Yutma sırasında yumuşak damağı kaldırıp lokmanın burun yutağına kaçmasını önlemeye yardım ederler.', 'They raise the soft palate during swallowing to help keep the bolus out of the nasopharynx.'],
      ['Yutarken yumuşak damağı yukarı çeken kas çiftini seç.', 'Which paired muscles lift the soft palate during swallowing?'],
      { aspect: 'back', uncover: [...wall, ...neck, ...membrane] }),
    structure(maxillae, ['Üst çene kemikleri','Maxillae'], 'Maxillae',
      ['Burun açıklığının iki yanında alt kenarları diş yuvaları taşıyan kemikleri bul.', 'Look beside the nasal aperture for the two bones with tooth sockets along their lower edges.'],
      ['Damak çıkıntıları sert damağın ön bölümünü yapar. Böylece burun boşluğu ile ağız arasında bir taban oluştururlar.', 'Their palatine processes form the anterior hard palate, providing a floor between the nasal and oral cavities.'],
      ['Sert damağın önünü oluşturan ve üst dişleri taşıyan kemikleri bul.', 'Find the bones that support the upper teeth and form the front of the hard palate.'],
      { aspect: 'front' }),
    structure(fj(3199), ['Etmoid kemik','Ethmoid bone'], 'Os ethmoidale',
      ['Burun kemiklerinin arkasında, vomerin üzerinde uzanan kemiğe bak.', 'Look behind the nasal bones for the bone extending above the vomer.'],
      ['Dik plakası septumun üst kısmına katılır. Orta ve üst konkalar bu kemiğe aittir.', 'Its perpendicular plate contributes to the upper septum. The middle and superior conchae are parts of this bone.'],
      ['Hem burun tavanına hem kemik septuma katılan, orta ve üst konkaları taşıyan kemiği seç.', 'Which bone contributes to the nasal roof and septum and bears the middle and superior conchae?'], fromSide),
    structure(fj(3272,3378,2556,2558), ['Burun sırtının destekleri','Supports of the nasal bridge'], 'Ossa nasalia et cartilagines nasi laterales',
      ['Önden bak. İki maksilla arasındaki kemikleri ve altlarındaki yan kıkırdakları bul.', 'From the front, find the bones between the maxillae and the lateral cartilages below them.'],
      ['Kemikler burun kökünü destekler. Yan kıkırdaklar bu desteği burun sırtının orta bölümüne taşır.', 'The bones support the nasal root. The lateral cartilages extend that support to the middle of the bridge.'],
      ['Burnun dış çatısında birbirini izleyen kemik ve yan kıkırdak çiftlerini göster.', 'Find the paired bones and lateral cartilages forming the outer nasal bridge.'],
      { aspect: 'front', uncover: inside }),
    structure(fj(2557,3395), ['Septum kıkırdağı ve vomer','Septal cartilage and vomer'], 'Cartilago septi nasi et vomer',
      ['Etmoidin hemen altında, öndeki kıkırdağı arkadaki vomere kadar izle.', 'Follow the anterior cartilage towards the vomer just below the ethmoid.'],
      ['Burun yollarını önde ve arka alt kısımda ayırırlar. Septumun üst parçasını etmoid kemikte bulabilirsin.', 'They separate the nasal passages anteriorly and posteroinferiorly. The upper septum belongs to the ethmoid.'],
      ['Dik etmoid plakasının önünde ve altında septumu tamamlayan ikiliyi bul.', 'Which two structures complete the septum in front of and below the perpendicular ethmoid plate?'],
      { ...fromSide, uncover: [...inside, ...floor, ...fj(3263,3369,2556,2558)] }),
    structure(fj(3263,3369), ['Alt konkalar','Inferior conchae'], 'Conchae nasales inferiores',
      ['Maksillalar kaldırılınca etmoidin altında ayrı duran kıvrımlı kemiklere bak.', 'With the maxillae removed, look for the separate curved bones below the ethmoid.'],
      ['Hava akımını yönlendirir ve solunan havayı ısıtan mukozanın yüzeyini artırırlar.', 'They direct airflow and increase the surface area of the lining that warms inspired air.'],
      ['Etmoid kemiğin parçası olmayan en alt konka çiftini seç.', 'Which pair of conchae forms separate bones below the ethmoid?'], fromSide),
    structure(fj(3273,3379), ['Damağın arka kemikleri','Posterior palatal bones'], 'Ossa palatina',
      ['Üst çene kemiklerinin hemen arkasında, alt konkaların arka uçlarına bak.', 'Look just behind the maxillae at the rear ends of the inferior conchae.'],
      ['Sert damağı arkada tamamlar ve burun boşluğunun yan duvarına katılırlar.', 'They complete the posterior hard palate and contribute to the lateral walls of the nasal cavity.'],
      ['Maksillaların arkasında sert damağı tamamlayan iki kemiği bul.', 'Find the two bones completing the hard palate behind the maxillae.'],
      { aspect: 'back', uncover: inside }),
    structure(fj(2772), ['Dil kemiği','Hyoid'], 'Os hyoideum',
      ['Tirohiyoid zarın üst kenarındaki kavisli kemiği izle.', 'Trace the curved bone along the upper edge of the thyrohyoid membrane.'],
      ['Yutak kasları ve gırtlağı asan zar için bir tutunma noktası oluşturur.', 'It provides attachment for pharyngeal muscles and the membrane suspending the larynx.'],
      ['Tirohiyoid zarın üstte tutunduğu kemiği seç.', 'Select the bone anchoring the upper end of the thyrohyoid membrane.'],
      { aspect: 'front', uncover: [...skull, ...palate] }),
    structure(membrane, ['Tirohiyoid zar','Thyrohyoid membrane'], 'Membrana thyrohyoidea',
      ['Dil kemiği ile tiroid kıkırdağının üst kenarı arasındaki ince tabakayı bul.', 'Look for the thin sheet between the hyoid and the upper border of the thyroid cartilage.'],
      ['Gırtlağı dil kemiğine bağlar ve yutma sırasında yukarı hareketine izin verir.', 'It suspends the larynx from the hyoid and allows it to rise during swallowing.'],
      ['Gırtlağı dil kemiğine bağlayan geniş zar hangisi?', 'Which broad membrane connects the larynx to the hyoid?'],
      { aspect: 'right', uncover: [...skull, ...palate, ...wall] }),
    structure(fj(2770,2807), ['Epiglot ve tiroepiglottik bağ','Epiglottis and thyroepiglottic ligament'], 'Epiglottis et lig. thyroepiglotticum',
      ['Gırtlağın arkasından bak. Aritenoidlerin üstünde genişleyen yaprağı bul.', 'From behind the larynx, look for the leaf widening above the arytenoids.'],
      ['Gırtlak girişini yutma sırasında koruyan epiglot, sapından tiroid kıkırdağına tutunur.', 'The epiglottis helps protect the inlet during swallowing. Its stalk attaches to the thyroid cartilage.'],
      ['Aritenoidlerin üzerinde görünen, sapı tiroid kıkırdağına bağlı yapıyı bul.', 'Find the structure above the arytenoids whose stalk is tethered to the thyroid cartilage.'], fromBehind),
    structure(fj(2808,2769,2775,2792), ['Gırtlağın kıkırdak çatısı','Laryngeal framework'], 'Cartilagines thyroidea, cricoidea et arytenoideae',
      ['Tirohiyoid zarın altından başlayıp öndeki kalkandan alttaki halkaya ve arkadaki çift kıkırdağa ilerle.', 'Below the thyrohyoid membrane, follow the anterior shield to the ring below and the paired cartilages behind.'],
      ['Tiroid ve krikoid kıkırdaklar hava yolunu destekler. Aritenoidler ses kıvrımlarının hareketine katılır.', 'Thyroid and cricoid cartilages support the airway. Arytenoids help move the vocal folds.'],
      ['Tirohiyoid zarın altındaki kalkana, halkaya veya arka kıkırdak çiftine dokun.', 'Select the shield, ring or paired posterior cartilages below the thyrohyoid membrane.'],
      { ...fromBehind, aspect: 'front' }),
  ],
};

const pulmonary: Practical[] = [airways, pharynx, segments('right'), segments('left')];
export default pulmonary;
