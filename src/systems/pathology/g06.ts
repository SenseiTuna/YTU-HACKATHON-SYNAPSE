import type { Study } from './types.ts';

type Point = Study['eye'];
type Group = Study['groups'][number];
type Path = NonNullable<Study['paths']>[number];
type Spot = NonNullable<Study['nodules']>[number];

// Landmarks below are in mm from the decoded atlas triangles. Study coordinates are metres.
const mm = (x:number, y:number, z:number):Point => [x/1000, y/1000, z/1000];
function part(ids:string[], tissue:Group['tissue'], tr:string, en:string, opacity=1):Group {
  return {ids, tissue, name:[tr,en], opacity};
}
function line(points:Point[], radius:number, color:string, active:Path['active']='both', flow=false):Path {
  return {points:points.map(p=>mm(...p)), radius:radius/1000, color, active, flow};
}
function spot(center:Point, radius:Point, color:string):Spot {
  return {center:mm(...center), radius:mm(...radius), color};
}

// Course down the left lateral recess, medial to the L5 pedicle. The root is an
// illustration, not HRAF0377 (the spinal cord segment is at a different level).
function root(caseView:boolean) {
  return line([[5.2,1000,-127],[6.3,994,-126.3],[7.5,991,-125.6],
    [8,987,caseView?-124.6:-122],[7.7,983,caseView?-124:-123.4],
    [7,977,-124],[9,970,-123],[13,964,-122],[18,960,-121.7],[24,957,-120.6]],
    1.55,caseView?'#e6a14e':'#f2ce7e',caseView?'case':'normal');
}

// Under FJ1471. At y=873 mm the deep face of the retinaculum lies at z=38.5
// and the capitate at 23.9. Side-by-side traces widen as the nerve flattens.
function median(caseView:boolean, strand:number) {
  const nodes:Point[] = [[-252,893,24],[-253,887,27],[-254,882,30],[-255,878,32.5],
    [-255.5,873,34.3],[-256,869,35],[-256.5,865,34.3],[-257,859,35],[-258,853,37]];
  const points = nodes.map(([x,y,z]):Point=>[
    x + strand * (caseView ? 1.26 : 1.02),y,z + (caseView ? .85 : 0)
  ]);
  return line(points,caseView ? .78 : 1.42,caseView?'#e79a47':'#f3cf7c',caseView?'case':'normal');
}

// From the dorsum of the right hand around its ulnar border, then proximally
// along the medial arm. This is an indicative collector, separate from FJ2270.
const drainage:Point[] = [[-262,834,16],[-253,852,10],[-242,875,5],
  [-237,895,.5],[-230,925,-5],[-221,950,-8],[-212,975,-13],[-204,1000,-20],
  [-194,1030,-25],[-191,1050,-29],[-185,1090,-30],[-185,1115,-22],
  [-179,1150,-22],[-172,1190,-21],[-167,1230,-17],[-163,1260,-9],
  [-159,1288,0],[-151,1313,4],[-144,1334,7]];

