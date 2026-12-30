import type { Study } from './types.ts';

type Point = Study['eye'];
type Part = Study['groups'][number];
type Layer = Study['effects'][number];
type Trace = NonNullable<Study['paths']>[number];
type Deposit = NonNullable<Study['nodules']>[number];

// Landmarks below are in millimetres in the native frame of the specimen.
// The renderer takes metres for all spatial quantities, except dimensionless
// eye vectors, differential scales and pulse amplitudes.
const mm = (x:number, y:number, z:number): Point => [x/1000, y/1000, z/1000];
const part = (ids:string[], tissue:Part['tissue'], tr:string, en:string, opacity = 1): Part =>
  ({ ids, tissue, name:[tr,en], opacity });
const region = (group:number, center:Point, radius:Point, color:string, strength=.86): Layer =>
  ({ group, center:mm(...center), radius:mm(...radius), color, strength });
const trace = (points:Point[], radius:number, color:string, active:Trace['active'], flow=true): Trace =>
  ({ points:points.map(p=>mm(...p)), radius:radius/1000, color, active, flow });
const deposit = (center:Point, radius:Point, color:string): Deposit =>
  ({ center:mm(...center), radius:mm(...radius), color });

const lv = (opacity=1) => part(['HRAF0617'],'heart','Sol karıncık','Left ventricle',opacity);
const rv = (opacity=1) => part(['HRAF0619'],'heart','Sağ karıncık','Right ventricle',opacity);
const la = (opacity=1) => part(['HRAF0616'],'heart','Sol kulakçık','Left atrium',opacity);
const mitral = (opacity=1) => part(['HRAF0627'],'tendon','Mitral kapak','Mitral valve',opacity);
const aortic = (opacity=1) => part(['HRAF0625'],'tendon','Aort kapağı','Aortic valve',opacity);
const ascending = (opacity:number) => part(['HRAF0730'],'artery','Çıkan aort','Ascending aorta',opacity);
const abdominal = (opacity:number) => part(['HRAF0732'],'artery','İnen aortun karın bölümü','Abdominal segment of the descending aorta',opacity);
const renal = () => part(['HRAF0647','HRAF0648'],'artery','Böbrek atardamarları','Renal arteries',.84);
const lad = (opacity:number) => part(['HRAF0717'],'artery','Sol ön inen arter (LAD)','Left anterior descending artery (LAD)',opacity);
const leftMain = () => part(['HRAF0720'],'artery','Sol ana koroner arter','Left main coronary artery');
const diagonal = () => part(['HRAF0719'],'artery','Diyagonal dal','Diagonal branch');
const papillary = (opacity:number) => part(['HRAF0621','HRAF0624'],'heart','Sol karıncığın papiller kasları','Left ventricular papillary muscles',opacity);
const calcium = '#f5dfad', lipid = '#edb955', clot = '#892535';
const forward = '#ffdfaa', returnFlow = '#b7e0eb', reflux = '#ecae89', ischemia = '#84627c';

// Section centres along HRAF0717, after the diagonal take-off near y=1268.
// The normal and occluded paths share their proximal course.
const upstream:Point[] = [[68.1,1258,-35.2],[68.5,1255,-33],[69,1252,-31.3],[70.5,1248,-29.2]];
const downstream:Point[] = [[73.1,1242,-26.5],[75.6,1238,-25.2],[78.9,1233,-24.2],
  [81.6,1228,-23.4],[84,1222,-23.1],[86.9,1216,-23.8],[89.3,1210,-25.1],[90.6,1205,-26.9]];
const ladFlow:Point[] = [...upstream,[71.7,1245,-27.8],...downstream];
const outflow:Point[] = [[52,1241,-68],[39,1246,-64],[29,1250,-61],[22,1255,-59],
  [12.5,1265,-57],[4,1275,-55],[-3.5,1285,-55],[-4.2,1296,-56.2]];

// Mid-ventricular endocardial sites found by casting outwards from
// [72,1224,-71]. The free wall thickens towards the cavity. Leave the
// mitral opening and the outflow tract outside these masks.
const thickening = (center:Point,radius:Point,shift:Point):Layer => ({
  ...region(0,center,radius,'#d67a55',.95), shift:mm(...shift),
});

const cavalReturn:Point[] = [[-10.7,966,-72],[-11.7,986,-73.4],[-12.4,1006,-75.1],
  [-14.1,1026,-76.2],[-15.7,1046,-77.6],[-17.1,1066,-82],[-16.4,1086,-85.2],
  [-18.9,1106,-89.9],[-18,1126,-96.3],[-15.4,1146,-101],[-11,1166,-102.1],
  [-6.2,1177,-98.6],[-2.9,1187,-94.9],[-2.8,1197,-94.7]];

