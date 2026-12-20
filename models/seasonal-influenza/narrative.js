export const seconds=18;
export const chapters=[0,.407,.67,.76];
export const positions={
  auto:0,nasopharynx:.064,trachea:.125,mucosa:.178,cilia:.307,mucus:.418,
  surface:.552,lamina:.654,response:.806,fever:.878,myalgia:.929,fatigue:1,
};

export function ease(x,a,b) {
  const u=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return u*u*(3-2*u);
}

export function frameAt(t) {
  const chapter=t<.22?0:t<.48?1:t<.74?2:3;
  const focus=t<.086?'nasopharynx':t<.153?'trachea':t<.231?'mucosa':t<.366?'cilia':
    t<.48?'mucus':t<.58?'surface':t<.686?'lamina':t<.858?'response':
      t<.906?'fever':t<.953?'myalgia':'fatigue';
  const reveal=ease(t,.184,.268)*(1-ease(t,.692,.776));
  const depot=t>=.153 && t<.784?'mucosa':focus;
  return {
    chapter,focus,depot,open:1,approach:0,reveal,t,time:t*seconds,
    settle:ease(t,0,.117),patch:ease(t,.48,.587),swelling:ease(t,.55,.674),
    withdraw:ease(t,.765,.855),signs:[ease(t,.852,.886),ease(t,.897,.936),ease(t,.943,.983)],
  };
}

