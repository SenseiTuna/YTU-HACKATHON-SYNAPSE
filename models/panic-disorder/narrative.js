export const seconds=18;
export const chapters=[0,.22,.50,.75];
export const positions={auto:0,heart:.068,diaphragm:.164,autonomic:.264,fear:.343,settling:.439,
  single:.514,recurring:.694,worry:.803,trip:1};
export const events=[[1],[1,9,18]];

const cap=x=>Math.min(1,Math.max(0,x));
export function smooth(x,a,b){
  const u=cap((x-a)/(b-a));
  return u*u*(3-2*u);
}
export function arousal(t){
  return smooth(t,.033,.223)-smooth(t,.275,.475);
}
// Integral of smoothstep keeps the oscillators continuous at both ramps.
// These cycles convey relative changes only, independent of render cadence.
function area(t,a,b){
  const u=cap((t-a)/(b-a));
  return (b-a)*u*u*u*(1-.5*u)+Math.max(0,t-b);
}
export function physiology(t){
  const effort=area(t,.033,.223)-area(t,.275,.475);
  const phase=seconds*(1.03*t+.817*effort);
  const beat=phase-Math.floor(phase);
  const breath=seconds*(.273*t+.241*effort);
  const b=breath-Math.floor(breath);
  return {
    effort:arousal(t),
    atria:smooth(beat,0,.12)-smooth(beat,.12,.265),
    ventricles:smooth(beat,.141,.38)-smooth(beat,.408,.765),
    inhale:(smooth(b,0,.419)-smooth(b,.419,1))*(.64+.36*arousal(t)),
  };
}
export function frameAt(t){
  const chapter=chapters.findLastIndex(c=>c<=t);
  const focus=t<.096?'heart':t<.22?'diaphragm':t<.301?'autonomic':t<.401?'fear':
    t<.50?'settling':t<.584?'single':t<.75?'recurring':t<.86?'worry':'trip';
  const days=1+41*cap((t-.50)/.44);
  return {
    chapter,focus,instant:t,depot:focus,open:1,approach:0,reveal:0,
    days,week:Math.ceil(Math.floor(days+1e-8)/7),
    seconds:seconds*Math.min(t,.952),...physiology(t),
    settle:smooth(t,0,.081),nerve:smooth(t,.177,.219)-smooth(t,.276,.314),
    transition:smooth(t,.451,.50),
    arrival:smooth(t,.721,.81),door:smooth(t,.815,.854),
    approachStop:smooth(t,.788,.866),turn:smooth(t,.859,.89),
    decision:smooth(t,.875,.949),
  };
}

