import type { Study } from './types.ts';

type Group = Study['groups'][number];
type Point = Study['eye'];
type Route = NonNullable<Study['paths']>[number];

// Measurements below are in mm on the unpacked meshes. Convert once at the
// boundary. Directions and relative dimensions are dimensionless.
const mm = (x:number, y:number, z:number): Point => [x/1000, y/1000, z/1000];
function hra(parts:number[], tr:string, en:string, tissue:Group['tissue']='organ', opacity=1): Group {
  return { ids:parts.map(n=>'HRAF'+String(n).padStart(4,'0')), name:[tr,en], tissue, opacity };
}
function route(points:Point[], radius:number, color:string, active:Route['active']='both'): Route {
  return { points:points.map(p=>mm(...p)), radius:radius/1000, color, flow:true, active };
}

// Capsule + bare area complete the exterior. The separate segment and
// impression meshes would cover the same surface twice.
const liver = (opacity:number) => hra([474,475], 'Karaciğer', 'Liver', 'liver', opacity);
const portal = (opacity:number) => hra([696,700,701], 'Portal ven ve dalları', 'Hepatic portal vein and branches', 'vein', opacity);
const hepaticDucts = (opacity:number) => hra([498,499,500], 'Sağ, sol ve ortak hepatik kanallar', 'Right, left and common hepatic ducts', 'duct', opacity);
const duodenum = (opacity:number) => hra([507,506,508,511,510], 'Duodenum', 'Duodenum', 'organ', opacity);
const caecum = (opacity:number) => hra([523], 'Çekum', 'Cecum', 'organ', opacity);
const valve = () => hra([522], 'İleoçekal kapak', 'Ileocecal valve', 'mucosa', .85);
const terminal = (opacity:number) => hra([514], 'Terminal ileum', 'Terminal ileum', 'organ', opacity);
const descending = (opacity:number) => hra([521], 'İnen kolon', 'Descending colon', 'organ', opacity);
const sigmoid = (opacity:number) => hra([525], 'Sigmoid kolon', 'Sigmoid colon', 'organ', opacity);
const rectum = (opacity:number) => hra([524], 'Rektum', 'Rectum', 'organ', opacity);

// The female atlas has an esophageal impression on the liver but neither
// stomach nor esophagus. Both upper GI studies use only the FJ donor.
const stomach = (opacity:number): Group => ({
  ids:['FJ2564'], name:['Mide','Stomach'], tissue:'organ', opacity,
});
// The two FJ donor shells overlap at the cardia. The route stays inside
// their union and does not imply a separate sphincter mesh.
const reflux:Point[] = [
  [35,1185,36],[25,1192,27],[19,1199,18],[14.3,1205,15],[10.2,1215,7.9],
  [7.3,1225,1.3],[5.5,1235,-4.8],[4.1,1245,-9.6],[3.2,1255,-13.8],[2.4,1265,-17.7],
];

