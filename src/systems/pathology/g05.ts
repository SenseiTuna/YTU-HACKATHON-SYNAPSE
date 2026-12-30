import type { Study } from './types.ts';

type Group = Study['groups'][number];
type Point = Study['eye'];
type Channel = NonNullable<Study['paths']>[number];
type Nodule = NonNullable<Study['nodules']>[number];

// Survey coordinates below are in mm for readability. The public study
// (including every point, axis length and marker radius) is in metres.
const mm = (x:number,y:number,z:number):Point => [x/1000,y/1000,z/1000];
const range = (first:number,last:number) => Array.from({length:last-first+1},(_,i)=>first+i);
function tissue(ids:(number|string)[],tr:string,en:string,kind:Group['tissue'],opacity=1):Group {
  return {ids:ids.map(id=>typeof id==='number'?'HRAF'+String(id).padStart(4,'0'):id),
    name:[tr,en],tissue:kind,opacity};
}
function flow(points:Point[],active:Channel['active'],radius:number,color:string):Channel {
  return {points:points.map(p=>mm(...p)),active,radius:radius/1000,color,flow:true};
}
function focus(center:Point,radius:Point,color:string):Nodule {
  return {center:mm(...center),radius:mm(...radius),color};
}

// Centrelines from intersections of the unpacked triangle meshes with
// transverse planes. The oblique inguinal bend uses X and Z sections.
const upperRight:Point[] = [
  [-61,1036.89,-100.45], [-57,1034.86,-98.61], [-53,1033.35,-96.86], [-51,1031.79,-95.61],
  [-49,1028.48,-93.95], [-48.78,1026,-93.3], [-47.08,1022,-91.16], [-46.1,1018,-88.32],
  [-45.63,1016,-87.3], [-45.25,1014,-86.95], [-44.29,1009,-87.21], [-43.36,1006,-86.28],
  [-41.56,1000,-83.05], [-39.52,993,-78.58], [-39.18,991,-77.09], [-39.28,989,-75.47],
  [-40.65,976,-68.79], [-41.22,970,-66.77], [-41.65,964,-65.57], [-41.38,952,-64.3],
  [-42.63,939,-63.16], [-42.74,931,-62.03]
];
const distalLeft:Point[] = [
  [9,799,-52.8], [13,801,-56], [15.19,802.5,-58.45], [17.39,803,-59.71], [24.3,807,-65.68], [33.38,812,-74.04],
  [37.08,814,-77.78], [41.39,817,-82.58], [47.63,822,-88.93], [49.39,824,-90.61],
  [51.45,827,-92.29], [53.21,831,-93.46], [54.27,835,-93.96], [54.72,839,-93.97],
  [54.66,844,-93.36], [54.2,850,-91.98], [53.64,854,-90.75], [50.83,864,-87.1],
  [49.85,868,-85.16]
];
const testicular:Point[] = [
  [19.98,793,36.08], [19.59,805,36.62], [18.65,826,39.15], [18.65,835,40.5],
  [19.28,843,41.77], [22.41,863,45.79], [23.76,871,47.12], [25.13,877,47.94],
  [28.19,885,48.66], [30.89,890,48.55], [32.73,893,48.09], [36.86,899,46.02],
  [41.85,905,43.07], [45.03,908,41.59], [49.54,911,40.17], [56,913.34,38.65],
  [60,914.07,37.55], [64,914.53,36.04], [66,914.65,34.95], [68.47,914.77,33],
  [70.58,914.8,30], [71.27,914.84,28], [71.69,914.89,25], [71.23,915.21,18],
  [69.54,916.24,11], [67.85,918.2,6], [66.03,922,0.88], [64.44,928,-5.04],
  [63.22,933,-9.13], [62.34,936,-11.11], [61.31,939,-12.63], [59.25,944,-13.81],
  [56.47,950,-13.6], [54.04,955,-11.83], [51.62,962,-8.7], [50.5,968,-6.61],
  [49.64,976,-4.44], [48.89,989,-2.38], [48.79,997,-0.97], [48.82,1001,0.08],
  [48.93,1007,2.35], [48.84,1016,6.7], [48.37,1022,9.84], [46.36,1033,15.34],
  [45.09,1038,17.61], [43.17,1044,19.86], [39.5,1054,22.38], [35.5,1063,24.18],
  [29.35,1074,26.11], [23.84,1084,26.67], [20.76,1091,26.51], [19.11,1096,26.52],
  [18.12,1100,26.65], [16.83,1108,27.4], [16.25,1110,27.31]
];
const umbilical:Point[] = [
  [-3.04,969.31,161], [-4.2,966.06,164], [-6.01,961.06,167], [-7.44,959.2,169],
  [-8.47,956.79,171], [-8.7,955.33,173], [-8.54,952.89,179], [-7.45,950.58,183],
  [-5.66,948.61,187], [-2.75,946.48,192], [-0.99,944.11,195], [0.91,940.59,198],
  [1.13,938.51,200], [-0.03,933.85,204], [-3.06,930.14,206], [-6.73,925.27,211],
  [-7.48,922.99,214], [-8.18,917.62,222]
];
const leftArtery:Point[] = [
  [30,1063.13,-81.24], [34,1063.53,-80.8], [39,1063.3,-80.67], [43,1063.11,-81.14],
  [47,1062.64,-82.07]
];

