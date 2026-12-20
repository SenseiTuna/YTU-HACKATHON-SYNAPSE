import {MathUtils} from 'three';
const ramp=MathUtils.smoothstep;
export const seconds=18;
export const chapters=[0,.18,.39,.82];
export const positions={hand:.065,nodes:.212,vein:.323,capillary:.422,fluid:.595,forearm:.77,fibrosis:1};
export const entry='capillary';
export const links=[
  '../../#anatomi?model=male&part=FJ2269&solo=1',
  'https://www.cancer.gov/about-cancer/treatment/side-effects/lymphedema/lymphedema-hp-pdq',
  'https://www.cancer.gov/about-cancer/treatment/side-effects/lymphedema',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC9980573/',
];

export function frameAt(t) {
  const chapter=chapters.findLastIndex(x=>t>=x);
  const focus=t<.18?'hand':t<.27?'nodes':t<.39?'vein':t<.474?'capillary':
    t<.69?'fluid':t<.82?'forearm':'fibrosis';
  const approach=ramp(t,.328,.38)-ramp(t,.681,.724)+ramp(t,.786,.828);
  const reveal=ramp(t,.351,.39)-ramp(t,.65,.694)+ramp(t,.801,.84);
  return {t,open:1,chapter,focus,approach,reveal,depot:approach?'forearm':focus,
    drainage:ramp(t,.18,.34),edema:ramp(t,.42,.669),fibrosis:ramp(t,.86,.972)};
}