export const cases: Record<string,Study> = {
  mitral: {
    body:'female',kind:'change',focus:0,
    groups:[mitral(.78),la(.115),lv(.12),papillary(.68)],
    eye:[-.42,.25,-1],target:mm(36,1236,-75),zoom:1.55,
    note:[
      'Referans izi diyastoldeki doluşu gösterir. Olguda arka yaprakçık sistolde sol kulakçığa doğru bombeleşir ve aralıktan kan geri kaçar.',
      'The reference trace shows filling in diastole. In the case, the posterior leaflet bows into the left atrium during systole and blood leaks back through the gap.',
    ],
    effects:[{...region(0,[36.2,1227.1,-78.9],[13,13,12],'#c67865'),shift:mm(-3.4,2.1,-2.2)}],
    // Both paths traverse the gap in the mitral surface at [33,1236,-75].
    paths:[
      trace([[10,1254,-75],[21,1245,-75],[33,1236,-75],[43,1228,-75],[56,1218,-75]],1.65,forward,'normal'),
      trace([[51,1222,-75],[43,1228,-75],[33,1236,-75],[21,1245,-75],[12,1255,-77],[8,1265,-82]],1.35,reflux,'case'),
    ],
    source:'https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-mitral-valve-regurgitation',
  },
  aortic: {
    body:'female',kind:'change',focus:0,
    groups:[aortic(),ascending(.18),lv(.10)],
    eye:[-.79,.65,.19],target:mm(22,1255,-59),zoom:2.08,
    note:[
      'Yaprakçıklardaki kalsiyum birikimleri kapağın sistolde açılmasını kısıtlar. Daralan ileri akım izi temsildir, basınç farkını ölçmez.',
      'Calcium deposits restrict leaflet opening in systole. The narrower forward stream is illustrative and does not measure the pressure gradient.',
    ],
    effects:[
      region(0,[26.1,1254.3,-65.7],[9,10,6],calcium),
      region(0,[28.6,1249.9,-52.9],[7,9,7],calcium),
      region(0,[20.7,1246.5,-58],[7,7,9],calcium),
    ],
    nodules:[
      deposit([26.08,1254.28,-65.69],[2.1,2.45,1.35],calcium),
      deposit([28.26,1256.66,-62.94],[1.35,1.7,1.65],'#e4c693'),
      deposit([28.59,1249.87,-52.9],[2.05,2.55,1.65],calcium),
      deposit([28.79,1252.3,-51.92],[1.4,1.7,1.35],'#efd49c'),
      deposit([20.71,1246.49,-57.96],[2.1,1.65,2.3],calcium),
    ],
    paths:[trace(outflow,2.65,forward,'normal'),trace(outflow,1.12,forward,'case')],
    source:'https://www.mayoclinic.org/diseases-conditions/aortic-stenosis/symptoms-causes/syc-20353139',
  },
  coronary: {
    body:'female',kind:'change',focus:0,
    groups:[lad(.56),leftMain(),diagonal(),part(['HRAF0718'],'artery','Sirkumfleks arter','Circumflex artery'),lv(.28),rv(.13)],
    eye:[.38,.26,1],target:mm(70,1244,-32),zoom:1.49,
    note:[
      'Diyagonal dalın ayrıldığı yerin ilerisinde, LAD duvarındaki plak lümeni daraltır. Kan plağın yanındaki açık aralıktan geçer.',
      'Beyond the diagonal branch, plaque in the LAD wall narrows the lumen. Blood passes through the remaining channel beside the plaque.',
    ],
    effects:[region(0,[72,1244,-26.8],[4.2,10,6],lipid,.96)],
    nodules:[
      deposit([71.05,1247,-29.24],[.74,1.45,.63],lipid),
      deposit([71.72,1245,-28.26],[.86,1.45,.72],'#e2a34f'),
      deposit([72.65,1243,-27.46],[.76,1.33,.63],lipid),
    ],
    paths:[
      trace(ladFlow,.38,forward,'normal'),
      trace([...upstream.slice(0,3),[70.5,1248,-28.64],[71.1,1247,-27.99],[71.7,1245,-27.12],
        [72.6,1243,-26.44],...downstream],.165,forward,'case'),
    ],
    source:'https://www.nhlbi.nih.gov/health/coronary-heart-disease/causes',
  },
  infarction: {
    body:'female',kind:'change',focus:0,
    groups:[lv(),lad(.52),diagonal(),leftMain(),rv(.21),part(['HRAF0718','HRAF0721'],'artery','Sirkumfleks arter ve sol marjinal dal','Circumflex artery and left marginal branch')],
    eye:[.68,.11,1],target:mm(72,1234,-49),zoom:1.16,
    note:[
      'Orta LAD’deki trombüs ileri akımı keser. Bu örnekte diyagonal dal açık kalırken ön duvarın uca yakın bölümü kanlanmasını kaybeder. Renk yaklaşık etki alanını gösterir.',
      'A mid-LAD thrombus interrupts forward flow. In this example the diagonal branch stays open while the anterior wall near the apex loses its blood supply. Colour marks the approximate territory.',
    ],
    effects:[
      region(0,[82,1229,-29],[18,18,15],ischemia,.96),
      region(0,[95,1218,-32],[26,25,26],'#73526a',.99),
      region(0,[99,1208,-52],[24,21,31],'#907182',.97),
      region(1,[83,1221,-23],[22,30,13],'#663e57',.99),
      region(1,[90,1208,-26],[12,18,10],'#663e57',.97),
    ],
    nodules:[
      deposit([71.7,1245,-27.8],[1.05,1.42,1.09],clot),
      deposit([72.3,1243.8,-27.18],[1,1.2,1],clot),
    ],
    paths:[trace(ladFlow,.37,forward,'normal'),trace([...upstream,[71,1246.7,-28.64]],.37,forward,'case')],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6932179/',
  },
  failure: {
    body:'female',kind:'change',focus:0,
    groups:[lv(),mitral(.58),papillary(.78),aortic(.7),ascending(.23),la(.11)],
    eye:[.41,-.05,-1],target:mm(63,1239,-70),zoom:1.11,
    note:[
      'Bu örnekte sol karıncık genişlemiş ve sistolde daha az kan atıyor. Akım izinin incelmesi azalan atım hacmini simgeler. Modelden ejeksiyon fraksiyonu hesaplanamaz.',
      'In this example the left ventricle is dilated and ejects less blood during systole. The thinner trace represents reduced stroke volume. It does not measure ejection fraction.',
    ],
    effects:[
      { ...region(0,[80,1223,-70],[62,84,89],'#925064',.62),scale:[.31,.31,.34],shift:mm(6.5,-2.5,0),pulse:.016 },
      { ...region(2,[80,1223,-70],[62,84,89],'#925064',.57),scale:[.31,.31,.34],shift:mm(6.5,-2.5,0),pulse:.016 },
    ],
    paths:[trace(outflow,2.75,forward,'normal'),trace(outflow,1.24,forward,'case')],
    source:'https://www.heart.org/en/health-topics/Heart-failure/what-is-Heart-failure/types-of-Heart-failure',
  },
  arrhythmia: {
    body:'female',kind:'function',focus:0,
    groups:[
      la(),part(['HRAF0705'],'vein','Sol alt pulmoner ven','Left inferior pulmonary vein',.88),
      part(['HRAF0702'],'vein','Sol üst pulmoner ven','Left superior pulmonary vein',.71),
      part(['HRAF0703','HRAF0704'],'vein','Sağ pulmoner venler','Right pulmonary veins',.65),
      part(['HRAF0618'],'heart','Sağ kulakçık','Right atrium',.23),
    ],
    eye:[.09,.17,-1],target:mm(7,1255,-86),zoom:1.07,
    note:[
      'Arkadan bakışta sol alt pulmoner ven ağzından yayılan elektriksel uyarılar, kulakçıkların düzenli kasılmasını bozan olası bir tetikleyiciyi gösterir. İzler kan akımı değildir.',
      'From behind, electrical impulses spreading from the left inferior pulmonary vein illustrate one possible trigger for disorganised atrial contraction. The traces show electrical activity, not blood flow.',
    ],
    effects:[
      region(1,[22,1263,-108],[12,10,9],'#e5a657'),
      region(0,[16,1263,-107],[19,18,12],'#d68352'),
      region(0,[0,1255,-107],[17,20,14],'#cb6d59'),
    ],
    // Posterior surface samples. The two wavefronts diverge on atrial
    // myocardium, neither is a vessel nor a map of an individual rhythm.
    paths:[
      trace([[29,1263,-110.65],[22,1263,-109.3],[18,1263,-108.25],[14,1263,-107.9],
        [10,1260,-108.2],[2,1263,-107.3],[-4,1269,-103.6],[6,1274,-103.2],[15,1272,-105.1]],.65,'#ffcb76','case'),
      trace([[18,1263,-108.25],[16,1261,-108],[15,1254,-107.1],[7,1248,-107.7],
        [-4,1250,-107.8],[-8,1254,-110]],.56,'#f0ac6b','case'),
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC11095842/',
  },
  congenital: {
    body:'female',kind:'function',focus:0,
    groups:[part(['HRAF0615'],'heart','Karıncıklar arası bölme','Interventricular septum',.34),lv(.1),rv(.12)],
    eye:[1,.35,.22],target:mm(52,1220,-49),zoom:1.22,
    note:[
      'Kas tipi septum defektinde sol karıncık basıncı daha yüksekse kan sağ karıncığa geçer. İz olası geçişi gösterir. Atlasın sağlam septumunda gerçek bir açıklık yoktur.',
      'With a muscular septal defect, higher left ventricular pressure drives blood into the right ventricle. The trace marks the proposed shunt through an otherwise intact atlas septum.',
    ],
    effects:[
      region(0,[52,1220,-52],[15,15,33],'#db975e',.94),
      region(1,[52,1220,-54.3],[10,10,12],'#da9767'),
      region(2,[52,1220,-37],[10,10,10],'#da9767'),
    ],
    // At this level the LV lumen is posterior (z=-96..-54), the RV lumen
    // anterior (-37..-18). Left-to-right shunting therefore travels in +Z.
    paths:[trace([[52,1220,-80],[52,1220,-66],[52,1220,-54.3],[52,1220,-37],[52,1220,-25]],1.8,forward,'case')],
    source:'https://www.msdmanuals.com/professional/pediatrics/congenital-cardiovascular-anomalies/ventricular-septal-defect-vsd',
  },
  hypertension: {
    body:'female',kind:'change',focus:0,
    groups:[lv(),papillary(.52),ascending(.24),aortic(.69)],
    eye:[-.82,.44,-.14],target:mm(67,1227,-71),zoom:1.065,
    note:[
      'Uzun süreli basınç yükü bu örnekte sol karıncık duvarını içe doğru kalınlaştırır. Boşluk daralırken aort kapağı değişmez. Her hipertansiyonda bu görünüm oluşmaz.',
      'In this example prolonged pressure overload thickens the left ventricular wall inwards. The cavity narrows while the aortic valve remains unchanged. This pattern is not universal.',
    ],
    effects:[
      thickening([95.3,1224,-71],[24,36,32],[-5,0,0]),
      thickening([72,1201.8,-71],[33,23,36],[0,4.3,0]),
      thickening([72,1253.7,-71],[29,24,32],[0,-4.2,0]),
      thickening([72,1224,-94.3],[36,32,22],[0,0,4.8]),
      thickening([72,1224,-41.5],[31,30,23],[0,0,-4.8]),
      thickening([88,1224,-88],[22,28,21],[-2.1,0,2]),
    ],
    source:'https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/what-is-left-ventricular-hypertrophy-lvh',
  },
  atherosclerosis: {
    body:'female',kind:'change',focus:0,
    groups:[abdominal(.42),renal()],
    eye:[.45,.08,-1],target:mm(16,1018,-73),zoom:2.03,
    note:[
      'Böbrek arterlerinin altında, karın aortunun arka duvarındaki eksantrik plak lümene uzanır. Akım açık kalan ön taraftan sürer. Plak boyutu temsildir.',
      'Below the renal arteries, an eccentric plaque projects into the abdominal aorta from its posterior wall. Blood still flows along the open anterior channel. Plaque size is illustrative.',
    ],
    effects:[region(0,[16,1007,-78],[16,29,10],lipid,.92)],
    nodules:[
      deposit([16,1016,-78.2],[4.7,8,3.6],'#d9994b'),
      deposit([16.5,1006,-75.2],[6.8,11,4.8],lipid),
      deposit([15.2,996,-74.6],[4.8,7.9,3.1],'#e9b974'),
    ],
    paths:[
      trace([[17,1036,-79.2],[18,1020,-73.5],[16.7,1006,-68.7],[15,995,-66],[12,980,-65]],1.8,forward,'normal'),
      trace([[17,1036,-79.2],[18,1020,-71],[16.7,1006,-65],[15,995,-64.5],[12,980,-65]],1.4,forward,'case'),
    ],
    source:'https://www.nhlbi.nih.gov/health/atherosclerosis',
  },
  pad: {
    body:'male',kind:'change',focus:0,
    groups:[
      part(['FJ2074'],'artery','Sol femoral arter','Left femoral artery',.47),
      part(['FJ2086'],'artery','Sol popliteal arter','Left popliteal artery',.83),
      part(['FJ2102'],'vein','Sol femoral ven','Left femoral vein',.18),
      part(['FJ1403M'],'muscle','Sol büyük yaklaştırıcı kas','Left adductor magnus',.24),
      part(['FJ1443M'],'muscle','Sol vastus medialis kası','Left vastus medialis',.15),
    ],
    eye:[-.6,.12,1],target:mm(44,699,25),zoom:3.25,
    note:[
      'Uyluk atardamarında duvara yaslanan plak, diz arkasına giden kanın geçişini daraltır. İz açık lümeni gösterir. Bacağın kanlanma düzeyi ölçülmez.',
      'Plaque along the femoral artery wall narrows the channel carrying blood towards the knee. The trace follows the remaining lumen and does not quantify limb perfusion.',
    ],
    effects:[region(0,[44,700,30],[13,52,12],lipid,.95)],
    nodules:[
      deposit([43.8,710,31.5],[2.8,7,1.95],'#df9f56'),
      deposit([43.8,700,29.3],[3.9,8.4,2.64],lipid),
      deposit([43.8,690,27.5],[2.92,7.8,2.28],'#edbc74'),
    ],
    paths:[
      trace([[46,770,37.1],[45.1,750,35],[44.2,730,32],[43.6,690,23.9],[44,650,15.8],
        [45.4,630,12.4],[48.3,610,9.1]],1.55,forward,'normal'),
      trace([[46,770,37.1],[45.1,750,35],[44.2,730,32],[43.6,710,26],[43.6,700,23.9],
        [43.6,690,22],[43.5,670,19.8],[44,650,15.8],[45.4,630,12.4],[48.3,610,9.1]],.92,forward,'case'),
    ],
    source:'https://www.nhlbi.nih.gov/health/peripheral-artery-disease',
  },
  aneurysm: {
    body:'female',kind:'change',focus:0,
    groups:[abdominal(1),renal()],
    eye:[-.23,.12,1],target:mm(16,1034,-75),zoom:1.05,
    note:[
      'Karın aortu böbrek arterlerinin altında iğ biçiminde genişler. Böbrek arterlerinin çıkışları korunur. Bu örnek yırtılmayı veya pıhtıyı göstermez.',
      'The abdominal aorta develops a fusiform dilation below the renal arteries. Their origins are spared. This example does not show rupture or thrombus.',
    ],
    effects:[{...region(0,[16.7,1006,-68.7],[42,45,42],'#bf6657'),scale:[.98,0,.98],pulse:.022}],
    source:'https://www.msdmanuals.com/professional/cardiovascular-disorders/diseases-of-the-aorta-and-its-branches/abdominal-aortic-aneurysms-aaa',
  },
  varicose: {
    body:'male',kind:'change',focus:0,
    groups:[
      part(['FJ2145'],'vein','Sağ büyük safen ven ve yüzeyel dalı','Right great saphenous vein and superficial tributary',.64),
      part(['FJ1397'],'muscle','Gastroknemiusun iç başı','Medial head of gastrocnemius',.15),
      part(['FJ1437'],'muscle','Soleus kası','Soleus',.14),
    ],
    eye:[1,-.03,-.28],target:mm(-31,365,-29),zoom:4.25,
    note:[
      'İç yandan bakışta, kapak yetersizliğiyle kan büyük safen vende aşağı kaçabilir. Yüzeyel dal genişleyip kıvrılır. Kapakçıklar ayrı bir yüzey olarak mevcut değildir.',
      'Seen from the medial side, blood can reflux down the great saphenous vein when valves fail. A superficial tributary dilates and twists. The atlas does not resolve individual venous valves.',
    ],
    // FJ2145 includes two separate courses at calf level. Keep the deformation
    // on the posterior tributary until it rejoins the main superficial trunk.
    effects:[
      // Overlap along the vessel to bend the long, thin faces gradually.
      {...region(0,[-25.3,273,-50],[14,50,19],'#704878'),scale:[.78,0,1.36],shift:mm(1.3,0,3.4)},
      {...region(0,[-22.5,300,-50.4],[18,27,19],'#694777'),scale:[1.55,0,1.44],shift:mm(.5,0,-4.1)},
      {...region(0,[-23.3,328,-49],[8,37,9],'#724972'),scale:[1.24,0,1.5],shift:mm(3.2,0,2.8)},
      {...region(0,[-27.3,362,-45.3],[9,44,19],'#714c7f'),scale:[.82,0,.86],shift:mm(3.1,0,-2.5)},
      {...region(0,[-35.3,428,-42.4],[8,49.5,27],'#80598b'),scale:[.22,0,.09]},
    ],
    paths:[
      trace([[-35.2,415,-37.6],[-35.4,425,-41.2],[-35.2,435,-44.3],[-34.6,445,-46.5],[-33.6,455,-48.1],
        [-32.3,465,-49],[-30.6,475,-49.1],[-28.6,485,-48.4],[-26.4,495,-46.7]],.84,returnFlow,'normal'),
      trace([[-26.4,495,-46.7],[-28.6,485,-48.4],[-30.6,475,-49.1],
        [-32.3,465,-49],[-33.6,455,-48.1],[-34.6,445,-46.9],[-35.2,435,-44.56],[-35.4,425,-40.9],[-35.2,415,-36.96]],.84,reflux,'case'),
    ],
    source:'https://www.nhlbi.nih.gov/health/varicose-veins',
  },
  venous: {
    body:'male',kind:'function',focus:0,
    groups:[
      part(['FJ2117'],'vein','Sol popliteal ven','Left popliteal vein',.34),
      part(['FJ1397M'],'muscle','Gastroknemiusun iç başı','Medial head of gastrocnemius',.21),
      part(['FJ1394M'],'muscle','Gastroknemiusun dış başı','Lateral head of gastrocnemius',.20),
      part(['FJ2086'],'artery','Sol popliteal arter','Left popliteal artery',.47),
    ],
    eye:[.08,.02,-1],target:mm(79,467,-39),zoom:2.24,
    note:[
      'Baldır pompası kanı kalbe doğru iter. Derin ven kapakları iyi kapanmazsa gevşeme sırasında kan geri kaçar. İz bu evreyi gösterir, ayak bileği ödemini göstermez.',
      'The calf pump propels blood towards the heart. If deep vein valves fail to close, blood flows back during relaxation. The trace shows this phase, not ankle swelling.',
    ],
    effects:[region(0,[83,466,-40],[20,78,25],'#765480',.89)],
    paths:[
      trace([[88.2,420,-35.7],[85.1,435,-39.9],[83.5,450,-41.2],[82.4,465,-40],[81.4,480,-36.9],
        [81,495,-33.8],[81.2,510,-30.7],[81,525,-27.6],[79.3,540,-24]],1.6,returnFlow,'normal'),
      trace([[81,525,-27.6],[81.2,510,-30.7],[81,495,-33.8],[81.4,480,-36.9],[82.4,465,-40],
        [83.5,450,-41.2],[85.1,435,-39.9],[88.2,420,-35.7]],1.52,reflux,'case'),
    ],
    source:'https://www.msdmanuals.com/professional/cardiovascular-disorders/peripheral-venous-disorders/chronic-venous-insufficiency-and-post-thrombotic-syndrome',
  },
  dvt: {
    body:'male',kind:'change',focus:0,
    groups:[
      part(['FJ2171'],'vein','Sağ popliteal ven','Right popliteal vein',.23),
      part(['FJ2170'],'artery','Sağ popliteal arter','Right popliteal artery',.48),
      part(['FJ1430'],'muscle','Sağ popliteus kası','Right popliteus',.19),
    ],
    eye:[-.32,.1,-1],target:mm(-82,458,-38),zoom:1.72,
    note:[
      'Diz arkasında derin ven duvarına tutunan trombüs kanın dönüşünü kısmen engeller. Komşu arter açıktır. Pıhtıdan ayrılan bir parça akciğere ulaşabilir.',
      'A thrombus attached to the deep vein wall behind the knee partially obstructs venous return. The adjacent artery remains open. A fragment could travel to the lungs.',
    ],
    effects:[region(0,[-84,455,-41],[9,29,11],'#974158',.84)],
    nodules:[
      deposit([-85.7,441,-40.7],[1.95,6.5,2.08],'#9c3641'),
      deposit([-84.8,449,-41.12],[2.48,7.9,2.52],clot),
      deposit([-84.2,458,-40.81],[2.42,8,2.58],'#772636'),
      deposit([-83.6,466,-39.8],[2.20,7.6,2.15],clot),
      deposit([-82.9,473,-38.4],[1.55,5.65,1.63],'#9b3d44'),
    ],
    paths:[
      trace([[-88.9,418,-34.9],[-86.7,426,-37.7],[-85.2,434,-39.7],[-84.2,442,-40.8],
        [-83.5,450,-41.2],[-82.9,458,-40.8],[-82.3,466,-39.8],[-81.7,474,-38.2],[-81.3,482,-36.5],
        [-81,498,-33.2],[-81.2,514,-29.9]],1.25,returnFlow,'normal'),
      trace([[-88.9,418,-34.9],[-86.7,426,-37.7],[-84.1,434,-39.7],[-82.1,442,-40.8],
        [-81.2,450,-41.2],[-80.7,458,-40.8],[-80.2,466,-39.8],[-80,474,-38.2],[-81.3,482,-36.5],
        [-81,498,-33.2],[-81.2,514,-29.9]],.68,returnFlow,'case'),
    ],
    source:'https://www.nhlbi.nih.gov/health/venous-thromboembolism',
  },
  'bicuspid-aortic-valve': {
    body:'female',kind:'location',focus:0,
    groups:[aortic(),ascending(.12),leftMain(),part(['HRAF0724'],'artery','Sağ koroner arter','Right coronary artery',.54)],
    eye:[-.8,.6,.12],target:mm(22,1255,-58),zoom:2.44,
    note:[
      'Aort tarafından bakıldığında çizgi, sağ ve sol koroner yaprakçıkların kaynaşabileceği hattı gösterir. Bu tipte iki işlevsel yaprakçık vardır. Atlas yüzeyi üç yaprakçıklıdır.',
      'Viewed from the aorta, the line marks where the right and left coronary cusps can fuse. This type has two functional leaflets. The reference surface retains three cusps.',
    ],
    // A surface guide between the two coronary origins, not a fabricated
    // diseased valve. The separate leaflet animation supplies the opening cycle.
    effects:[
      region(0,[23.64,1253.92,-59.13],[4.8,5.1,4.7],'#bf8551',.91),
      region(0,[26.43,1256.63,-58.37],[4.3,5,4.4],'#bb734e',.78),
    ],
    paths:[trace([[23.64,1253.92,-59.13],[24.25,1254.42,-58.99],[24.83,1254.95,-58.8],
      [25.37,1255.51,-58.65],[25.76,1256.17,-58.51],[26.43,1256.63,-58.37],
      [26.83,1257.29,-58.16],[27.34,1257.89,-57.84]],.72,'#ae673d','case',false)],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC8424700/',
  },
  'orthostatic-hypotension': {
    body:'female',kind:'function',focus:0,
    groups:[
      part(['HRAF0716','HRAF0715'],'vein','Alt ana toplardamar','Inferior vena cava',.3),
      part(['HRAF0653','HRAF0654'],'vein','Ortak iliak venler','Common iliac veins',.77),
      part(['HRAF0618'],'heart','Sağ kulakçık','Right atrium',.48),
    ],
    eye:[-.14,.04,1],target:mm(-7,1070,-83),
    note:[
      'Ayağa kalkınca kanın bir kısmı alt vücutta göllenir. Kalbe dönüş azalır ve telafi yetersizse tansiyon düşer. İncelen iz azalan dönüşü simgeler. Akım tersine dönmez.',
      'On standing, some blood pools in the lower body. Venous return falls and pressure drops if compensation is inadequate. The thinner trace shows reduced return without flow reversal.',
    ],
    effects:[
      region(1,[35,921,-82],[36,49,25],'#775281'),
      region(1,[-35,920,-82],[29,48,23],'#775281'),
      region(0,[-12,987,-74],[31,63,28],'#74516e',.6),
    ],
    paths:[
      trace(cavalReturn,3.35,returnFlow,'normal'),
      trace(cavalReturn,1.36,returnFlow,'case'),
    ],
    source:'https://www.msdmanuals.com/professional/cardiovascular-disorders/symptoms-of-cardiovascular-disorders/orthostatic-hypotension',
  },
  'cardiac-tamponade': {
    body:'female',kind:'function',focus:0,
    groups:[
      part(['HRAF0618'],'heart','Sağ kulakçık','Right atrium'),
      rv(),lv(.75),la(.63),
    ],
    eye:[-.51,.17,1],target:mm(36,1234,-55),
    note:[
      'İşaretli sağ kalp duvarları dış basıya farklı evrelerde duyarlıdır. Atlasta ayrı bir perikard yüzeyi yoktur. Sıvının etkisini hareketli kesit gösterir.',
      'The highlighted right heart walls are vulnerable to external pressure at different times. The atlas lacks a separate pericardial surface. The moving section shows the effect of fluid.',
    ],
    // Exposed free-wall vertices, not simultaneous chamber collapse.
    effects:[
      region(0,[-26.88,1232.36,-44.37],[21,29,25],'#f1aa6e',.94),
      region(1,[38.56,1222.40,-11.95],[31,29,18],'#f1aa6e',.94),
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC5401877/',
  },
  'aortic-dissection': {
    body:'female',kind:'change',focus:0,
    groups:[
      part(['HRAF0731'],'artery','İnen torasik aorta','Descending thoracic aorta'),
      part(['HRAF0735','HRAF0736'],'artery','Sol subklavyen arter','Left subclavian artery'),
      part(['HRAF0729'],'artery','Aort kavsi','Aortic arch'),
      ascending(.82),
      part(['HRAF0733','HRAF0734'],'artery','Sol ana karotis arteri','Left common carotid artery',.88),
      part(['HRAF0738','HRAF0737'],'artery','Brakiyosefalik gövde','Brachiocephalic trunk',.82),
    ],
    eye:[1,.12,.37],target:mm(18,1283,-95),
    note:[
      'Stanford B örneğinde giriş yırtığı sol subklavyen arterden sonra yer alır. Çıkan aorta korunur. Renk, duvar içindeki ayrışmanın dış yüzeye izdüşümüdür.',
      'In this Stanford B example the entry tear lies beyond the left subclavian artery. The ascending aorta is spared. Colour projects the intramural dissection onto the outer surface.',
    ],
    // Exposed HRAF0731 surface vertices distal to the HRAF0735 origin.
    effects:[
      region(0,[37.38,1304.06,-113.10],[11,10,11],'#f1bc74',.97),
      region(0,[38.41,1296.42,-119.58],[14,17,14],'#853342',.9),
      region(0,[41.20,1273.85,-124.62],[15,27,17],'#743645',.91),
      region(0,[43.07,1251.47,-122.19],[13,23,16],'#743645',.87),
      region(0,[42.70,1233.38,-121.41],[11,14,13],'#743645',.8),
    ],
    source:'https://www.msdmanuals.com/professional/cardiovascular-disorders/diseases-of-the-aorta-and-its-branches/aortic-dissection',
  },
  'infective-endocarditis': {
    body:'female',kind:'change',focus:0,
    groups:[mitral(),la(.095),lv(.105),papillary(.62)],
    eye:[-.44,.44,-1],target:mm(34,1234,-77),zoom:1.86,
    note:[
      'Arka mitral yaprakçığın sol kulakçığa bakan yüzündeki düzensiz kitle örnek bir vejetasyondur. Atlas, kapağın yerini gösterir. Olası yaprakçık delinmesi ve sistolik kaçak hareketli kesitte izlenir.',
      'The irregular mass on the atrial face of the posterior mitral leaflet represents a vegetation. The atlas localises the valve. The animated section shows possible perforation and systolic regurgitation.',
    ],
    // HRAF0627 vertex 164, on the side facing HRAF0616. Follow the local
    // atrial normal away from the leaflet without shifting the valve itself.
    effects:[region(0,[36.24,1227.08,-78.93],[5.2,5.3,5.6],'#a8473c',.98)],
    nodules:[
      deposit([35.19,1228.14,-78.52],[2.45,2.03,2.72],'#ba714e'),
      deposit([33.45,1230.01,-79.19],[2.02,2.24,1.91],'#d5995c'),
      deposit([33.82,1229.48,-77.26],[1.39,1.66,1.47],'#c88155'),
      deposit([32.17,1231.69,-79.20],[1.53,1.45,1.39],'#ebc688'),
      deposit([32.51,1232.23,-80.17],[1.02,1.09,1.23],'#d89661'),
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4659949/',
  },
  'hypertrophic-cardiomyopathy': {
    body:'female',kind:'change',focus:0,
    groups:[
      part(['HRAF0615'],'heart','Karıncıklar arası bölme','Interventricular septum'),
      mitral(),aortic(.88),lv(.095),la(.085),papillary(.41),
    ],
    eye:[.54,.79,-.65],target:mm(41,1242,-65),zoom:1.76,
    note:[
      'Bu obstrüktif örnekte kalın bazal septum ile ön mitral yaprakçık arasındaki çıkış yolu sistolde daralır. Atlas iki yapıyı yakınlaşmış konumda gösterir. Daralma aort kapağının altındadır.',
      'In this obstructive example the outflow tract narrows in systole between the thickened basal septum and anterior mitral leaflet. The atlas shows these structures closer together below the aortic valve.',
    ],
    // HRAF0615 vertex 1115 on the ventricular side and HRAF0627 vertex
    // 16 across the subaortic tract. Leave the aortic cusps unchanged.
    effects:[
      {...region(0,[40.49,1244.94,-61.28],[18,13.4,9.3],'#bb5043',.91),shift:mm(-.95,-1.14,-4.51)},
      {...region(1,[36.70,1245.53,-75.30],[10.6,10.1,8.3],'#e4ac74',.9),shift:mm(.94,-.23,3.98)},
    ],
    source:'https://www.msdmanuals.com/professional/cardiovascular-disorders/cardiomyopathies/hypertrophic-cardiomyopathy',
  },
  'mitral-stenosis': {
    body:'female',kind:'change',focus:0,
    groups:[mitral(),la(.085),lv(.095),papillary(.59),aortic(.48)],
    eye:[-.806,.59,-.059],target:mm(34,1236,-75),zoom:1.96,
    note:[
      'Sol kulakçıktan bakışta mitral açıklığın iki ucu vurgulanır. Romatizmal darlıkta bu komissürler kaynaşabilir. Atlas yaprakçıkları tek yüzeyde birleştirir. Kordalar ve diyastolik hareket ayrı kesitte gösterilir.',
      'The atrial view highlights both ends of the mitral orifice. Rheumatic stenosis can fuse these commissures. The atlas combines both leaflets in one mesh. Chordae and diastolic motion appear in the separate cutaway.',
    ],
    // Atrial projection of the two ends of the native HRAF0627 opening,
    // vertices 119 and 130. Small inward displacements keep the lumen patent.
    effects:[
      {...region(0,[42.70,1235.85,-80.91],[6.1,6.6,5.9],'#ebcb94',.96),shift:mm(-.88,-.91,.78)},
      {...region(0,[29.08,1228.64,-66.63],[6.6,6.1,6.3],'#edc084',.94),shift:mm(.84,.91,-.84)},
      region(0,[35.53,1235.46,-73.84],[5.1,4.6,4.3],'#dba772',.79),
      region(0,[38.14,1228.53,-74.75],[5.3,4.9,4.5],'#daba87',.81),
    ],
    source:'https://www.msdmanuals.com/professional/cardiovascular-disorders/valvular-disorders/mitral-stenosis',
  },
};
