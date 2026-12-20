export const seconds=18;
export const chapters=[0,.18,.38,.68];
export const positions={auto:0,evening:.036,sleep:.255,mood:.405,interest:.532,activity:.65,calendar:1};
export const smooth=(t,a,b)=>{
  const x=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return x*x*(3-2*x);
};

// Fictional daily entries. A quiet night, a return of interest and a submitted
// study are independently recorded events. No entry is a symptom score.
const restless=new Set([1,2,3,5,6,7,8,9,11,12,13,14,15,16,18,19,21]);
const submitted=new Set([3,6,10,11,15,19]);
const missed=new Set([1,7,16]);
export function entry(day,affected){
  return {
    interrupted:affected&&restless.has(day),
    handedIn:affected?submitted.has(day):!missed.has(day),
    lowMood:affected&&day!==1&&day!==11,
    lowInterest:affected&&day>1&&day!==6,
  };
}
export function frameAt(t){
  const chapter=chapters.findLastIndex(x=>x<=t);
  const focus=t<.145?'evening':t<.38?'sleep':t<.47?'mood':t<.585?'interest':
    t<.74?'activity':'calendar';
  const day=t<.38?1:t<.68?2+Math.floor((t-.38)*20):Math.min(21,8+Math.floor((t-.68)*50));
  const night=smooth(t,.025,.18)-smooth(t,.305,.407);
  return {
    chapter,focus,depot:focus,open:1,reveal:0,approach:0,day,night,instant:t,
    settle:smooth(t,0,.095),lie:smooth(t,.055,.166)-smooth(t,.305,.38),
    awake:smooth(t,.151,.183)-smooth(t,.275,.315),
    rise:smooth(t,.437,.501),walk:smooth(t,.492,.594),
    sketch:smooth(t,.448,.542),paint:smooth(t,.59,.636),
    progress:smooth(t,.612,.938),clock:Math.min(t,.94)*seconds,
  };
}

export const tr={
  title:'Depresif dönem · İşlevsellik ve zaman',
  description:'Aynı öğrencinin iki olası üç haftasında uyku, ilgi ve günlük çalışmaları karşılaştırın.',
  plate:'Öğrencinin odası ve üç haftalık takvim. Yatak, konuşma balonu, şövale veya gün seçin.',
  ref:'Referans',case:'Vaka',pair:'Karşılaştır',view:'Görünüm',part:'Kayıt',auto:'Başlangıç',
  eveningLabel:'Akşam',sleepLabel:'Uyku',moodLabel:'Duygu durumu',interestLabel:'İlgi',activityLabel:'Çizim çalışması',calendarLabel:'Üç haftalık takvim',
  start:'İlk akşam',rest:'Gece',returning:'İlk hafta',weeks:'Üç hafta',
  glass:'Cam saydamlığı',labels:'Etiket',color:'Renk',play:'Oynat',pause:'Duraklat',restart:'Başa al',language:'English',
  phases:'Evreler',timeline:'Zaman',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  loading:'Oda hazırlanıyor…',fail:'3B görünüm açılamadı. WebGL desteğini kontrol edin.',
  day:d=>d+'. gün',sources:'Bilgi kaynağı',reported:'Kişinin bildirimi',observed:'Teslim kaydı',both:'Uyku günlüğü ve teslim kaydı',
  evening:['İlk akşam','Öğrenci her iki örnekte de kendini yorgun hissediyor. Tek bir akşam bu durumun ne kadar süreceğini göstermez.'],
  sleep:['Gece uyanma','Vakada öğrenci gece uyandığını günlüğüne yazdı. Takvimde kesintili çizgi bölünen uykuyu, düz çizgi kesintisiz uykuyu gösterir.'],
  mood:['Duygu durumu','Vakada öğrenci çoğu gün günün büyük bölümünde çökkün hissettiğini anlatıyor. Balondaki bulut bu anlatımı simgeliyor.'],
  interest:['Çizime ilgi','Öğrenci eskiden sevdiği çizimden artık pek keyif almadığını söylüyor. Balondaki içi boş kalp bu bildirimi gösteriyor.'],
  activity:['Günlük çizim','Öğrenci her gün bir çizim teslim etmeyi planladı. Takvimde işaretli günlerde çalışmasını teslim etti. Boş halka o gün teslim olmadığını gösterir.'],
  calendar:['Üç haftanın kaydı','Vakada uyku sık bölündü, çizime ilgi azaldı ve daha az çalışma teslim edildi. Bir güne dokunarak o günün iki kaynağını karşılaştırın.'],
  healthy:{
    sleep:'Öğrenci geceleri uykusunun bölünmediğini bildiriyor. Takvimdeki kesintisiz çizgi bu kaydı gösteriyor.',
    mood:'Öğrenci ertesi sabah dinlenmiş hissettiğini anlatıyor. Balondaki güneş bu anlatımı simgeliyor.',
    interest:'Öğrenci dinlendikten sonra çizime ilgisinin geri geldiğini söylüyor. Balondaki dolu kalp bu bildirimi gösteriyor.',
    calendar:'Öğrenci dinlendikten sonra çoğu gün çalışmasını teslim etti. Bir günü seçerek uyku günlüğünü ve teslim kaydını inceleyin.',
  },
  combined:'Kişinin bildirimi ve teslim kaydı',
  daily:(e,d)=>(e.interrupted?'Gece uyanma bildirdi.':'Kesintisiz uyuduğunu bildirdi.')+
    (d===1?' Yorgun hissetti.':(e.lowMood?' Çökkün hissetti,':' Kendini iyi hissetti,')+
      (e.lowInterest?' çizime ilgisi azdı.':' çizimden keyif aldı.'))+
    (e.handedIn?' O gün çizim teslim edildi.':' O gün çizim teslim edilmedi.'),
  more:'Takvim ve konuşma balonu nasıl okunur?',factors:'Kayıt türleri',self:'Bildirim',record:'Gözlem',duration:'Süre',
  texts:[
    'Konuşma balonu öğrencinin kendi anlatımını gösterir. Bulut çökkünlük, içi boş kalp çizime ilginin azaldığı günler içindir. Gece uyanmalarını öğrenci uyku günlüğüne yazdı.',
    'Her takvim bölmesi bir gündür. Üstteki çizgi uyku günlüğünü, alttaki işaret teslim kaydını gösterir. Bir çizimin tesliminden kişinin ne hissettiği anlaşılamaz.',
    'Depresif dönemde çökkün duygu durumu veya ilgi ve haz kaybı en az iki hafta boyunca neredeyse her gün, günün büyük bölümünde sürer. Değerlendirmede diğer belirtiler, kişinin koşulları ve günlük işlevi de önemlidir.',
  ],
  limit:'Bu kurmaca örnekte üç hafta 18 saniyeye sığdırıldı. Beden hareketleri ve resim temsili. Yüz, duruş ve takvimden tanı çıkarılamaz.',
  who:'DSÖ · Depresif bozukluk',nimh:'NIMH · Depresyon',nice:'NICE · Değerlendirme',
  hint:'Yatağı, balonu, şövaleyi veya takvimde geçmiş bir günü seçin. Sürükleyerek döndürün. İki parmakla veya tekerlekle yakınlaştırın. Yakın planda sürükleyerek kaydırın.',
};

