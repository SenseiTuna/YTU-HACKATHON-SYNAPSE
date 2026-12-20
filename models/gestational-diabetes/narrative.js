export const seconds=18;
export const chapters=[0,.25,.56,.78];
export const positions={auto:0,placenta:.012,mother:.146,space:.28,villus:.37,capillary:.49,umbilical:.684,fetal:1};

export function smooth(t,a,b) {
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return x*x*(3-2*x);
}

export function frameAt(t) {
  const chapter=chapters.findLastIndex(x=>t>=x);
  const focus=t<.062?'placenta':t<.25?'mother':t<.325?'space':t<.412?'villus':
    t<.56?'capillary':t<.78?'umbilical':'fetal';
  return {
    chapter,focus,depot:focus,open:1,approach:0,reveal:0,
    maternal:smooth(t,.025,.121), close:smooth(t,.187,.292),
    follow:smooth(t,.496,.628), fetalZoom:smooth(t,.702,.837),
    load:smooth(t,.05,.19), response:smooth(t,.776,.919),detail:smooth(t,.844,.937),
  };
}

export const tr={
  title:'Gestasyonel diyabet ve plasenta',
  description:'Glikozun plasentadan geçişini ve fetüsün insülin yanıtını karşılaştırın.',
  ref:'Referans',case:'Vaka',pair:'Karşılaştır',view:'Görünüm',depot:'Yapı',auto:'Başlangıç',
  plateName:'Plasenta',maternalName:'Anne pankreası',spaceName:'İntervillöz aralık',villusName:'Koryon villusu',
  capillaryName:'Fetal kılcal damar',veinName:'Umbilikal ven',fetalName:'Fetüs pankreası',
  origin:'Anne',barrier:'Villus',cord:'Kordon',response:'Fetüs',
  glass:'Saydamlık',labels:'Etiket',color:'Renk',play:'Oynat',pause:'Duraklat',restart:'Başa al',
  language:'English',phases:'Evre',timeline:'Zaman',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  plate:'Plasenta kesiti, anne ve fetüs pankreası',loading:'Plasenta kesiti hazırlanıyor…',
  fail:'3B görünüm açılamadı. WebGL desteğini kontrol edin.',
  scales:[['İhtiyaç karşılanır','İnsülin yetersiz'],['Glikoz geçişi','Daha fazla glikoz'],
    ['Fetüse doğru','Fetüse doğru'],['Fetal insülin','Artmış fetal insülin']],
  placenta:['Placenta (plasenta)','Üstte anne pankreası, ortada plasenta kesiti, altta göbek kordonu ve fetüsün karın kesiti görülür.'],
  mother:['Pancreas (anne pankreası)','Gebelikte insülin ihtiyacı artar. Vakada salgılanan insülin bu ihtiyacı karşılayamaz ve anne kanında daha fazla glikoz kalır.'],
  space:['Spatium intervillosum (intervillöz aralık)','Anne kanı spiral arterlerden gelir ve villusların çevresinde akar. Yassı kan hücreleri villus duvarının dışında kalır.'],
  villus:['Villi chorionici (koryon villusları)','Anne kanı dallanan villusları çevreler. Glikoz (altıgen) sinsityotrofoblast ve fetal kılcal damar endotelini geçer. İki kan akımı ayrı kalır.'],
  capillary:['Vas capillare (fetal kılcal damar)','Vakada anne kanındaki yüksek glikoz düzeyi fetüse glikoz geçişini artırabilir. Anne insülini anne tarafında kalır.'],
  umbilical:['Vena umbilicalis (umbilikal ven)','Plasentadan dönen kan glikozu tek umbilikal venle fetüse taşır. İki umbilikal arter ise fetüsten plasentaya gider.'],
  fetal:['Pancreas (fetüs pankreası)','Vakada fetüsün kendi pankreası, artan glikoza daha fazla insülin salgılayarak yanıt verir. Çift halkaların nereden çıktığını izleyin.'],
  healthy:{
    mother:'Bu örnekte anne pankreası artan ihtiyacı karşılayacak kadar insülin salgılar. Kan glikozu dengede kalır.',
    capillary:'Glikoz villus yüzeyinden fetal kılcal damara geçer. Anne insülini anne tarafında kalır.',
    fetal:'Fetüs, kendisine ulaşan glikoza yanıt olarak kendi pankreasından insülin salgılar.',
  },
  energy:'Anne kanındaki glikoz fetüsü nasıl etkiler?',factors:'Mekanizma',
  need:'İnsülin ihtiyacı',exchange:'Geçiş',reading:'Simgeler',
  texts:[
    'Gebelikte hormonal değişiklikler annenin dokularını insüline daha az duyarlı hâle getirebilir. Pankreas salgısını yeterince artıramazsa kan glikozu yükselir.',
    'Glikoz, plasenta bariyerindeki taşıyıcılar aracılığıyla kolaylaştırılmış difüzyonla geçer. Fetüsün artan insülin salgısı bazı gebeliklerde büyümeyi hızlandırabilir.',
    'Altıgenler glikozu, çift halkalar insülini, ortası çökük diskler alyuvarları gösterir. Tek işaret halkası seçili yapıyı izler. Kordon karaciğer yönüne uzanır. Pankreasın yanındaki damar yerel dolaşımı gösterir.',
  ],
  limit:'Simgelerin sayısı, süre ve büyütme temsilîdir. Kesitler farklı ölçeklerdedir. Her iki panelde aynı anda aynı bölge gösterilir.',
  brain:'Pankreas gövdesini aç',r1:'CDC · Gestasyonel diyabet',r2:'NHS · Fetüsün yanıtı',r3:'NCBI · Plasental dolaşım',
  hint:'Altıgen glikozu, çift halka insülini gösterir. Sürükleyerek döndürün. İki parmakla veya tekerlekle yakınlaştırıp kaydırın.',
};

