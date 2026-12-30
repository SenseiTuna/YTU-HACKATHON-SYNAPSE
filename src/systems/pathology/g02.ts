import type { Study } from './types.ts';

type Group = Study['groups'][number];
type Vec = Study['eye'];
type Route = NonNullable<Study['paths']>[number];

// Measurements below are in millimetres in the source atlas, without any
// registration between bodies. Only the public study values use metres.
const mm = (x:number, y:number, z:number):Vec => [x/1000, y/1000, z/1000];
const tissue = (ids:number[], name:Group['name'], material:Group['tissue'], opacity=1):Group => ({
  ids:ids.map(id=>id<1000 ? 'HRAF'+String(id).padStart(4,'0') : 'FJ'+id),
  name, tissue:material, opacity,
});
const route = (points:Vec[], width:number, color:string, active:Route['active'], flow=true):Route =>
  ({ points:points.map(p=>mm(...p)), radius:width/1000, color, active, flow });

const upper = [762,763,764], middle = [759,760], lower = [753,754,755,756,757];
const rightRoot = () => tissue([776],['Sağ ana bronş','Right main bronchus'],'mucosa');
const rightUpper = (opacity=1) => tissue(upper,['Sağ üst lob','Right upper lobe'],'lung',opacity);
const rightMiddle = (opacity=1) => tissue(middle,['Sağ orta lob','Right middle lobe'],'lung',opacity);
const rightLower = (opacity=1) => tissue(lower,['Sağ alt lob','Right lower lobe'],'lung',opacity);
const jawTeeth = () => tissue([465],['Alt çene dişleri','Mandibular teeth'],'bone');
const jawGum = (opacity=1) => tissue([457],['Alt çene diş eti','Mandibular gingiva'],'mucosa',opacity);
const turbinates = () => tissue([3263,3369],['Alt burun konkaları','Inferior nasal conchae'],'bone',.52);
const vomer = () => tissue([3395],['Vomer · kemik septum','Vomer · bony septum'],'bone',.46);
const septum = () => tissue([2557],['Septum kıkırdağı','Septal cartilage'],'cartilage',.45);

// The sagittal centre of the left lower lobar bronchus, distal to proximal.
// A single narrow waist affects this example of a branching airway.
const expiration:Vec[] = [
  [60,1262,-119],[58,1268,-117],[55,1274,-115],[52,1278,-113.5],
  [49.4,1282,-112.2],[47,1286,-113],[46.4,1290,-114],
];
// The pulmonary trunk turns posteriorly before the right pulmonary artery
// passes across the midline. The contralateral path stays patent.
const trunk:Vec[] = [[24,1276,-47],[21,1284,-52],[17,1290,-61],[13,1293,-69]];
const toClot:Vec[] = [...trunk,[7,1291,-72],[1,1288,-76],[-6,1286.7,-81]];
const air = '#9de1e5', mucus = '#f3d28a', blood = '#88bddd';

// Medial edge of each inferior concha in the FJ frame at y = 1565 mm.
// The conchae are bony landmarks. There is no nasal mucosal mesh here.
const leftEdge:Vec[] = [
  [7.7,1565,64],[6.6,1565,60],[5.7,1565,56],[5.3,1565,52],
  [5.1,1565,48],[5.1,1565,44],[6,1565,40],
];
const rightEdge:Vec[] = [
  [-9.7,1565,64],[-8.6,1565,60],[-7.7,1565,56],[-7.5,1565,52],
  [-7.8,1565,48],[-8.7,1565,44],[-10.8,1565,40],
];
// The posterior tracheal wall slopes anteriorly on the way to the larynx.
const clearance:Vec[] = [
  [-2.6,1327,-90.3],[-2,1339,-82.1],[-1.9,1347,-76.7],[-2,1355,-71.6],
  [-2.5,1363,-66.3],[-3.3,1371,-60.8],[-4.2,1379,-55.3],
  [-4.8,1387,-51.1],[-4.9,1395,-46.2],[-5.1,1403,-40.3],
];