const base = (opacity:number) => tissue([611],'Mesane tabanı','Bladder base','organ',opacity);
const dome = (opacity:number) => tissue([609],'Mesane kubbesi','Bladder dome','muscle',opacity);
const neck = () => tissue([610],'Mesane boynu düz kası','Bladder neck smooth muscle','muscle');
const trigone = () => tissue([612],'Mesane üçgeni','Bladder trigone','mucosa');
const leftCortex = (opacity:number) => tissue([553],'Sol böbrek korteksi','Left renal cortex','kidney',opacity);
const pyramids = (opacity:number) => tissue(range(541,551),'Sol böbrek piramitleri','Left renal pyramids','organ',opacity);
const collecting = (opacity=1) => tissue(range(593,607),'Sol kaliksler ve böbrek pelvisi','Left calyces and renal pelvis','duct',opacity);
const uterusOutlet = () => tissue([438,441],'Alt uterin segment ve serviks','Lower uterine segment and cervix','organ');
const walls = () => tissue([439,440],'Uterusun ön ve arka duvarları','Anterior and posterior uterine walls','muscle');
const straw = '#e9c571';
const returnFlow = '#71acbc';

// A shared scale origin for the contiguous renal structures preserves the
// junctions. The bladder outlet shares one displacement field.
const renalOrigin = mm(74,1031,-103);
const outlet = {center:mm(-6.5,777,-59),radius:mm(27,29,28),shift:mm(.25,-6.4,-3.2)};
const compression = {center:mm(-.72,861,-17.45),radius:mm(5.4,9.5,8.7)};