export const tr={
  title:'Sekonder üst ekstremite lenfödemi',description:'Koltuk altı cerrahisi sonrası koldaki lenf akışını ve doku değişimlerini incele.',
  plate:'Sağ el sırtı, koltuk altı ve önkolun enine kesiti',phases:['Akış','Cerrahi','Ödem','Geç dönem'],
  scales:[['El sırtı → aksilla','El sırtı → aksilla'],['Yollar korunmuş','Azalan drenaj'],['Dengeli drenaj','Doku sıvısı artıyor'],['Deri altı doku','Olası geç değişim']],
  labels:{
    hand:['El sırtı','Vasa lymphatica (lenf damarları)','Sağ el sırtından koltuk altına doğru yuvarlak işaretleri izle. Bunlar lenf akışını, uzun işaretler kan akışını temsil eder.'],
    nodes:['Lenf düğümleri','Nodi lymphoidei axillares (koltuk altı lenf düğümleri)','Bu örnekte cerrahi sırasında bazı düğümler çıkarılıyor. Bağlantılı lenf yolları kesintiye uğruyor ve kalan yolların taşıma kapasitesi yetersiz kalıyor.','Yüzeyel lenf damarları kol boyunca ilerleyerek sıvıyı koltuk altındaki düğümlere taşır.'],
    vein:['Aksiller ven','Vena axillaris (koltuk altı toplardamarı)','Toplardamardaki uzun işaretler kalbe, atardamardakiler dirseğe doğru ilerliyor. Toplardamar açık olsa da lenf yollarının yükünü bütünüyle üstlenemez.','Kan açık toplardamardan kalbe doğru akarken lenf ayrı bir damar ağıyla taşınır.'],
    capillary:['Lenf kılcalı','Vasa lymphocapillaria (lenf kılcalları)','Önkolun enine kesitinde dıştaki yağ lobülleri arasına bak. Ucu kapalı ince lenf damarı doku sıvısını toplar. Noktaların ilerleyişi yavaşladı.','Yağ lobülleri arasındaki kılcal lenf damarına katılan sıvıyı izle. Bu küçük damar görünür olması için büyütüldü.'],
    fluid:['Doku sıvısı','Tela subcutanea (deri altı doku)','Damarların dışında biriken sıvı, yağ lobüllerinin arasını açıyor. Dış çevre genişlerken önkolun iki kemiği aynı boyutta kalıyor.','Dokuya geçen sıvı lenf yollarıyla uzaklaştırılıyor. Yağ lobülleri birbirine yakın duruyor.'],
    forearm:['Önkol','Antebrachium (önkol) ve el sırtı','Şişlik, akışın aksadığı yerden uzakta da görülebilir. Önkol ve el sırtının dış hatlarını başlangıçla karşılaştır.','Drenaj dengede kaldığı için el sırtı ve önkolun dış hatlarında belirgin değişiklik görülmüyor.'],
    fibrosis:['Fibrozis','Dermis (deri tabakası) ve deri altı doku','Zaman ilerledi. Lenfödem uzun sürerse kollajen birikimiyle doku sertleşebilir. Örülen açık renkli lifler olası fibrozisi gösteriyor.','Aynı kesitteki ince bağ dokusu korunuyor. Ek lif birikimi veya şişlik görülmüyor.'],
  },
  energy:'Toplardamar açıkken kol neden şişebilir?',topics:['Drenaj','Dağılım','Süreç'],
  texts:[
    'Lenf damarları dokular arasındaki fazla sıvıyı ve proteinleri dolaşıma geri taşır. Koltuk altı cerrahisi veya radyoterapi bu ağın taşıma kapasitesini azaltabilir.',
    'El ve önkoldan gelen lenfin izlediği yol koltuk altından geçer. Bu nedenle akıştaki bir aksama, daha uzaktaki dokularda dolgunluk ve ağırlık hissiyle kendini gösterebilir.',
    'Şişlik erken dönemde yumuşak olabilir. Uzun süren lenfödemde inflamasyon, yağ dokusunda artış ve fibrozis gelişebilir. Her ameliyattan sonra lenfödem gelişmez ve her vaka bu evreye ilerlemez.',
  ],
  limit:'Zaman hızlandırıldı. Akış işaretleri, kılcallar ve lifler şematiktir. Kesit boyutu ve hızlar klinik ölçüm vermez.',
  brain:'Aksiller veni 3B aç',r1:'NCI klinik özeti',r2:'NCI hasta rehberi',r3:'Doku değişimleri',
};
export const en={
  title:'Secondary upper limb lymphoedema',description:'Explore lymph drainage and tissue changes in the arm after axillary surgery.',
  plate:'Back of the right hand, axilla and forearm cross-section',phases:['Flow','Surgery','Oedema','Later stage'],
  scales:[['Hand → axilla','Hand → axilla'],['Intact pathways','Reduced drainage'],['Balanced drainage','Fluid accumulates'],['Subcutaneous tissue','Possible late change']],
  labels:{
    hand:['Back of hand','Vasa lymphatica (lymphatic vessels)','Follow the round tracers from the back of the right hand to the armpit. They represent lymph flow. Elongated tracers represent blood flow.'],
    nodes:['Lymph nodes','Nodi lymphoidei axillares (axillary lymph nodes)','In this example, surgery removes some nodes and disrupts connected lymph vessels. The remaining pathways cannot carry the full load.','Superficial lymphatic vessels carry fluid along the arm to nodes in the armpit.'],
    vein:['Axillary vein','Vena axillaris (axillary vein)','Elongated tracers move towards the heart in the vein and towards the elbow in the artery. The vein remains open but cannot fully compensate for impaired lymph drainage.','Blood continues to flow towards the heart through the open vein. Lymph travels in a separate network.'],
    capillary:['Lymph capillary','Vasa lymphocapillaria (lymphatic capillaries)','Look between the fat lobules near the edge of the forearm cross-section. A blind-ended lymphatic vessel collects tissue fluid. The tracers have slowed.','Follow the fluid entering the lymphatic capillary between fat lobules. This small vessel is enlarged for visibility.'],
    fluid:['Tissue fluid','Tela subcutanea (subcutaneous tissue)','Fluid accumulating outside the vessels separates the fat lobules. The outer contour expands while both forearm bones stay the same size.','Lymph drainage clears excess tissue fluid. The fat lobules remain close together.'],
    forearm:['Forearm','Antebrachium (forearm) and back of hand','Swelling can appear some distance from the disrupted vessels. Compare the contours of the forearm and hand with the first frame.','With balanced drainage, the contours of the hand and forearm stay much the same.'],
    fibrosis:['Fibrosis','Dermis and subcutaneous tissue','Time has advanced. Persistent lymphoedema may lead to collagen deposition and tissue hardening. The pale woven strands represent possible fibrosis.','The thin connective tissue framework remains stable. There is no additional fibre deposition or swelling.'],
  },
  energy:'Why might an arm swell despite an open vein?',topics:['Drainage','Distribution','Progression'],
  texts:[
    'Lymphatic vessels return excess fluid and proteins from the spaces between cells to the circulation. Axillary surgery or radiotherapy can reduce the capacity of this network.',
    'Lymph from the hand and forearm passes through the armpit. A disruption there can produce a feeling of fullness or heaviness farther down the arm.',
    'Early swelling may feel soft. Persistent lymphoedema can lead to inflammation, fat deposition and fibrosis. Many people never develop lymphoedema after surgery, and progression varies.',
  ],
  limit:'Time is compressed. Tracers, capillaries and fibres are schematic. Sizes and speeds do not represent clinical measurements.',
  brain:'View axillary vein in 3D',r1:'NCI clinical summary',r2:'NCI patient guide',r3:'Tissue changes',
};
