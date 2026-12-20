export const seconds=18;
export const chapters=[0,.25,.5,.85];
export const positions={pelvis:0,uterus:.085,endometrium:.18,myometrium:.265,vessel:.742,report:1};
export function ease(t,a,b){
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return x*x*(3-2*x);
}

// Four synchronised illustrative waves, not a measured rate or pain index.
// u runs cervix to fundus. Higher u leads the wave during menstruation.
export function strength(t,u,variant) {
  const loud=ease(t,.155,.285)*variant;
  const cycle=2*Math.PI*(4*(t-1)+.44*(u-.614));
  const pulse=(.5+.5*Math.cos(cycle))**1.75;
  return (.29+.71*loud)*pulse*ease(t,0,.054);
}

export function frameAt(t) {
  const chapter=chapters.findLastIndex(x=>x<=t);
  const reveal=ease(t,.455,chapters[2])*(1-ease(t,.765,.825));
  const focus=t<.062?'pelvis':t<.139?'uterus':chapter===0?'endometrium':
    chapter===1?'myometrium':chapter===2?'vessel':'report';
  return {chapter,focus,depot:focus,open:1,reveal,approach:0,
    magnify:ease(t,.062,.285)*(1-ease(t,.77,chapters[3])),report:ease(t,.80,chapters[3])};
}

export const tr={
  title:'Primer dismenore',description:'Adet sırasında rahim duvarının kasılmasını ve küçük bir damardaki akımı iki kesitte karşılaştır.',
  ref:'Referans',case:'Vaka',pair:'Karşılaştır',view:'Görünüm',depot:'Yapı',auto:'Başlangıç',
  pelvic:'Küçük pelvis',body:'Rahim',lining:'Endometrium',muscle:'Miyometriyum',blood:'Damar',pain:'Ağrı bildirimi',
  first:'Dökülme',second:'Kasılma',third:'Kan akımı',fourth:'Kramp',
  glass:'Saydamlık',labels:'Etiket',color:'Renk',play:'Oynat',pause:'Duraklat',restart:'Başa al',
  language:'English',phases:'Evre',timeline:'Zaman',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  plate:'Rahim ve komşularının sagittal kesitleri ile büyütülmüş kas duvarı',loading:'Kesitler hazırlanıyor…',
  fail:'3B görünüm açılamadı. WebGL desteğini kontrol et.',
  scales:[['Adet başlangıcı','Adet başlangıcı'],['Olağan kasılma','Güçlü kasılma'],['Kas duvarında akım','Geçici yavaşlama'],['Sagittal kesit','Bildirilen ağrı']],
  pelvis:['Pelvis minor (küçük pelvis)','Solda mesane, ortada rahim ve sağda rektum var. Ön taraf solda. İki kesit aynı adet evresini gösteriyor.'],
  uterus:['Uterus (rahim)','Rahmin gövdesi mesanenin üzerine doğru eğilir. İç boşluktan aşağı inen dar kanal rahim ağzından vajinaya açılır.'],
  endometrium:['Endometrium (rahim iç zarı)','Spiral arterler dökülen yüzey tabakasına ulaşır. Parçalar rahim ağzına ilerlerken bazal tabaka yerinde kalır.'],
  myometrium:['Myometrium (rahim kası)','İç zarın ürettiği prostaglandinler kasılmayı uyarır. Vakada artan prostaglandin salınımıyla rahim daha güçlü kasılır ve boşluğu geçici olarak daralır.'],
  vessel:['Arteriola (küçük atardamar)','Kas demetlerinin arasındaki damarı izle. Bu örnekte kasılmayla akım geçici olarak yavaşlar, gevşemeyle yeniden hızlanır.'],
  report:['Kişinin bildirdiği kramp','Konuşma balonundaki kişi alt karında kramp tarif ediyor. Ağrının yeri ve şiddeti kesitten okunamaz.'],
  healthy:{
    myometrium:'Olağan kasılmalar adet içeriğinin rahim ağzına doğru ilerlemesine yardım eder. Halka, büyütülen kas dokusunun yerini gösterir.',
    vessel:'Düz kas demetleri kasılıp gevşerken aralarındaki küçük damarda alyuvarlar ilerlemeyi sürdürür.',
    report:'Bu referans örneğinde adet sırasında kramp bildirilmedi. Rahim kası yine de çalışır.',
  },
  symptom:'Yakınma öyküsü',day1:'1. gün',day2:'2. gün',day3:'3. gün',beat:'Kasılma',example:'Temsili zamanlar',
  why:'Bu karşılaştırma neyi gösterir?',factors:'Mekanizma ve sınırlar',biology:'Kas duvarı',flow:'Perfüzyon',history:'Öykü',
  texts:[
    'Kas demetleri kısalıp kalınlaşır. Açık renkli dalga kasılmayı, boş altın halkalar prostaglandin sinyallerini simgeler. Kesikli eğri vakayı, düz çizgi referansı gösterir.',
    'Küçük bir damardaki geçici daralma, olası bir mekanizmayı örnekler. Araştırmalar her krampta rahmin kanlanmasının azaldığını göstermiyor.',
    'Adetle başlayan alt karın ağrısı ilk günlerde hafifleyebilir. Alt şerit bu kişinin temsili öyküsüdür. Üstteki kasılma çevriminden hesaplanmaz.',
  ],
  limit:'Kesit ve büyütme temsili. Primer dismenorede ağrıyı açıklayan bir pelvik hastalık saptanmaz. Burada lezyon görülmemesi veya güçlü kasılma tek başına tanı koydurmaz.',
  brain:'Rahmi 3B aç',r1:'Primer dismenore',r2:'Rahim anatomisi',r3:'Akım ve ağrı',r4:'Yakınmalar',
  hint:'Boş altın halkalar prostaglandinleri simgeler. Sürükleyerek döndür veya yukarı aşağı kaydır. İki parmakla ya da tekerlekle yakınlaştır.',
};

