export const seconds=18;
export const chapters=[0,.25,.5,.75];
export const positions={renal:0,vein:.103,cord:.27,testis:.361,artery:.446,plexus:1};

export function smooth(x,a,b) {
  const u=Math.min(1,Math.max(0,(x-a)/(b-a)));
  return u*u*(3-2*u);
}

// The orientation of the dissection is fixed. Only the posture key inclines.
export function frameAt(t) {
  const chapter=chapters.findLastIndex(start=>t>=start);
  const focus=t<.078?'renal':t<.19?'vein':t<.338?'cord':t<.406?'testis':t<.5?'artery':'plexus';
  return {
    chapter,focus,depot:focus,open:1,approach:0,reveal:0,
    close:smooth(t,.132,.25),standing:smooth(t,.436,.557),
    filling:smooth(t,chapters[2],.821),
  };
}

export const tr={
  title:'Varikosel ve sol testisin venöz drenajı',
  description:'Sol testisin üstündeki venöz ağı yatarken ve ayakta karşılaştırın.',
  ref:'Referans',case:'Vaka',pair:'Karşılaştır',view:'Görünüm',depot:'Yapı',auto:'Başlangıç',
  renalName:'Sol renal ven',veinName:'Sol testiküler ven',cordName:'Spermatik kordon',
  testisName:'Sol testis',arteryName:'Testiküler arter',plexusName:'Pampiniform ağ',
  drain:'Drenaj',lying:'Yatış',rise:'Ayağa kalkış',full:'Ayakta',
  glass:'Saydamlık',labels:'Etiket',color:'Renk',play:'Oynat',pause:'Duraklat',restart:'Başa al',
  language:'English',phases:'Evre',timeline:'Zaman',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  plate:'Önden görünümde sol renal ven, sol spermatik kordon ve testis',loading:'Damarlar hazırlanıyor…',
  fail:'3B görünüm açılamadı. WebGL desteğini kontrol edin.',
  scales:[['Önden · sol','Önden · sol'],['Yatış','Yatış'],['Venöz dönüş','Venöz reflü'],['Ayakta','Ayakta']],
  renal:['Vena renalis sinistra (sol renal ven)','Önden bakıldığında kişinin solu ekranın sağındadır. Sol renal ven, aortun önünden geçerek alt ana toplardamara açılır.'],
  vein:['Vena testicularis sinistra (sol testiküler ven)','Sol testisten gelen kan, sol testiküler venle yukarı taşınır. Ven, sol renal vene alttan katılır.'],
  cord:['Funiculus spermaticus (spermatik kordon)','Kordonun ön kılıfı açıldığında ince testiküler arteri çevreleyen toplardamarlar görünür. Oklar akım yönünü gösterir.'],
  testis:['Testis sinister (sol testis)','Üst kutbun arkasından çıkan venleri izleyin. Yatarken bu vakada venler daha az dolgundur.'],
  artery:['Arteria testicularis (testiküler arter)','İnce arter kanı aorttan testise taşır. Ayağa kalkınca da arterde akım aynı yönde sürer.'],
  plexus:['Plexus pampiniformis (pampiniform ven ağı)','Ayakta, vakada kan testise doğru geri kaçar. Artan venöz basınçla testisin üstündeki damarlar genişler ve kıvrımları belirginleşir.'],
  final:'Geniş, kıvrımlı venler testisin üstünde toplanır. Testisin dış çizgisi korunur ve ince arter kanı testise taşımayı sürdürür.',
  healthy:{
    testis:'Testisin arka yüzünden çıkan venler üst kutupta bir ağ oluşturur.',
    plexus:'Ayakta da kan, testisin üstündeki venlerden sol renal vene doğru ilerler. Arterdeki akım ise testise doğrudur.',
  },
  energy:'Venler ayakta neden daha belirgin olabilir?',factors:'Mekanizma',
  anatomyTopic:'Drenaj',pressure:'Basınç',reading:'Okuma',
  texts:[
    'Her iki panelde de sol tarafı görüyorsunuz. Pampiniform ağdaki venler birleşerek sol testiküler veni oluşturur. Bu ven sol renal vene açılır.',
    'Ayağa kalkınca yerçekiminin etkisiyle venlerdeki kan sütununun alt ucunda hidrostatik basınç artar. Kapaklar geri akımı önleyemezse kan pampiniform ağda göllenebilir. Yatınca bu etki azalır.',
    'Yandaki figür vücut konumunu, oklar akım yönünü, halka seçili yapıyı gösterir. Önden bakış sabittir. Kordonun ön yüzü boyuna açılmıştır. Damarları ayırt etmek için saydamlığı artırabilirsiniz.',
  ],
  limit:'Örnek bir reflü gösteriliyor. Çaplar, süre ve akım hızları temsilîdir. Bu görüntüden kişinin doğurganlığı hakkında sonuç çıkarılamaz.',
  brain:'Sol testisi 3B aç',r1:'Johns Hopkins · Varikosel',r2:'Seminars in Interventional Radiology · Venöz drenaj',r3:'Seminars in Plastic Surgery · Anatomi',
  hint:'Oklar akım yönünü, figür duruşu gösterir. Döndürmek için sürükleyin. İki parmakla veya tekerlekle yakınlaştırıp kaydırın.',
};

