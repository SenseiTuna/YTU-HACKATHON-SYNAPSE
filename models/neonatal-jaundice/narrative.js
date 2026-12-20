export const seconds=18;
export const chapters=[0,.305,.544,.80];
export const positions={
  auto:0,liver:.014,erythrocyte:.16,heme:.231,sinusoid:.281,albumin:.378,
  bilirubin:.476,hepatocyte:.525,enzyme:.709,canal:.931,
};

export function smooth(t,a,b){
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return x*x*(3-2*x);
}

export function frameAt(t){
  const chapter=chapters.findLastIndex(v=>v<=t);
  const focus=t<.103?'liver':t<.203?'erythrocyte':t<.264?'heme':t<.305?'sinusoid':
    t<.427?'albumin':t<.51?'bilirubin':t<.544?'hepatocyte':t<.8?'enzyme':'canal';
  const source=1-smooth(t,.284,.451);
  const detail=smooth(t,.382,.555)*(1-smooth(t,.723,.936));
  return {
    t,chapter,focus,depot:focus,open:1,approach:smooth(t,.012,.107),
    reveal:smooth(t,.068,.14),settle:smooth(t,.116,.211),
    magnify:1+.434*source+.207*detail,
    centerX:-1.12*source+.256*detail,
    centerY:.687*source+.121*detail-.281*smooth(t,.686,.821)*(1-smooth(t,.82,.94)),
    load:smooth(t,.228,.548)*(1-smooth(t,.66,.965)),
    maturation:smooth(t,.566,.95),
  };
}

export const tr={
  title:'Yenidoğan sarılığı',description:'Zamanında doğmuş bir bebekte bilirubin neden geçici olarak birikir?',
  plate:'Karaciğer ve hepatosit kesitinde bilirubin taşınması. Kan sağa, safra sola akar.',
  ref:'Referans',case:'Fizyolojik örnek',pair:'Karşılaştır',part:'Yapı veya süreç',view:'Görünüm',auto:'Başlangıç',
  source:'Üretim',carrier:'Taşıma',process:'Konjugasyon',outflow:'Atılım',
  play:'Oynat',pause:'Duraklat',restart:'Başa al',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  glass:'Saydamlık',labels:'Etiket',color:'Renk',language:'English',timeline:'Zaman',phases:'Evre',
  loading:'Kesitler hazırlanıyor…',fail:'3B görünüm açılamadı. WebGL desteğini kontrol et.',
  scales:[['Olgun karaciğer','2. gün'],['Dengeli taşıma','2–3. günler'],['Hızlı konjugasyon','3–5. günler'],['Açık kanalikül','Sonraki günler']],
  terms:{
    liver:['Hepar (karaciğer)','Zamanında doğmuş bir bebekte ilk 24 saatten sonraki süreci olgun karaciğerle karşılaştır.'],
    erythrocyte:['Eritrosit (alyuvar)','Makrofaj eritrositi parçalar. Hem önce biliverdine, sonra bilirubine dönüşür.'],
    heme:['Hem yıkımı','Makrofaj eritrositi parçalar. Hem önce biliverdine, sonra bilirubine dönüşür.'],
    sinusoid:['Karaciğer sinüzoidi','Albümin konjuge olmayan bilirubini kanda taşır.'],
    albumin:['Albüminle taşınma','Üç loblu albümin, kıvrımlı bilirubin simgesini taşır. Yenidoğanda eritrosit dönüşümü daha fazla bilirubin üretir.'],
    bilirubin:['Konjuge olmayan bilirubin','Bilirubin albüminden ayrılıp hepatosite girer. Albümin hücre dışında kalır.'],
    hepatocyte:['Hepatosit (karaciğer hücresi)','Bilirubin albüminden ayrılıp hepatosite girer. Albümin hücre dışında kalır.'],
    enzyme:['Glukuronidasyon (UGT1A1)','Halkalar glukuronik asit eklenmesini gösterir. Yenidoğanda bu işlem üretime yetişemeyince kanda albümine bağlı bilirubin geçici olarak artar.'],
    canal:['Canaliculus bilifer (safra kanalikülü)','Konjuge bilirubin iki hepatosit arasındaki açık kanaliküle geçer. Karaciğerin işleme kapasitesi arttıkça kandaki birikim azalır.']
  },
  reference:{
    liver:'Olgun karaciğerde bilirubinin kandan safraya geçişini izle.',
    albumin:'Albümin konjuge olmayan bilirubini sinüzoidde taşır. Kıvrımlı simgeyi izle.',
    enzyme:'Olgun hepatositte UGT1A1, bilirubine glukuronik asit ekler. Bu örnekte üretim ve işleme dengededir.',
    canal:'Konjuge bilirubin iki hepatosit arasındaki kanaliküle geçer. Safra kanın ters yönünde akar.'
  },
  risk:'İlk 24 saatte sarılık acil değerlendirme gerektirir. Cilt rengi bilirubin düzeyini veya tedavi eşiğini göstermez.',
  more:'Günler ve simgeler nasıl okunur?',factors:'Örneğin kapsamı',days:'Günler',symbols:'Simgeler',safety:'Değerlendirme',
  texts:[
    'Örnek zamanında doğmuş bir bebeğin ikinci gününde başlar. Bilirubin genellikle 3–5. günlerde en yüksek düzeye ulaşır ve sonraki günlerde azalır. Referans olgun işleme kapasitesini gösterir.',
    'Üç lob albümini, kıvrımlı zincir bilirubini, eklenen altıgenler glukuronik asit kalıntılarını simgeler. Kısa iz seçilen bilirubinin hareketini gösterir. UGT1A1 düz endoplazmik retikulumda konjugasyonu sağlar.',
    'Sarılık şüphesinde bilirubin ölçümü ve klinik değerlendirme gerekir. Sonuç doğumdan sonra geçen saat, gebelik haftası ve ilgili riskler dikkate alınarak yorumlanır.'
  ],
  limit:'18 saniye anlatım süresidir. Parçacık sayısı, büyüklüğü ve hızı temsilîdir. Model ölçüm veya tedavi kararı sunmaz.',
  nice:'NICE CG98',nhs:'NHS',pathway:'Bilirubin metabolizması',anatomy:'Karaciğer mikroyapısı',
  hint:'Bir yapıya dokun veya listeden seç. Döndürmek için sürükle. Yakınlaştırdıktan sonra sürükleyerek kaydır.'
};