export const tr={
  title:'Panik bozukluğu · Atak ve beklenti',
  description:'Dakikalar içinde değişen kalp ve solunumu, sonraki haftalarda bildirilen kaygı ve günlük davranışla karşılaştırın.',
  plate:'Göğüs kafesi ve otobüs durağı. Kalbi, diyaframı, balonu veya zaman çizgisini seçin.',
  ref:'Referans',case:'Vaka',view:'Görünüm',pair:'Karşılaştır',part:'Odak',auto:'Başlangıç',
  heartLabel:'Kalp',diaphragmLabel:'Diyafram',autonomicLabel:'Otonom yanıt',fearLabel:'Korku',settlingLabel:'Yatışma',
  singleLabel:'Tek atak',recurringLabel:'Tekrarlama',worryLabel:'Beklenti kaygısı',tripLabel:'Yolculuk',
  start:'Bedensel yanıt',acute:'Dakikalar',weeks:'Haftalar',travel:'Günlük yaşam',
  glass:'Cam saydamlığı',labels:'Etiket',color:'Renk',reports:'Kişinin bildirimi',play:'Oynat',pause:'Duraklat',
  restart:'Başa al',language:'English',phases:'Evreler',timeline:'Zaman',
  in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  loading:'Sahne hazırlanıyor…',fail:'3B görünüm açılamadı. WebGL desteğini kontrol edin.',
  minuteNames:['Hafif efor','Dinlenirken'],weekNames:['Tek atak','Yineleyen ataklar'],
  scale:'Dakikalar',week:n=>n+'. hafta',anatomy:'Anatomi',self:'Kişinin bildirimi',observation:'Gözlenen davranış',
  heart:['Cor (kalp)','Merdiven çıkarken ve dinlenme sırasında başlayan bir atakta kalp benzer biçimde hızlanabilir. Kalbin ucu kişinin soluna, ekranda sağa ve aşağıya bakar.'],
  diaphragm:['Diaphragma (diyafram)','Soluk alırken diyafram kasılır ve aşağı iner. Akciğerler genişler. Soluk verirken kubbeler yeniden yükselir.'],
  autonomic:['Systema nervosum autonomicum (otonom sinir sistemi)','Sempatik uyarı kalbi hızlandırabilir. Dallanan çizgiler kalbe giden otonom yolları örnekler. Diyafram kasına motor uyarı frenik sinirlerle gelir.'],
  fear:['Çarpıntıya eşlik eden korku','Vakada kişi dinlenirken aniden çarpıntı ve yoğun korku hissettiğini anlatıyor. Bu deneyimi balon gösterir. Kalp hızından korkunun anlamı çıkarılamaz.'],
  settling:['Dakikalar içinde yatışma','İki örnekte de bedensel uyarılma azaldı. Aşağıdaki eğri bu değişimi özetler. Şimdi aynı beklenmedik ataktan sonraki iki olası seyri izleyin.'],
  single:['İlk beklenmedik atak','İki takvim de aynı tek atakla başlıyor. Tek bir panik atak, panik bozukluğu tanısı için yeterli değildir.'],
  recurring:['Beklenmedik atakların tekrarı','Takvimde her sivri tepe bildirilen bir atağı gösterir. Vakada farklı günlerde beklenmedik ataklar tekrar etti. Aralarda bedensel belirtiler yatıştı.'],
  worry:['Yeni bir atak beklentisi','Kişi haftalardır yeni bir ataktan kaygı duyduğunu ve bu yüzden bazı yolculuklardan kaçındığını anlatıyor. Dalgalı iz ataklar arasındaki kaygıyı gösterir.'],
  trip:['Durakta yolculuk kararı','Referansta yolcu otobüse bindi. Vakada kapıya yaklaşıp geri döndü. Nedenini kişinin kendi anlatımından öğrenmek için düşünce balonuna dokunun.'],
  healthy:{
    heart:'Merdiven çıkarken kalbin atışı hızlanıyor. Kişi kalbinin güçlü attığını fark edebilir.',
    fear:'Kişi merdiven çıkarken kalbinin hızlandığını fark ettiğini ve bunu eforla ilişkilendirdiğini söylüyor.',
    settling:'Etkinlik bittikten sonra kalp ve solunum yavaşlıyor. Sonraki takvim ayrı bir örnekle, tek bir beklenmedik atakla başlıyor.',
    recurring:'Bu örnekte ilk ataktan sonra yeni bir atak bildirilmedi. Her takvim bölümü bir haftadır.',
    worry:'Kişi başka bir atak geçirme konusunda süren bir kaygı bildirmedi.',
    trip:'Kişi durakta bekledi ve otobüse bindi. Tek bir yolculuk kişinin ne hissettiğini göstermez.',
  },
  noReport:'Kişinin anlattıklarını görmek için “Kişinin bildirimi” seçeneğini açın.',
  tripOnly:['Yolcu açık kapıdan otobüse bindi.','Yolcu açık kapıya yaklaştı ve geri döndü. Bu gözlem tek başına nedeni açıklamaz.'],
  more:'Atak ile panik bozukluğu nasıl ayrılır?',factors:'Bilgi türleri',body:'Beden',account:'Bildirim',course:'İşlev ve süre',
  texts:[
    'İlk iki sahnede solda hafif efor, sağda dinlenirken başlayan beklenmedik bir atak var. Saatin yanındaki eğri bedensel uyarılmanın temsili seyridir. EKG veya nabız ölçümü içermez.',
    'Balonlar kişinin kendi anlatımını simgeler. Keskin ışınlar yoğun korkuyu, düşünce balonu yeniden atak geçirme kaygısını gösterir. Takvimin her bölümü bir hafta, her tepe ayrı bir atak bildirimidir.',
    'Panik bozukluğunda yineleyen beklenmedik atakların ardından yeni ataklara ilişkin kaygı veya davranış değişikliği sürer. NIMH en az bir aylık süreyi belirtir. Değerlendirmede başka tıbbi nedenler de araştırılır.',
  ],
  limit:'Bu kurmaca örnekte altı hafta hızlandırıldı. Otobüs yolculuğu olası bir işlev etkisini gösterir. Görüntüden tanı konulamaz.',
  nimh:'NIMH · Panik bozukluğu',nhs:'NHS · Panik atak',heartLink:'NHLBI · Kalp',lungLink:'NHLBI · Solunum',
  hint:'Bir yapıya veya balona dokunun. Sürükleyerek döndürün. Tekerlekle veya iki parmakla yakınlaştırın. Yakın planda sürükleyerek kaydırın.',
};

