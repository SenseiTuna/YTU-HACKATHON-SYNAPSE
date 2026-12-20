export const seconds=18;
export const chapters=[0,.25,.45,.70];
export const positions={uterus:0,endometrium:.14,rectum:.212,peritoneum:.269,pouch:.303,
  lesion:.382,flare:.585,ovary:.701,adhesion:1};

const smooth=(t,a,b)=>{
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return x*x*(3-2*x);
};

export function frameAt(t,enabled=true,requested){
  const chapter=chapters.findLastIndex(x=>x<=t);
  // The ancillary landmarks are deliberate stops, not brief flashes in autoplay.
  const landmark=['rectum','peritoneum','pouch'].includes(requested)&&t===positions[requested];
  const focus=landmark?requested:t<.116?'uterus':t<.25?'endometrium':
    t<.45?'lesion':t<.70?'flare':t<.79||!enabled?'ovary':'adhesion';
  // A separate later example, already tethered on a direct chapter jump.
  const adhesion=enabled&&chapter===3?1:0;
  const slide=smooth(t,.76,.819)-smooth(t,.827,.885)+smooth(t,.897,.975);
  return {focus,chapter,adhesion,enabled,slide,open:1,reveal:0,depot:'selected',approach:0,
    cavity:smooth(t,.015,.113)*(1-smooth(t,.16,.22)),
    approachSite:smooth(t,.178,.35),closeup:smooth(t,.395,.512)*(1-smooth(t,.629,.70)),
    flare:smooth(t,.422,.55)*(1-.76*smooth(t,.592,.697))};
}

export const tr={
  title:'Endometriozis',description:'Rahim iç tabakası ile peritondaki odağı aynı kesitte karşılaştır.',
  ref:'Referans',case:'Vaka',pair:'Karşılaştır',view:'Görünüm',depot:'Yapı',auto:'Başlangıç',
  cavity:'Kesit',site:'Odak',cycle:'Döngü',later:'Uzun vade',tether:'Yapışıklık',
  glass:'Saydamlık',labels:'Etiket',color:'Renk',play:'Oynat',pause:'Duraklat',restart:'Başa al',
  language:'English',phases:'Evre',timeline:'Zaman',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  plate:'Sagittal pelvis kesiti. Ön taraf solda, arka taraf sağda.',loading:'Kesit hazırlanıyor…',
  fail:'3B görüntü açılamadı. WebGL desteğini kontrol et.',
  scales:[['Ön solda, arka sağda','Ön solda, arka sağda'],['Periton yüzeyi','Yüzeyel odak'],
    ['Aynı bölge','Yerel inflamasyon'],['Serbest hareket','Sınırlı hareket']],
  off:'Yapışıklık kapalı',normal:'Peritoneum pelvis (pelvis peritonu)',
  clear:'Rahmin arkasındaki düzgün periton yüzeyini izle. Bu örnekte o bölgede odak yok.',
  mobile:'Aynı temsili itme sırasında over komşu yüzeye göre serbestçe yer değiştirir.',
  released:'Bantları kapattın. Aynı itmede overin ne kadar yer değiştirdiğini karşılaştır.',
  terms:{
    uterus:['Uterus (rahim)','Rahim, öndeki mesane ile arkadaki rektum arasında.'],
    endometrium:['Endometrium (rahim iç tabakası)','Açık renkli iç tabaka iki örnekte de rahim boşluğunu döşüyor.'],
    rectum:['Rectum (rektum)','Rahmin arkasındaki bağırsak bölümünü bul. İki organ arasında peritonun yaptığı dönüşü izle.'],
    peritoneum:['Peritoneum pelvis (pelvis peritonu)','İnce örtü rahmin dış yüzünden aşağı iner ve rektuma doğru döner.'],
    pouch:['Excavatio rectouterina (rektouterin çukur)','Rahmin arkasında, peritonun rektuma dönerken oluşturduğu girintiye bak. Burası Douglas çukurudur.'],
    lesion:['Yüzeyel peritoneal odak','Endometriuma benzeyen bu doku rahim boşluğunun dışında, rahmin arkasını örten peritonda.'],
    flare:['Döngü sırasında yerel değişim','Odak hormonal değişimlere yanıt verebilir. Kabarıklığın ve çevredeki küçük damarların belirginleşmesi olası inflamasyonu temsil ediyor.'],
    ovary:['Ovarium (yumurtalık)','İki örnekte de sağ yumurtalığa aynı temsili itme uygulanıyor.'],
    adhesion:['Yapışıklık ve sınırlı hareket','İnce bağ dokusu bantları overi rahmin arkasındaki peritona bağlıyor. Aynı itmede vakadaki over daha az yer değiştiriyor.']
  },
  energy:'Bu karşılaştırma neyi gösteriyor?',factors:'Klinik bağlam',
  location:'Konum',reaction:'İnflamasyon',motion:'Hareket',
  texts:[
    'Sağ yumurtalık ve tüp kesit düzleminin gerisinde kalır. Örnekteki odak periton yüzeyindedir. Endometriozisin nedeni kesin olarak bilinmiyor.',
    'Bazı odaklar döngüsel değişim gösterir. Odağın görünümü ve büyüklüğü ağrı şiddetini ölçmez.',
    'Yapışıklık zamanla gelişebilir. Her odakta oluşmaz. Hareket karşılaştırması temsili bir muayene manevrasıdır. Hareket azalması tek başına tanı koydurmaz.'
  ],
  limit:'Döngü ve uzun dönem örneği farklı zaman ölçeklerinde. Doku ayrıntıları, renkler ve yer değiştirme eğitim amacıyla vurgulandı.',
  brain:'DSÖ',r1:'Yüzeyel odaklar',r2:'Over hareketi',r3:'MSD Manual',
  hint:'Bir yapıya dokun veya listeden seç. Döndürmek için sürükle. Yakınlaştırdıktan sonra sürükleyerek kaydır.'
};