export const tr={
  title:'Mevsimsel influenza',
  description:'Hava yollarında mukus taşınmasını ve influenzada görülebilen genel belirtileri karşılaştırın.',
  plate:'Nazofarinks ve soluk borusu, silli epitel ve genel belirtiler',
  ref:'Referans',case:'Vaka',pair:'Karşılaştır',view:'Görünüm',part:'Odak',auto:'Başlangıç',
  start:'Hava yolları',clearance:'Mukus akışı',local:'Yerel yanıt',systemic:'Genel belirtiler',
  pharyngeal:'Nazofarinks',windpipe:'Soluk borusu',nasal:'Burun mukozası',ciliated:'Silli epitel',layer:'Mukus',
  patch:'Silya işlevi',support:'Lamina propria',host:'Konak yanıtı',temperature:'Ateş',ache:'Kas ağrısı',weakness:'Halsizlik',
  play:'Oynat',pause:'Duraklat',restart:'Başa al',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  glass:'Saydamlık',labels:'Etiket',color:'Renk',phases:'Evre',timeline:'Zaman',language:'English',
  loading:'Kesitler hazırlanıyor…',fail:'3B görüntü açılamadı. WebGL desteğini kontrol edip sayfayı yenile.',
  scales:[['Yutağa doğru','Yutağa doğru'],['Düzenli taşıma','Düzenli taşıma'],
    ['Hareket korunur','Bölgesel yavaşlama'],['Belirti yok','Günler içinde']],
  nasopharynx:['Pars nasalis pharyngis (nazofarinks)','Burun boşluğundaki mukus arkaya, burnun gerisindeki üst yutağa doğru taşınır.'],
  trachea:['Trachea (soluk borusu)','Kıkırdak halkaların iç yüzünü izle. Burada mukus yukarı, gırtlak üzerinden yutağa doğru taşınır.'],
  mucosa:['Tunica mucosa nasi (burun mukozası)','Halka, burun tabanında nazofarinkse yakın bir alanı gösterir. Yakın planda da yutak sağdadır.'],
  cilia:['Silli solunum epiteli','Silyalar sırayla sağa doğru uzanıp mukusu iter. Geri dönüşte bükülürler. Komşu silyaların vuruşları bir dalga oluşturur.'],
  mucus:['Mukus tabakası','Açık renkli küçük izler, mukusun silyaların üzerinden yutağa doğru ilerleyişini gösterir.'],
  surface:['Silya işlevinde bölgesel azalma','Vakadaki orta bölgeye bak. Silyaların vuruşu zayıflarken üstlerindeki mukus yavaşlar. Kenarlarda taşıma sürer.'],
  lamina:['Lamina propria (epitel altı bağ dokusu)','İnflamasyonla epitelin altındaki damarlar genişler ve doku şişer. Bu değişiklikler hava yolunun iç yüzünde sınırlıdır.'],
  response:['Konak yanıtı','Solunum yolundaki yerel inflamasyona vücudun genel bağışıklık yanıtı eşlik edebilir. Kesitten uzaklaşıp günler içindeki belirtilere bakıyoruz.'],
  fever:['Genel belirti · Ateş','Bağışıklık yanıtıyla vücut sıcaklığı yükselebilir. Her grip olgusunda ateş görülmez.'],
  myalgia:['Bildirilen yakınma · Kas ağrısı','Kişi yaygın kas ağrısı hissedebilir. Bunun için her kasın enfekte olması gerekmez.'],
  fatigue:['Bildirilen yakınma · Halsizlik','Ateş, kas ağrısı ve halsizlik bu kişide birlikte görülür. Bedenin dışındaki simgeler bulguları gösterir. Kasların enfekte olduğunu göstermez.'],
  refNames:{surface:'Düzenli silya hareketi',response:'Sağlıklı örnek',fever:'Ateş yok',myalgia:'Kas ağrısı yok',fatigue:'Halsizlik yok'},
  healthy:{
    surface:'Silyaların eşgüdümlü hareketi mukusu yutağa doğru taşır.',
    lamina:'Epitelin altındaki bağ dokusu küçük damarlar içerir ve üstündeki hücreleri destekler.',
    response:'Bu örnekte yerel inflamasyon ya da eşlik eden genel belirti gösterilmez.',
    fever:'Karşılaştırma için sıcaklık simgesi olağan durumu gösterir.',myalgia:'Sağlıklı örnekte kas ağrısı bildirilmez.',
    fatigue:'Karşılaştırma için üç simge de belirtisiz durumu gösterir.',
  },
  more:'Yerel değişiklik ve genel belirtiler nasıl ayrılır?',factors:'Hava yolu savunması ve belirtiler',symptoms:'Belirtiler',
  texts:[
    'Burun boşluğunun silli bölümünde mukus arkaya, trakeada yukarı taşınır. İki yol da yutağa yönelir. Hareketli izler mukusun yönünü temsil eder.',
    'Hava yolundaki inflamasyona eşlik eden bağışıklık sinyalleri ateş, kas ağrısı ve halsizlikte rol oynayabilir. Genel belirtiler ile solunum yakınmaları birlikte başlayabilir.',
    'Termometre ateşi, kol çevresindeki çizgiler kas ağrısını, pil halsizliği temsil eder. Bu örnek, zatürre gelişmeden de görülebilen yakınmaları gösterir.',
  ],
  limit:'Temsili kesit ve hızlandırılmış anlatım. Hareketler büyütüldü. Simgeler hasta ölçümü değildir. Bu belirtiler tek başına influenzayı doğrulamaz.',
  histology:'Solunum epiteli',who:'DSÖ mevsimsel influenza',cdc:'CDC klinik bulgular',pathology:'İnfluenza patolojisi',
  hint:'Döndürmek için yana, kaydırmak için yukarı veya aşağı sürükle. İki parmakla ya da tekerlekle yakınlaş. Saydamlık dış yüzeyi ayarlar.',
};

