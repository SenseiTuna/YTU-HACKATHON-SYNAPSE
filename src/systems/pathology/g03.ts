import type { Study } from './types.ts';

type Point = Study['eye'];
type Part = Study['groups'][number];
type Effect = Study['effects'][number];
type Path = NonNullable<Study['paths']>[number];

// Landmark tables below use mm for readability. Export only metres in the
// original unpack() coordinate frame (+X patient left, +Y superior, +Z anterior).
const mm = ([x,y,z]:Point):Point => [x/1000,y/1000,z/1000];
const hra = (...ids:number[]) => ids.map(id => 'HRAF'+String(id).padStart(4,'0'));
const part = (ids:string[], tissue:Part['tissue'], tr:string, en:string, opacity=1):Part =>
  ({ids,tissue,name:[tr,en],opacity});
const brain = (ids:number[], tr:string, en:string, opacity=1) => part(hra(...ids),'brain',tr,en,opacity);
const area = (group:number, center:Point, radius:Point, color:string, strength=.9):Effect =>
  ({group,center:mm(center),radius:mm(radius),color,strength});
const route = (points:Point[], color:string, radius:number, active:Path['active'], flow=true):Path =>
  ({points:points.map(mm),color,radius:radius/1000,active,flow});

// Keep the same left hemisphere envelope as the dedicated stroke and
// seizure models. The source's final six forebrain patches serve only
// as context. Never use their catalogue names as functional localisers.
const hemisphere = [
  133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,
  151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,
  169,170,171,172,173,174,193,195,196,197,198,199,200,202,
];
const remaining = (...omit:number[]) => hemisphere.filter(n=>!omit.includes(n));
const white = [118,120];
// The lowest islands of HRAF0118 lie against the medulla. Include the
// adjacent stem and cerebellum as orientation landmarks in both lateral views.
const posteriorFossa = () => brain([129,181,182,183,184,185,186,187,188,201,345,178],
  'Sol beyincik ve beyin sapı','Left cerebellum and brainstem');

// Left insular division and opercular exits. There is no segmented MCA
// in the female atlas. The distal traces follow lateral triangle samples
// on HRAF0133/0137/0145/0151, with a small clearance above the pia.
const split:Point = [41.6,1576,-45];
const embolus:Point = [59.1,1587,-51];
const central:Point = [61.2,1592,-57];
const temporal:Point = [67.2,1581,-70];
const patent = '#b34b3e';
const mca:Path[] = [
  route([[37.6,1570,-43],split,[43.3,1580,-50],[50.8,1582,-51],[56.6,1584,-49],embolus],patent,1.56,'both'),
  route([split,[43.6,1578,-51],[50.5,1582,-55],[60.8,1585,-58],[62.6,1584,-61],temporal,
    [68.6,1583,-82],[67.3,1585,-86],[68,1585,-92],[65.7,1587,-102],[63,1591,-109],[60.4,1596,-115]],patent,1.2,'both'),
  route([temporal,[65.4,1573,-66],[67.6,1566,-63],[67.8,1561,-67]],patent,.87,'both'),
  route([embolus,[60,1592,-51],[59.7,1596,-48],[57,1600,-46],[56.8,1605,-43],
    [54.7,1610,-42],[51,1614,-42],[49,1618,-36]],patent,1.24,'normal'),
  route([embolus,[60.8,1588,-56],central,[62,1597,-56],[61.5,1601,-60],
    [60.4,1608,-60],[59.3,1614,-62],[55.4,1620,-65],[50.6,1628,-66]],patent,1.17,'normal'),
  route([central,[64.6,1594,-63],[65.2,1598,-68],[65.3,1603,-75],
    [63.6,1607,-74],[61.5,1610,-77],[59.2,1616,-79]],patent,.97,'normal'),
];

