export const seconds=16;
export const chapters=[0,.20,.40,.76];
export const positions={thyroid:.09,colloid:.24,epithelium:.33,lymphocytes:.54,loss:.73,feedback:1};

function smooth(t,a,b) {
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return u*u*(3-2*u);
}

export function frameAt(t) {
  const chapter=chapters.findLastIndex(start=>t>=start);
  const focus=t<.20?'thyroid':t<.30?'colloid':t<.40?'epithelium':
    t<.58?'lymphocytes':t<.76?'loss':'feedback';
  return {
    chapter,focus, open:smooth(t,0,.08), approach:smooth(t,.105,.155),
    reveal:smooth(t,.145,.20), depot:t<.082?'thyroid':'follicle',
    infiltration:smooth(t,.40,.615), loss:smooth(t,.55,.795),
    // Qualitative signal changes, not a patient time series or a physiological model.
    reducedOutput:smooth(t,.63,.82), strongerStimulus:smooth(t,.745,.93),
  };
}

export const tr={
  title:'Hashimoto tiroiditi ve hormon yanıtı',
  description:'Tiroid foliküllerindeki değişimle birlikte TSH ve serbest T4 yanıtını karşılaştırın.',
  ref:'Referans',case:'Vaka',pair:'Karşılaştır',view:'Görünüm',depot:'Yapı',auto:'Başlangıç',
  neck:'Tiroid bezi',core:'Kolloid',wall:'Folikül epiteli',immune:'Lenfositler',damage:'Folikül kaybı',loop:'Hipofiz yanıtı',
  section:'Tiroid',stores:'Folikül',sample:'İltihap',growth:'Yanıt',
  glass:'Saydamlık',labels:'Etiket',color:'Renk',play:'Oynat',pause:'Duraklat',restart:'Başa al',
  language:'English',phases:'Evre',timeline:'Zaman',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  plate:'Tiroid, folikül kesiti ve hipofiz uyarısı',loading:'Tiroid kesiti hazırlanıyor…',
  fail:'3B görünüm başlatılamadı. Atlas içindeki sessiz kaydı açabilirsin.',
  macro:'Önden görünüm',micro:'Folikül kesiti',stable:'TSH ve sT4 normal',low:'sT4 düşük',high:'TSH yüksek, sT4 düşük',
  thyroid:['Glandula thyroidea (tiroid bezi)','İki lob soluk borusunun yanlarında uzanır. Öndeki dar köprü lobları birleştirir. Halka, yakından inceleyeceğimiz alanı gösterir.'],
  colloid:['Folliculus thyroideus (tiroid folikülü)','Folikülün ortasında kolloid bulunur. Burada depolanan tiroglobulin, tiroid hormonlarının yapımında kullanılır.'],
  epithelium:['Folikül epiteli','Kolloidi çevreleyen tek sıra hücreyi izle. Hipofizden gelen TSH bu hücreleri hormon üretip salgılamaları için uyarır.'],
  lymphocytes:['Lenfositler','Vakada küçük, yuvarlak bağışıklık hücreleri foliküller arasında birikiyor. Bu süreç uzun süre devam edebilir.'],
  loss:['İşlevsel folikül kaybı','Süren iltihap bazı foliküllerin epitelini bozar. İşlev gören doku azaldıkça bezin hormon üretme kapasitesi düşebilir.'],
  feedback:['Hypophysis (hipofiz) ve tiroid','Serbest T4 azalınca hipofiz üzerindeki baskı hafifler. Hipofiz daha fazla TSH salgılar. Bu evrede tiroid artan uyarıya yeterli yanıt veremez.'],
  healthy:['Sağlıklı referans','Folikül yapısı ve hormon dengesi korunuyor. İki örneği yan yana görmek için Karşılaştır seçeneğini kullan.'],
  energy:'TSH ve serbest T4 nasıl okunur?',factors:'Geri bildirim',biology:'Hipofiz',environment:'Tiroid',social:'Evreler',
  texts:[
    'Üstte hipofiz, altta tiroid yer alıyor. Aşağı inen yuvarlaklar hipofizin tiroidi uyarıcı hormonunu (TSH) temsil eder. Kandaki tiroid hormonu azaldığında hipofiz daha fazla TSH salgılayabilir.',
    'Yukarı giden eşkenar dörtgenler tiroksinin (T4) geri bildirimini temsil eder. Serbest T4 (sT4), kandaki proteinlere bağlı olmayan kısımdır. Bu örnekte işlevsel folikül kaybı nedeniyle sT4 düşer.',
    'Hashimoto tiroiditinde tiroid işlevi uzun süre normal kalabilir. TSH yüksekken sT4 normalse subklinik, sT4 düşükse belirgin primer hipotiroidi örüntüsü görülür. Burada ikinci evre örnekleniyor.',
  ],
  limit:'Şema hormonların kan yoluyla etkileşimini sadeleştirir. Hareket hızı ve simge sayısı laboratuvar ölçümü değildir. Zaman hızlandırılmıştır.',
  brain:'Hipofizi 3B aç',r1:'Endotext',r2:'Tiroid testleri',r3:'Hashimoto tiroiditi',
  hint:'Şemada yuvarlaklar TSH uyarısını, eşkenar dörtgenler T4 geri bildirimini gösterir. Döndürmek veya kaydırmak için sürükle. İki parmakla ya da tekerlekle yakınlaştır.',
};
export const en={
  title:'Hashimoto’s disease and the hormone response',
  description:'Compare thyroid follicle changes with the TSH and free T4 response.',
  ref:'Reference',case:'Case',pair:'Compare',view:'View',depot:'Structure',auto:'Start',
  neck:'Thyroid gland',core:'Colloid',wall:'Follicular epithelium',immune:'Lymphocytes',damage:'Follicle loss',loop:'Pituitary response',
  section:'Thyroid',stores:'Follicle',sample:'Inflammation',growth:'Response',
  glass:'Transparency',labels:'Labels',color:'Color',play:'Play',pause:'Pause',restart:'Restart',
  language:'Türkçe',phases:'Stage',timeline:'Time',in:'Zoom in',out:'Zoom out',reset:'Reset view',
  plate:'Thyroid, follicle section and pituitary stimulation',loading:'Preparing the thyroid section…',
  fail:'3D view unavailable. Open the silent recording in the atlas.',
  macro:'Anterior view',micro:'Follicle section',stable:'Normal TSH and FT4',low:'Low FT4',high:'High TSH, low FT4',
  thyroid:['Glandula thyroidea (thyroid gland)','The lobes lie on either side of the trachea. A narrow isthmus joins them at the front. The ring marks the sampling site.'],
  colloid:['Folliculus thyroideus (thyroid follicle)','The centre of each follicle contains colloid. The thyroid uses thyroglobulin stored here to make thyroid hormones.'],
  epithelium:['Follicular epithelium','A single layer of cells surrounds the colloid. TSH from the pituitary stimulates these cells to produce and release hormones.'],
  lymphocytes:['Lymphocytes','Small, round immune cells accumulate between follicles in the case. Inflammation can persist for a long time.'],
  loss:['Loss of functional follicles','Persistent inflammation damages the lining of some follicles. As functioning tissue is lost, the gland may produce less hormone.'],
  feedback:['Hypophysis (pituitary gland) and thyroid','Lower free T4 weakens negative feedback. The pituitary releases more TSH, but the thyroid cannot respond sufficiently at this stage.'],
  healthy:['Healthy reference','The follicles and the hormone balance remain stable. Select Compare to see both examples side by side.'],
  energy:'How do TSH and free T4 relate?',factors:'Feedback',biology:'Pituitary',environment:'Thyroid',social:'Stages',
  texts:[
    'The pituitary is at the top and the thyroid below. Descending circles represent thyroid-stimulating hormone (TSH). The pituitary can release more TSH as circulating thyroid hormone levels fall.',
    'Ascending diamonds represent feedback from thyroxine (T4). Free T4 (FT4) is the fraction that is not bound to proteins in the blood. In this example, FT4 falls as functional follicles are lost.',
    'Thyroid function may remain normal for years in Hashimoto’s disease. High TSH with normal FT4 suggests subclinical hypothyroidism. High TSH with low FT4 suggests overt primary hypothyroidism, as illustrated here.',
  ],
  limit:'The diagram simplifies how circulating hormones interact. Symbol counts and speeds are illustrative. The timeline is accelerated.',
  brain:'View the pituitary in 3D',r1:'Endotext',r2:'Thyroid tests',r3:'Hashimoto’s disease',
  hint:'Circles represent TSH stimulation and diamonds represent T4 feedback. Drag to rotate or pan. Pinch or use the mouse wheel to zoom.',
};