export const en={
  title:'Depressive episode · Function over time',
  description:'Compare sleep, interest and daily activities in two possible versions of the same student’s three weeks.',
  plate:'Student’s room and three-week calendar. Select the bed, speech bubble, easel or a day.',
  ref:'Reference',case:'Case',pair:'Compare',view:'View',part:'Record',auto:'Start',
  eveningLabel:'Evening',sleepLabel:'Sleep',moodLabel:'Mood',interestLabel:'Interest',activityLabel:'Drawing study',calendarLabel:'Three-week calendar',
  start:'First evening',rest:'Night',returning:'First week',weeks:'Three weeks',
  glass:'Glass transparency',labels:'Labels',color:'Color',play:'Play',pause:'Pause',restart:'Restart',language:'Türkçe',
  phases:'Stages',timeline:'Time',in:'Zoom in',out:'Zoom out',reset:'Reset view',
  loading:'Preparing the room…',fail:'Unable to start the 3D view. Check WebGL support.',
  day:d=>'Day '+d,sources:'Source',reported:'Self-report',observed:'Submission record',both:'Sleep diary and submission record',
  evening:['First evening','The student feels tired in both examples. One evening gives no indication of how long this will last.'],
  sleep:['Waking at night','In the case, the student describes waking at night in a sleep diary. A broken line marks an interrupted night on the calendar.'],
  mood:['Mood','In the case, the student reports feeling low for most of the day on most days. The cloud in the speech bubble represents this account.'],
  interest:['Interest in drawing','The student says drawing now brings little enjoyment despite having enjoyed it before. The outlined heart represents that report.'],
  activity:['Daily drawing','The student planned to submit one drawing a day. A check marks a submitted study. An open circle means there was no submission that day.'],
  calendar:['Three weeks of records','In the case, sleep was often interrupted, interest declined and fewer studies were submitted. Select any day to compare both sources.'],
  healthy:{
    sleep:'The student reports sleeping through the night. An unbroken line represents this diary entry.',
    mood:'The student reports feeling rested the following morning. The sun in the bubble represents this account.',
    interest:'The student says an interest in drawing returned after rest. The filled heart represents this report.',
    calendar:'After resting, the student submitted a study on most days. Select a day to inspect the diary and submission record.',
  },
  combined:'Self-report and submission record',
  daily:(e,d)=>(e.interrupted?'Reported waking at night.':'Reported uninterrupted sleep.')+
    (d===1?' Felt tired.':(e.lowMood?' Felt low':' Felt well')+
      (e.lowInterest?' with little interest in drawing.':' and enjoyed drawing.'))+
    (e.handedIn?' A drawing was submitted that day.':' No drawing was submitted that day.'),
  more:'How do I read the calendar and speech bubble?',factors:'Record types',self:'Self-report',record:'Observation',duration:'Duration',
  texts:[
    'The speech bubble records the student’s account. A cloud represents low mood and an outlined heart represents less interest in drawing. The student recorded night waking in a sleep diary.',
    'Each calendar cell covers one day. The line above shows the sleep diary entry. The symbol below shows whether a drawing was submitted. Submissions cannot tell us how the student felt.',
    'During a depressive episode, low mood or loss of interest or pleasure lasts most of the day, nearly every day, for at least two weeks. Assessment also considers other symptoms, personal circumstances and daily functioning.',
  ],
  limit:'This fictional example condenses three weeks into 18 seconds. Movement and artwork are illustrative. Facial appearance, posture and calendar entries cannot establish a diagnosis.',
  who:'WHO · Depressive disorder',nimh:'NIMH · Depression',nice:'NICE · Assessment',
  hint:'Select the bed, bubble, easel or a past day. Drag to rotate. Pinch or scroll to zoom. Drag to pan when zoomed in.',
};