// From the hepatic confluence to the hepatopancreatic ampulla. The
// gallbladder is a reservoir on a side branch, never a waypoint here.
const bile:Point[] = [
  [-31.4,1118,-67.2],[-30.2,1116,-68.2],[-29.5,1114,-69.4],[-28,1112.3,-69.8],
  [-23.9,1105,-70],[-18.6,1095,-68.1],[-14.5,1085,-66.1],[-13.8,1080,-66],
  [-14.5,1075,-66.3],[-18.5,1065,-67.55],[-21.58,1060,-67.92],[-24.96,1055,-68.28],
  [-26.97,1052,-68.48],[-28.43,1050,-68.53],[-29.12,1049,-68.51],[-30.14,1048,-68.48],
  [-31.4,1046.5,-68.82],[-32.7,1045,-68.8],[-38,1040,-68.8],
];
const inflow:Point[] = [
  [0,1074,-64.3],[-1.3,1079,-67.1],[-4.2,1084,-68.4],[-12.5,1094,-67.5],
  [-19.6,1104,-67.1],[-24.8,1114,-67.8],[-26,1119,-68.5],
];
const ileum:Point[] = [
  [-6,891,-41.5],[-13,894,-41.9],[-23,897.7,-42.5],[-33,901.1,-41.8],
  [-38,903.4,-41.3],[-45,909,-40.5],[-53,920,-40.6],[-58,929,-42],[-61,932.5,-41.5],[-64,935,-41.5],
];
// Lumen centres from cecum through both flexures and down to the sigmoid.
// 517/526 are overlapping flexure annotations, not additional bowel.
const colon:Point[] = [
  [-86.5,917.8,-35.6],[-97.5,939.1,-46.7],[-94.8,959.1,-61.1],[-95,982.3,-69.4],
  [-92.9,1005.6,-73.1],[-85,1023.5,-67.6],[-73,1031.8,-58.4],[-59,1029.6,-42.4],
  [-49.8,1018.8,-22.6],[-39.5,997.9,-2.4],[-17.9,992.7,6],[.7,989.5,9.9],
  [19.2,988.5,8.2],[38.7,995.1,1.4],[59.7,1012.9,-9.5],[71.7,1030.3,-24],
  [81.2,1044.3,-38.8],[91.7,1044.6,-49.1],[96.3,1028.9,-51.4],[98.4,1008.6,-52.3],
  [100.1,985.9,-53.3],[97.8,963.3,-53.6],[94.7,942.2,-52.3],[92.3,922.8,-48.2],
  [83.2,901.7,-37.2],[70.1,884.1,-28],[58.3,869.3,-23.3],[45.3,854.4,-19.8],
  [27.1,846.2,-16.7],[12.5,842.3,-19.5],[.2,845.5,-24.8],[-16,851.8,-25.9],
  [-25.1,857.5,-31.5],[-33.4,867.7,-48.3],[-19,866.6,-65.8],[1,864.7,-60.2],
  [18.7,865.1,-60.9],[29.5,867.5,-75.5],[14,866.6,-90],
];