export const en={
  title:'Varicocele and left testicular venous drainage',
  description:'Compare the veins above the left testis while supine and standing.',
  ref:'Reference',case:'Case',pair:'Compare',view:'View',depot:'Structure',auto:'Start',
  renalName:'Left renal vein',veinName:'Left testicular vein',cordName:'Spermatic cord',
  testisName:'Left testis',arteryName:'Testicular artery',plexusName:'Pampiniform plexus',
  drain:'Drainage',lying:'Supine',rise:'Standing up',full:'Upright',
  glass:'Transparency',labels:'Labels',color:'Colour',play:'Play',pause:'Pause',restart:'Restart',
  language:'Türkçe',phases:'Phase',timeline:'Time',in:'Zoom in',out:'Zoom out',reset:'Reset view',
  plate:'Anterior view of the left renal vein, left spermatic cord and testis',loading:'Preparing vessels…',
  fail:'Unable to open the 3D view. Check WebGL support.',
  scales:[['Anterior · left','Anterior · left'],['Supine','Supine'],['Venous return','Venous reflux'],['Upright','Upright']],
  renal:['Vena renalis sinistra (left renal vein)','In this anterior view, the patient’s left is on your right. The left renal vein crosses in front of the aorta to reach the inferior vena cava.'],
  vein:['Vena testicularis sinistra (left testicular vein)','Blood from the left testis travels up the left testicular vein, which joins the left renal vein from below.'],
  cord:['Funiculus spermaticus (spermatic cord)','The anterior covering opens to expose the veins around the slender testicular artery. Arrows indicate the direction of flow.'],
  testis:['Testis sinister (left testis)','Trace the veins emerging behind the upper pole. In this case the veins are less distended when lying down.'],
  artery:['Arteria testicularis (testicular artery)','The slender artery takes blood from the aorta to the testis. Arterial flow keeps the same direction on standing.'],
  plexus:['Plexus pampiniformis (pampiniform plexus)','On standing, blood flows back towards the testis in this case. As venous pressure rises, the veins above the testis expand and their bends become more prominent.'],
  final:'Dilated, tortuous veins cluster above the testis. The testicular outline stays intact and the slender artery continues to supply the testis.',
  healthy:{
    testis:'Veins emerging from the back of the testis form a network at its upper pole.',
    plexus:'Even when upright, venous blood continues towards the left renal vein. Arterial blood flows towards the testis.',
  },
  energy:'Why can the veins become more prominent on standing?',factors:'Mechanism',
  anatomyTopic:'Drainage',pressure:'Pressure',reading:'Reading the model',
  texts:[
    'Both panels show the left side. Veins of the pampiniform plexus converge to form the left testicular vein. This vein drains into the left renal vein.',
    'On standing, gravity raises hydrostatic pressure at the bottom of the venous column. If valves fail to prevent backflow, blood can pool in the pampiniform plexus. Lying down reduces this effect.',
    'The figure shows posture, arrows indicate flow and the ring marks the selected structure. The anterior view stays fixed. The cord is opened lengthwise at the front. Increase transparency to see the vessels more clearly.',
  ],
  limit:'One example of reflux. Diameters, timing and flow speeds are illustrative. This view cannot predict an individual’s fertility.',
  brain:'Open left testis in 3D',r1:'Johns Hopkins · Varicocele',r2:'Seminars in Interventional Radiology · Venous drainage',r3:'Seminars in Plastic Surgery · Anatomy',
  hint:'Arrows show flow and the figure shows posture. Drag to rotate. Pinch or use the wheel to zoom, then drag to pan.',
};