export const en={
  title:'Neonatal jaundice',description:'Why can bilirubin accumulate temporarily in a term newborn?',
  plate:'Liver and hepatocyte section showing bilirubin transport. Blood flows right and bile flows left.',
  ref:'Reference',case:'Physiological example',pair:'Compare',part:'Structure or process',view:'View',auto:'Start',
  source:'Production',carrier:'Transport',process:'Conjugation',outflow:'Excretion',
  play:'Play',pause:'Pause',restart:'Restart',in:'Zoom in',out:'Zoom out',reset:'Reset view',
  glass:'Transparency',labels:'Labels',color:'Color',language:'Türkçe',timeline:'Time',phases:'Stage',
  loading:'Preparing sections…',fail:'The 3D view could not open. Check WebGL support.',
  scales:[['Mature liver','Day 2'],['Balanced transport','Days 2–3'],['Rapid conjugation','Days 3–5'],['Open canaliculus','Following days']],
  terms:{
    liver:['Hepar (liver)','Compare a term newborn after the first 24 hours with a mature liver.'],
    erythrocyte:['Erythrocyte (red blood cell)','A macrophage breaks down a red cell. Haem becomes biliverdin and then bilirubin.'],
    heme:['Haem breakdown','A macrophage breaks down a red cell. Haem becomes biliverdin and then bilirubin.'],
    sinusoid:['Hepatic sinusoid','Albumin carries unconjugated bilirubin in the blood.'],
    albumin:['Albumin transport','Three-lobed albumin carries the folded bilirubin symbol. Greater red cell turnover produces more bilirubin in the newborn.'],
    bilirubin:['Unconjugated bilirubin','Bilirubin separates from albumin and enters the hepatocyte. Albumin stays outside.'],
    hepatocyte:['Hepatocyte (liver cell)','Bilirubin separates from albumin and enters the hepatocyte. Albumin stays outside.'],
    enzyme:['Glucuronidation (UGT1A1)','Rings represent added glucuronic acid. In the newborn, production temporarily outpaces conjugation, so albumin-bound bilirubin builds up in blood.'],
    canal:['Canaliculus bilifer (bile canaliculus)','Conjugated bilirubin enters the open canaliculus between two hepatocytes. As processing capacity increases, less bilirubin remains in blood.']
  },
  reference:{
    liver:'Follow bilirubin from blood to bile in a mature liver.',
    albumin:'Albumin carries unconjugated bilirubin through the sinusoid. Follow the folded symbol.',
    enzyme:'In a mature hepatocyte UGT1A1 adds glucuronic acid to bilirubin. Processing keeps pace with production.',
    canal:'Conjugated bilirubin enters the canaliculus between hepatocytes. Bile flows in the opposite direction to blood.'
  },
  risk:'Jaundice in the first 24 hours needs urgent assessment. Skin colour cannot determine bilirubin levels or treatment thresholds.',
  more:'How do the days and symbols relate?',factors:'Scope of the example',days:'Days',symbols:'Symbols',safety:'Assessment',
  texts:[
    'This example starts on day two in a term newborn. Bilirubin commonly peaks on days 3–5 and falls over the following days. The reference represents mature processing capacity.',
    'Three lobes represent albumin, a folded chain represents bilirubin and added hexagons represent glucuronic acid residues. A short trail follows the selected bilirubin. UGT1A1 catalyses conjugation in the smooth endoplasmic reticulum.',
    'Suspected jaundice needs bilirubin measurement and clinical assessment. Interpretation depends on postnatal age in hours, gestational age and relevant risk factors.'
  ],
  limit:'The 18 seconds are playback time. Particle counts, sizes and speeds are illustrative. The model gives no measurements or treatment decisions.',
  nice:'NICE CG98',nhs:'NHS',pathway:'Bilirubin metabolism',anatomy:'Liver microstructure',
  hint:'Tap a structure or select it from the list. Drag to rotate. Zoom in and drag to pan.'
};