export const en={
  title:'Panic disorder · Attacks and anticipation',
  description:'Compare changes in heartbeat and breathing over minutes with reported worry and daily activities over the following weeks.',
  plate:'Chest and bus stop. Select the heart, diaphragm, bubble or timeline.',
  ref:'Reference',case:'Case',view:'View',pair:'Compare',part:'Focus',auto:'Start',
  heartLabel:'Heart',diaphragmLabel:'Diaphragm',autonomicLabel:'Autonomic response',fearLabel:'Fear',settlingLabel:'Recovery',
  singleLabel:'Single attack',recurringLabel:'Recurrence',worryLabel:'Anticipatory worry',tripLabel:'Journey',
  start:'Body response',acute:'Minutes',weeks:'Weeks',travel:'Daily life',
  glass:'Glass transparency',labels:'Labels',color:'Color',reports:'Self-report',play:'Play',pause:'Pause',
  restart:'Restart',language:'Türkçe',phases:'Stages',timeline:'Time',
  in:'Zoom in',out:'Zoom out',reset:'Reset view',
  loading:'Preparing the scene…',fail:'Unable to open the 3D view. Check WebGL support.',
  minuteNames:['Light activity','At rest'],weekNames:['Single attack','Recurring attacks'],
  scale:'Minutes',week:n=>'Week '+n,anatomy:'Anatomy',self:'Self-report',observation:'Observed behaviour',
  heart:['Cor (heart)','The heart can speed up during stair climbing or an attack at rest. The apex points down towards the person’s left, on the right of the screen.'],
  diaphragm:['Diaphragma (diaphragm)','As the person breathes in, the diaphragm contracts and descends. The lungs expand. The domes rise again on breathing out.'],
  autonomic:['Systema nervosum autonomicum (autonomic nervous system)','Sympathetic activity can speed up the heart. Branches illustrate autonomic pathways to the heart. The phrenic nerves drive the diaphragm.'],
  fear:['Fear with a pounding heart','In the case, the person describes sudden pounding and intense fear at rest. The speech bubble represents that account. Heart rate alone cannot tell us what the person felt.'],
  settling:['Settling over minutes','Physical arousal subsides in both examples. The curve summarises this change. Next, compare two possible courses after the same unexpected attack.'],
  single:['First unexpected attack','Both calendars start with the same single attack. One panic attack alone is insufficient to diagnose panic disorder.'],
  recurring:['Recurrent unexpected attacks','Each sharp peak marks a reported attack. In the case, unexpected attacks recurred on different days. Physical symptoms subsided between attacks.'],
  worry:['Anticipating another attack','The person describes weeks of worry about another attack and avoiding some journeys because of it. The wavy line represents concern between attacks.'],
  trip:['At the bus stop','The reference passenger boards. In the case, the person approaches the door and turns back. Select the thought bubble to read the person’s own explanation.'],
  healthy:{
    heart:'The heart beats faster during stair climbing. The person may notice a pounding sensation.',
    fear:'The person noticed a faster heartbeat while climbing the stairs and attributed it to the effort.',
    settling:'Heartbeat and breathing slow after activity. The next calendar starts a separate example with a single unexpected attack.',
    recurring:'This person reported no further attacks. Each calendar segment represents one week.',
    worry:'The person reported no persistent worry about having another attack.',
    trip:'The person waited and boarded the bus. One journey cannot tell us how the person felt.',
  },
  noReport:'Turn on “Self-report” to see the person’s account.',
  tripOnly:['The passenger boarded through the open door.','The passenger approached the open door and turned back. The observation alone does not establish why.'],
  more:'How does a panic attack differ from panic disorder?',factors:'Sources of information',body:'Body',account:'Self-report',course:'Function and duration',
  texts:[
    'The first two scenes compare light activity with an unexpected attack at rest. The curve by the clock illustrates physical arousal. It is not an ECG or a heart rate measurement.',
    'Bubbles represent the person’s account. Sharp rays represent intense fear. The thought bubble represents worry about another attack. Each calendar segment is one week and each peak is a reported attack.',
    'Panic disorder involves recurrent unexpected attacks followed by ongoing concern or changes in behaviour. NIMH specifies at least one month. Assessment also considers other medical explanations.',
  ],
  limit:'This fictional example condenses six weeks. The bus journey illustrates one possible effect on daily life. These images cannot establish a diagnosis.',
  nimh:'NIMH · Panic disorder',nhs:'NHS · Panic attacks',heartLink:'NHLBI · Heart',lungLink:'NHLBI · Breathing',
  hint:'Select an organ or a bubble. Drag to rotate. Pinch or scroll to zoom. Drag to pan when zoomed in.',
};