// The dorsal midbrain and putaminal endpoints were sampled inside the
// right nigra and putamen. These curves illustrate signal, not tractography.
// Two persistent projections distinguish reduced drive from total interruption.
const nigrostriatal = [
  [[-13,1565,-70.2],[-13.5,1566.3,-66],[-14.6,1569.6,-61],[-19.3,1572.4,-60],[-25,1575.1,-63],[-28.5,1577.6,-66],[-30,1581.8,-66]],
  [[-12,1564.2,-71.5],[-12.5,1566.5,-65.2],[-13.6,1569.8,-59.8],[-18.3,1572.8,-58.2],[-23.9,1575.1,-60.7],[-27,1577.6,-63.7],[-28.7,1583.4,-68.8]],
  [[-11,1563.7,-70.6],[-11.5,1566.6,-64.3],[-12.6,1569.9,-58.7],[-17.2,1573.1,-56.3],[-22.8,1575.1,-58.3],[-25.5,1577.6,-61.3],[-27,1581.3,-65.2]],
  [[-10,1562.8,-69],[-10.5,1566.8,-63.5],[-11.6,1570.1,-57.5],[-16.2,1573.4,-54.5],[-21.7,1575.1,-56],[-24.5,1577.6,-59],[-26,1584.9,-63.8]],
  [[-9,1562.3,-68.4],[-9.5,1567,-62.7],[-10.6,1570.3,-56.3],[-15.2,1573.7,-52.7],[-20.6,1575.1,-53.7],[-23,1577.6,-56.7],[-24.5,1582.8,-61.2]],
  [[-8,1561.4,-67.6],[-8.5,1567.1,-61.8],[-9.6,1570.4,-55.2],[-14.1,1574.1,-50.8],[-19.5,1575.1,-51.3],[-21.6,1577.6,-54.3],[-23.1,1585.2,-58]],
  [[-6.9,1560.8,-66.5],[-7.4,1567.3,-61],[-8.6,1570.6,-54],[-13.1,1574.4,-49],[-18.4,1575.1,-49],[-20.1,1577.6,-52],[-21.6,1583.1,-53]],
] satisfies Point[][];

// Right eye. Use the true HRAF0021 foveal surface, pupil aperture and
// corneal and lenticular intersections. Ray width and divergence are enlarged.
// Each contour passes inside the iris. The refracting surfaces remain fixed.
const fovea:Point = [-35.4,1557.6,2.399];
const light = '#ffdc87';
const incident = (s:number):Point[] => [
  [-35.8,1558.1+s*1.6,30],[-35.8,1558.1+s*1.6,s>0?25.63:25.49],
  [-35.8,1558.1+s*1.25,22.61],[-35.72,1558.02+s*1.06,19.05],
];
const stretch:Effect[] = [0,1,2].map(group=>({
  group,center:mm(fovea),radius:mm([25,25,17.2]),shift:mm([0,0,-3.25]),
}));

