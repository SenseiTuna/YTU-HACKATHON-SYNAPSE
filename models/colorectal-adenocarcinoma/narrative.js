export const seconds=18;
export const chapters=[0,.298,.509,.738];
export const positions={auto:0,sigmoid:.01,polyp:.194,crypt:.352,mucosa:.426,adenoma:.549,
  muscularis:.639,propria:.482,submucosa:.794,invasion:1};

export function smooth(t,a,b){
  const f=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return f*f*(3-2*f);
}
export function frameAt(t){
  // A direct jump to invasion shows the first gland below the boundary.
  // Continuous playback switches chapters at its initial contact instead.
  const chapter=t>=.695?3:chapters.findLastIndex(a=>a<=t);
  const focus=t<.11?'sigmoid':t<.298?'polyp':t<.398?'crypt':t<.453?'mucosa':
    t<.509?'propria':t<.605?'adenoma':t<.695?'muscularis':t<.831?'submucosa':'invasion';
  return {
    t,focus,chapter,depot:focus,open:1,approach:smooth(t,.071,.245),reveal:smooth(t,.227,.298),
    window:smooth(t,.04,.143),close:smooth(t,.093,.215),magnify:smooth(t,.527,.793),
  };
}

export const tr={
  title:'Kolorektal adenokarsinom',description:'Sigmoid kolonda mukoza ile sınırlı adenom ile submukozal invazyonu karşılaştır.',
  plate:'Sigmoid kolondan duvar kesitine geçiş. Lümen üstte, kalın kas tabakası altta.',
  ref:'Referans',case:'Vaka',pair:'Karşılaştır',part:'Yapı veya süreç',view:'Görünüm',auto:'Başlangıç',
  start:'Sigmoid',section:'Kesit',growth:'Adenom',spread:'İnvazyon',
  play:'Oynat',pause:'Duraklat',restart:'Başa al',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  glass:'Saydamlık',labels:'Etiket',color:'Renk',language:'English',timeline:'Zaman',phases:'Evre',
  loading:'Kesit hazırlanıyor…',fail:'3B görüntü açılamadı. WebGL desteğini kontrol et.',
  scales:[['Normal iç yüzey','Geniş tabanlı polip'],['Düzenli kriptler','Düzensiz bezler'],
    ['İnce kas tabakası','Mukoza ile sınırlı'],['Kesintisiz sınır','Submukozada bezler']],
  terms:{
    sigmoid:['Colon sigmoideum (sigmoid kolon)','Kıvrımlı kolonun ön duvarı açılırken aynı bölgeyi iki örnekte izle.'],
    polyp:['Adenomatöz polip','Lümene doğru yükselen polibin tabanından kesite geçiyoruz. Lümen açık.'],
    crypt:['Glandula intestinalis (bağırsak kripti)','Düz, yan yana dizili kriptlerle polipteki sık ve dallanan bezleri karşılaştır.'],
    mucosa:['Tunica mucosa (mukoza)','Mukozanın ince kas şeridini derindeki kalın kas tabakasıyla karşılaştır.'],
    adenoma:['Mukoza ile sınırlı adenom','Düzensiz bezler hâlâ ince kas tabakasının üstünde. Polibin yüksekliği invazyonu göstermez.'],
    muscularis:['Lamina muscularis mucosae (mukozanın kas tabakası)','Kriptlerin hemen altındaki ince kas şeridi mukozanın alt sınırıdır.'],
    propria:['Muscularis propria (derin kas tabakası)','Mukozanın ince kas şeridini derindeki kalın kas tabakasıyla karşılaştır.'],
    submucosa:['Tela submucosa (submukoza)','İnce kas şeridini aşan düzensiz bezler iki kas tabakası arasındaki bağ dokusuna giriyor.'],
    invasion:['Submukozal invazyon','Düzensiz bezler artık ince kas şeridinin altında. Derindeki kalın kas tabakası sağlam. Bu örnek yıllara yayılan olası bir ilerlemeyi gösteriyor.']
  },
  reference:{
    polyp:'Açılan pencerede kıvrımlar arasındaki normal mukoza yüzeyini izle.',
    crypt:'Yüzey epiteli aşağı doğru uzanır. Düzenli kriptlerin tabanları ince kas şeridinin üzerinde sonlanır.',
    adenoma:'Normal kriptler mukozada birbirine paralel sıralanır.',
    submucosa:'İki kas tabakası arasındaki bağ dokusunda damarlar bulunur. Normal kriptler buraya uzanmaz.',
    invasion:'İnce kas şeridi kesintisiz. Normal kriptler submukozaya geçmez.'
  },
  normal:'Normal kolon mukozası',
  more:'Adenom ile invazyon nasıl ayrılır?',factors:'Karşılaştırmanın sınırları',layers:'Katmanlar',course:'İlerleme',diagnosis:'Patoloji',
  texts:[
    'Lümen üstte. Epitel, lamina propria ve ince kas şeridi mukozayı oluşturur. İnce kas şeridi ile derindeki kalın muskularis propria arasında damarlı submukoza yer alır.',
    'Bazı adenomlar yıllar içinde kansere ilerleyebilir. Her polip kansere dönüşmez. Kolorektal kanserler farklı yollardan da gelişebilir.',
    'Bu örnekte düzensiz invaziv bezlere çevre bağ dokusunun lifli yanıtı eşlik eder. Patolog, yer değiştirmiş adenom bezlerini de ayırt etmek için örneği bütünüyle değerlendirir.'
  ],
  limit:'Duvar katmanları eğitim amacıyla büyütüldü. 18 saniye oynatma süresidir. Lümen açıklığı, polip boyutu ve duvar invazyonu ayrı bulgulardır.',
  who:'DSÖ',nci:'NCI',histology:'Kolon histolojisi',guide:'Patoloji kılavuzu',
  hint:'Bir yapıya dokun veya listeden seç. Döndürmek için sürükle. Yakınlaştırdıktan sonra sürükleyerek kaydır.'
};