export const en={
  title:'Gestational diabetes and the placenta',
  description:'Compare placental glucose transfer and the fetal insulin response.',
  ref:'Reference',case:'Case',pair:'Compare',view:'View',depot:'Structure',auto:'Start',
  plateName:'Placenta',maternalName:'Maternal pancreas',spaceName:'Intervillous space',villusName:'Chorionic villus',
  capillaryName:'Fetal capillary',veinName:'Umbilical vein',fetalName:'Fetal pancreas',
  origin:'Mother',barrier:'Villus',cord:'Cord',response:'Fetus',
  glass:'Transparency',labels:'Labels',color:'Colour',play:'Play',pause:'Pause',restart:'Restart',
  language:'Türkçe',phases:'Phase',timeline:'Time',in:'Zoom in',out:'Zoom out',reset:'Reset view',
  plate:'Placental section with maternal and fetal pancreas',loading:'Preparing placental section…',
  fail:'Unable to open the 3D view. Check WebGL support.',
  scales:[['Demand met','Insufficient insulin'],['Glucose transfer','More glucose'],
    ['To the fetus','To the fetus'],['Fetal insulin','More fetal insulin']],
  placenta:['Placenta (placenta)','The maternal pancreas is above the placental section. The umbilical cord and a section of the fetal abdomen lie below it.'],
  mother:['Pancreas (maternal pancreas)','Pregnancy increases insulin demand. In the case, the pancreas cannot meet this demand and more glucose remains in maternal blood.'],
  space:['Spatium intervillosum (intervillous space)','Maternal blood flows from spiral arteries around the villi. The disc-shaped maternal blood cells stay outside the villus.'],
  villus:['Villi chorionici (chorionic villi)','Maternal blood bathes branching villi. Glucose (hexagons) crosses the syncytiotrophoblast and fetal capillary endothelium. The blood supplies remain separate.'],
  capillary:['Vas capillare (fetal capillary)','In the case, higher maternal blood glucose can increase glucose transfer to the fetus. Maternal insulin stays on the maternal side.'],
  umbilical:['Vena umbilicalis (umbilical vein)','A single umbilical vein carries glucose from the placenta to the fetus. Two umbilical arteries carry blood back to the placenta.'],
  fetal:['Pancreas (fetal pancreas)','In the case, the fetus responds to extra glucose by releasing more insulin from its own pancreas. Follow the paired rings back to their source.'],
  healthy:{
    mother:'The maternal pancreas produces enough insulin to meet the extra demand and maintain blood glucose levels.',
    capillary:'Glucose crosses the villus surface into the fetal capillary. Maternal insulin stays on the maternal side.',
    fetal:'The fetus responds to glucose by releasing insulin from its own pancreas.',
  },
  energy:'How can maternal glucose affect the fetus?',factors:'Mechanism',
  need:'Insulin demand',exchange:'Transfer',reading:'Symbols',
  texts:[
    'Hormonal changes during pregnancy may make maternal tissues less sensitive to insulin. If the pancreas cannot increase secretion enough, blood glucose rises.',
    'Transporters carry glucose across the placental barrier by facilitated diffusion. In some pregnancies, increased fetal insulin can accelerate growth.',
    'Hexagons represent glucose, paired rings insulin and dimpled discs red blood cells. A single ring tracks the selected structure. The cord leads towards the liver. The vessel near the pancreas illustrates local circulation.',
  ],
  limit:'Symbol counts, timing and magnification are illustrative. Sections use different scales. Both panels show the same region at the same time.',
  brain:'View pancreatic body',r1:'CDC · Gestational diabetes',r2:'NHS · Fetal response',r3:'NCBI · Placental circulation',
  hint:'Hexagons show glucose and paired rings show insulin. Drag to rotate. Pinch or use the wheel to zoom, then drag to pan.',
};
