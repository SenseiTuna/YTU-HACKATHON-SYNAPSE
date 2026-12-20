export const seconds=18;
export const chapters=[0,.25,.435,.705];
export const positions={
  auto:0,gland:.016,lobule:.086,duct:.142,epithelium:.27,myo:.344,membrane:.406,
  dcis:.626,stroma:.798,lymph:.899,invasion:1,
};

export function smooth(t,a,b) {
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return u*u*(3-2*u);
}

export function frameAt(t) {
  const chapter=chapters.findLastIndex(start=>t>=start);
  const focus=t<.054?'gland':t<.114?'lobule':t<.235?'duct':t<.312?'epithelium':
    t<.377?'myo':t<.435?'membrane':t<.705?'dcis':t<.829?'stroma':t<.926?'lymph':'invasion';
  return {
    t,chapter,focus,open:1,depot:t<.114?focus:'duct',
    approach:smooth(t,.096,.211),reveal:smooth(t,.156,.239),
    proliferation:smooth(t,.402,.586),exchange:smooth(t,.655,.705),
    spread:.36+.64*smooth(t,.705,.859),drainage:smooth(t,.78,.863),
  };
}

export const tr={
  title:'İnvaziv meme karsinomu',
  description:'Süt kanalı içinde sınırlı bir odakla stromaya uzanan invaziv örneği karşılaştırın.',
  ref:'Referans',case:'Vaka',pair:'Karşılaştır',view:'Görünüm',depot:'Yapı',auto:'Başlangıç',
  glandName:'Meme bezi',lobuleName:'Lobül',ductName:'Süt kanalı',epithelialName:'Lüminal epitel',myoName:'Miyoepitel',
  membraneName:'Bazal membran',dcisName:'İn situ odak',stromaName:'Stroma',lymphName:'Lenf damarı',invasionName:'İnvaziv odak',
  map:'Meme bezi',layers:'Kanal duvarı',inside:'İn situ',outside:'İnvazyon',
  glass:'Saydamlık',labels:'Etiket',color:'Renk',play:'Oynat',pause:'Duraklat',restart:'Başa al',
  language:'English',phases:'Evre',timeline:'Zaman',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  plate:'Meme bezi ve süt kanalının enine kesiti',loading:'Kanal kesitleri hazırlanıyor…',
  fail:'3B görünüm açılamadı. WebGL desteğini kontrol edin.',
  scales:[['Bez kesiti','Bez kesiti'],['İki hücre sırası','İki hücre sırası'],['Açık lümen','İn situ odak'],['Kesintisiz sınır','İnvaziv örnek']],
  gland:['Glandula mammaria (meme bezi)','Kesitte meme başı solda, göğüs duvarı sağda. Bez dokusunun içindeki dallanmış süt kanallarını izleyin.'],
  lobule:['Lobulus glandulae mammariae (meme lobülü)','Küme hâlindeki küçük salgı birimleri lobülleri oluşturur. Her lobül ince bir uç kanala açılır.'],
  duct:['Ductus lactifer (süt kanalı)','Halka, büyütülecek kanalı gösterir. Enine kesitte ortadaki boşluk kanalın lümenidir.'],
  epithelium:['Epithelium (lüminal epitel)','İç sırada, lümene bakan düzenli epitel hücreleri bulunur. Yuvarlak çekirdeklerini izleyin.'],
  myo:['Myoepithelium (miyoepitel)','Dış sıradaki ince, uzun miyoepitel hücreleri lüminal epitel ile bazal membran arasında uzanır.'],
  membrane:['Membrana basalis (bazal membran)','İki hücre sırasını dıştan saran ince, kesintisiz çizgi kanalı çevresindeki bağ dokusundan ayırır.'],
  dcis:['Duktal karsinoma in situ (DKİS)','Atipik hücreler lümeni doldursa da bazal membranın içinde kalır. Sıradaki kesit ayrı bir invaziv örnektir.'],
  stroma:['Stroma (çevre bağ dokusu)','Bu ayrı örnekte miyoepitel ve bazal membran bir bölgede kesintiye uğrar. Hücre kümeleri sınırın dışındaki liflerin arasına uzanır.'],
  lymph:['Vas lymphaticum (lenf damarı)','Sağ üstteki ince duvarlı lenf damarının lümeni boş. Bu örnekte lenf damarına giriş veya lenf düğümü tutulumu gösterilmiyor.'],
  invasion:['Stromal invazyon','Kanalın sağ altındaki kesintiyi izleyin. Tümör hücrelerinin bazal membranı aşarak stromada kümeler oluşturması invazyonu gösterir.'],
  healthy:{
    dcis:['Kanal lümeni','Referansta lümen açık, iki hücre sırası düzenli ve bazal membran kesintisizdir.'],
    stroma:['Stroma (çevre bağ dokusu)','Bazal membranın dışındaki kollajen lifleri arasında normal bağ dokusu hücreleri görülür.'],
    invasion:['Membrana basalis (bazal membran)','Kesintisiz bazal membran, epitel hücreleri ile çevre stromayı ayırır.'],
  },
  energy:'İnvazyon hangi sınırda başlar?',factors:'Kesiti incele',
  boundary:'Sınır',patterns:'Örnekler',drainage:'Lenf yolu',
  texts:[
    'Lümenin doluluk derecesi tek başına invazyonu göstermez. Kanaldan çevre stromaya geçen tümör hücrelerini ve bu noktadaki bazal membran kesintisini birlikte arayın.',
    'Vaka panelinde önce kanal içinde sınırlı bir odak, ardından farklı bir invaziv kesit gösterilir. Her in situ lezyon invaziv kansere dönüşmez.',
    'Meme lenfinin önemli bir bölümü koltuk altındaki lenf düğümlerine gider. Yerel stromal invazyon, lenf damarında veya düğümünde tümör bulunduğunu tek başına göstermez.',
  ],
  limit:'Hücre büyüklükleri ve hareketler görünürlüğü artırmak için düzenlenmiştir. Kesit değişimi bir hastanın klinik seyrini göstermez.',
  brain:'Süt kanallarını aç',r1:'DSÖ · Meme kanseri',r2:'NCI · İn situ odak',r3:'NCBI · Kanal duvarı',
  hint:'Halka seçili yapıyı izler. Sürükleyerek döndürün. İki parmakla veya tekerlekle yakınlaştırıp kaydırın.',
};