export const en={
  title:'Colorectal adenocarcinoma',description:'Compare a mucosal adenoma of the sigmoid colon with submucosal invasion.',
  plate:'Sigmoid colon and wall section. The lumen is above and the thick muscle layer below.',
  ref:'Reference',case:'Case',pair:'Compare',part:'Structure or process',view:'View',auto:'Start',
  start:'Sigmoid',section:'Section',growth:'Adenoma',spread:'Invasion',
  play:'Play',pause:'Pause',restart:'Restart',in:'Zoom in',out:'Zoom out',reset:'Reset view',
  glass:'Transparency',labels:'Labels',color:'Color',language:'Türkçe',timeline:'Time',phases:'Stage',
  loading:'Preparing sections…',fail:'The 3D view could not open. Check WebGL support.',
  scales:[['Normal surface','Sessile polyp'],['Regular crypts','Irregular glands'],
    ['Thin muscle layer','Confined to mucosa'],['Intact boundary','Submucosal glands']],
  terms:{
    sigmoid:['Colon sigmoideum (sigmoid colon)','Follow the same site in each sample as the front wall of the sigmoid colon opens.'],
    polyp:['Adenomatous polyp','Follow the base of the polyp into the wall section. The lumen stays open.'],
    crypt:['Glandula intestinalis (intestinal crypt)','Compare straight, parallel crypts with the crowded, branching glands in the polyp.'],
    mucosa:['Tunica mucosa (mucosa)','Compare the thin muscle band of the mucosa with the deeper, thicker muscle layer.'],
    adenoma:['Adenoma confined to the mucosa','The abnormal glands remain above the thin muscle layer. Polyp height cannot establish invasion.'],
    muscularis:['Lamina muscularis mucosae (mucosal muscle)','The thin band beneath the crypts marks the deep boundary of the mucosa.'],
    propria:['Muscularis propria (deep muscle layer)','Compare the thin muscle band of the mucosa with the deeper, thicker muscle layer.'],
    submucosa:['Tela submucosa (submucosa)','Irregular glands cross the thin muscle band into the connective tissue between the two muscle layers.'],
    invasion:['Submucosal invasion','Irregular glands now lie below the thin muscle band. The deeper thick muscle remains intact. This is one possible progression over years.']
  },
  reference:{
    polyp:'Look for the normal mucosal surface between the folds.',
    crypt:'The surface epithelium dips into regular crypts, which end just above the thin muscle band.',
    adenoma:'Normal crypts lie parallel within the mucosa.',
    submucosa:'The connective tissue between the muscle layers contains vessels. Normal crypts end above this layer.',
    invasion:'The thin muscle band remains continuous. Normal crypts do not enter the submucosa.'
  },
  normal:'Normal colonic mucosa',
  more:'What separates an adenoma from invasion?',factors:'Scope of comparison',layers:'Layers',course:'Progression',diagnosis:'Pathology',
  texts:[
    'The lumen is at the top. The epithelium, lamina propria and thin muscle layer form the mucosa. The vascular submucosa lies between the thin muscle and the thicker, deeper muscularis propria.',
    'Some adenomas progress to cancer over years. Many polyps never become malignant. Other pathways also lead to colorectal cancer.',
    'In this example fibrous stroma surrounds the infiltrating glands. A pathologist examines the whole specimen to distinguish invasion from displaced adenomatous glands.'
  ],
  limit:'Wall layers are enlarged for teaching. The 18 seconds are playback time. Lumen patency, polyp size and depth of invasion are distinct findings.',
  who:'WHO',nci:'NCI',histology:'Colon histology',guide:'Pathology guidance',
  hint:'Tap a structure or select it from the list. Drag to rotate. Zoom in and drag to pan.'
};