export const en={
  title:'Endometriosis',description:'Compare the uterine lining and a peritoneal lesion in the same section.',
  ref:'Reference',case:'Case',pair:'Compare',view:'View',depot:'Structure',auto:'Start',
  cavity:'Section',site:'Lesion',cycle:'Cycle',later:'Long term',tether:'Adhesion',
  glass:'Transparency',labels:'Labels',color:'Color',play:'Play',pause:'Pause',restart:'Restart',
  language:'Türkçe',phases:'Stage',timeline:'Time',in:'Zoom in',out:'Zoom out',reset:'Reset view',
  plate:'Sagittal pelvic section. Anterior on the left, posterior on the right.',loading:'Preparing the section…',
  fail:'Unable to open the 3D view. Check WebGL support.',
  scales:[['Anterior to the left','Anterior to the left'],['Peritoneal surface','Superficial lesion'],
    ['Same site','Local inflammation'],['Free movement','Limited movement']],
  off:'Adhesion off',normal:'Peritoneum pelvis (pelvic peritoneum)',
  clear:'Follow the smooth peritoneal surface behind the uterus. There is no lesion here in the reference.',
  mobile:'With the same simulated push, the ovary moves freely relative to the adjacent surface.',
  released:'The bands are hidden. Compare how far the ovary moves with the same push.',
  terms:{
    uterus:['Uterus (womb)','The uterus lies behind the bladder and in front of the rectum.'],
    endometrium:['Endometrium (uterine lining)','The pale layer lines the uterine cavity in both sections.'],
    rectum:['Rectum','Locate the bowel behind the uterus. Follow the peritoneal fold between the two organs.'],
    peritoneum:['Peritoneum pelvis (pelvic peritoneum)','The thin membrane descends over the back of the uterus and turns towards the rectum.'],
    pouch:['Excavatio rectouterina (pouch of Douglas)','Look behind the uterus for the recess where the peritoneum reflects onto the rectum.'],
    lesion:['Superficial peritoneal lesion','This endometrium-like tissue lies outside the uterine cavity, on the peritoneum covering the back of the uterus.'],
    flare:['Local change during the cycle','Lesions can respond to hormonal changes. Swelling and more prominent small vessels represent a possible inflammatory response.'],
    ovary:['Ovarium (ovary)','The same simulated push acts on the right ovary in each example.'],
    adhesion:['Adhesion and reduced mobility','Thin fibrous bands tether the ovary to the peritoneum behind the uterus. The ovary in the case moves less under the same push.']
  },
  energy:'What does this comparison show?',factors:'Clinical context',location:'Location',reaction:'Inflammation',motion:'Motion',
  texts:[
    'The right ovary and tube lie beyond the section plane. This lesion is on the peritoneal surface. The cause of endometriosis remains uncertain.',
    'Some lesions respond to the menstrual cycle. Lesion size and appearance do not measure pain severity.',
    'Adhesions may develop over time in some cases. Motion represents a simulated examination. Reduced mobility alone cannot establish a diagnosis.'
  ],
  limit:'The cycle and the long-term example use different time scales. Tissue detail, colors and displacement are emphasized for teaching.',
  brain:'WHO',r1:'Superficial lesions',r2:'Ovarian mobility',r3:'MSD Manual',
  hint:'Tap a structure or select it from the list. Drag to rotate. Pinch or use the wheel to zoom, then drag to pan.'
};