export const en={
  title:'Invasive breast carcinoma',
  description:'Compare an in situ focus in a milk duct with a separate sample of stromal invasion.',
  ref:'Reference',case:'Case',pair:'Compare',view:'View',depot:'Structure',auto:'Start',
  glandName:'Mammary gland',lobuleName:'Lobule',ductName:'Milk duct',epithelialName:'Luminal cells',myoName:'Myoepithelium',
  membraneName:'Basement membrane',dcisName:'In situ focus',stromaName:'Stroma',lymphName:'Lymphatic vessel',invasionName:'Invasive focus',
  map:'Gland',layers:'Duct wall',inside:'In situ',outside:'Invasion',
  glass:'Transparency',labels:'Labels',color:'Colour',play:'Play',pause:'Pause',restart:'Restart',
  language:'Türkçe',phases:'Phase',timeline:'Time',in:'Zoom in',out:'Zoom out',reset:'Reset view',
  plate:'Cross-sections of the mammary gland and milk duct',loading:'Preparing duct sections…',
  fail:'Unable to open the 3D view. Check WebGL support.',
  scales:[['Gland section','Gland section'],['Two cell layers','Two cell layers'],['Open lumen','In situ focus'],['Intact boundary','Invasive sample']],
  gland:['Glandula mammaria (mammary gland)','The nipple is on the left and chest wall on the right. Follow the branching ducts through the gland.'],
  lobule:['Lobulus glandulae mammariae (mammary lobule)','Clusters of small secretory units form lobules. Each lobule drains into a terminal duct.'],
  duct:['Ductus lactifer (milk duct)','The ring marks the duct to be magnified. The central space in the cross-section is the lumen.'],
  epithelium:['Epithelium (luminal epithelium)','The inner layer of epithelial cells faces the lumen. Look for a regular row of rounded nuclei.'],
  myo:['Myoepithelium (myoepithelial layer)','The slender outer layer of myoepithelial cells lies between the luminal cells and the basement membrane.'],
  membrane:['Membrana basalis (basement membrane)','The thin continuous line around both cell layers separates the duct from the surrounding connective tissue.'],
  dcis:['Ductal carcinoma in situ (DCIS)','Atypical cells fill the lumen but remain within the basement membrane. The next section is a separate invasive sample.'],
  stroma:['Stroma (surrounding connective tissue)','In this separate sample, the myoepithelial layer and basement membrane are interrupted. Cell clusters extend between the surrounding fibres.'],
  lymph:['Vas lymphaticum (lymphatic vessel)','The thin-walled vessel at upper right has an empty lumen. This sample shows no entry into a lymphatic vessel or involvement of lymph nodes.'],
  invasion:['Stromal invasion','Follow the gap at the lower right of the duct. Tumour cells have crossed the basement membrane and formed clusters in the stroma.'],
  healthy:{
    dcis:['Duct lumen','The reference shows an open lumen, two orderly cell layers and a continuous basement membrane.'],
    stroma:['Stroma (surrounding connective tissue)','Normal stromal cells lie among collagen fibres outside the basement membrane.'],
    invasion:['Membrana basalis (basement membrane)','The continuous basement membrane separates the epithelial cells from the surrounding stroma.'],
  },
  energy:'Which boundary defines invasion?',factors:'Explore the section',
  boundary:'Boundary',patterns:'Samples',drainage:'Lymphatic drainage',
  texts:[
    'Filling the lumen alone does not establish invasion. Look for tumour cells extending through a break in the basement membrane into the surrounding stroma.',
    'The case panel shows an in situ focus, then a separate invasive sample. Some in situ lesions never become invasive.',
    'Much of the lymph from the breast drains into axillary lymph nodes. Local invasion does not by itself establish spread into lymphatic vessels or nodes.',
  ],
  limit:'Cell sizes and movements are illustrative. The change of specimen does not represent one person’s clinical course.',
  brain:'View milk ducts in 3D',r1:'WHO · Breast cancer',r2:'NCI · DCIS',r3:'NCBI · Duct wall',
  hint:'The ring tracks the selected structure. Drag to rotate. Pinch or use the wheel to zoom, then drag to pan.',
};