export const en={
  title:'Primary dysmenorrhea',description:'Compare uterine contractions and small-vessel flow during menstruation in matched sections.',
  ref:'Reference',case:'Case',pair:'Compare',view:'View',depot:'Structure',auto:'Start',
  pelvic:'Lesser pelvis',body:'Uterus',lining:'Endometrium',muscle:'Myometrium',blood:'Vessel',pain:'Pain report',
  first:'Shedding',second:'Contraction',third:'Blood flow',fourth:'Cramp',
  glass:'Transparency',labels:'Labels',color:'Color',play:'Play',pause:'Pause',restart:'Restart',
  language:'Türkçe',phases:'Stage',timeline:'Time',in:'Zoom in',out:'Zoom out',reset:'Reset view',
  plate:'Sagittal sections of the uterus and adjacent organs with a magnified view of muscle',loading:'Preparing sections…',
  fail:'3D view unavailable. Check WebGL support.',
  scales:[['Onset of menses','Onset of menses'],['Usual contraction','Stronger contraction'],['Flow within muscle','Temporary slowing'],['Sagittal section','Reported pain']],
  pelvis:['Pelvis minor (lesser pelvis)','Anterior is to the left. The uterus lies between the bladder on the left and the rectum on the right. Both sections show the same menstrual phase.'],
  uterus:['Uterus (womb)','The uterine body bends forward over the bladder. The narrow canal below the cavity leads through the cervix into the vagina.'],
  endometrium:['Endometrium (uterine lining)','Spiral arteries reach the shedding surface layer. Fragments move toward the cervix while the basal layer stays in place.'],
  myometrium:['Myometrium (uterine muscle)','Prostaglandins from the lining stimulate contractions. In this case more are released, and stronger contractions briefly narrow the uterine cavity.'],
  vessel:['Arteriola (arteriole)','Watch the vessel between muscle bundles. In this example, flow slows temporarily during contraction and picks up again as the muscle relaxes.'],
  report:['Self-reported cramps','The person in the speech bubble reports lower abdominal cramps. A section cannot show where pain is felt or how much it hurts.'],
  healthy:{
    myometrium:'Usual contractions help move menstrual debris toward the cervix. The ring marks the muscle region that will be magnified.',
    vessel:'Red cells continue to move through a small vessel between the contracting and relaxing smooth muscle bundles.',
    report:'The reference example has no reported cramping. Uterine muscle still contracts during menstruation.',
  },
  symptom:'Pain history',day1:'Day 1',day2:'Day 2',day3:'Day 3',beat:'Contraction',example:'Illustrative timelines',
  why:'What does the comparison show?',factors:'Mechanism and scope',biology:'Muscle',flow:'Perfusion',history:'History',
  texts:[
    'Muscle bundles shorten and thicken. A lighter band tracks contraction. Hollow gold rings represent prostaglandins. The dashed curve shows the case and the solid curve the reference.',
    'Brief narrowing in one small vessel illustrates a proposed mechanism. Research has not shown a drop in uterine perfusion with every cramp.',
    'Lower abdominal pain starting with menstrual flow may ease over the first few days. The lower track shows an illustrative history independent of the contraction cycle above.',
  ],
  limit:'The section and magnification are illustrative. In primary dysmenorrhea no pelvic disease is identified to explain the pain. Neither an absence of visible lesions here nor a strong contraction establishes the diagnosis.',
  brain:'View uterus in 3D',r1:'Primary dysmenorrhea',r2:'Uterine anatomy',r3:'Flow and pain',r4:'Symptoms',
  hint:'Hollow gold rings represent prostaglandins. Drag to turn or move vertically. Pinch or use the wheel to zoom.',
};