export const cases: Record<string,Study> = {
  'upj-obstruction': {
    body:'female',kind:'change',focus:0,eye:[.39,-1.36,1],target:mm(-63,953,-99),
    groups:[
      tissue([591],'Sağ böbrek pelvisi','Right renal pelvis','mucosa'),
      tissue([592],'Sağ üreter','Right ureter','duct'),
      tissue(range(578,590),'Sağ minör ve majör kaliksler','Right minor and major calyces','duct',.96),
      tissue([556],'Sağ böbrek korteksi','Right renal cortex','kidney',.18),
    ],
    effects:[
      // The rim shared by HRAF0591 and HRAF0592 is oblique. Deform both
      // margins about its measured centre. Leave the distal ureter alone.
      ...[0,1].map(group=>({group,center:mm(-49.57,1026.67,-93.65),radius:mm(6.5,6.6,6.5),
        scale:[-.614,-.403,-.626] as Point,color:'#9b4241',strength:.96})),
      ...[0,2].map(group=>({group,center:mm(-49.57,1026.67,-93.65),
        scale:[.187,.153,.212] as Point,color:'#e3ae70',strength:.44})),
    ],
    note:['Sağ böbrek pelvisinin üretere açıldığı yer dardır. Pelvis ve kaliksler genişlerken darlığın altındaki üreter normal çapını korur.',
      'The outlet of the right renal pelvis is narrow. The pelvis and calyces dilate while the ureter below the narrowing retains its normal calibre.'],
    source:'https://www.chop.edu/conditions-diseases/ureteropelvic-junction-upj-obstruction',
  },
  'kidney-stone': {
    body:'female',kind:'change',focus:0,eye:[-.19,-.92,1],target:mm(-62,949,-98),zoom:1.04,
    groups:[
      tissue([592],'Sağ üreter','Right ureter','duct',.55),
      tissue([591],'Sağ böbrek pelvisi','Right renal pelvis','mucosa',.77),
      tissue(range(578,590),'Sağ kaliksler','Right renal calyces','duct',.88),
      tissue([556],'Sağ böbrek korteksi','Right renal cortex','kidney',.18),
    ],
    effects:[
      {group:0,center:mm(-41.5,966,-65.9),radius:mm(8,15,8),scale:[.97,0,.86],color:'#b44734',strength:.92},
      {group:0,center:mm(-39.5,989,-76),radius:mm(9,19,16),scale:[.48,0,.09],color:'#d68c55'},
      ...[1,2].map(group=>({group,center:mm(-48.8,1026,-93.3),scale:[.13,.18,.23] as Point,color:'#e1a078',strength:.53})),
    ],
    nodules:[focus([-41.55,965,-65.8],[1.60,2.27,1.34],'#c99147')],
    paths:[flow(upperRight,'normal',.73,straw),flow(upperRight.filter(p=>p[1]>=970),'case',.84,straw)],
    note:['Bu örnekte taş sağ üreterin üst bölümünü tıkar. İdrar taşın yukarısında birikince böbrek pelvisi ve kaliksler genişler.',
      'Here a stone blocks the upper right ureter. Urine backs up above the stone, dilating the renal pelvis and calyces.'],
    source:'https://my.clevelandclinic.org/health/diseases/15417-hydronephrosis',
  },
  'uti': {
    body:'female',kind:'location',focus:0,eye:[-.76,.39,.95],target:mm(-11.4,799,-38.5),
    groups:[base(.77),dome(.69),trigone(),neck(),tissue([613,614],'Üreter ağızları','Ureteric orifices','duct')],
    effects:[
      {group:0,center:mm(-21.72,797.73,-30.55),radius:mm(42,30,41),color:'#ac332d',strength:.94},
      {group:1,center:mm(-18.71,816.54,-31.31),radius:mm(38,26,39),color:'#b03630',strength:.85},
      {group:2,color:'#c04c43',strength:.69},
      {group:3,color:'#ad4338',strength:.51},
    ],
    paths:[flow([[-6.47,776,-58.66],[-6.7,783,-58],[-7,791,-54],[-11,798,-43],
      [-16,804,-35],[-18.6,813.9,-31.4]],'case',.82,'#ecc78a')],
    note:['Sistitte üretradan gelen bakteriler mesane içinde çoğalabilir. İz mesane boynundan başlar. Renk iç yüzeydeki iltihabı temsil eder.',
      'In cystitis, bacteria entering through the urethra can multiply in the bladder. The trail starts at the bladder neck. Colour marks inflammation of the lining.'],
    source:'https://www.niddk.nih.gov/health-information/urologic-diseases/bladder-infection-uti-in-adults/definition-facts',
  },
  'acute-glomerulonephritis': {
    body:'female',kind:'function',focus:0,eye:[.46,.22,1],target:mm(-66,1040,-106),
    groups:[
      tissue([556],'Sağ böbrek korteksi','Right renal cortex','kidney',.69),
      tissue([557],'Sağ böbrek sütunları','Right renal columns','kidney',.5),
      tissue(range(568,577),'Sağ böbrek piramitleri','Right renal pyramids','organ',.83),
    ],
    effects:[{group:0,color:'#bb6254',strength:.61}],
    note:['Glomerüllerin bulunduğu korteks sağ böbrekte vurgulanır. Bu örnekte iltihap mikroskobik ölçektedir. Tek böbrek gösterimi hastalığın tek taraflı olduğu anlamına gelmez.',
      'The highlighted cortex of the right kidney contains the glomeruli. The inflammation is microscopic. Showing one kidney does not imply one-sided disease.'],
    source:'https://www.merckmanuals.com/professional/nephrology/glomerular-disorders/postinfectious-glomerulonephritis-pign',
  },
  'nephrotic-syndrome': {
    body:'female',kind:'function',focus:0,eye:[-.48,.16,1],target:mm(83,1030,-107),
    groups:[
      leftCortex(.67),tissue([552],'Sol böbrek sütunları','Left renal columns','kidney',.53),pyramids(.84),
    ],
    effects:[{group:0,color:'#de9c62',strength:.59}],
    note:['Renk, glomerüllerin bulunduğu böbrek korteksini işaretler. Minimal değişiklik hastalığında podosit uzantılarındaki silinme elektron mikroskobunda görülür.',
      'The highlight marks the renal cortex, where the glomeruli lie. In minimal change disease, podocyte foot process effacement is visible on electron microscopy.'],
    source:'https://www.merckmanuals.com/professional/nephrology/glomerular-disorders/minimal-change-disease',
  },
  'chronic-kidney-disease': {
    body:'female',kind:'change',focus:0,eye:[-.63,.21,1],
    groups:[leftCortex(.76),pyramids(.83),tissue([552],'Böbrek sütunları','Renal columns','kidney',.47),collecting()],
    effects:[0,1,2,3].map(group=>({group,center:renalOrigin,scale:[-.155,-.17,-.16],
      color:group===0?'#c29a7e':'#be927e',strength:[.71,.33,.55,.14][group]})),
    note:['İleri kronik hastalıkta nefron kaybıyla böbrek küçülebilir. Sol böbrek üzerinden gösterilen bu değişim her hastada görülmez. Glomerül skarı mikroskobiktir.',
      'Nephron loss can accompany a smaller kidney in advanced chronic disease. This left kidney illustrates one possible pattern. Glomerular scars are microscopic.'],
    source:'https://www.merckmanuals.com/en-ca/professional/nephrology/chronic-kidney-disease/chronic-kidney-disease',
  },
  'polycystic-kidney': {
    body:'female',kind:'change',focus:0,eye:[.42,.1,1],
    groups:[leftCortex(.56),pyramids(.53),collecting(.78)],
    effects:[
      ...[0,1,2].map(group=>({group,center:renalOrigin,scale:[.085,.048,.065] as Point})),
      {group:0,center:mm(104,1031,-91),radius:mm(30,43,30),shift:mm(3,0,2.1),color:'#c79177'},
      {group:0,center:mm(78,1069,-109),radius:mm(32,26,34),shift:mm(-1,2.5,1.7),color:'#b47869'},
    ],
    nodules:[
      focus([71,1071,-101],[9,10,9.5],'#63869a'),focus([84,1078,-113],[8.7,9.8,9.1],'#708ea1'),
      focus([98,1060,-99],[10.6,11,11],'#658698'),focus([110,1040,-91],[12.4,12.9,12.3],'#668995'),
      focus([118,1019,-100.6],[8.4,8.2,8.3],'#57778c'),focus([96,1016,-77],[9.4,10,9.6],'#7294a3'),
      focus([89,998,-74],[6.1,6.5,6.2],'#597f93'),focus([78.5,982,-78],[10.6,10.2,10.7],'#7897a2'),
      focus([108.8,1034,-125],[9.4,8.9,9.3],'#59788a'),focus([75,1051,-135],[10.4,11.7,10.1],'#628396'),
      focus([89,1000,-123],[8.2,8.4,8.1],'#698c9a'),
    ],
    note:['Büyüyen sıvı dolu kistler çevredeki böbrek dokusunu sıkıştırabilir. Burada yalnız sol böbrek gösteriliyor. Kist sayısı ve boyutları temsilîdir.',
      'Expanding fluid-filled cysts can compress surrounding kidney tissue. Only the left kidney is shown. Cyst sizes and numbers are illustrative.'],
    source:'https://www.niddk.nih.gov/health-information/kidney-disease/polycystic-kidney-disease/what-is-pkd',
  },
  'vesicoureteral-reflux': {
    body:'female',kind:'function',focus:0,eye:[.32,1,.59],target:mm(21,899,-54),zoom:1.04,
    groups:[
      tissue([608],'Sol üreter','Left ureter','duct',.58),
      tissue([614],'Sol üreter ağzı','Left ureteric orifice','mucosa'),
      trigone(),base(.25),dome(.15),neck(),
    ],
    effects:[
      {group:0,center:mm(24.3,807,-65.68),radius:mm(36,29,35),color:'#bc5945',strength:.84},
      {group:1,color:'#b53d35',strength:.91},
      {group:2,center:mm(14.7,802,-58),radius:mm(17,13,9),color:'#dc7759'},
    ],
    paths:[flow([...distalLeft].reverse(),'normal',.52,straw),flow(distalLeft,'case',.64,'#ed9655')],
    note:['Normalde idrar üreterden mesaneye akar. Bu örnekte işeme sırasında bir kısmı sol üretere geri kaçar. İz akış yönünü gösterir, reflü derecesini ölçmez.',
      'Urine normally drains into the bladder. Here some flows back into the left ureter during voiding. The trail shows direction, not reflux grade.'],
    source:'https://www.niddk.nih.gov/health-information/urologic-diseases/hydronephrosis-newborns/vesicoureteral-reflux',
  },
  'stress-urinary-incontinence': {
    body:'female',kind:'change',focus:0,eye:[1,-.19,.21],
    groups:[neck(),base(.69),dome(.56),trigone(),tissue([406],'Vajina','Vagina','mucosa',.73)],
    effects:[
      {group:0,...outlet,color:'#a7433a',strength:.89},
      {group:1,...outlet,color:'#c26546',strength:.66},
      {group:3,...outlet},
      {group:4,center:mm(-6.29,776.91,-71.31),radius:mm(24,27,19),shift:mm(0,-3.1,-1.6),color:'#a26364'},
    ],
    note:['Öksürükte destek yetersizse mesane boynu aşağı ve arkaya kayabilir, idrar kaçabilir. Ön vajen duvarı komşuluğu gösteriliyor. Üretra ve sfinkter ayrı modellenmemiştir.',
      'With reduced support, the bladder neck may move down and back during a cough and urine may leak. The front wall of the vagina is shown. The urethra and sphincter are not shown separately.'],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC1472875/',
  },
  'acute-kidney-injury': {
    body:'female',kind:'function',focus:0,eye:[-.51,.19,1],target:mm(80.5,1030,-103),
    groups:[
      tissue([648],'Sol renal arter','Left renal artery','artery',.64),
      leftCortex(.62),pyramids(.59),tissue([529],'Sol böbrek hilusu','Left renal hilum','organ',.25),
    ],
    effects:[
      {group:0,color:'#85403b',strength:.72},
      {group:1,color:'#d7ae8b',strength:.86},
      {group:2,color:'#ca9475',strength:.47},
    ],
    paths:[flow(leftArtery,'normal',1.38,'#f39c74'),flow(leftArtery,'case',.58,'#d69066')],
    note:['Bu prerenal örnekte böbreğe daha az kan gelir ve süzme azalabilir. İncelen iz azalan akımı temsil eder. Arterin çapı ve böbreğin şekli korunur.',
      'In this prerenal example, reduced blood delivery can lower filtration. The thinner trail represents reduced flow. Arterial calibre and kidney shape are preserved.'],
    source:'https://www.merckmanuals.com/professional/nephrology/acute-kidney-injury/acute-kidney-injury-aki',
  },
  'primary-dysmenorrhea': {
    body:'female',kind:'function',focus:0,eye:[.33,.82,.52],target:mm(-8,824,-65),
    groups:[walls(),uterusOutlet(),tissue([442,443],'Serviksin iç ve dış ağızları','Internal and external cervical openings','mucosa')],
    effects:[
      {group:0,center:mm(-6,829,-55),radius:mm(38,27,32),scale:[-.124,.088,-.078],pulse:.067,color:'#943c42',strength:.68},
      {group:1,center:mm(-6,829,-55),radius:mm(38,27,32),scale:[-.124,.088,-.078],pulse:.067},
    ],
    note:['Prostaglandinler adet sırasında rahim kasılmalarını güçlendirebilir. Hareket kasılmayı temsil eder. Her kramp kan akımının azaldığı anlamına gelmez.',
      'Prostaglandins can intensify uterine contractions during menstruation. The motion illustrates contraction. A cramp does not necessarily mean that blood flow has fallen.'],
    source:'https://www.msdmanuals.com/professional/gynecology-and-obstetrics/abnormal-uterine-bleeding/dysmenorrhea',
  },
  'ectopic-pregnancy': {
    body:'female',kind:'change',focus:0,eye:[-.78,.29,1],target:mm(-25,838,-59),
    groups:[
      tissue([408],'Sağ uterin tüpün ampullası','Ampulla of the right uterine tube','mucosa'),
      tissue([409,410,411],'Sağ istmus, infundibulum ve fimbrialar','Right isthmus, infundibulum and fimbriae','mucosa'),
      tissue([433],'Sağ over','Right ovary','gland'),
      tissue([439,440,437],'Rahim duvarları ve boynuzları','Uterine walls and cornua','muscle',.86),
      uterusOutlet(),tissue([426],'Sağ over bağı','Right ovarian ligament','tendon',.68),
    ],
    effects:[
      {group:0,center:mm(-60.34,850,-44.71),radius:mm(12,14,6),scale:[.22,.16,2.65],shift:mm(.45,0,2.1),
        color:'#8f3445',strength:.94},
    ],
    note:['Sağ tüpün ampullasındaki genişleme, bu örnekte gebeliğin yerleştiği bölgeyi gösterir. Bu bölge sağ overin yakınında ve rahim boşluğunun dışındadır.',
      'In this example, implantation occurs in the ampulla of the right uterine tube, near the ovary and outside the uterine cavity. Local distension marks the site.'],
    source:'https://pubmed.ncbi.nlm.nih.gov/28076513/',
  },
  'endometriosis': {
    body:'female',kind:'change',focus:0,eye:[-.11,-1,.15],target:mm(-19.2,837.8,-60),zoom:1.035,
    groups:[
      tissue([439],'Uterusun arka duvarı','Posterior uterine wall','muscle'),
      tissue([440,437],'Ön duvar ve uterus boynuzları','Anterior uterine wall and cornua','muscle',.64),uterusOutlet(),
      tissue([433],'Sağ over','Right ovary','gland'),
      tissue([408,409,410,411],'Sağ uterin tüp ve fimbrialar','Right uterine tube and fimbriae','mucosa'),
      tissue([426],'Sağ over bağı','Right ovarian ligament','tendon',.65),
    ],
    effects:[
      {group:0,center:mm(-14,820.7,-59),radius:mm(11,5.3,10),color:'#7b2c36',strength:.94},
      {group:0,center:mm(-16.8,822.4,-55),radius:mm(6,4,5.5),shift:mm(0,.38,0),color:'#aa5947',strength:.32},
    ],
    nodules:[
      focus([-14,820.7,-59],[2.7,.91,2.18],'#5f2530'),focus([-12,821.83,-55],[1.6,.74,1.22],'#922f34'),
      focus([-17,822.38,-55],[1.83,.76,1.58],'#502938'),focus([-9,817.99,-60],[1.1,.64,1.2],'#a74337'),
    ],
    note:['Yüzeyel odaklar rahim boşluğunun dışında, uterusun arka yüzünü örten peritonda gösteriliyor. Odaklar temsilîdir. Periton burada ayrı bir katman değildir.',
      'The superficial lesions are shown on the peritoneum covering the back of the uterus, outside its cavity. The peritoneum is not shown as a separate layer.'],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3147077/',
  },
  'polycystic-ovary-syndrome': {
    body:'female',kind:'change',focus:0,eye:[.31,.2,-1],target:mm(-64,859.5,-55),
    groups:[
      tissue([433],'Sağ over','Right ovary','gland',.46),
      tissue([430],'Sağ mezovaryum','Right mesovarium','organ',.36),
      tissue([410,411],'Sağ infundibulum ve fimbrialar','Right infundibulum and fimbriae','mucosa',.78),
    ],
    effects:[
      {group:0,center:mm(-65.4,853,-52.2),radius:mm(10,17,10),scale:[.145,.048,.157],color:'#b16b65',strength:.52},
    ],
    nodules:[
      focus([-62,845,-50],[1.44,1.58,1.39],'#648399'),focus([-61.5,848,-52],[1.39,1.48,1.38],'#638599'),
      focus([-65,847.3,-50],[1.31,1.37,1.32],'#698ea0'),focus([-63,851.6,-53.1],[1.51,1.6,1.53],'#50778e'),
      focus([-67.5,851.3,-52.6],[1.68,1.74,1.57],'#5d859a'),focus([-65,855,-54.3],[1.37,1.49,1.31],'#648399'),
      focus([-68,856.5,-53.1],[1.32,1.5,1.4],'#5a8094'),focus([-65,859,-53],[1.58,1.52,1.42],'#5b7e91'),
      focus([-66.6,862.4,-54.3],[1.32,1.39,1.31],'#6a8da0'),
    ],
    note:['Bu döngüde çok sayıda küçük antral folikül kalır ve baskın folikül gelişmez. Foliküller atlas yüzeyine eklenmiş temsillerdir. Bu görünüm tek başına PKOS tanısı koydurmaz.',
      'In this cycle many small antral follicles persist without a dominant follicle. The follicles are illustrative additions to the atlas. Appearance alone cannot diagnose PCOS.'],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3727408/',
  },
  'benign-prostatic-hyperplasia': {
    body:'male',kind:'change',focus:0,eye:[.11,-.33,1],target:mm(3.9,853,21.6),zoom:1.025,
    groups:[
      tissue(['FJ3139'],'Prostat','Prostate','gland',.45),
      tissue(['FJ3148'],'Üretra','Urethra','duct'),
      tissue(['FJ3149'],'Mesane','Urinary bladder','organ',.53),
    ],
    effects:[
      {group:0,center:mm(-.7,868,-18),scale:[.31,.18,.24],color:'#bc7350',strength:.68},
      {group:1,...compression,scale:[-.64,0,-.16],color:'#97453c',strength:.96},
    ],
    nodules:[
      focus([-5.97,861.4,-17.9],[4.52,6.61,5.06],'#b26950'),
      focus([4.51,861.2,-17.6],[4.52,6.33,5.48],'#c57c59'),
    ],
    note:['Mesane boynunun altında, üretranın iki yanındaki iyi huylu büyüme idrar yolunu daraltabilir. Nodüller geçiş zonundaki büyümeyi temsil eder. Atlas bu zonun sınırını ayırmaz.',
      'Below the bladder neck, benign growth on either side of the urethra can narrow the passage. The nodules illustrate growth in the transition zone, whose boundary is not segmented.'],
    source:'https://www.niddk.nih.gov/health-information/urologic-diseases/prostate-problems/enlarged-prostate-benign-prostatic-hyperplasia',
  },
  'testicular-torsion': {
    // Local BP3D surfaces. Scale around the same point to preserve the
    // relationship between epididymis and testis during enlargement.
    body:'male',kind:'change',focus:0,eye:[1,.12,-.31],target:mm(17.82,785.62,51.6),
    groups:[
      tissue(['FJ3138'],'Sol testis','Left testis','gland'),
      tissue(['FJ3136'],'Sol epididim','Left epididymis','duct'),
    ],
    effects:[
      {group:0,center:mm(17.53,782.33,52.43),scale:[.107,.069,.108],color:'#824050',strength:.83},
      {group:1,center:mm(17.53,782.33,52.43),scale:[.107,.069,.108],color:'#995965',strength:.52},
    ],
    note:['Sol epididim testisin arka kenarı boyunca uzanır. Renk ve hacim değişimi venöz göllenmeyi ve ödemi temsil eder. Kordun dönmesi ayrı kesitte gösterilir.',
      'The left epididymis runs along the back of the testis. Changes in colour and volume illustrate venous congestion and swelling. The cord twists in the separate cutaway.'],
    source:'https://www.aafp.org/afp/2013/1215/p835',
  },
  'varicocele': {
    body:'male',kind:'function',focus:0,eye:[-.16,-1,-.31],target:mm(31.4,943.4,21),zoom:1.045,
    groups:[
      tissue(['FJ3533'],'Sol testis veni','Left testicular vein','vein',.54),
      tissue(['FJ3138'],'Sol testis','Left testis','gland'),
      tissue(['FJ3136'],'Sol epididim','Left epididymis','duct',.74),
      tissue(['FJ3477'],'Sol renal venin birleşim bölümü','Left renal vein at the junction','vein',.78),
    ],
    effects:[{group:0,center:mm(19.59,805,36.62),radius:mm(24,69,24),color:'#71354d',strength:.96}],
    paths:[flow(testicular,'normal',.52,returnFlow),flow([...testicular].reverse(),'case',.66,'#bd6672')],
    note:['Sol testis veninde geri akım, testisin üstündeki pampiniform ven ağını genişletebilir. Burada ana ven ve sol renal vene bağlantısı görülüyor. Ağ ayrı modellenmemiştir.',
      'Reflux in the left testicular vein can dilate the pampiniform plexus above the testis. The main vein and its junction with the left renal vein are shown. The plexus is not individually modelled.'],
    source:'https://www.guysandstthomas.nhs.uk/health-information/varicocele-embolisation',
  },
  'gestational-diabetes': {
    body:'female',kind:'function',focus:0,eye:[.71,-.42,1],target:mm(-9.6,992,154),
    groups:[
      tissue([405],'Umbilikal ven','Umbilical vein','vein',.61),
      tissue([403,404],'İki umbilikal arter','Two umbilical arteries','artery',.82),
      tissue([400],'Plasenta damarları','Placental vessels','blood',.91),
      tissue([399],'Koryonik plak','Chorionic plate','organ',.31),
      tissue([398],'Bazal plak','Basal plate','organ',.54),
      tissue([402],'Göbek kordonu','Umbilical cord','organ',.16),
    ],
    effects:[
      {group:0,color:'#d49348',strength:.88},
      {group:2,center:mm(-3.59,970.07,160.77),radius:mm(59,65,35),color:'#df9658',strength:.81},
    ],
    paths:[flow(umbilical,'normal',.77,straw),flow(umbilical,'case',1.44,'#edb450')],
    note:['Anne kanında glikoz yükseldiğinde plasentadan fetüse daha fazla glikoz geçebilir. İz, umbilikal vende fetüse taşınan glikozu temsil eder. Anne insülini geçmez.',
      'Higher maternal glucose can increase glucose transfer across the placenta. The trail represents glucose carried towards the fetus in the umbilical vein. Maternal insulin does not cross.'],
    source:'https://www.guysandstthomas.nhs.uk/health-information/diabetes-and-pregnancy/how-your-diabetes-can-affect-your-baby',
  },
  'invasive-breast-carcinoma': {
    body:'female',kind:'change',focus:0,eye:[.56,.25,1],target:mm(88,1230,22.4),zoom:1.055,
    groups:[
      tissue([9],'Sol meme süt kanalları','Left lactiferous ducts','duct',.83),
      tissue([8],'Sol meme lobları','Left mammary lobes','gland',.59),
      tissue([4],'Sol meme yağ dokusu','Left breast adipose tissue','fat',.1),
      tissue([11],'Memenin asıcı bağları','Suspensory ligaments of the breast','tendon',.19),
      tissue([5,6,7],'Meme başı ve areola','Nipple and areola','skin',.79),
      tissue([10],'Süt kanalı sinüsleri','Lactiferous sinuses','duct'),
    ],
    effects:[
      {group:0,center:mm(117.16,1211.69,44.63),radius:mm(11,14,11),color:'#933741',strength:.94},
      {group:2,center:mm(117.07,1211.66,44.56),radius:mm(17,16,15),color:'#b06558',strength:.77},
      {group:3,center:mm(121,1214.8,48),radius:mm(18,18.5,12),shift:mm(-.9,-.85,-1.29),color:'#c47d74'},
    ],
    nodules:[
      focus([117.16,1211.69,44.63],[5.7,6.4,4.9],'#a4494b'),
      focus([120.42,1214.6,47.08],[4.3,3.96,3.64],'#ac5653'),
      focus([115.23,1207.66,46.52],[3.1,4.2,3.11],'#b3655b'),
      focus([113.48,1214.14,45.4],[3.26,3.4,2.39],'#a4494b'),
    ],
    note:['Bu örnekte tek bir odak süt kanalının duvarını aşarak çevredeki meme dokusuna uzanır. Kitle temsilîdir. İnvazyon mikroskobik incelemeyle belirlenir.',
      'Here one focus extends through the duct wall into surrounding breast tissue. The mass is illustrative. Invasion is established by microscopic examination.'],
    source:'https://www.cancer.gov/publications/dictionaries/cancer-terms/def/invasive-ductal-carcinoma',
  },
};