export const en={
  title:'Seasonal influenza',
  description:'Compare mucus clearance in the airways and general symptoms that can accompany influenza.',
  plate:'Nasopharynx, trachea, ciliated epithelium and systemic symptoms',
  ref:'Reference',case:'Case',pair:'Compare',view:'View',part:'Focus',auto:'Start',
  start:'Airways',clearance:'Mucus flow',local:'Local response',systemic:'General symptoms',
  pharyngeal:'Nasopharynx',windpipe:'Trachea',nasal:'Nasal mucosa',ciliated:'Ciliated epithelium',layer:'Mucus',
  patch:'Ciliary function',support:'Lamina propria',host:'Host response',temperature:'Fever',ache:'Muscle aches',weakness:'Fatigue',
  play:'Play',pause:'Pause',restart:'Restart',in:'Zoom in',out:'Zoom out',reset:'Reset view',
  glass:'Transparency',labels:'Labels',color:'Color',phases:'Stage',timeline:'Time',language:'Türkçe',
  loading:'Preparing sections…',fail:'Unable to display the 3D view. Check WebGL support and reload.',
  scales:[['Towards the pharynx','Towards the pharynx'],['Coordinated transport','Coordinated transport'],
    ['Preserved movement','Local slowing'],['No symptoms','Over several days']],
  nasopharynx:['Pars nasalis pharyngis (nasopharynx)','Mucus in the nasal cavity travels backwards to the upper part of the throat behind the nose.'],
  trachea:['Trachea (windpipe)','Follow the lining inside the cartilage rings. Here mucus moves upwards through the larynx towards the pharynx.'],
  mucosa:['Tunica mucosa nasi (nasal mucosa)','The ring marks a patch of the nasal floor near the nasopharynx. The throat stays on the right in the close-up.'],
  cilia:['Ciliated respiratory epithelium','Cilia extend to the right to push mucus, then bend on their return stroke. Neighbouring cilia beat in a coordinated wave.'],
  mucus:['Mucus layer','Follow the pale flecks moving in the mucus above the cilia towards the pharynx.'],
  surface:['Local reduction in ciliary function','Look at the central patch in the case. As its cilia beat less effectively, the mucus above slows. Transport continues at the edges.'],
  lamina:['Lamina propria (connective tissue)','Small vessels beneath the epithelium widen and the tissue swells. These local changes occur in the airway lining.'],
  response:['Host response','Local airway inflammation can accompany a broader immune response. As the view pulls back, follow the symptoms over several days.'],
  fever:['Systemic sign · Fever','Body temperature can rise as part of the immune response. Some people with influenza have no fever.'],
  myalgia:['Reported symptom · Muscle aches','A person can feel widespread muscle pain without infection of every muscle.'],
  fatigue:['Reported symptom · Fatigue','This person reports fatigue and muscle aches alongside fever. The symbols outside the body describe symptoms. They do not mark infected muscles.'],
  refNames:{surface:'Coordinated ciliary beat',response:'Healthy reference',fever:'No fever',myalgia:'No muscle aches',fatigue:'No fatigue'},
  healthy:{
    surface:'Coordinated cilia carry mucus towards the pharynx.',lamina:'Small blood vessels in the underlying connective tissue support the epithelium.',
    response:'This reference shows no local inflammation or associated systemic symptoms.',fever:'The thermometer shows the baseline state.',
    myalgia:'The person in the reference reports no muscle aches.',fatigue:'All three symbols show the symptom-free state for comparison.',
  },
  more:'How do local changes differ from general symptoms?',factors:'Airway defence and symptoms',symptoms:'Symptoms',
  texts:[
    'Ciliated surfaces carry mucus backwards in the nasal cavity and upwards in the trachea. Both paths lead towards the pharynx. Moving flecks show the direction of transport.',
    'Immune signals accompanying airway inflammation can contribute to fever, muscle aches and fatigue. General and respiratory symptoms may begin together.',
    'The thermometer represents fever, lines around the arm indicate pain, and the battery represents fatigue. These symptoms can occur without pneumonia.',
  ],
  limit:'Illustrative section with accelerated time and magnified motion. The symbols show no measured values. These symptoms alone cannot confirm influenza.',
  histology:'Respiratory epithelium',who:'WHO seasonal influenza',cdc:'CDC clinical signs',pathology:'Influenza pathology',
  hint:'Drag sideways to rotate or vertically to pan. Pinch or scroll to zoom. Transparency adjusts the outer surface.',
};
