import {ease,motionAt} from './motion.js';
export {seconds} from './motion.js';
export const chapters=[0,.23,.39,.79];
export const positions={utricle:0,posterior:.17,otoconia:.31,endolymph:.4,ampulla:.487,cupula:.55,recovery:1};
export function frameAt(t) {
  const chapter=chapters.findLastIndex(k=>t>=k);
  const focus=t<.127?'utricle':t<.23?'posterior':t<.39?'otoconia':t<.455?'endolymph':
    t<.53?'ampulla':t<.79?'cupula':'recovery';
  return {focus,depot:focus,chapter,open:1,approach:0,reveal:0,
    approachEar:ease(t,0,.16),macula:1-ease(t,.116,.176),inside:ease(t,.277,.388),...motionAt(t)};
}
export const tr={
  title:'Arka kanal BPPV',description:'Baş durduğunda iç kulaktaki hareketin neden sürebildiğini iki örnekte incele.',
  plate:'Sol iç kulaktaki üç yarım daire kanalı, utrikül ve büyütülmüş arka kanal ampullası',
  ref:'Referans',case:'Vaka',pair:'Karşılaştır',view:'Görünüm',depot:'Yapı',auto:'Başlangıç',
  first:'Utrikül',second:'Baş hareketi',third:'Akım',fourth:'Sönme',
  sac:'Utrikül',duct:'Arka kanal',stones:'Otokoniler',liquid:'Endolenf',bulb:'Ampulla',gel:'Kupula',rest:'Dengeye dönüş',
  language:'English',play:'Oynat',pause:'Duraklat',restart:'Başa al',glass:'Saydamlık',color:'Renk',labels:'Etiket',
  timeline:'Zaman',phases:'Evreler',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  loading:'İç kulak hazırlanıyor…',fail:'3B görüntü açılamadı. WebGL desteğini kontrol et.',
  scales:[['Makula üzerinde','Arka kanalda'],['Baş yön değiştiriyor','Parçacıklar kayıyor'],['Baş durdu','Akım sürüyor'],['Denge','Yanıt sönüyor']],
  settled:'Yanıt sona erdi',
  utricle:['Utriculus (utrikül)','Açık renkli kristaller utriküldeki duyu alanını örten zarda durur. Vakada buradan ayrılmış birkaç kristal arka kanalın içinde serbesttir.'],
  posterior:['Ductus semicircularis posterior (arka yarım daire kanalı)','Üç kanal farklı düzlemlerde uzanır. Vakada arka kanalın alt kıvrımındaki küçük kristal kümesini izle.'],
  otoconia:['Otokoniler (denge kristalleri)','Başla birlikte kanalların yönü değişir. Yerçekimi oku sabit kalır. Serbest kristaller arka kanal boyunca daha alçak bir konuma kayar.'],
  endolymph:['Endolympha (endolenf)','Baş durdu. Vakada kristaller hâlâ hareket ediyor. İnce çizgiler, kanal sıvısının ampulladan uzaklaşan geçici hareketini gösterir.'],
  ampulla:['Ampulla membranacea (membranöz ampulla)','Büyütülen kesit, arka kanalın utriküle açılan geniş ucunu gösterir. İçindeki jel yapı, sıvı hareketini duyu hücrelerine iletir.'],
  cupula:['Cupula (kupula)','Vakada basınç farkı kupulayı büker. Tabanındaki duyu hücrelerinin tüyleri de eğilir. Baş sabitken bu uyarı kısa süreli dönme hissi oluşturabilir.'],
  recovery:['Kupulanın dengeye dönüşü','Kristaller kanalın yeni alt noktasında durur. Akım sönünce kupula eski biçimine döner. Kristaller hâlâ kanaldadır.'],
  healthy:{
    utricle:'Otokoniler, utrikülün makula adı verilen duyu alanını örten zara bağlıdır.',
    posterior:'Arka kanalın sıvısı içinde serbest kristal bulunmaz.',
    otoconia:'Baş yön değiştirirken kristaller utriküldeki duyu alanına bağlı kalır.',
    endolymph:'Baş durduğunda harekete verilen olağan yanıt kısa sürede söner.',
    cupula:'Kupula baş hareketine kısa bir yanıt verir. Serbest kristal bulunmadığı için ek bir uyarı oluşmaz.',
    recovery:'Kupula dinlenme konumunda. Kristaller utrikülün duyu alanında kaldı.',
  },
  why:'Baş durunca dönme hissi neden sürebilir?',factors:'Mekanizma',biology:'Otokoniler',flow:'Yerçekimi',history:'Kupula',
  texts:[
    'Otokoniler kalsiyum karbonat kristalleridir. Bu örnekte bir kısmı önceden utrikülden ayrılmış ve arka kanala girmiştir.',
    'Baş simgesinin ekseni iç kulakla birlikte döner. Uzun ok yerçekiminin yönünü gösterir. Kristallerin kanal boyunca kaymasını bu kuvvetin kanala teğet bileşeni belirler.',
    'Serbest parçacıklar kayarken oluşan basınç farkı kupulayı geçici olarak büker. Kristaller kupulaya yapışmaz. Yuvarlak pencere aynı ampullanın büyütülmüş kesitidir.',
  ],
  limit:'Bu örnek arka kanal kanalolitiazisini gösterir. Boyutlar ve süreler temsilidir. Görüntü tanı veya tedavi manevrası tarif etmez.',
  brain:'Sol şakak kemiğini aç',r1:'Denge organı',r2:'Kanallar',r3:'BPPV',r4:'Akım ve basınç',
  hint:'Baş simgesinin yanındaki uzun ok yerçekimidir. Döndürmek için sürükle. İki parmakla veya tekerlekle yakınlaştır.',
};
export const en={
  title:'Posterior canal BPPV',description:'Compare two inner ears to see why movement can still be sensed after the head stops.',
  plate:'Three semicircular ducts and utricle of the left ear with an enlarged posterior ampulla',
  ref:'Reference',case:'Case',pair:'Compare',view:'View',depot:'Structure',auto:'Start',
  first:'Utricle',second:'Head motion',third:'Flow',fourth:'Settling',
  sac:'Utricle',duct:'Posterior duct',stones:'Otoconia',liquid:'Endolymph',bulb:'Ampulla',gel:'Cupula',rest:'Return to rest',
  language:'Türkçe',play:'Play',pause:'Pause',restart:'Restart',glass:'Transparency',color:'Color',labels:'Labels',
  timeline:'Time',phases:'Stages',in:'Zoom in',out:'Zoom out',reset:'Reset view',
  loading:'Preparing the inner ear…',fail:'3D view unavailable. Check WebGL support.',
  scales:[['On the macula','In the posterior duct'],['Head turning','Particles sliding'],['Head still','Flow continues'],['At rest','Response subsides']],
  settled:'Response ended',
  utricle:['Utriculus (utricle)','The pale crystals lie in a membrane over a sensory patch in the utricle. In the case, a few have detached and lie free inside the posterior duct.'],
  posterior:['Ductus semicircularis posterior (posterior semicircular duct)','The three ducts occupy different planes. Look for the cluster of crystals in the lower curve of the posterior duct in the case.'],
  otoconia:['Otoconia (ear crystals)','The ducts turn with the head while gravity keeps its direction. The loose crystals slide to a lower point along the posterior duct.'],
  endolymph:['Endolympha (endolymph)','The head has stopped. In the case the crystals are still moving. Thin streaks trace the brief movement of fluid away from the ampulla.'],
  ampulla:['Ampulla membranacea (membranous ampulla)','The enlarged section shows the widened end of the duct near the utricle. A gelatinous structure inside transmits fluid movement to sensory cells.'],
  cupula:['Cupula (gelatinous partition)','A pressure difference bows the cupula in the case. Hair bundles at its base bend. This extra signal can briefly create a sense of spinning while the head is still.'],
  recovery:['Cupula returning to rest','The crystals settle at the new low point. Flow subsides and the cupula returns to its resting shape. The particles remain in the duct.'],
  healthy:{
    utricle:'Otoconia remain attached to the membrane over the sensory area of the utricle, called the macula.',
    posterior:'There are no loose crystals in the fluid of this posterior duct.',
    otoconia:'The crystals stay attached to the sensory patch in the utricle as the head turns.',
    endolymph:'The usual response to head movement subsides soon after the head stops.',
    cupula:'The cupula responds briefly to head rotation. No loose crystals are present to provide an additional stimulus.',
    recovery:'The cupula is at rest. The crystals stayed on the sensory patch in the utricle.',
  },
  why:'Why can spinning persist after the head stops?',factors:'Mechanism',biology:'Otoconia',flow:'Gravity',history:'Cupula',
  texts:[
    'Otoconia are calcium carbonate crystals. Here some have already detached from the utricle and entered the posterior duct.',
    'The head axis rotates with the inner ear. The long arrow shows gravity. The component of gravity along the duct drives the loose crystals.',
    'Moving particles cause a pressure difference that briefly deflects the cupula. They do not adhere to it. The circular inset magnifies the same ampulla.',
  ],
  limit:'This example shows posterior canal canalithiasis. Size and timing are illustrative. The animation does not demonstrate a diagnostic or treatment maneuver.',
  brain:'View left temporal bone',r1:'Balance organs',r2:'Ducts',r3:'BPPV',r4:'Flow and pressure',
  hint:'The long arrow beside the head indicates gravity. Drag to rotate. Pinch or use the wheel to zoom.',
};