export const cases: Record<string,Study> = {
  'deviated-nasal-septum': {
    body:'male',kind:'change',focus:0,eye:[.265,.07,1],
    groups:[
      tissue([2557],['Septum kıkırdağı','Septal cartilage'],'cartilage'),
      tissue([3395],['Vomer','Vomer'],'bone',.78),
      tissue([3199],['Etmoid kemik','Ethmoid bone'],'bone',.55),
      tissue([3369],['Sağ alt konka','Right inferior nasal concha'],'bone',.89),
      tissue([3263],['Sol alt konka','Left inferior nasal concha'],'bone',.89),
      tissue([3269,3375],['Üst çene kemikleri ve sert damağın ön kısmı','Maxillae and anterior hard palate'],'bone',.23),
    ],
    // +X is the subject's left. Limit the rightward bow to cartilage
    // above the maxillary crest and anterior to the vomer.
    effects:[{group:0,center:mm(-.8,1573,80),radius:mm(8,14,14),
      shift:mm(-4.7,0,0),color:'#ac5a4c',strength:.74}],
    note:[
      'Önden bakışta kişinin sağı ekranın solundadır. Bu örnekte septum kıkırdağı sağa kıvrılır. Atlas alt konkaların kemiklerini gösterir. Mukozayı ve hava geçişini kesitte izleyebilirsiniz.',
      'In the front view the person’s right is on the left of the screen. Here the septal cartilage bows to the right. The atlas shows the bony inferior conchae. The section adds mucosa and airflow.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC7416352/',
  },
  'adenoid-hypertrophy': {
    body:'male', kind:'location', focus:0, eye:[-.56,.12,-1],
    groups:[
      tissue([2747,2759],['Üst yutak büzücü kasları','Superior pharyngeal constrictors'],'muscle'),
      tissue([3394],['Sfenoid kemik','Sphenoid bone'],'bone',.27),
      tissue([3273,3379],['Damak kemikleri','Palatine bones'],'bone',.46),
      vomer(),
      tissue([2745,2757],['Salpingofaringeal kaslar','Salpingopharyngeus muscles'],'muscle',.79),
      tissue([2741,2753],['Yumuşak damağı kaldıran kaslar','Levator veli palatini muscles'],'muscle',.62),
    ],
    // BodyParts3D resolves the posterior muscular wall but not the adenoid.
    // Highlight its deep landmark without expanding the constrictors.
    effects:[{group:0,center:mm(0,1572,-2),radius:mm(17,13,12),color:'#b04543',strength:.93}],
    note:[
      'Erişkin atlasında renkli alan, geniz etinin komşuluğundaki üst yutak duvarını gösterir. Faringeal tonsil ayrı bir atlas yüzeyi değildir. Büyüme çocuğun yan kesitinde gösterilir.',
      'The adult atlas highlights the upper pharyngeal wall near the adenoid. The pharyngeal tonsil has no separate atlas surface. The sagittal section illustrates enlargement in a child.',
    ],
    source:'https://link.springer.com/article/10.1007/s00106-023-01299-6',
  },
  bronchiectasis: {
    body:'male', kind:'location', focus:0, eye:[-.49,-.12,1],
    groups:[
      tissue([2487,2489],['Sağ B10 · lateral dallar','Right B10 · lateral branches'],'mucosa'),
      tissue([3013,3014],['Sağ A10 · laterobazal dallar','Right A10 · laterobasal branches'],'artery'),
      tissue([2457,2470,2481,2486],['Arka bazal segment bronşu ve diğer dalları','Posterior basal segmental bronchus and other branches'],'mucosa',.85),
      tissue([3008,3009,3010,3012],['Eşlik eden pulmoner arter dalları','Accompanying pulmonary artery branches'],'artery',.81),
    ],
    // Matched distal branches from one BodyParts3D donor. Preserve their
    // native calibres here. The enlarged dissection models luminal change.
    effects:[{group:0,center:mm(-68,1237,-62),radius:mm(23,17,21),color:'#b0513a',strength:.83}],
    note:[
      'Sağ alt lobun arka bazal segmentinde bronş ve pulmoner arter yan yana dallanır. Renkli bronş örnek bölgeyi gösterir. Kalıcı genişleme büyütülmüş kesitte izlenir.',
      'A bronchus and pulmonary artery branch side by side in the posterior basal segment of the right lower lobe. The highlighted bronchus locates the example. The enlarged section shows the permanent dilation.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6717619/',
  },
  'pleural-effusion': {
    body:'female', kind:'change', focus:0, eye:[-.74,.023,-1],
    groups:[
      rightLower(),rightMiddle(.83),rightUpper(.83),rightRoot(),
      tissue([752],['Sağ akciğer hilusu','Right lung hilum'],'lung',.6),
    ],
    // Same field on either side of the fissures. Only the basal response
    // is represented here. The atlas does not resolve the pleural layers.
    effects:[0,1].map(group=>({
      group,center:mm(-89,1178,-144),radius:mm(114,99,128),
      shift:mm(12,27,6),color:'#924960',strength:.78,
    })),
    note:[
      'Sağ akciğerin alt kısmı dıştan basıyla yukarı ve içe itilir. Atlas plevra yapraklarını ayırmaz. Aralarındaki sıvı kesitte gösterilir.',
      'External pressure displaces the base of the right lung upwards and inwards. The atlas does not resolve the pleural layers. The section shows the fluid between them.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4715558/',
  },
  'acute-bronchiolitis': {
    body:'female', kind:'location', focus:0, eye:[.49,.47,.92],
    groups:[
      tissue([759],['Sağ orta lob · medial segment','Right middle lobe · medial segment'],'lung',.39),
      tissue([760],['Sağ orta lob · lateral segment','Right middle lobe · lateral segment'],'lung',.21),
      tissue([796],['Sağ orta lob bronşu','Right middle lobar bronchus'],'mucosa'),
      tissue([802],['Medial segment bronşu','Medial segmental bronchus'],'mucosa'),
      tissue([801],['Lateral segment bronşu','Lateral segmental bronchus'],'mucosa'),
    ],
    effects:[{group:0,center:mm(-61,1229,-34),radius:mm(27,28,26),color:'#c56b43',strength:.78}],
    note:[
      'Erişkin atlasında renkli alan, sağ orta lobda segment bronşunun ötesindeki örnek bölgeyi gösterir. Bronşiyoller bu ölçekte seçilemez. Bebekteki değişiklik büyütülmüş kesitte gösterilir.',
      'The shaded area in this adult atlas locates an example region beyond the segmental bronchus in the right middle lobe. Bronchioles are too small to see here. The enlarged section illustrates the infant airway.',
    ],
    source:'https://www.msdmanuals.com/professional/pediatrics/respiratory-disorders-in-young-children/bronchiolitis',
  },
  'pulmonary-edema': {
    body:'female', kind:'change', focus:0, eye:[.045,.073,-1],
    groups:[
      tissue([...upper,...middle,...lower],['Sağ akciğer','Right lung'],'lung',.69),
      tissue([741,742,743,744,745,746,747,748,749,750],['Sol akciğer','Left lung'],'lung',.69),
      tissue([703,704],['Sağ pulmoner venler','Right pulmonary veins'],'vein'),
      tissue([702,705],['Sol pulmoner venler','Left pulmonary veins'],'vein'),
      tissue([616],['Sol kulakçık','Left atrium'],'heart'),
    ],
    // Posterior view of the pulmonary venous return. Broad, overlapping
    // fields indicate an example distribution, not fluid on the pleura.
    effects:[
      {group:0,center:mm(-52,1264,-115),radius:mm(91,88,104),color:'#7c4355',strength:.87},
      {group:1,center:mm(68,1264,-115),radius:mm(91,88,104),color:'#7c4355',strength:.87},
      {group:2,color:'#a14a57',strength:.72},
      {group:3,color:'#a14a57',strength:.72},
    ],
    note:[
      'Arkadan görünümde dört pulmoner ven sol kulakçığa açılır. İki akciğerdeki koyu alanlar doku ve alveollerdeki ödemin örnek dağılımını gösterir. Kılcal damarlar bu ölçekte görünmez.',
      'From behind, four pulmonary veins enter the left atrium. Shading on both lungs indicates one possible distribution of interstitial and alveolar edema. Capillaries are below this scale.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC7607415/',
  },
  pneumonia: {
    body:'female', kind:'change', focus:0, eye:[-.52,-.15,-1],
    groups:[
      tissue([754],['Sağ alt lob · arka bazal segment','Right lower lobe · posterior basal segment'],'lung'),
      tissue([756],['Lateral bazal segment','Lateral basal segment'],'lung',.89),
      tissue([753,755,757],['Alt lobun diğer segmentleri','Other lower lobe segments'],'lung',.49),
      tissue([798,804],['Alt lob bronşu ve arka bazal dalı','Lower lobar bronchus and posterior basal branch'],'mucosa',.85),
      rightUpper(.18),rightMiddle(.14),
    ],
    effects:[
      {group:0,center:mm(-88.57,1214.01,-155.99),radius:mm(53,48,38),color:'#853a3f',strength:.92},
      {group:0,center:mm(-63,1225,-159),radius:mm(30,38,26),color:'#bb7949',strength:.55},
      {group:1,center:mm(-110.77,1212.42,-137.15),radius:mm(30,36,29),color:'#923e40',strength:.85},
    ],
    note:[
      'Koyu alan sağ alt lobdaki konsolidasyonu gösterir. Alveollere sıvı doldukça bu bölgenin havalanması azalır.',
      'The darker patch marks consolidation in the right lower lobe. As fluid fills the alveoli, less air reaches this region.',
    ],
    source:'https://www.nhlbi.nih.gov/health/pneumonia',
  },
  asthma: {
    body:'female', kind:'change', focus:0, eye:[.48,.06,-1],
    groups:[
      tissue([783],['Sol alt lob bronşu','Left lower lobar bronchus'],'mucosa',.55),
      tissue([778],['Sol ana bronş','Left main bronchus'],'mucosa',.76),
      tissue([782],['Sol üst lob bronşu','Left upper lobar bronchus'],'mucosa',.42),
      tissue([784,787,788,792],['Alt lobun bazal bronşları','Basal bronchi of the lower lobe'],'mucosa',.8),
      tissue([789],['Alt lobun üst segment bronşu','Superior segmental bronchus of the lower lobe'],'mucosa',.45),
    ],
    effects:[
      {group:0,center:mm(53.5,1276,-114.2),radius:mm(19,18,20),scale:[-.65,0,-.65],color:'#9a3139',strength:.99},
      {group:3,center:mm(56.5,1252,-130),radius:mm(10,13,11),scale:[-.45,0,-.44],color:'#a43841'},
    ],
    paths:[route(expiration,2.05,air,'normal'),route(expiration,.82,air,'case')],
    note:[
      'Astım atağında kasılma ve ödem bronşu daraltır. Sol alt lob örneğinde ince çizgi, soluk verirken azalan hava akımını gösterir.',
      'Muscle contraction and swelling narrow the airway during an attack. The thinner line shows reduced expiratory airflow in this left lower lobe example.',
    ],
    source:'https://www.nhlbi.nih.gov/health/asthma/causes',
  },
  emphysema: {
    body:'female', kind:'change', focus:0, eye:[-.86,.31,.62],
    groups:[
      rightUpper(),rightMiddle(.76),rightLower(.68),rightRoot(),
      tissue([797,807],['Üst lob bronşu ve apikal dalı','Upper lobar bronchus and apical branch'],'mucosa'),
    ],
    effects:[
      // A common displacement field across the fissures preserves contact.
      ...[0,1,2].map(group=>({group,center:mm(-42,1295,-90),radius:mm(175,178,175),
        scale:[.17,.15,.14] as Vec,shift:mm(-1.2,1.4,0)})),
      {group:0,center:mm(-76,1351,-88),radius:mm(68,55,67),color:'#eac29b',strength:.91},
      {group:0,center:mm(-93,1315,-43),radius:mm(47,44,38),color:'#e7b48c',strength:.7},
    ],
    note:[
      'Alveol duvarları hasar gördüğünde elastik geri çekilme azalır. Sağ üst lobda soluk verme sonunda kalan fazla hava, hacim artışıyla gösteriliyor.',
      'Damage to alveolar walls reduces elastic recoil. The enlarged right upper lobe illustrates excess air retained at the end of expiration.',
    ],
    source:'https://www.lung.org/lung-health-diseases/lung-disease-lookup/emphysema',
  },
  pneumothorax: {
    body:'female', kind:'change', focus:0, eye:[-.28,.04,1],
    groups:[
      rightUpper(),rightMiddle(),rightLower(),rightRoot(),
      tissue([752],['Sağ akciğer hilusu','Right lung hilum'],'lung',.47),
    ],
    effects:[
      ...[0,1,2,4].flatMap(group=>[
        {group,center:mm(-39,1282,-98),scale:[-.39,-.29,-.33] as Vec,color:'#a45460',strength:.61},
        {group,center:mm(-64,1364,-89),radius:mm(115,94,105),shift:mm(6,-15,-1)},
      ]),
    ],
    note:[
      'Plevra boşluğuna hava girince sağ akciğer hilusa doğru çekilir. Soluk iz akciğerin önceki yüzeyini gösterir. Plevra yaprakları ayrı modellenmedi.',
      'Air in the pleural space lets the right lung recoil toward its hilum. The faint outline shows the original lung surface. The pleural layers are not shown separately.',
    ],
    source:'https://www.msdmanuals.com/professional/pulmonary-disorders/mediastinal-and-pleural-disorders/pneumothorax',
  },
  'pulmonary-embolism': {
    body:'female', kind:'change', focus:0, eye:[-.18,.52,1],
    groups:[
      tissue([728],['Sağ pulmoner arter','Right pulmonary artery'],'artery',.29),
      tissue([727],['Pulmoner gövde','Pulmonary trunk'],'artery',.33),
      tissue([726],['Sol pulmoner arter','Left pulmonary artery'],'artery',.32),
      tissue([626],['Pulmoner kapak','Pulmonary valve'],'tendon',.72),
    ],
    effects:[
      {group:0,center:mm(-32,1282,-87),radius:mm(19,23,21),color:'#70404f',strength:.69},
    ],
    nodules:[{center:mm(-18.8,1284.7,-85.1),radius:mm(8.7,6.55,6.05),color:'#6a1727'}],
    paths:[
      route([...toClot,[-12,1285.7,-83.4],[-20,1284.4,-85.6],[-28,1283,-87.1],[-35,1281,-87.3]],1.62,blood,'normal'),
      route([...toClot,[-10,1286,-82.8]],1.62,blood,'case'),
      route([[13,1293,-69],[19,1295,-73],[28,1298,-82],[38,1300,-92],[47,1298,-96]],1.62,blood,'both'),
    ],
    note:[
      'Pıhtı sağ pulmoner arterde kanın geçişini engeller. Sol dalda akım sürer. Çizgiler kanın izlediği yönü gösterir.',
      'A clot obstructs blood flow through the right pulmonary artery. Flow continues on the left. The lines indicate the direction of blood flow.',
    ],
    source:'https://www.nhlbi.nih.gov/health/pulmonary-embolism',
  },
  'common-cold': {
    body:'male', kind:'function', focus:0, eye:[-.09,-.69,1],
    groups:[
      turbinates(),vomer(),septum(),
      tissue([2554,2555],['Burun kanadı kıkırdakları','Major alar cartilages'],'cartilage',.58),
      tissue([2556,2558],['Yan burun kıkırdakları','Lateral nasal cartilages'],'cartilage',.29),
    ],
    effects:[],
    paths:[
      ...([1,-1] as const).flatMap(side=>{
        const through:Vec[] = [
          [side*5.4-.7,1554,88],[side*5.8-.7,1561,81],[side*5.2-.7,1564,70],
          [side*4-.7,1565,60],[side*3.4-.7,1565,50],[side*3.6-.7,1565,40],
          [side*4.4-.7,1564,30],[side*5-.7,1562,22],
        ];
        return [route(through,1.54,air,'normal'),route(through,.62,air,'case')];
      }),
      route(leftEdge,.87,mucus,'case',false),route(rightEdge,.87,mucus,'case',false),
    ],
    note:[
      'Nezlede mukoza şişer ve salgı artar. İncelen mavi izler azalan burun hava akımını, sarı izler salgıyı gösterir. Mukoza ayrı modellenmedi.',
      'A cold causes swelling and secretions. Thinner blue lines show reduced nasal airflow and yellow lines indicate mucus. The mucosa is not a separate surface.',
    ],
    source:'https://www.msdmanuals.com/professional/infectious-diseases/respiratory-viruses/common-cold',
  },
  'obstructive-sleep-apnea': {
    body:'female', kind:'function', focus:0, eye:[1,-.03,-.47], target:mm(0,1482,-24),
    groups:[
      tissue([464],['Yumuşak damak mukozası','Soft palate mucosa'],'mucosa'),
      tissue([458],['Dil kökü','Tongue base'],'muscle'),
      tissue([459,460],['Dil sırtı ve alt yüzü','Dorsal and ventral tongue'],'muscle',.73),
      tissue([463],['Sert damak','Hard palate'],'bone',.53),
    ],
    effects:[
      {group:0,center:mm(0,1492,-51),radius:mm(18,23,26),shift:mm(0,-2.2,-7.7),color:'#aa4c56',strength:.65},
      {group:1,center:mm(0,1473,-48),radius:mm(30,25,34),shift:mm(0,-1.1,-8.5),color:'#873c46',strength:.68},
    ],
    paths:[
      route([[0,1513,-55],[0,1503,-57],[0,1493,-58],[0,1483,-56],[0,1473,-57],[0,1464,-54],[0,1456,-51]],1.95,air,'normal'),
      route([[0,1513,-55],[0,1508,-56.8],[0,1504,-58]],1.95,air,'case'),
    ],
    note:[
      'Yumuşak damak ve dil kökü geriye kayınca yutakta hava akımı kesilebilir. Çizgi soluk alma yönünü gösterir. Arka yutak duvarı görünmüyor.',
      'The soft palate and tongue base can fall back and interrupt airflow. The line shows inspiration. The posterior pharyngeal wall is not shown.',
    ],
    source:'https://www.nhlbi.nih.gov/health/sleep-apnea/causes',
  },
  'acute-bronchitis': {
    body:'female', kind:'change', focus:0, eye:[.91,.37,.19],
    groups:[
      tissue([802],['Sağ orta lob · medial segment bronşu','Right middle lobe · medial segmental bronchus'],'mucosa',.57),
      tissue([796],['Sağ orta lob bronşu','Right middle lobar bronchus'],'mucosa',.65),
      tissue([801],['Lateral segment bronşu','Lateral segmental bronchus'],'mucosa',.45),
    ],
    effects:[
      {group:0,center:mm(-43,1257,-66),radius:mm(20,23,30),color:'#af2d2a',strength:1},
      {group:0,center:mm(-42,1252,-52),radius:mm(10,11,10),color:'#c54433',strength:.39},
      {group:1,center:mm(-44,1266,-82),radius:mm(14,13,16),color:'#b23932',strength:.9},
    ],
    paths:[
      route([[-42.45,1254.2,-50],[-42.25,1254.8,-54],[-42.5,1255,-58],[-43.35,1255.5,-62],
        [-43.8,1256.3,-66],[-43.1,1259.2,-71],[-42.7,1262.5,-76],[-43,1265.5,-81],
        [-43,1267.8,-85],[-40.4,1269.5,-89],[-39,1271,-91]],1.06,mucus,'case'),
    ],
    note:[
      'Kızarıklık iltihaplı bronş bölgesini gösterir. Öksürük, artan mukusu küçük dallardan daha büyük bronşlara taşır. Alveoller bu kesitte yoktur.',
      'Red marks the inflamed bronchial region. Coughing moves excess mucus from smaller branches toward larger bronchi. Alveoli are outside this view.',
    ],
    source:'https://www.cdc.gov/acute-bronchitis/about/',
  },
  'allergic-rhinitis': {
    body:'male', kind:'location', focus:0, eye:[.035,.055,-1], zoom:1.1,
    // From the choanae, the palatine bones connect the nasal floor to the
    // lateral walls and the ethmoid continues the bony septum superiorly.
    groups:[
      turbinates(),vomer(),
      tissue([3273,3379],['Damak kemikleri','Palatine bones'],'bone',.33),
      tissue([3199],['Kalbur kemiği · etmoid','Ethmoid bone'],'bone',.24),
    ],
    effects:[],
    // The paired bands locate submucosal swelling. They have no dimensions
    // attributable to the bony atlas, which stays fixed in both phases.
    paths:[
      route(leftEdge,2.02,'#bf7385','case',false),
      route(rightEdge,2.02,'#bf7385','case',false),
    ],
    note:[
      'Alerjik ödem alt konkaları örten mukozada gelişir. Pembe şeritler şişliğin yerini gösterir. Konka kemiği ve septum sabit kalır.',
      'Allergic swelling affects the lining of the inferior turbinates. Pink bands mark its location. The bony conchae and nasal septum stay fixed.',
    ],
    source:'https://www.msdmanuals.com/professional/immunology-allergic-disorders/allergic-autoimmune-and-other-hypersensitivity-disorders/allergic-rhinitis',
  },
  'seasonal-influenza': {
    body:'female', kind:'function', focus:0, eye:[.65,.04,-1],
    groups:[
      tissue([773],['Soluk borusu','Trachea'],'mucosa',.49),
      tissue([774],['Trakea kıkırdakları','Tracheal cartilages'],'cartilage',.36),
      tissue([769],['Krikoid kıkırdak','Cricoid cartilage'],'cartilage',.67),
      tissue([775],['Trakea çatallanması · karina','Tracheal bifurcation · carina'],'mucosa',.78),
    ],
    effects:[
      {group:0,center:mm(-2.5,1361,-64),radius:mm(27,61,52),color:'#ad3533',strength:.95},
    ],
    paths:[route(clearance,1.28,mucus,'normal'),route(clearance.slice(0,4),1.28,mucus,'case')],
    note:[
      'Gripte silli epitel hasarı mukusun yutağa taşınmasını yavaşlatabilir. Kısalan iz bu işlev kaybını simgeler. Tek tek siller görünmez.',
      'Influenza can impair cilia and slow mucus clearance toward the throat. The shorter trace illustrates reduced clearance. Individual cilia are not visible.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC7152149/',
  },
  'dental-caries': {
    body:'female', kind:'change', focus:0, eye:[.16,1,.11],
    groups:[jawTeeth(),jawGum(.52)],
    // The lower arch is a single atlas ID. The central pit lies on its
    // left first molar component between the lingual and buccal cusps.
    target:mm(26.36,1491.42,-1.67),zoom:3.25,
    effects:[
      {group:0,center:mm(26.36,1491.42,-1.67),radius:mm(3.35,3.25,4.35),shift:mm(0,-1.46,0),color:'#482319',strength:1},
      {group:0,center:mm(26.93,1492.64,-3.99),radius:mm(1.8,1.9,2.27),shift:mm(0,-.38,0),color:'#86512d',strength:.58},
    ],
    note:[
      'Sol alt birinci büyük azının çiğneme yüzeyinde bir çürük kavitesi gösteriliyor. Mine ve dentin bu yüzey modelinde ayrı katmanlar değildir.',
      'A cavity lies in a chewing groove of the lower left first molar. This surface model does not separate enamel and dentin.',
    ],
    source:'https://www.nidcr.nih.gov/health-info/tooth-decay',
  },
  periodontitis: {
    body:'female', kind:'change', focus:0, eye:[1,.18,.61],
    groups:[jawGum(),jawTeeth()],
    // Buccal margin of the left second premolar. Keep the tooth fixed and
    // move the gingival margin toward the apex, away from the crown.
    target:mm(26.31,1484.44,8),zoom:1.95,
    effects:[
      {group:0,center:mm(26.31,1486.25,8.5),radius:mm(8,10,8),shift:mm(-.31,-3.2,0),color:'#a33139',strength:.96},
      {group:0,center:mm(24.64,1482.6,14),radius:mm(7.9,8.3,6.16),color:'#b54148',strength:.67},
      {group:1,center:mm(26.1,1482.6,8),radius:mm(4.1,3.15,5.24),color:'#e1b16d',strength:.75},
    ],
    note:[
      'Sol alt ikinci küçük azıda diş eti çekilince kök yüzeyi açığa çıkar. Periodontitisteki kemik ve ataşman kaybı bu yüzeylerde ölçülemez.',
      'Recession exposes the root of the lower left second premolar. Bone and attachment loss in periodontitis cannot be measured from these surfaces.',
    ],
    source:'https://www.nidcr.nih.gov/health-info/gum-disease',
  },
};