export const cases: Record<string,Study> = {
  'hypertrophic-pyloric-stenosis': {
    body:'male',kind:'location',focus:0,eye:[-.64,.31,1],
    groups:[
      stomach(1),
      {ids:['FJ2573'],name:['Duodenum','Duodenum'],tissue:'organ',opacity:.78},
    ],
    // The adjacent shells meet obliquely near (-20,1145,50) mm.
    // Only mark the outlet on the gastric side of that junction.
    effects:[
      {group:0,center:mm(-22,1145,57),radius:mm(18,19,17),color:'#bd523d',strength:.97},
    ],
    note:[
      'Renk erişkin midesinin duodenuma açıldığı pilor bölgesini gösterir. Bu atlasta pilor kası ayrı bir yüzey değildir. Bebekteki kalınlaşma kesitte gösterilir.',
      'The highlight marks the outlet of the adult stomach into the duodenum. The atlas does not separate the pyloric muscle. The cutaway shows its thickening in an infant.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3369120/',
  },
  'inguinal-hernia': {
    body:'male',kind:'change',focus:0,eye:[-.2,-.093,1],zoom:1.04,
    groups:[
      {ids:['FJ3604'],name:['Sağ alt epigastrik arter','Right inferior epigastric artery'],tissue:'artery'},
      {ids:['FJ3605'],name:['Sağ alt epigastrik ven','Right inferior epigastric vein'],tissue:'vein'},
      {ids:['FJ3567'],name:['Sağ dış iliak arter','Right external iliac artery'],tissue:'artery',opacity:.79},
      {ids:['FJ3568'],name:['Sağ dış iliak ven','Right external iliac vein'],tissue:'vein',opacity:.69},
      {ids:['FJ3152'],name:['Sağ kalça kemiği','Right hip bone'],tissue:'bone',opacity:.49},
    ],
    // Approximate anteromedial course alongside the inguinal segment
    // of FJ3617/3618. The atlas has no discrete deep-ring surface.
    paths:[route([
      [-67,921,25],[-65,919,34],[-61,917,41],[-56,915,44],[-52,913,45],
      [-48,911,46],[-43,907,47],[-38,902,49],[-33,896,51],[-29,890,52],
    ],2.18,'#ca813a','case')],
    effects:[],
    note:[
      'Sağ indirekt fıtık alt epigastrik damarların lateralinden girer ve önlerinden içe, aşağıya ilerler. Çizgi yaklaşık kanal yönünü gösterir. Derin halka atlas yüzeylerinde ayrı seçilemez.',
      'A right indirect hernia enters lateral to the inferior epigastric vessels and passes in front of them toward the midline and downward. The line approximates the canal. The atlas does not resolve the deep ring.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3932585/',
  },
  gerd: {
    body:'male', kind:'function', focus:0, eye:[-.64,1.22,1], zoom:1.05,
    groups:[
      { ids:['FJ2563'], name:['Özofagus','Esophagus'], tissue:'organ', opacity:.35 },
      stomach(.49),
    ],
    effects:[
      { group:0, center:mm(14,1206,15), radius:mm(24,56,38), color:'#e4a248', strength:.94 },
      { group:1, center:mm(19,1199,28), radius:mm(34,31,39), color:'#c47936', strength:.85 },
    ],
    paths:[route([...reflux].reverse(),2.65,'#418b93','normal'),route(reflux,3,'#c96720','case')],
    note:[
      'Yutarken lokma mideye iner. Alt özofagus sfinkteri yutma dışında gevşediğinde mide içeriği ters yönde yükselebilir. Çizgi geçiş yönünü gösterir.',
      'Swallowing moves food into the stomach. If the lower esophageal sphincter relaxes between swallows, stomach contents can rise back up. The line shows direction of travel.',
    ],
    source:'https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/symptoms-causes',
  },
  'gastritis-ulcer': {
    body:'male', kind:'location', focus:0, eye:[-.22,.25,1],
    groups:[
      stomach(1),
      { ids:['FJ2573'], name:['Duodenum','Duodenum'], tissue:'organ', opacity:.55 },
    ],
    // Anterior antral projection on the gastric surface, proximal to the pylorus.
    effects:[
      { group:0, center:mm(4,1141,87.9), radius:mm(37,27,30), color:'#cd4a38', strength:.94 },
      { group:0, center:mm(6,1141,88.5), radius:mm(13,13,11), color:'#812136', strength:1 },
    ],
    note:[
      'Renk, pilor önündeki antrumda iki ayrı örneğin yerini gösterir. Gastrit mukozada iltihaptır. Ülser ise mukozanın ince kas tabakasını aşar. Derinlik dışarıdan seçilemez.',
      'The color maps two separate examples to the antrum just before the pylorus. Gastritis inflames the mucosa. An ulcer extends through the muscularis mucosae. Depth is hidden from the outside.',
    ],
    source:'https://www.msdmanuals.com/professional/gastrointestinal-disorders/gastritis-and-peptic-ulcer-disease/peptic-ulcer-disease',
  },
  gallstones: {
    body:'female', kind:'change', focus:0, eye:[-.12,.85,1], zoom:1.05,
    groups:[
      hra([527], 'Safra kesesi', 'Gallbladder', 'duct', .32),
      hra([505], 'Sistik kanal', 'Cystic duct', 'duct'),
      hepaticDucts(.44),
      hra([503,501], 'Koledok ve hepatopankreatik ampulla', 'Common bile duct and hepatopancreatic ampulla', 'duct', .38),
      hra([508], 'Duodenumun inen kısmı', 'Descending duodenum', 'organ', .13),
    ],
    effects:[
      { group:0, center:mm(-69,1060,-54), radius:mm(26,28,28), scale:[.24,.29,.17], color:'#cba252', strength:.87 },
      { group:0, center:mm(-56.8,1072,-66.1), radius:mm(10,10,10), color:'#9e5823', strength:.98 },
    ],
    nodules:[{center:mm(-56.84,1072,-66.1),radius:mm(2.37,2.49,2.32),color:'#74441a'}],
    paths:[route(bile,.42,'#56742e')],
    note:[
      'Kese boynuna sıkışan taş boşalmayı engeller ve kese gerilir. Koledok açık olduğundan karaciğerden gelen safra duodenuma akmayı sürdürür.',
      'A stone lodged in the gallbladder neck blocks emptying and distends the gallbladder. Hepatic bile still reaches the duodenum through the open common bile duct.',
    ],
    source:'https://www.msdmanuals.com/professional/hepatic-and-biliary-disorders/gallbladder-and-bile-duct-disorders/cholelithiasis',
  },
  'liver-cirrhosis': {
    body:'female', kind:'function', focus:0, eye:[-.19,-.33,1],
    groups:[
      liver(.32), portal(.57),
      hra([690,691,695], 'Hepatik arter ile sağ ve sol dalları', 'Proper hepatic artery and its right and left branches', 'artery', .94),
      hra([697,698,699], 'Hepatik venler', 'Hepatic veins', 'vein', .9),
    ],
    // Inflow measured in the portal trunk. The atlas does not resolve the
    // sinusoidal bed between the supplying branches and the draining veins.
    paths:[route(inflow,1.72,'#4c729b')],
    effects:[{group:0, color:'#ad7353', strength:.64}],
    note:[
      'Portal ven ve hepatik arter karaciğere kan getirir. Kan hepatik venlerden çıkar. Sirozda fibrozis ve nodüller karaciğer içindeki akıma direnci artırır. Çizgi portal giriş yönünü gösterir. Büyük damarların arasındaki sinüzoidler yalnızca büyütülmüş kesitte görünür.',
      'The portal vein and hepatic artery supply the liver. Hepatic veins drain it. In cirrhosis, fibrosis and nodules increase resistance to flow within the liver. The line shows the direction of portal inflow. The sinusoids between the larger vessels are visible only in the magnified section.',
    ],
    source:'https://www.msdmanuals.com/professional/hepatic-and-biliary-disorders/fibrosis-and-cirrhosis/cirrhosis',
  },
  'acute-pancreatitis': {
    body:'female', kind:'change', focus:0, eye:[.09,-.19,1],
    groups:[
      hra([493,494,495,496,497], 'Pankreas', 'Pancreas', 'gland', .46),
      duodenum(.23),
      hra([503], 'Koledok', 'Common bile duct', 'duct', .67),
      hra([504], 'Ana pankreatik kanal', 'Main pancreatic duct', 'duct', .57),
      hra([501,509], 'Hepatopankreatik ampulla ve sfinkteri', 'Hepatopancreatic ampulla and sphincter', 'duct', .32),
    ],
    // Measured duct cross sections, tail to head. The stone is downstream
    // of the junction, entirely within the HRAF0501 ampullary envelope.
    paths:[route([
      [110,1073.81,-107.84],[90,1066.25,-96.12],[80,1062.55,-90.19],[75,1061.49,-86.64],
      [70,1061.98,-82.23],[55,1064.54,-68.19],[50,1065.46,-64.76],[30,1069.39,-54.06],
      [20,1072,-51.12],[15,1073.16,-50.41],[10,1073.55,-51.91],[5,1073.46,-54.11],
      [0,1071.88,-55.85],[-6,1068.66,-57.44],[-9,1066,-58.66],[-15,1056.61,-62.58],
    ],.34,'#548a89','normal')],
    nodules:[{center:mm(-38,1040.57,-68.8),radius:mm(1.26,1.19,1.25),color:'#92612c'}],
    effects:[{group:0,center:mm(-29,1046,-68),scale:[.037,.105,.16],color:'#cc6351',strength:.71}],
    note:[
      'Pankreas başı duodenum kavsi içindedir. Bu örnekte koledoktan gelen taş, kanalların birleşiminden sonra ampullada geçici olarak takılır. Pankreas ödemle şişer.',
      'The pancreatic head lies in the duodenal loop. Here a stone from the common bile duct temporarily lodges in the ampulla beyond the duct junction. Edema enlarges the pancreas.',
    ],
    source:'https://www.msdmanuals.com/professional/gastrointestinal-disorders/pancreatitis/acute-pancreatitis',
  },
  intussusception: {
    body:'female',kind:'change',focus:0,eye:[.24,.18,1],
    groups:[
      terminal(.61),valve(),caecum(.34),
      hra([519], 'Çıkan kolon', 'Ascending colon', 'organ', .34),
    ],
    // The line follows the direction of telescoping in the adult atlas.
    // The changing wall layers and entrained mesentery are in the section.
    paths:[route([
      [-51,918,-40.7],[-56,926,-41.2],[-61,934,-41.7],[-65.2,940,-41.4],
      [-70.8,943,-42.7],[-79,943,-42.7],[-87,945,-44],[-93,950,-48],
      [-95.8,955,-53],[-97.4,964,-58.7],[-98.3,973,-63.9],[-97.7,982,-67.2],
    ],1.86,'#ab4a39','case')],
    effects:[
      {group:0,center:mm(-58,929,-41.5),radius:mm(24,33,16),color:'#a6384b',strength:.89},
      {group:1,color:'#97384c',strength:.88},
      {group:3,center:mm(-95,962,-57),radius:mm(43,48,42),color:'#cb665a',strength:.57},
    ],
    note:[
      'Erişkin atlasında çizgi, terminal ileumun ileoçekal kapaktan çekuma ve çıkan kolona doğru ilerlediği yönü gösterir. Çocuktaki duvar katlanması ve mezenter kesitte büyütülmüştür.',
      'On the adult atlas the line shows the direction of invagination through the ileocecal valve into the cecum and ascending colon. The section magnifies the folded bowel and mesentery in a child.',
    ],
    source:'https://www.rch.org.au/clinicalguide/guideline_index/Intussusception/',
  },
  'fatty-liver': {
    body:'female', kind:'change', focus:0, eye:[-.3,-.52,1],
    groups:[
      liver(1),
      hra([527,505], 'Safra kesesi ve sistik kanal', 'Gallbladder and cystic duct', 'duct'),
      portal(.83),
    ],
    // Modest diffuse enlargement about the hilum leaves the porta in place.
    effects:[{group:0, center:mm(-26,1118,-69), scale:[.065,.085,.045], color:'#dbab58', strength:.84}],
    note:[
      'Hepatositlerde yağ birikir. Bu örnekte karaciğer hafif büyür ve yaygın sarımsı bir görünüm alır. Tek tek yağ damlacıkları mikroskobiktir.',
      'Fat accumulates in hepatocytes. This example shows a mildly enlarged liver with diffuse yellow discoloration. Individual lipid droplets are microscopic.',
    ],
    source:'https://webpath.med.utah.edu/LIVEHTML/LIVER004.html',
  },
  ibs: {
    body:'female', kind:'function', focus:0, eye:[.74,.12,1],
    groups:[descending(.32), sigmoid(.37)],
    effects:[
      { group:0, center:mm(100,971,-51), radius:mm(52,75,52), color:'#d79b37', strength:.95 },
      { group:0, center:mm(83,902,-37), radius:mm(45,54,46), color:'#e6af56', strength:.85 },
    ],
    paths:[route(colon.slice(18,34),3,'#527c78')],
    note:[
      'İnen kolonda aynı gerilme daha fazla ağrıya yol açabilir. Renk, artmış duyarlılık için seçilen bölgeyi vurgular. Bağırsak duvarı sağlam, geçiş açıktır.',
      'The same stretch can cause more pain in the descending colon. Color marks an example of heightened sensitivity. The bowel wall is intact and the lumen remains open.',
    ],
    source:'https://www.niddk.nih.gov/health-information/digestive-diseases/irritable-bowel-syndrome/symptoms-causes',
  },
  'bowel-obstruction': {
    body:'female', kind:'change', focus:0, eye:[-.12,-.15,1], zoom:1.04,
    groups:[terminal(.35), valve(), caecum(.42)],
    // Transit runs towards negative X and superiorly to the ileocecal valve.
    // Keep both ends of the atlas segment fixed. No intraluminal plug.
    effects:[
      { group:0, center:mm(-24,898,-42.2), radius:mm(18,33,30), scale:[0,.76,.86], color:'#e0a958', strength:.88 },
      { group:0, center:mm(-47,911.5,-40.4), radius:mm(13,13,16), scale:[-.46,-.23,-.75], color:'#973c35', strength:1 },
      { group:0, center:mm(-56,925,-41), radius:mm(14,17,20), scale:[-.24,0,-.32], color:'#b37369', strength:.63 },
    ],
    paths:[route(ileum,1.7,'#468278','normal'),route(ileum.slice(0,5),2.35,'#a25920','case')],
    note:[
      'Terminal ileumdaki mekanik engelin önünde gaz ve sıvı birikir. Dar geçişten çekuma doğru bağırsak sönüktür. Paralitik ileusta böyle bir odaksal engel yoktur.',
      'Gas and fluid collect upstream of a mechanical obstruction in the terminal ileum. The bowel beyond the narrowing is decompressed toward the cecum. Paralytic ileus lacks a focal block.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3015331/',
  },
  'type-2-diabetes': {
    body:'female', kind:'function', focus:0, eye:[.08,-.3,-1],
    groups:[
      hra([493,494,495,496,497], 'Pankreas', 'Pancreas', 'gland', .61),
      portal(.36),
      liver(.23),
      duodenum(.35),
    ],
    effects:[
      { group:0, color:'#c88643', strength:.82 },
      { group:2, color:'#94598b', strength:.86 },
    ],
    paths:[
      route([...inflow,[-32,1121,-74.2],[-40,1122,-78.1],[-48,1122,-80.6],[-53,1120,-80.9]],1.86,'#3a668a'),
      route([[-22,1124,-68],[-17,1126.7,-63.9],[-13,1130.3,-60.2],[-9,1132.7,-54.4],[-5,1134.2,-52.9]],1.7,'#3a668a'),
    ],
    note:[
      'Arkadan görünümde iz, pankreastan salgılanan insülini karaciğere taşıyan portal kanı gösterir. İnsülin direncinde karaciğer glikoz üretimini yeterince azaltamaz.',
      'This posterior view traces portal blood carrying pancreatic insulin to the liver. With insulin resistance, the liver fails to suppress glucose production adequately.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4674831/',
  },
  'primary-hypercholesterolemia': {
    body:'female', kind:'function', focus:0, eye:[-.48,.42,-1], zoom:1.04,
    groups:[
      liver(.24),
      hra([692,690,691,693,694,695,689], 'Hepatik arter ve dalları', 'Hepatic artery and branches', 'artery', .67),
      hra([697,698,699], 'Hepatik venler', 'Hepatic veins', 'vein', .5),
      portal(.6),
    ],
    effects:[
      { group:0, color:'#b46743', strength:.82 },
      { group:2, color:'#bf8e42', strength:.93 },
    ],
    // Same right hepatic vein and direction at both phases. Only the
    // illustrative LDL signal changes, not the vessel calibre or flow rate.
    paths:(['normal','case'] as const).map(state=>route([
      [-80,1175.5,-102.8],[-71,1182.6,-101.4],[-59,1188.3,-100.6],[-47,1189.6,-102.3],
      [-35,1188.7,-103],[-23,1187.4,-101],[-14,1186.3,-98],
    ],1.62,state==='case'?'#ce8626':'#416486',state)),
    note:[
      'Hepatositlerin reseptörlerle aldığı LDL azalınca kanda daha çok LDL kalır. Arkadan görünümde hepatik venlerdeki renk, dolaşımda kalan LDL’yi temsil eder. Reseptörler mikroskobiktir.',
      'When receptor-mediated uptake by hepatocytes falls, more LDL remains in blood. In this posterior view, the color in the hepatic veins represents circulating LDL. Receptors are microscopic.',
    ],
    source:'https://medlineplus.gov/genetics/gene/ldlr/',
  },
  'slow-transit-constipation': {
    body:'female', kind:'function', focus:1, eye:[.08,.11,1], zoom:1.04,
    groups:[
      caecum(.23),
      hra([519], 'Çıkan kolon', 'Ascending colon', 'organ', .26),
      hra([518], 'Transvers kolon', 'Transverse colon', 'organ', .25),
      descending(.24), sigmoid(.24), rectum(.46),
    ],
    effects:[
      { group:0, color:'#ce9756', strength:.74 },
      { group:1, color:'#c88937', strength:.94 },
      { group:2, center:mm(-68,1027,-45), radius:mm(86,87,104), color:'#dfaa5e', strength:.95 },
    ],
    paths:[route(colon,3.6,'#477974','normal'),route(colon.slice(0,11),3.6,'#975612','case')],
    note:[
      'İtici kasılmalar seyrekleştiğinde içerik aynı sürede daha kısa yol alır. İz, çekumdan başlayarak bu mesafeyi gösterir. Kolonda sabit bir tıkaç yoktur.',
      'With fewer propulsive contractions, contents travel a shorter distance in the same time. The trace shows this distance from the cecum. There is no fixed blockage.',
    ],
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC10819559/',
  },
  'acute-appendicitis': {
    body:'female', kind:'change', focus:0, eye:[-.63,-.08,1], zoom:1.06,
    groups:[
      hra([520], 'Apendiks', 'Vermiform appendix', 'organ', .39),
      caecum(.32), terminal(.57), valve(),
    ],
    // The appendix opens below the valve. Taper oedema to zero before
    // reaching the cecal attachment, keeping the ileal inlet unchanged.
    effects:[
      { group:0, color:'#b1262a', strength:.98 },
      { group:0, center:mm(-74.8,885.8,-16.5), radius:mm(17,11,14), scale:[.43,.14,.24], color:'#ce3027', strength:.85 },
      { group:0, center:mm(-71.3,881,-12), radius:mm(10,9,10), scale:[.16,.16,.15], color:'#962235', strength:.8 },
    ],
    nodules:[{center:mm(-78.1,893,-23.2),radius:mm(1.92,2.45,2.18),color:'#744626'}],
    paths:[route([[-72,883,-13.6],[-74,886,-17.1],[-77,890,-21.6],[-78.1,893,-23.2],[-79,896,-24.5],[-80,900,-25.8]],.85,'#708248','normal')],
    note:[
      'Bu örnekte bir fekalit apendiksin çekuma boşalmasını engeller. Kör uca doğru duvar şişer ve iltihaplanır. Daha yukarıdaki ileoçekal geçiş açıktır.',
      'Here an appendicolith blocks drainage into the cecum. The wall swells and becomes inflamed toward the blind tip. The ileocecal passage above remains open.',
    ],
    source:'https://www.msdmanuals.com/professional/gastrointestinal-disorders/acute-abdomen-and-surgical-gastroenterology/appendicitis',
  },
  'colorectal-adenocarcinoma': {
    body:'female', kind:'location', focus:0, eye:[-.52,.22,1], zoom:1.05,
    groups:[sigmoid(.32), rectum(.61)],
    // At x=-30, y=864 the anterior mucosal surface lies at z=-19.7,
    // the serosal surface at z=-9.2. Seat the polyp on the luminal side.
    effects:[
      { group:0, center:mm(-30,864,-19.7), radius:mm(21,22,20), color:'#9a203a', strength:.98 },
    ],
    nodules:[{center:mm(-30,864,-24),radius:mm(6.5,7.5,5.3),color:'#a32240'}],
    note:[
      'Sigmoid kolondaki polip lümene uzanır. Bu örnekte tümör mukozanın ince kas tabakasını aşarak submukozaya girer. İnvazyon derinliği ancak histolojik kesitte ayırt edilir.',
      'A sigmoid polyp projects into the lumen. In this example the tumor crosses the muscularis mucosae into the submucosa. Invasion depth is resolved on a histologic section.',
    ],
    source:'https://www.cancer.gov/types/colorectal/hp/colon-treatment-pdq',
  },
  'viral-gastroenteritis': {
    body:'female', kind:'function', focus:0, eye:[.03,.12,1],
    groups:[
      hra([512], 'Jejunum', 'Jejunum', 'organ', .24),
      duodenum(.48),
    ],
    effects:[
      { group:0, center:mm(-10,1011,-32), radius:mm(60,38,43), color:'#4b939f', strength:.92 },
      { group:0, center:mm(21,978,-28), radius:mm(72,31,36), color:'#519baf', strength:.87 },
    ],
    paths:[
      // Distal fluid movement along the same proximal jejunal loops.
      route([
        [12,1031,-30.3],[8.6,1025.1,-27.7],[4.6,1016.3,-27.1],[-3.4,1006,-28.8],
        [-13,1003,-30.6],[-20.7,1004.5,-34.1],[-26.4,1014,-39],[-30.4,1021.4,-43.2],
        [-35.1,1021.9,-46.7],[-42.6,1014.8,-49.6],[-47.3,1006.8,-53],[-46.5,997.5,-57.4],
        [-40.2,986.4,-54.3],[-30.3,980.9,-45.4],[-18.4,978,-36.5],[-3.1,976.9,-25.5],
        [6.5,977.5,-23.5],[16.1,979.1,-27],[28.6,981.6,-32.3],[40,984.4,-33.6],
        [52.1,984.3,-32],[64.4,982.5,-30],[72,986.9,-33.6],[69.9,996.6,-41.2],
        [62.6,1008.2,-51.3],[55.6,1017.3,-56.4],
      ],2.45,'#236c99','case'),
      // Short paths end at the mucosal boundary, not outside the gut.
      ...([
        [[6,1019,-27],[16.2,1019,-27]],
        [[-2,1010,-28],[-12.18,1010,-28]],
        [[-26,1014,-37],[-32.5,1014,-37]],
        [[-34,1020,-46],[-45.5,1020,-46]],
      ] as Point[][]).flatMap(pair=>[
        route(pair,1.15,'#538378','normal'), route([...pair].reverse(),1.15,'#236c99','case'),
      ]),
    ],
    note:[
      'Bu norovirüs örneğinde ince bağırsakta emilim azalır, lümene sıvı geçişi artar. Kısa izler net su hareketini, uzun iz sıvının ilerleyişini gösterir. Villuslar bu ölçekte seçilemez.',
      'In this norovirus example, absorption falls and more fluid enters the small bowel lumen. Short traces show net water movement and the long trace follows fluid downstream. Villi are microscopic.',
    ],
    source:'https://pubmed.ncbi.nlm.nih.gov/19036950/',
  },
  'neonatal-jaundice': {
    body:'female', kind:'function', focus:0, eye:[.33,-.88,1],
    groups:[
      liver(.24), portal(.59), hepaticDucts(.7),
      hra([503,501], 'Koledok ve hepatopankreatik ampulla', 'Common bile duct and hepatopancreatic ampulla', 'duct', .62),
      hra([527,505], 'Safra kesesi ve sistik kanal', 'Gallbladder and cystic duct', 'duct', .61),
    ],
    // Highlight bilirubin in blood, never a yellow liver or obstructed duct.
    effects:[
      { group:1, color:'#c68d32', strength:.94 },
      { group:0, color:'#a6624b', strength:.48 },
    ],
    paths:[
      route(inflow,1.94,'#4c6b99','normal'), route(inflow,1.94,'#c18c24','case'),
      route([[-13,1135.9,-51.5],[-19,1129.1,-57],[-25,1123.4,-61.3],[-31,1120.3,-65.3],...bile],.42,'#64873f'),
    ],
    note:[
      'Erişkin atlası kan ve safra yollarını gösterir. Yenidoğanda geçici konjugasyon yetersizliği kanda indirekt bilirubini artırabilir. Fizyolojik örnekte safra yolları açıktır.',
      'An adult atlas shows the blood and bile pathways. Temporarily limited conjugation in newborns can raise blood levels of unconjugated bilirubin. Bile ducts remain open in this physiologic example.',
    ],
    source:'https://www.msdmanuals.com/professional/pediatrics/metabolic-electrolyte-and-toxic-disorders-in-neonates/neonatal-hyperbilirubinemia',
  },
};