export const cases: Record<string,Study> = {
  radiculopathy: {
    body:'female', kind:'change', focus:0,
    eye:[.31,.33,-1], target:mm(3,987,-117), zoom:1.35,
    groups:[
      part(['HRAF0901'],'cartilage','L4–L5 diski','L4–L5 disc',.89),
      part(['HRAF0895'],'organ','Disk çekirdeği','Nucleus pulposus'),
      part(['HRAF0852'],'bone','L4 omuru','L4 vertebra',.18),
      part(['HRAF0851'],'bone','L5 omuru','L5 vertebra',.22),
    ],
    effects:[
      {group:0,center:mm(8,988,-118),radius:mm(10,6,14),shift:mm(0,0,-5.85),
        color:'#ae5747',strength:.95},
      {group:1,center:mm(8,987.5,-110.2),radius:mm(12,7,13),shift:mm(.35,0,-5.7),
        color:'#cb7558'},
    ],
    paths:[root(false),root(true)],
    note:[
      'L4–L5 diskinin sol arka çıkıntısı aşağı inen L5 köküne temas ediyor. Çizgi kökün yaklaşık seyrini gösteriyor.',
      'A left paracentral L4–L5 protrusion contacts the traversing L5 root. The line shows its approximate course.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC5685963/',
  },

  'acl-tear': {
    body:'female', kind:'location', focus:0,
    eye:[.91,.24,.38], target:mm(-133,420,-80), zoom:9.5,
    groups:[
      part(['HRAF0905'],'tendon','Sağ ön çapraz bağ (ÖÇB)','Right anterior cruciate ligament (ACL)'),
      part(['HRAF0906'],'tendon','Arka çapraz bağ','Posterior cruciate ligament',.73),
      part(['HRAF0910'],'cartilage','İç ve dış menisküs','Medial and lateral menisci',.78),
      part(['HRAF0911','HRAF0913','HRAF0921','HRAF0922','HRAF0923','HRAF0924','HRAF0925','HRAF0926'],
        'bone','Sağ femur','Right femur',.21),
      part(['HRAF0914','HRAF0912','HRAF0915','HRAF0916','HRAF0917','HRAF0918','HRAF0919','HRAF0920'],
        'cartilage','Femurun eklem kıkırdağı','Femoral articular cartilage',.24),
      part(['HRAF0927'],'bone','Sağ tibia','Right tibia',.64),
    ],
    effects:[
      {group:0,center:mm(-134.3,418.9,-81.5),radius:mm(8,7,9),color:'#b34835',strength:.98},
    ],
    note:[
      'Sağ dizde ön çapraz bağ tibianın ön interkondiler alanından femurun dış kondilinin iç yüzüne uzanır. Renk, kesitte yırtılan orta bölümü gösterir.',
      'In the right knee the ACL runs from the anterior intercondylar area of the tibia to the medial face of the lateral femoral condyle. Colour marks the midsubstance tear site shown in section.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3302044/',
  },

  gout: {
    body:'female',kind:'location',focus:0,
    eye:[-1,.11,.19],target:mm(-145,448,-43),zoom:7.35,
    groups:[
      part(['HRAF0929'],'bone','Sağ patella','Right patella'),
      part(['HRAF0911','HRAF0913','HRAF0921','HRAF0922','HRAF0923','HRAF0924','HRAF0925','HRAF0926'],
        'bone','Sağ femur','Right femur'),
      part(['HRAF0912','HRAF0914','HRAF0915','HRAF0916','HRAF0917','HRAF0918','HRAF0919','HRAF0920'],
        'cartilage','Femurun eklem yüzü','Femoral articular surface'),
      part(['HRAF0397'],'tendon','Kuadriseps tendonu','Quadriceps tendon',.88),
      part(['HRAF0909'],'tendon','Patellar bağ','Patellar ligament',.78),
      part(['HRAF0910'],'cartilage','Sağ diz menisküsleri','Right knee menisci',.78),
      part(['HRAF0927'],'bone','Sağ tibia','Right tibia',.75),
    ],
    // The atlas locates the patellofemoral compartment. No macroscopic
    // crystals or osseous damage are assigned to the bone surfaces.
    effects:[
      {group:0,center:mm(-148,449,-37),radius:mm(23,21,15),color:'#b8d9da',strength:.91},
      {group:2,center:mm(-149,433,-44),radius:mm(18,23,13),color:'#8ebcc3',strength:.94},
    ],
    note:[
      'Sağ dizde patella femurun önündedir. Kesitte, kuadriseps tendonunun arkasındaki eklem cebinde sıvı birikimi ve ayrı bir büyütmede ürat kristalleri gösterilir.',
      'In the right knee the patella lies in front of the femur. The section shows fluid collecting behind the quadriceps tendon. A separate magnified view shows urate crystals.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC8745871/',
  },

  'knee-osteoarthritis': {
    body:'female', kind:'change', focus:0,
    eye:[-1,-.29,.37], target:mm(111,414,-82), zoom:6.18,
    groups:[
      // The articular surface is partitioned. HRAF0950 fills the weight-bearing
      // patch missing from HRAF0946. Apply the same displacement at shared edges.
      part(['HRAF0946','HRAF0947','HRAF0948','HRAF0949','HRAF0950','HRAF0951','HRAF0952'],
        'cartilage','Sol femurun eklem kıkırdağı','Left femoral articular cartilage'),
      part(['HRAF0936'],'cartilage','İç ve dış menisküs','Medial and lateral menisci',.78),
      part(['HRAF0937','HRAF0938','HRAF0939','HRAF0940','HRAF0941','HRAF0942','HRAF0943','HRAF0944','HRAF0945'],
        'bone','Sol femur','Left femur'),
      part(['HRAF0954'],'bone','Sol tibia','Left tibia'),
      part(['HRAF0934','HRAF0935'],'tendon','Çapraz bağlar','Cruciate ligaments',.58),
      part(['HRAF0953'],'bone','Sol patella','Left patella',.22),
    ],
    effects:[
      {group:0,center:mm(94,407,-82),radius:mm(30,19,31),shift:mm(0,1.55,0),color:'#ac6244',strength:.98},
      {group:1,center:mm(89,405,-85),radius:mm(35,19,39),shift:mm(-2.35,-.35,0),scale:[0,-.22,0],color:'#ae8058'},
      {group:3,center:mm(91,402,-84),radius:mm(49,52,56),shift:mm(0,2.95,0),color:'#e6c697'},
      {group:1,center:mm(93,402,-84),radius:mm(49,52,56),shift:mm(0,2.55,0)},
    ],
    note:[
      'Sol dizin iç tarafında kıkırdak kaybıyla eklem aralığı daralıyor. İç menisküs tibia kenarından taşıyor. Kalınlık değişimi temsilîdir.',
      'Cartilage loss narrows the medial joint space of the left knee. The medial meniscus protrudes beyond the rim. Thickness changes are illustrative.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4624520/',
  },

  'rheumatoid-arthritis': {
    body:'male', kind:'change', focus:0,
    eye:[-.37,-.14,-1], target:mm(-258,889,14), zoom:7.3,
    groups:[
      part(['FJ3349'],'bone','Sağ radiusun el bileği ucu','Distal right radius'),
      part(['FJ3383'],'bone','Sağ skafoid','Right scaphoid'),
      part(['FJ3374'],'bone','Sağ lunatum','Right lunate'),
    ],
    // Local inward displacement at the dorsal lip, away from the joint.
    effects:[
      {group:0,center:mm(-256.7,889.4,8.8),radius:mm(5.8,4.9,4.6),
        shift:mm(0,1.05,1.24),color:'#9c5139',strength:.93},
    ],
    note:[
      'Sağ bileğin sırt tarafından bakıldığında radiusun skafoide bakan kenarında örnek bir erozyon görülüyor. Sinovyum ve kıkırdak kesitte gösteriliyor.',
      'A dorsal view of the right wrist shows an example of erosion at the radial margin facing the scaphoid. The section shows the synovium and cartilage.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4096779/',
  },

  'carpal-tunnel-syndrome': {
    body:'male', kind:'change', focus:0,
    eye:[-.2,-.51,1], target:mm(-253,873,30), zoom:1.06,
    groups:[
      part(['FJ1471'],'tendon','Sağ fleksör retinakulum','Right flexor retinaculum',.39),
      part(['FJ3383','FJ3388'],'bone','Skafoid ve trapezyum','Scaphoid and trapezium'),
      part(['FJ3382','FJ3367'],'bone','Pisiform ve hamatum','Pisiform and hamate'),
      part(['FJ3374','FJ3390','FJ3361','FJ3389'],'bone','Karpal oluğun tabanı','Floor of the carpal groove'),
    ],
    effects:[
      {group:0,center:mm(-255,871,39.7),radius:mm(15,12,7),color:'#bd8062',strength:.78,shift:mm(0,0,.8)},
    ],
    paths:[...[-1,0,1].map(i=>median(false,i)),...[-2,-1,0,1,2].map(i=>median(true,i))],
    note:[
      'Sağ bilekte artan basınç, retinakulumun altındaki median siniri yassılaştırabilir. Sarı şerit tek siniri temsil ediyor. Fleksör tendonlar gizli.',
      'Pressure in the right wrist can flatten the median nerve beneath the retinaculum. The gold band represents one nerve. Flexor tendons are omitted.',
    ],
    source:'https://orthoinfo.aaos.org/en/diseases--conditions/carpal-tunnel-syndrome/',
  },

  osteoporosis: {
    body:'female', kind:'change', focus:0,
    eye:[-.97,.22,.38], target:mm(1,1091,-127), zoom:1.03,
    groups:[
      part(['HRAF0855'],'bone','L1 omuru','L1 vertebra'),
      part(['HRAF0898'],'cartilage','L1–L2 diski','L1–L2 disc'),
      part(['HRAF0854'],'bone','L2 omuru','L2 vertebra'),
    ],
    // Compress the anterior superior endplate, preserving the posterior arch
    // and leaving the inferior disc interface almost stationary.
    effects:[
      {group:0,center:mm(1,1118,-98),radius:mm(57,32,39),shift:mm(0,-8.5,.75),
        scale:[.06,0,0],color:'#b97c50',strength:.79},
      {group:0,center:mm(1,1106,-98),radius:mm(42,11,13),shift:mm(0,0,1.75),color:'#a9724b',strength:.54},
    ],
    note:[
      'Kırılganlaşmış L1 gövdesi yük altında önden çökerek kama biçimi alabilir. L2 karşılaştırma içindir. Kemik yoğunluğu yüzeyden ölçülemez.',
      'Under load, the front of a fragile L1 body can collapse into a wedge. L2 provides a comparison. The surface does not show bone density.',
    ],
    source:'https://orthoinfo.aaos.org/en/diseases--conditions/osteoporosis-and-spinal-fractures/',
  },

  'nonspecific-low-back-pain': {
    body:'female', kind:'location', focus:0,
    eye:[.19,.06,-1], target:mm(0,948,-164), zoom:1.05,
    groups:[
      {...part(['HRAF0003'],'skin','Bel derisi','Skin over the lower back',.53),skinRegion:'back'},
      part(['HRAF0855','HRAF0854','HRAF0853','HRAF0852','HRAF0851','HRAF0850'],'bone','Bel omurları (bu örnekte altı)','Lumbar vertebrae (six in this specimen)'),
      part(['HRAF0898','HRAF0899','HRAF0900','HRAF0901','HRAF0902','HRAF0903'],'cartilage','Bel diskleri','Lumbar discs'),
      part(['HRAF0825'],'bone','Sakrum','Sacrum'),
    ],
    effects:[
      {group:0,center:mm(-35,992,-194),radius:mm(101,116,55),color:'#b34c39',strength:.92},
      {group:0,center:mm(51,1014,-196),radius:mm(79,95,54),color:'#bd613e',strength:.85},
    ],
    note:[
      'Renk, kişinin ağrı bildirdiği bel bölgesini gösteriyor. Özgül olmayan bel ağrısında belirli bir disk, eklem veya kas kaynak olarak saptanamaz.',
      'Colour maps the reported pain area. In non-specific low back pain, no single disc, joint or muscle can be identified as the cause.',
    ],
    source:'https://www.who.int/news-room/fact-sheets/detail/low-back-pain',
  },

  'anterior-shoulder-dislocation': {
    body:'male',kind:'location',focus:0,
    eye:[-.39,-.24,1],target:mm(-147,1390,-29),zoom:3.05,
    groups:[
      part(['FJ3384'],'bone','Sağ skapula ve glenoid','Right scapula and glenoid'),
      part(['FJ3368'],'bone','Sağ humerus','Right humerus',.56),
      part(['FJ3362'],'bone','Sağ klavikula','Right clavicle',.86),
    ],
    // Anterior-inferior rim on FJ3384. Keep the humerus in its atlas pose
    // here. A rigid pivot and translation are shown in the mechanism.
    effects:[
      {group:0,center:mm(-140,1378,-24.6),radius:mm(8,10,6),color:'#ad503b',strength:.97},
      {group:1,center:mm(-144,1384,-22),radius:mm(14,22,19),color:'#97bdc2',strength:.77},
    ],
    note:[
      'Sağ omuzun doğal konumunda glenoidin ön-alt kenarı vurgulanıyor. Çıkıkta humerus başı bu kenarı aşabilir. Labrum ve hareket, mekanizma görünümünde gösterilir.',
      'The anteroinferior glenoid rim is highlighted in the resting right shoulder. The humeral head can pass over this rim during dislocation. The mechanism view shows the labrum and motion.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC5685956/',
  },

  'rotator-cuff-tear': {
    // FJ1506 contains the distal tendon. Displace the anterior edge away from
    // its footprint, not the scapular belly. No holes are cut into the atlas.
    body:'male', kind:'change', focus:0,
    eye:[-.7,1.15,.72], target:mm(-157,1395,-30), zoom:3.45,
    groups:[
      part(['FJ1506'],'muscle','Sağ supraspinatus ve tendonu','Right supraspinatus and tendon'),
      part(['FJ3368'],'bone','Sağ humerus','Right humerus'),
      part(['FJ3384'],'bone','Sağ skapula ve akromiyon','Right scapula and acromion',.37),
      part(['FJ1500'],'muscle','Sağ infraspinatus','Right infraspinatus',.68),
    ],
    effects:[
      {group:0,center:mm(-184,1408,-14),radius:mm(20,22,14),shift:mm(6.7,5.5,-2.4),
        color:'#73312c',strength:.91},
      {group:0,center:mm(-170,1416,-24),radius:mm(17,14,21),scale:[0,.27,0],color:'#d5b599',strength:.68},
      {group:1,center:mm(-182,1409,-14),radius:mm(12,12,10),color:'#bd825c',strength:.69},
    ],
    note:[
      'Sağ supraspinatus tendonunun ön kenarı humerustaki tutunma yerinden çekiliyor. Fokal yırtık, liflerin ayrılmasıyla temsil ediliyor.',
      'The front edge of the right supraspinatus tendon pulls away from its humeral footprint. Separation at the attachment represents a focal tear.',
    ],
    source:'https://orthoinfo.aaos.org/en/diseases--conditions/rotator-cuff-tears/',
  },

  'lateral-elbow-tendinopathy': {
    body:'male', kind:'change', focus:0,
    eye:[-1,.06,-.74], target:mm(-232,1110,-39), zoom:3.95,
    groups:[
      part(['FJ1489'],'muscle','Sağ kısa radiyal el bileği ekstansörü (ECRB)','Right extensor carpi radialis brevis (ECRB)'),
      part(['FJ3368'],'bone','Humerus ve lateral epikondil','Humerus and lateral epicondyle'),
      part(['FJ3349'],'bone','Radius','Radius'),
      part(['FJ3391'],'bone','Ulna','Ulna'),
      part(['FJ3354'],'bone','Üçüncü el tarak kemiği','Third metacarpal'),
    ],
    // The proximal and distal tips of the native ECRB mesh touch FJ3368 at
    // (-229.28,1156.59,-43.06) and FJ3354 at (-262.36,854.23,14.45).
    effects:[
      {group:0,center:mm(-234,1136,-45),radius:mm(19,24,15),scale:[.45,0,.55],
        shift:mm(-1.25,0,-1.35),color:'#7e3227',strength:.91},
      {group:0,center:mm(-236,1126,-45),radius:mm(24,34,17),color:'#ce9971',strength:.56},
    ],
    note:[
      'ECRB, lateral epikondilden üçüncü el tarak kemiğine uzanır. Bu örnekte dirsek tarafındaki tendon kalınlaşıyor. Kollajen düzensizliği mikroskobiktir.',
      'ECRB runs from the lateral epicondyle to the third metacarpal. The tendon thickens near the elbow in this example. Collagen disorganisation is microscopic.',
    ],
    source:'https://orthoinfo.aaos.org/en/diseases--conditions/tennis-elbow-lateral-epicondylitis/',
  },

  'acne-vulgaris': {
    body:'female', kind:'change', focus:0,
    eye:[-.4,.045,1], target:mm(-16,1522,26), zoom:1.60,
    groups:[
      {...part(['HRAF0003'],'skin','Yüz derisi','Facial skin'),skinRegion:'head'},
      part(['HRAF0452'],'mucosa','Yanağın iç yüzü','Buccal mucosa',.4),
    ],
    effects:[
      {group:0,center:mm(-32,1505,40),radius:mm(25,24,17),color:'#a23f37',strength:.65},
      {group:0,center:mm(-36,1514,38),radius:mm(12,12,10),color:'#a84336',strength:.59},
      {group:0,center:mm(-9,1585,37),radius:mm(21,16,10),color:'#b45944',strength:.42},
    ],
    // Each base is just inside the first skin hit of a ray cast along -Z.
    nodules:[
      spot([-25,1508,41.4],[2.3,2.1,1.85],'#b95e50'),
      spot([-33,1506,39.1],[3.05,2.6,2.35],'#b45146'),
      spot([-36,1514,37.4],[2.6,2.4,2.25],'#ba5245'),
      spot([-42,1511,35.5],[1.45,1.6,1.2],'#d39a70'),
      spot([-32,1493,39.15],[1.6,1.45,1.3],'#cf8b6c'),
      spot([-38,1500,37.35],[1.3,1.28,1.05],'#834b37'),
      spot([-22,1498,42.8],[1.1,1.22,.85],'#724339'),
      spot([-29,1518,38.9],[1.2,1.24,1.1],'#d29471'),
      spot([-12,1582,37.1],[1.68,1.5,1.24],'#b8624d'),
      spot([7,1577,38],[1.2,1.15,.95],'#96624a'),
      spot([-5,1589,35],[1.45,1.6,1.05],'#ce8c6a'),
    ],
    note:[
      'Tıkanan kıl foliküllerinde komedonlar oluşur. Bazıları iltihaplanıp kabarır. Yanak ve alındaki örnekler görünürlük için büyütüldü.',
      'Blocked hair follicles form comedones. Some become inflamed papules. The examples on the cheek and forehead are enlarged for visibility.',
    ],
    source:'https://dermnetnz.org/topics/acne-vulgaris',
  },

  'acute-urticaria': {
    body:'male', kind:'change', focus:0,
    eye:[-.28,.19,1], target:mm(-236,1006,23), zoom:5.6,
    groups:[
      {...part(['FJ2810'],'skin','Sağ önkol derisi','Skin of the right forearm'),skinRegion:'arm'},
      part(['FJ3349','FJ3391'],'bone','Sağ radius ve ulna','Right radius and ulna',.38),
    ],
    // The centre is an anterior FJ2810 skin vertex, not a separate surface.
    // A broad flare surrounds the shallower, pale raised centre.
    effects:[
      {group:0,center:mm(-237.2,1003.8,23.9),radius:mm(37,40,16),color:'#ad3833',strength:.94},
      {group:0,center:mm(-237.2,1003.8,23.9),radius:mm(23,21,11),shift:mm(-.16,.34,2.55),color:'#ffe9c6',strength:.98},
    ],
    note:[
      'Sağ önkoldaki tek örnekte yüzeyel ödem deriyi kabartır. Bu kabarıklık genellikle 24 saat içinde iz bırakmadan söner.',
      'Superficial oedema raises a single wheal on the right forearm. It usually fades within 24 hours without leaving a mark.',
    ],
    source:'https://dermnetnz.org/topics/acute-urticaria',
  },

  'plaque-psoriasis': {
    body:'male',kind:'change',focus:0,
    eye:[-.19,.09,-1],target:mm(-214,1118,-81),zoom:4.8,
    groups:[
      {...part(['FJ2810'],'skin','Sağ dirseğin ekstansör yüzündeki deri','Skin over the extensor surface of the right elbow'),skinRegion:'arm'},
      part(['FJ3391'],'bone','Sağ ulna ve olekranon','Right ulna and olecranon',.48),
      part(['FJ3368'],'bone','Sağ humerus','Right humerus',.37),
    ],
    // FJ2810 vertex over the olecranon of FJ3391. Outward is posterior
    // here, away from the antecubital fold on the opposite surface.
    effects:[
      {group:0,center:mm(-215.9,1117.1,-82.2),radius:mm(37,43,21),shift:mm(-.12,0,-2.05),color:'#ac4138',strength:1},
      {group:0,center:mm(-208.6,1134.6,-84.2),radius:mm(22,27,16),shift:mm(0,0,-1.04),color:'#ae413c',strength:.87},
      {group:0,center:mm(-214.9,1093.1,-82.2),radius:mm(20,23,14),shift:mm(-.08,0,-.83),color:'#b84640',strength:.83},
      {group:0,center:mm(-217.2,1129.2,-83),radius:mm(12,21,9),color:'#e8ded5',strength:.93},
      {group:0,center:mm(-211.3,1113.5,-81.9),radius:mm(15,17,10),color:'#dfd9cd',strength:.93},
      {group:0,center:mm(-214.9,1093.1,-82.2),radius:mm(12,13,9),color:'#dfd4c8',strength:.84},
    ],
    note:[
      'Sağ dirseğin arka yüzündeki kabarık, keskin sınırlı plak üzerinde gümüşî pullar görülüyor. Plak rengi cilt tonuna göre değişebilir.',
      'A raised, sharply demarcated plaque with silvery scale lies over the back of the right elbow. Plaque colour can vary with skin tone.',
    ],
    source:'https://dermnetnz.org/topics/chronic-plaque-psoriasis',
  },

  'atopic-dermatitis': {
    // HRAF0003 and the transferred elbow bones have different arm poses.
    // Use one matched specimen for the skin fold and its underlying joint.
    body:'male', kind:'change', focus:0,
    eye:[-.08,-.08,1], target:mm(-224,1117,-5), zoom:4.6,
    groups:[
      {...part(['FJ2810'],'skin','Sağ dirsek kıvrımındaki deri','Skin of the right elbow crease'),skinRegion:'arm'},
      part(['FJ3368'],'bone','Sağ humerus','Right humerus',.38),
      part(['FJ3349','FJ3391'],'bone','Sağ radius ve ulna','Right radius and ulna',.38),
    ],
    effects:[
      {group:0,center:mm(-224,1118,5),radius:mm(52,32,24),shift:mm(0,0,.94),color:'#a7473b',strength:.95},
      {group:0,center:mm(-238,1101,7),radius:mm(23,26,21),shift:mm(0,0,.54),color:'#ad5341',strength:.81},
      {group:0,center:mm(-206,1127,5),radius:mm(21,25,14),shift:mm(0,0,.57),color:'#94543f',strength:.74},
      {group:0,center:mm(-240,1129,5),radius:mm(20,18,15),color:'#bb735a',strength:.66},
    ],
    // Directional marks start at the anterior surface of the flexure.
    paths:[
      line([[-235,1112,6],[-236,1114,14],[-238,1117,23]],.78,'#80bec5','case',true),
      line([[-219,1121,5],[-219.5,1124,15],[-219,1127,24]],.84,'#80bec5','case',true),
      line([[-207,1111,5],[-206,1113,13],[-204,1116,20]],.68,'#80bec5','case',true),
    ],
    note:[
      'Sağ dirsek kıvrımında egzama örneği görülüyor. Çizgiler, bariyer zayıfladığında deriden artan su kaybını simgeliyor. Renk cilt tonuna göre değişebilir.',
      'This example shows eczema in the right elbow crease. Lines represent increased water loss through a weakened barrier. Colour varies with skin tone.',
    ],
    source:'https://dermnetnz.org/topics/atopic-dermatitis',
  },

  obesity: {
    body:'female', kind:'change', focus:0,
    eye:[.65,-.23,1],target:mm(-2,963,7),zoom:1.04,
    groups:[
      part(['HRAF0444'],'fat','Omentum ve visseral yağ','Omentum and visceral fat'),
      part(['HRAF0000','HRAF0001','HRAF0002'],'fat','Deri altı yağ örnekleri','Subcutaneous fat samples',.54),
      part(['HRAF0518'],'organ','Enine kolon','Transverse colon',.81),
      part(['HRAF0513'],'organ','İleum','Ileum',.62),
    ],
    effects:[
      {group:0,center:mm(0,956,28),radius:mm(168,122,101),scale:[.09,.09,.3],
        shift:mm(0,-3.6,7.6),color:'#ce873c',strength:.87},
      {group:0,center:mm(-62,964,25),radius:mm(67,70,49),scale:[.09,.08,.17],shift:mm(-2,0,4.5),color:'#da9a4d',strength:.73},
      {group:0,center:mm(68,950,28),radius:mm(74,78,55),scale:[.1,.1,.16],shift:mm(2,0,4.1),color:'#d89b46'},
      {group:1,center:mm(0,986,76),scale:[0,0,-.14],color:'#e4bd82',strength:.56},
    ],
    note:[
      'Bu örnekte bağırsakların önündeki omentumda daha fazla visseral yağ var. Yüzeydeki üç parça deri altı yağ örnekleridir. Dağılım kişiden kişiye değişir.',
      'This example shows more visceral fat in the omentum in front of the bowel. The three superficial patches sample subcutaneous fat. Distribution varies between people.',
    ],
    source:'https://www.ncbi.nlm.nih.gov/books/NBK555602/',
  },

  'hashimoto-hypothyroidism': {
    body:'female', kind:'location', focus:0,
    eye:[.34,-.33,1], target:mm(-4,1396,-39), zoom:1.85,
    groups:[
      part(['HRAF0774'],'cartilage','Soluk borusu halkaları','Tracheal rings'),
      part(['HRAF0773'],'organ','Soluk borusu','Trachea',.44),
      part(['HRAF0769'],'cartilage','Krikoid kıkırdak','Cricoid cartilage'),
      part(['HRAF0770'],'cartilage','Gırtlağın tiroid kıkırdağı','Thyroid cartilage of the larynx',.57),
    ],
    effects:[],
    // These are locator volumes, not nodular disease. The isthmus crosses
    // anterior to the upper rings. Its ends stay inside both lobes as they grow.
    nodules:[
      {...spot([-25.8,1390,-36],[9.8,23.2,11.2],'#b65c49'),shape:'rightLobe'},
      {...spot([16.9,1388,-36.6],[9.4,21.5,10.8],'#b65c49'),shape:'leftLobe'},
      {...spot([-4.5,1387,-30.5],[21.2,5.6,3.45],'#b65c49'),shape:'isthmus'},
    ],
    paths:[
      line([[-25.8,1390,-36],[-19,1388,-32.6],[-12,1387,-31.2],[-4.5,1387,-30.5],
        [3,1387,-31.6],[10,1387.5,-33],[16.9,1388,-36.6]],2.2,'#b65c49','case'),
    ],
    note:[
      'Tiroid bezi atlasta bulunmadığından iki lob ve onları birleştiren istmus şematik gösterildi. Hashimoto’da foliküller hasar görünce hormon üretimi azalabilir.',
      'The atlas lacks a thyroid gland, so the two lobes and connecting isthmus are schematic. In Hashimoto’s disease, follicle damage can reduce hormone production.',
    ],
    source:'https://www.niddk.nih.gov/health-information/endocrine-diseases/hashimotos-disease',
  },

  'iron-deficiency-anemia': {
    body:'female', kind:'function', focus:0,
    eye:[.44,.16,1], target:mm(-109,852,-83), zoom:3.02,
    groups:[
      part(['HRAF0830'],'bone','Sağ iliumun süngerimsi kemiği','Cancellous bone of the right ilium'),
      part(['HRAF0827'],'bone','Sağ iliumun korteksi','Right iliac cortex',.19),
      part(['HRAF0911','HRAF0912','HRAF0913','HRAF0914','HRAF0915','HRAF0916','HRAF0917',
        'HRAF0918','HRAF0919','HRAF0920','HRAF0921','HRAF0922','HRAF0923','HRAF0924','HRAF0925','HRAF0926'],
        'bone','Sağ femur','Right femur'),
    ],
    // Locator masks over marrow-bearing sites, without deforming either bone.
    effects:[
      {group:0,center:mm(-105,916,-93),radius:mm(78,65,84),color:'#ac5144',strength:.9},
      {group:2,center:mm(-141,770,-65),radius:mm(53,62,62),color:'#ae5448',strength:.91},
    ],
    note:[
      'Renk, leğen ve uyluk kemiklerinde kan yapabilen iliğin yerini gösterir. Demir eksikliği, gelişen eritrositlerde hemoglobin yapımını azaltır. İlik ayrı gösterilmemiştir.',
      'Colour locates marrow-bearing regions of the pelvis and proximal femur. Iron deficiency reduces haemoglobin synthesis in developing red cells. Marrow is not shown separately.',
    ],
    source:'https://www.msdmanuals.com/professional/hematology/anemias-caused-by-deficient-erythropoiesis/iron-deficiency-anemia',
  },

  'b12-deficiency-anemia': {
    body:'female', kind:'function', focus:0,
    eye:[.12,.22,1], target:mm(-59,921,-41), zoom:1.02,
    groups:[
      part(['HRAF0514'],'organ','Terminal ileum','Terminal ileum',.45),
      part(['HRAF0522'],'mucosa','İleoçekal kapak','Ileocecal valve'),
      part(['HRAF0523'],'organ','Çekum','Caecum',.66),
    ],
    effects:[
      {group:0,center:mm(-43,910,-35),radius:mm(43,42,24),color:'#e5b174',strength:.57},
    ],
    // The normal trace crosses the luminal and external surfaces at z = -35.31
    // and -34.25 mm. Without intrinsic factor the trace stays in the lumen.
    paths:[
      line([[-9,893,-42],[-25,898,-42],[-36,902,-41.6],[-47,911,-40.6],[-52,918,-39.8],
        [-54,922,-36],[-54,922,-33.5]],1.17,'#448e84','normal',true),
      line([[-9,893,-42],[-25,898,-42],[-36,902,-41.6],[-47,911,-40.6],[-54,922,-40.7],
        [-61,933,-41.25],[-64,937,-41.4]],1.17,'#a15c38','case',true),
    ],
    note:[
      'B12, intrinsik faktöre bağlanarak terminal ileumdan emilir. Bu örnekte faktör eksikliği emilimi azaltır. B12 eksikliği kan hücrelerinin olgunlaşmasını aksatır.',
      'The terminal ileum absorbs B12 bound to intrinsic factor. Without this factor, most B12 stays in the lumen. Deficiency impairs blood cell maturation.',
    ],
    source:'https://www.msdmanuals.com/professional/nutritional-disorders/vitamin-deficiency-dependency-and-toxicity/vitamin-b12-deficiency',
  },

  'secondary-lymphedema': {
    // The HRA node sample is abdominal, not axillary. This specimen provides
    // a matched arm skin, axillary vein and basilic vein for orientation.
    body:'male', kind:'change', focus:0,
    eye:[.42,.15,1], target:mm(-243,1055,-10), zoom:1.03,
    groups:[
      {...part(['FJ2810'],'skin','Sağ el ve kolun derisi','Skin of the right hand and arm',.24),skinRegion:'arm'},
      part(['FJ2270'],'vein','Sağ bazilik ven','Right basilic vein'),
      part(['FJ2269'],'vein','Sağ aksiller ven','Right axillary vein'),
      part(['FJ3349','FJ3391','FJ3368'],'bone','Sağ kol ve önkol kemikleri','Right arm and forearm bones',.41),
      part(['FJ3383','FJ3374','FJ3390','FJ3382','FJ3388','FJ3389','FJ3361','FJ3367',
        'FJ3350','FJ3352','FJ3354','FJ3356','FJ3358'],'bone','Sağ el bileği ve tarak kemikleri','Right carpals and metacarpals',.45),
      part(['FJ3327','FJ3322','FJ3325','FJ3326','FJ3323','FJ3303','FJ3306','FJ3292','FJ3304',
        'FJ3198','FJ3193','FJ3196','FJ3197','FJ3194'],'bone','Sağ el parmak kemikleri','Right hand phalanges',.45),
    ],
    effects:[
      {group:0,center:mm(-257,846,30),radius:mm(91,94,64),scale:[.16,0,.37],shift:mm(0,0,-2.7),color:'#c78a65',strength:.75},
      {group:0,center:mm(-248,924,7),radius:mm(96,118,82),scale:[.29,0,.36],color:'#be8359',strength:.76},
      {group:0,center:mm(-232,1016,-21),radius:mm(103,134,113),scale:[.32,0,.31],color:'#b87852',strength:.74},
      {group:0,center:mm(-214,1130,-36),radius:mm(82,124,108),scale:[.12,0,.12],color:'#cb956a',strength:.55},
    ],
    paths:[
      line(drainage,2.15,'#449985','normal',true),
      line(drainage.slice(0,16),2.15,'#5f9580','case',true),
      line(drainage.slice(17),2.15,'#5f9580','case'),
    ],
    note:[
      'Koltuk altı cerrahisi sağ kolun lenf drenajını azaltabilir. Yeşil yol temsilîdir. El sırtı ve önkol şişerken mavi toplardamarlar açık kalır.',
      'Axillary surgery can reduce lymph drainage from the right arm. The green route is illustrative. The hand and forearm swell while the blue veins remain open.',
    ],
    source:'https://www.cancer.gov/about-cancer/treatment/side-effects/lymphedema/lymphedema-hp-pdq',
  },
};