export const cases: Record<string,Study> = {

  stroke: {
    body:'female',kind:'change',focus:0,eye:[1,.11,.09],
    groups:[
      brain([133],'Sol birincil motor korteks','Left primary motor cortex'),
      brain([145],'Sol postsantral girus','Left postcentral gyrus'),
      brain([135,136,137],'Sol orta ve alt frontal giruslar','Left middle and inferior frontal gyri'),
      brain([151,152],'Sol üst ve orta temporal giruslar','Left superior and middle temporal gyri'),
      brain([...remaining(133,145,135,136,137,151,152),...white],
        'Diğer sol yarımküre kıvrımları ve beyaz cevher','Other left cerebral gyri and white matter'),
      posteriorFossa(),
    ],
    paths:[...mca,...mca.filter(p=>p.active==='normal')
      .map(p=>({...p,active:'case' as const,flow:false,color:'#784b55'}))],
    nodules:[{center:mm(embolus),radius:mm([2.32,2.85,2.28]),color:'#72263b'}],
    effects:[
      area(0,[60.92,1599.5,-57.97],[25,27,27],'#665466'),
      area(0,[53.2,1620,-65],[16,16,18],'#8a7180',.72),
      area(1,[64.2,1598,-68],[20,23,25],'#836979'),
      area(2,[55.8,1605,-43],[21,24,25],'#947284'),
    ],
    note:[
      'Sol orta serebral arterin üst dalındaki tıkaç motor kortekse kan akımını azaltır. Temporal dal açık kalır. Damar çizgileri ve azalan kanlanma alanı temsilîdir.',
      'A clot in the superior division of the left middle cerebral artery reduces flow to the motor cortex. The temporal branch stays open. The vessels and perfusion map are illustrative.',
    ],
    source:'https://www.ncbi.nlm.nih.gov/books/NBK27374/',
  },

  epilepsy: {
    body:'female',kind:'function',focus:0,eye:[1,.11,-.14],
    groups:[
      brain([152],'Sol orta temporal girus','Left middle temporal gyrus',.34),
      brain([151],'Sol üst temporal girus','Left superior temporal gyrus',.18),
      brain([147],'Sol supramarjinal girus','Left supramarginal gyrus',.3),
      brain(remaining(152,151,147),'Sol yarımkürenin diğer kıvrımları','Other left cerebral gyri'),
      brain(white,'Sol ön beyin beyaz cevheri ve korpus kallozum','Left forebrain white matter and corpus callosum',.075),
      posteriorFossa(),
    ],
    // Fibres enter the white matter beneath adjacent gyri. The deeper
    // temporal–parietal route turns up behind the Sylvian fissure.
    paths:[
      route([[60.35,1563,-46],[52,1563,-46],[43,1564,-48],[44,1567,-52],[46,1569,-54],
        [47,1573,-58],[50,1576,-61],[55,1578,-61],[64,1578,-61]],'#983d14',1.58,'case'),
      route([[64,1578,-61],[52,1578,-62],[50.9,1578,-65],[46.4,1577,-72],[42.1,1577,-76],
        [40,1578,-78],[37.7,1580,-80],[35.1,1582,-82],[32,1584,-84],[29,1587,-88],[30,1591,-92],[36,1594,-96],[44,1596,-99],
        [53,1598,-101],[64.2,1599,-103]],'#105f66',1.6,'case'),
    ],
    effects:[
      area(0,[60.35,1563,-46],[15,15,20],'#b53d22',1),
      area(1,[64,1578,-61],[14,14,16],'#df7a25',1),
      area(2,[64.2,1599,-103],[15,17,19],'#428c90',.94),
    ],
    note:[
      'Bu örnekte etkinlik sol temporal odaktan önce komşu girusa, sonra daha uzaktaki parietal ağa yayılır. Çizgiler korteks altındaki olası yolları gösterir. Kalıcı hasar ima edilmez.',
      'In this example, activity spreads from a left temporal focus to the adjacent gyrus and then to a parietal network. The lines illustrate possible routes beneath the cortex. No permanent injury is implied.',
    ],
    source:'https://www.epilepsydiagnosis.org/seizure/focal-seizure-overview',
  },

  'multiple-sclerosis': {
    body:'female',kind:'change',focus:0,eye:[.8,.16,-1],
    groups:[
      part(hra(356),'nerve','Omurilikte C4 segmenti','C4 spinal cord segment',.42),
      part(hra(355),'nerve','Omurilikte C3 segmenti','C3 spinal cord segment',.24),
      part(hra(357),'nerve','Omurilikte C5 segmenti','C5 spinal cord segment',.24),
    ],
    effects:[area(0,[1.68,1459,-76.72],[5.2,6.3,4.9],'#932e54',1)],
    // One ascending fibre. An interruption of the animated signal in the
    // case must not look like a severed cord. Keep the full fibre in view.
    paths:[
      route([[1.53,1447,-77],[1.68,1450,-76.6],[1.66,1454,-76.5],[1.48,1457,-76.4]],'#155565',.33,'both'),
      route([[1.48,1457,-76.4],[1.1,1460,-76.5],[.12,1465,-76.9],[-.46,1469,-77.4],[-.62,1473,-77.8]],'#155565',.33,'normal'),
      route([[1.48,1457,-76.4],[1.1,1460,-76.5],[.12,1465,-76.9],[-.46,1469,-77.4],[-.62,1473,-77.8]],'#b59e74',.33,'case',false),
    ],
    note:[
      'C4 düzeyinde arka yan beyaz cevherdeki örnek odak yüzeye yansıtıldı. Miyelin kaybı aksonu kesmeden iletimi yavaşlatabilir veya durdurabilir. Burada iletim bloğu gösterilir.',
      'A sample posterolateral white matter lesion at C4 is projected onto the cord surface. Myelin loss can slow or block conduction without severing the axon. This example shows conduction block.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6598631/',
  },

  parkinson: {
    body:'female',kind:'function',focus:0,eye:[.24,-.41,1],
    groups:[
      brain([310],'Sağ substantia nigra','Right substantia nigra',.74),
      brain([214],'Sağ putamen','Right putamen',.15),
      brain([211,212,213],'Sağ kaudat çekirdek','Right caudate nucleus',.29),
      brain([216,217],'Sağ globus pallidus','Right globus pallidus',.06),
      brain([232],'Sağ talamus','Right thalamus',.08),
      brain([342,313],'Sağ orta beyin tegmentumu ve crus cerebri','Right midbrain tegmentum and crus cerebri',.07),
    ],
    paths:nigrostriatal.map((p,i)=>route(p,'#086964',.56,i===1||i===5?'both':'normal')),
    effects:[
      area(0,[-10.1,1563.2,-69],[10.5,8.4,10],'#805348',1),
      area(1,[-28,1583,-65],[13.5,16,22],'#877889',.86),
    ],
    note:[
      'Substantia nigranın pars compacta bölümünde hücre kaybı aynı taraftaki putamene dopamin iletimini azaltır. Sağ taraf örneklenir. Pars compacta ayrı çizilmedi, çizgi sayısı hücre sayısını vermez.',
      'Loss of pars compacta neurons reduces dopamine signalling to the putamen on the same side. The right side is shown. The atlas outlines the whole substantia nigra. Lines do not count neurons.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC534919/',
  },

  'tension-type-headache': {
    // No temporalis or frontal belly in these catalogues. Use only the
    // bilateral posterior neck regions of the same BodyParts3D specimen.
    body:'male',kind:'location',focus:0,eye:[0,.06,-1],
    groups:[
      part(['FJ1521M','FJ1521'],'muscle','Üst trapez kasları','Upper trapezius muscles'),
      part(['FJ1545M','FJ1545'],'muscle','Başın splenius kasları','Splenius capitis muscles'),
      part(['FJ1538M','FJ1538'],'muscle','Başın semispinalis kasları','Semispinalis capitis muscles'),
      part(['FJ3309'],'bone','Oksipital kemik','Occipital bone',.19),
    ],
    effects:[-1,1].flatMap(side=>[
      area(0,[side*25,1552,-73],[28,40,20],'#ffb947',1),
      area(0,[side*33,1535,-59.5],[22,34,18],'#e09758',.72),
      area(1,[side*44.7,1558,-53.6],[22,33,22],'#ffbf69',1),
      area(2,[side*14,1535,-61.5],[14,26,13],'#dfa06a',.72),
    ]),
    note:[
      'İki taraflı baskıya ense kaslarında hassasiyet eşlik edebilir. Renk olası hassasiyet bölgelerini gösterir. Kas hasarı veya ağrının kaynağı bu görünümden belirlenemez.',
      'Bilateral pressure may be accompanied by neck muscle tenderness. Colour marks possible tender areas. This view cannot establish muscle injury or the source of pain.',
    ],
    source:'https://ichd-3.org/2-tension-type-headache/',
  },

  'migraine-with-aura': {
    body:'female',kind:'function',focus:0,eye:[1,.04,-.14],
    groups:[
      brain([293],'Sağ kuneus','Right cuneus'),
      brain([294],'Sağ lingual girus','Right lingual gyrus'),
      brain([292],'Sağ oksipital kutup','Right occipital pole'),
      brain([296,297],'Dış oksipital giruslar','Lateral occipital gyri'),
    ],
    // Paired surface traces follow the two banks, rather than bridging
    // the sulcus through space. +X is medial for this isolated right lobe.
    paths:[
      route([[-.7,1556,-148.8],[1.3,1556.7,-146.6],[2.8,1558.2,-143],[2.9,1562.4,-137.1],
        [2.5,1567.3,-131.2],[2.1,1572.4,-125.3],[1.4,1572.9,-120.1]],'#b45223',.82,'case'),
      route([[-.55,1548.9,-143.6],[1.4,1550.7,-140.9],[2.2,1555.6,-134.7],
        [2.35,1560.9,-130.2],[2.3,1565.8,-125.1],[1.6,1566.1,-119.3]],'#b45223',.82,'case'),
    ],
    effects:[
      area(2,[-1.06,1556.1,-148.82],[10,14,10],'#6b6585'),
      area(0,[2.17,1558.25,-143.05],[10,12,15],'#786b8c'),
      area(1,[.83,1550.67,-140.89],[11,13,15],'#786b8c'),
      area(0,[1.88,1567.35,-131.17],[10,12,13],'#da8648'),
      area(1,[1.75,1560.94,-130.22],[10,12,13],'#da8648'),
    ],
    note:[
      'Sağ kalkarin oluğun iki kıyısında öne ilerleyen geçici etkinlik değişimi, her iki gözün sol görme alanındaki aurayla eşleşir. İzler kişiye özgü bir görme haritası sunmaz.',
      'A temporary change in activity moves forward along the banks of the right calcarine sulcus. It corresponds to aura in the left visual field of both eyes. The traces are illustrative.',
    ],
    source:'https://pubmed.ncbi.nlm.nih.gov/11287655/',
  },

  'axial-myopia': {
    body:'female',kind:'change',focus:0,eye:[-1,.06,.06],
    groups:[
      part(hra(20),'eye','Sağ retina','Right retina',.14),
      part(hra(21,22,23),'nerve','Fovea, makula ve optik disk','Fovea, macula and optic disc',.85),
      part(hra(26),'eye','Sklera','Sclera',.092),
      part(hra(33),'eye','Göz merceği','Crystalline lens',.32),
      part(hra(41),'eye','Kornea','Cornea',.36),
      part(hra(39,36),'muscle','İris ve siliyer cisim','Iris and ciliary body',.5),
    ],
    effects:stretch,
    paths:[-1,1].flatMap(s=>[
      route([...incident(s),fovea],light,.113,'both'),
      route([fovea,[-35.34,1557.6-s*.24,s>0?-.687:-.706]],'#cb733f',.098,'case'),
    ]),
    note:[
      'Gözün arka duvarı geriye uzarken kornea ve mercek yerinde kalır. Uzak bir cisimden gelen ışık artık retinanın önünde odaklanır. Uzama ve ışın ayrımı görünürlük için büyütüldü.',
      'The posterior wall moves back while the cornea and lens stay in place. Light from a distant object now focuses in front of the retina. Elongation and ray separation are exaggerated.',
    ],
    source:'https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/nearsightedness-myopia',
  },

  'age-related-cataract': {
    body:'female',kind:'change',focus:0,eye:[-.9,.08,.67],
    groups:[
      part(hra(33),'eye','Sağ göz merceği','Right crystalline lens'),
      part(hra(39),'muscle','İris','Iris',.12),
      part(hra(29,36),'muscle','Siliyer cisim ve çıkıntıları','Ciliary body and processes',.14),
      part(hra(30),'tendon','Merceği asan zonül lifleri','Lens zonular fibres',.15),
      part(hra(41),'eye','Kornea','Cornea',.12),
      part(hra(20,21,22),'eye','Retina ve makula','Retina and macula',.15),
    ],
    // The mesh describes the lens exterior, not a separate nucleus.
    // Project the opacity on both central poles without adding a mass.
    effects:[
      area(0,[-35.8,1558.1,22.69],[4.2,4.2,3.1],'#a76729',1),
      area(0,[-35.75,1558.05,18.93],[4.2,4.2,3.1],'#a76729',1),
    ],
    paths:[
      route([[-35.8,1558.1,30],[-35.8,1558.1,25.7],[-35.8,1558.1,22.69],[-35.75,1558.05,18.93],fovea],light,.104,'both'),
      ...[-1,1].flatMap(s=>[
        route([...incident(s),fovea],light,.113,'normal'),
        route([...incident(s).slice(0,2),[-35.8,1558.1+s*1.25,22.61],[-35.76,1558.1+s*1.13,20.75],
          [-35.4,1557.6+s*4,s>0?2.986:3.21]],'#d68d43',.114,'case'),
        route([[-35.76,1558.1+s*1.13,20.75],[-35.4,1557.6-s*2,s>0?2.607:2.504]],'#deb579',.088,'case'),
      ]),
    ],
    note:[
      'Mercek çekirdeğindeki bulanıklık ışığın bir kısmını saçar ve kontrastı azaltır. Atlas çekirdeği ayrı göstermediği için bulanıklık mercek yüzeyine yansıtıldı. Göz uzunluğu değişmez.',
      'Clouding in the lens nucleus scatters some light and reduces contrast. The atlas does not segment the nucleus separately, so clouding is projected onto the lens surface. Eye length stays constant.',
    ],
    source:'https://www.ncbi.nlm.nih.gov/sites/books/NBK539699/',
  },

  'acute-otitis-media': {
    // Neither catalogue includes the tympanic membrane or an auditory
    // tube lumen. Show their bony and palatal neighbourhood in one body.
    body:'male',kind:'location',focus:0,eye:[.48,-.69,.95],
    groups:[
      part(['FJ3281'],'bone','Sol temporal kemik','Left temporal bone',.34),
      part(['FJ2741'],'muscle','Sol yumuşak damak kaldırıcı kası','Left levator veli palatini',.39),
      part(['FJ2748'],'muscle','Sol yumuşak damak gerici kası','Left tensor veli palatini'),
      part(['FJ2747'],'muscle','Sol üst yutak daraltıcı kası','Left superior pharyngeal constrictor',.22),
    ],
    // The line runs anteromedially and inferiorly from the temporal bone
    // towards the pharyngeal end. No flow direction or lumen is implied.
    paths:[route([[45.13,1581.6,-10.74],[37,1579,-9],[30.8,1576,-7.2],
      [23,1573.7,-3],[17,1569,1],[13.69,1565.02,4.45]],'#136372',1.45,'both',false)],
    effects:[area(0,[45.13,1581.6,-10.74],[21,18,15],'#aa5735',1)],
    note:[
      'Östaki tüpünün havalandırması bozulunca kulak zarı arkasında sıvı birikebilir. Çizgi tüpün yaklaşık yönünü, renk orta kulağın kemikle komşuluğunu gösterir. Zar ve sıvı görünmez.',
      'Poor Eustachian tube ventilation can allow fluid to collect behind the eardrum. The line indicates the approximate tube course and colour locates the middle ear within the bone. The drum and fluid are not shown.',
    ],
    source:'https://www.nidcd.nih.gov/health/ear-infections-children',
  },

  'posterior-canal-bppv': {
    body:'male',kind:'location',focus:0,eye:[-.52,1,-.47],
    groups:[
      part(['FJ3281'],'bone','Sol temporal kemik ve petröz bölümü','Left temporal bone and petrous part'),
      part(['FJ1775','FJ1769'],'brain','Sol pons ve omurilik soğanı','Left pons and medulla',.4),
      part(['FJ1781'],'brain','Sol beyincik yarımküresi','Left cerebellar hemisphere',.19),
    ],
    effects:[area(0,[34.8,1597.32,-24.39],[19,15,15],'#3e9090',.98)],
    note:[
      'Baş hareketiyle sol arka kanaldaki serbest otokoniler yer değiştirip kısa süreli vertigoya yol açabilir. Renk yalnızca iç kulağı barındıran petröz bölgeyi gösterir. Kanal ve kristaller atlas yüzeyinde yok.',
      'Head motion can shift loose otoconia in the left posterior canal and briefly trigger vertigo. Colour marks only the petrous region housing the inner ear. The atlas lacks the canal and crystals.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6542326/',
  },

  'depressive-episode': {
    body:'female',kind:'function',focus:0,eye:[.62,-.31,-1],
    groups:[
      brain([80,215],'İki tarafta nucleus accumbens','Left and right nucleus accumbens'),
      brain([139,272],'Medial orbitofrontal korteks','Medial orbitofrontal cortex'),
      brain([165,298],'Ön singulat korteks','Anterior cingulate cortex'),
      brain([76,211,79,214],'Kaudat çekirdek başları ve putamen','Caudate heads and putamina',.32),
      brain([120,253],'Korpus kallozum','Corpus callosum',.26),
      brain([134,135,138,140,141,142,267,268,271,273,274,275],
        'Komşu frontal giruslar','Surrounding frontal gyri',.17),
    ],
    // Highlight areas studied during reward tasks. No directed disconnection,
    // volume change or inferred individual activity measurement.
    effects:[
      {group:0,color:'#557987',strength:.92},
      area(1,[13.73,1571.24,-17.4],[14,14,19],'#7d8095'),
      area(1,[-13.78,1571.36,-17.81],[14,14,19],'#7d8095'),
      area(2,[3.9,1594.08,-25.75],[9,19,17],'#aa7b73'),
      area(2,[-6.97,1593.69,-26.75],[9,19,17],'#aa7b73'),
    ],
    note:[
      'Haz alma azaldığında ödüle verilen yanıt bu ağda farklılaşabilir. Renkler araştırılan bölgeleri işaretler. Bireysel beyin etkinliğini ölçmez ve depresyon tanısı koydurmaz.',
      'Responses to reward can differ across this network when pleasure diminishes. Colours mark regions studied in research. They neither measure individual activity nor establish a diagnosis of depression.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC8617037/',
  },

  'panic-disorder': {
    body:'female',kind:'function',focus:0,eye:[.25,.03,1],
    groups:[
      part(hra(617,619,615),'heart','Karıncıklar ve aralarındaki bölme','Ventricles and interventricular septum'),
      part(hra(616,618),'heart','Sağ ve sol kulakçık','Right and left atria',.86),
      part(hra(741,742,743,744,745,746,747,748,749,750),'lung','Sol akciğer','Left lung',.16),
      part(hra(753,754,755,756,757,759,760,762,763,764),'lung','Sağ akciğer','Right lung',.26),
    ],
    // The shared centre keeps the heart together. This gentle pulse is a
    // cue for palpitation, with no clinical heart rate or chamber pathology.
    effects:[
      {group:0,center:mm([42,1237,-56]),color:'#b03d40',strength:.67,pulse:.048},
      {group:1,center:mm([42,1237,-56]),color:'#b8554b',strength:.53,pulse:.048},
    ],
    note:[
      'Panik atakta çarpıntı ve nefes darlığı hissedilebilir. Hareket çarpıntıyı simgeler, nabız ölçümü değildir. Benzer belirtiler eforla da görülebilir. Tek atak panik bozukluğu tanısı koydurmaz.',
      'Palpitations and breathlessness can occur during a panic attack or with exertion. Motion illustrates the sensation of pounding without measuring heart rate. One attack does not establish panic disorder.',
    ],
    source:'https://www.nimh.nih.gov/health/publications/panic-disorder-when-fear-overwhelms',
  },

  'open-angle-glaucoma': {
    body:'female',kind:'change',focus:0,eye:[-.9,.09,.6],
    groups:[
      part(hra(38,34),'duct','Trabeküler ağ ve Schlemm kanalı','Trabecular meshwork and Schlemm’s canal'),
      part(hra(23),'nerve','Sağ optik disk','Right optic disc'),
      part(hra(39,29,36),'muscle','İris, siliyer çıkıntılar ve siliyer cisim','Iris, ciliary processes and ciliary body',.34),
      part(hra(41,35),'eye','Kornea ve aköz hümör','Cornea and aqueous humour',.13),
      part(hra(33),'eye','Doğal mercek','Crystalline lens',.27),
      part(hra(20,26),'eye','Retina ve sklera','Retina and sclera',.085),
    ],
    // HRAF0038 and HRAF0034 run around the limbus. Use measured superior
    // and inferior sectors as landmarks, without narrowing the iris angle.
    effects:[
      area(0,[-35.7995,1563.3058,21.8637],[5,2.6,1.55],'#b87036',.96),
      area(0,[-35.8003,1552.9267,21.8413],[5,2.6,1.55],'#b87036',.96),
      area(1,[-31.5541,1558.1555,3.1992],[1.08,1.29,.87],'#f3dcab',.96),
      area(5,[-31.7955,1556.7362,3.047],[2.8,2.6,.65],'#bd7051',.87),
    ],
    note:[
      'Sağ gözde iris ile kornea arasındaki açı açık kalır. Renkler dışa akım direncinin arttığı bölgeyi ve optik disk çevresini gösterir. Basınç ve sinir lifi kaybı bu yüzeylerden ölçülemez.',
      'The angle between the iris and cornea stays open in the right eye. Colour marks the region of increased outflow resistance and the optic disc region. These surfaces cannot measure pressure or nerve fibre loss.',
    ],
    source:'https://eyewiki.org/Primary_Open-Angle_Glaucoma',
  },

  'hydrocephalus': {
    body:'male',kind:'change',focus:0,eye:[.76,.1,1],
    groups:[
      part(['FJ1738'],'duct','Serebral akuadukt','Cerebral aqueduct'),
      part(['FJ1767','FJ1814'],'duct','Sol ve sağ lateral ventriküller','Left and right lateral ventricles',.92),
      part(['FJ1752','FJ1730'],'duct','Monro delikleri ve üçüncü ventrikül','Interventricular foramina and third ventricle'),
      part(['FJ1731'],'duct','Dördüncü ventrikül','Fourth ventricle'),
      part(['FJ1758','FJ1806','FJ1742'],'brain','Beyaz cevher ve korpus kallozum','Cerebral white matter and corpus callosum',.095),
      part(['FJ1817','FJ1822'],'brain','Sağ mezensefalon ve pons','Right midbrain and pons',.42),
    ],
    // FJ1738 runs between y=1606.85 and 1624.47 mm. Leave both junctions
    // and the entire fourth ventricle untouched. The upper mask spares Monro.
    effects:[
      {...area(0,[-.66,1615.5,-25.45],[3.6,6.6,3.9],'#ce633b',1),scale:[-.76,0,-.76]},
      {...area(1,[-.66,1645,-11],[34,32,52],'#6daabc'),scale:[.28,.32,0]},
      {...area(2,[-.66,1626,-12],[12,9,20],'#69b4c5'),scale:[.64,.12,0]},
      {...area(4,[-.66,1658,-9],[29,15,39],'#adcec9'),shift:mm([0,3.9,0])},
    ],
    note:[
      'Darlık, üçüncü ve dördüncü ventriküller arasındaki akuadukttadır. İki lateral ventrikül ve üçüncü ventrikül genişlerken dördüncü ventrikül aynı boyutta kalır. Renkler basınç ölçümü değildir.',
      'The aqueduct narrows between the third and fourth ventricles. Both lateral ventricles and the third ventricle enlarge, while the fourth stays the same size. Colours do not measure pressure.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6352391/',
  },

  'subdural-hematoma': {
    body:'male',kind:'change',focus:0,eye:[.67,.68,.94],
    groups:[
      part(['FJ1732','FJ1739','FJ1744','FJ1746','FJ1748','FJ1783','FJ1785','FJ1787','FJ1789','FJ1791',
        'FJ1797','FJ1800','FJ1833','FJ1835','FJ1837','FJ1839','FJ1841'],'brain','Sol yarımküre kıvrımları','Left cerebral gyri'),
      part(['FJ1733','FJ1740','FJ1745','FJ1747','FJ1749','FJ1784','FJ1786','FJ1788','FJ1790','FJ1792',
        'FJ1798','FJ1801','FJ1834','FJ1836','FJ1838','FJ1840','FJ1842'],'brain','Sağ yarımküre kıvrımları','Right cerebral gyri'),
      part(['FJ1742','FJ1758','FJ1806','FJ1750','FJ1751'],'brain','Korpus kallozum ve beyaz cevher','Corpus callosum and white matter'),
      part(['FJ1754','FJ1802','FJ1757','FJ1805','FJ1776','FJ1823','FJ1782','FJ1827','FJ1759','FJ1807',
        'FJ1770','FJ1817','FJ1756','FJ1804'],'brain','Derin çekirdekler, hipokampus, forniks ve mezensefalon','Deep nuclei, hippocampi, fornices and midbrain'),
      part(['FJ1832','FJ1767','FJ1814','FJ1730'],'brain','Septum ve ventriküller','Septum and ventricles'),
      part(['FJ3274','FJ3380'],'bone','Parietal kemikler','Parietal bones',.12),
    ],
    // Illustrative venous connection from the left superior convexity to
    // the superior sagittal sinus. The blood collection is extra-axial.
    paths:[
      route([[41.1,1697,-34],[32.1,1703.1,-28],[21.6,1707.6,-24],[13,1709.8,-21]],'#635781',1.12,'both',false),
      route([[13,1709.8,-21],[8,1710.2,-20],[2.3,1710,-20]],'#635781',1.12,'normal',false),
      route([[9.7,1710,-20],[2.3,1710,-20]],'#635781',1.12,'case',false),
    ],
    effects:[
      ...[0,2,3,4].map(group=>({group,center:mm([55,1678,-29]),radius:mm([103,93,79]),shift:mm([-10,-5,0])})),
      {group:1,center:mm([3,1644,-22]),radius:mm([58,54,67]),shift:mm([-4,0,0])},
    ],
    note:[
      'Sol köprü veninin temsili seyri ve alttaki dokunun sağa itilmesi gösterilir. Kan beyin dokusunun dışında, dura ile araknoid sınırında birikir. Kanamanın biçimi kesitli modelde görülebilir.',
      'The illustrated left bridging vein overlies tissue displaced to the right. Blood collects outside the brain at the dural–arachnoid interface. The cutaway shows the shape of the collection.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3026928/',
  },

  'tympanic-membrane-perforation': {
    body:'male',kind:'location',focus:0,eye:[-1,.025,-.05],
    groups:[
      part(['FJ3386'],'bone','Sağ temporal kemik ve dış kulak yolu','Right temporal bone and external acoustic meatus'),
    ],
    // Lateral wall of FJ3386, at the deep end of the meatal depression.
    // The atlas does not segment the eardrum or the auditory ossicles.
    effects:[area(0,[-45.087,1582.831,-15.367],[7.3,5.6,5.2],'#ab6152',.92)],
    note:[
      'Renk, sağ dış kulak yolunun derin ucundaki kemik komşuluğunu işaretler. Zar ve kemikçikler bu atlasta ayrı yüzeyler değildir. Yırtık ayrıntı modelinde gösterilir.',
      'Colour marks the bony region at the deep end of the right ear canal. The atlas lacks separate surfaces for the eardrum and ossicles. The detail model shows the tear.',
    ],
    source:'https://www.msdmanuals.com/professional/ear%2C-nose%2C-and-throat-disorders/middle-ear-and-tympanic-membrane-disorders/traumatic-perforation-of-the-tympanic-membrane',
  },

  'nasolacrimal-duct-obstruction': {
    body:'male',kind:'function',focus:0,eye:[-.09,-.16,1],
    groups:[
      part(['FJ1302'],'duct','Sol nazolakrimal kanal','Left nasolacrimal duct'),
      part(['FJ1298','FJ1309','FJ1301'],'duct','Sol kanaliküller, gözyaşı kesesi ve gölcüğü','Left canaliculi, lacrimal sac and lake'),
      part(['FJ1349','FJ1360','FJ1352','FJ1353'],'duct','Sağ gözyaşı yolları','Right lacrimal passages'),
      part(['FJ1299','FJ1350'],'gland','Gözyaşı bezleri','Lacrimal glands'),
      part(['FJ1317','FJ1297','FJ1368','FJ1348'],'eye','Skleralar ve irisler','Sclerae and irides'),
      part(['FJ3263','FJ3369','FJ3265','FJ3371'],'bone','Alt burun konkaları ve gözyaşı kemikleri','Inferior nasal conchae and lacrimal bones',.36),
    ],
    // FJ1302 terminates near (12.72,1565.86,55.77) mm. Tint the distal
    // surface rather than introducing a solid plug or constricting the duct.
    effects:[area(0,[12.72,1565.86,55.77],[2.7,2.75,3.4],'#bc5946',.96)],
    paths:[
      route([[-15.4,1593.4,62],[-15.6,1588,61.4],[-16,1582,60.4],[-16.1,1575,60.4],
        [-16.1,1572,60.4],[-15.4,1570,58],[-14.2,1568,55.7],[-13.8,1566.3,55.7]],'#448eab',.51,'both'),
      route([[14,1593.4,62],[14.3,1588,61.4],[14.7,1582,60.4],[14.8,1575,60.4],
        [14.8,1572,60.4],[14.1,1570,58],[12.9,1568,55.7]],'#448eab',.51,'both'),
      route([[12.9,1568,55.7],[12.52,1566.3,55.7]],'#448eab',.51,'normal'),
    ],
    note:[
      'BodyParts3D erişkin anatomisini gösterir. Sol kanaldaki renk, alt konka altındaki çıkış bölgesini belirtir. Bebekte doğumda kalmış ince zar bu atlasta ayrı bir yüzey değildir.',
      'BodyParts3D shows adult anatomy. Colour on the left duct marks its outlet region beneath the inferior turbinate. The persistent membrane in an infant is not a separate atlas surface.',
    ],
    source:'https://www.aapos.org/glossary/nasolacrimal-duct-obstruction',
  },
};
