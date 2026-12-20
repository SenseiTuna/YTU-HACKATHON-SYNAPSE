export const seconds=18;
export const chapters=[0,.25,.6,.88];
export const positions={auto:0,bladder:.025,neck:.105,prostate:.157,transition:.27,nodules:.523,urethra:.703,outcome:1};
export function smooth(x,lo,hi){
  const q=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));
  return q*q*(3-2*q);
}

// Everything is a function of the playhead. No integrated particle positions,
// and no prostatic growth during the separate voiding sequence.
export function frameAt(t){
  const chapter=chapters.findLastIndex(v=>t>=v);
  const focus=t<.073?'bladder':t<.127?'neck':t<.25?'prostate':t<.332?'transition':
    t<.6?'nodules':t<.88?'urethra':'outcome';
  const axial=smooth(t,.176,.249)-smooth(t,.535,.6);
  const voiding=smooth(t,.6,.88);
  return {
    focus,chapter,depot:focus,open:1,reveal:0,approach:0,axial,
    section:smooth(t,.117,.144)-smooth(t,.19,.23),
    close:smooth(t,.06,.18)-smooth(t,.705,.855),
    growth:smooth(t,.287,.519),voiding,
    stream:1-smooth(t,.101,.135)+smooth(t,.585,.6)-smooth(t,.837,.88),
    transit:Math.max(0,t-.58)*seconds,
  };
}

export const tr={
  title:'Benign prostat hiperplazisi',description:'Geçiş zonunda büyüyen nodüllerin üretrayı nasıl sıkıştırdığını aynı kesitte karşılaştır.',
  ref:'Referans',case:'Vaka',pair:'Karşılaştır',view:'Görünüm',target:'Yapı',auto:'Başlangıç',
  bladderLabel:'Mesane',neckLabel:'Mesane boynu',prostateLabel:'Prostat',zoneLabel:'Geçiş zonu',noduleLabel:'Nodüller',
  urethraLabel:'Prostatik üretra',outcomeLabel:'İşeme sonrası',
  start:'Çıkış yolu',growth:'Büyüme',flow:'İşeme',end:'Sonuç',
  glass:'Saydamlık',labels:'Etiket',color:'Renk',residual:'Artık idrar',
  play:'Oynat',pause:'Duraklat',restart:'Başa al',language:'English',phases:'Evre',timeline:'Zaman',
  in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  plate:'Mesane ve prostat kesiti. Ok tuşlarıyla döndür veya kaydır, artı ve eksiyle yakınlaştır veya uzaklaştır.',
  loading:'Kesitler hazırlanıyor…',fail:'3B görünüm başlatılamadı. WebGL desteğini kontrol et.',
  scales:[['Boyuna kesit','Boyuna kesit'],['Aksiyel kesit','Aylar ve yıllar içinde'],['Açık lümen','Sıkışan lümen'],['Boşalan mesane','Olası artık idrar']],
  empty:'Gecikmiş boşalma',
  bladder:['Vesica urinaria (mesane)','Mesanenin altında üretrayı çevreleyen prostata bak. Başlangıçta iki örnekte de idrarın izlediği yol açık.'],
  neck:['Cervix vesicae (mesane boynu)','Mesanenin daralan tabanından aşağı uzanan tek kanalı izle. İdrar bu kanaldan prostatın içinden geçer.'],
  prostate:['Prostata (prostat)','Çizgi, prostatın üst yarısından alınacak kesiti gösterir. Yukarıdan bakarken ön taraf ekranın altında kalır.'],
  transition:['Zona transitionis (geçiş zonu)','Üretranın iki yanındaki küçük doku bölgelerini bul. Bu kesitteki koyu açıklık üretranın lümenidir.'],
  nodules:['Geçiş zonunda nodüler büyüme','Vakada bez ve destek dokusu zamanla çoğalır. İki yanda büyüyen iyi huylu nodüller üretrayı dıştan sıkıştırır.'],
  urethra:['Pars prostatica urethrae (prostatik üretra)','Daralan üretra çıkış direncini artırabilir. Oklar akış yönünü gösterir. Aynı sürede iki mesanenin ne kadar küçüldüğünü karşılaştır.'],
  outcome:['İşeme sonrasında mesane','Bu vakada mesanede bir miktar idrar kaldı. Bu sonuç herkeste görülmez. “Artık idrar” seçimini kaldırıp gecikmiş boşalma örneğini incele.'],
  complete:'Vakada boşalma daha uzun sürdü. Prostatın büyüklüğü tek başına yakınmaların şiddetini belirlemez.',
  caseFlow:'Büyüyen nodüller üretrayı iki yandan sıkıştırır. Bu darlık idrar çıkışına karşı direnci artırabilir. Oklar akış yönünü gösterir.',
  healthy:{
    bladder:'İdrar mesane boynundan üretraya geçer. Altın renkli izler akışın yönünü gösterir.',
    nodules:'Geçiş zonu üretranın üst bölümünü çevreler. Bu örnekte iki yandaki doku lümeni sıkıştırmıyor.',
    urethra:'Mesane kasılırken idrar açık kalan prostatik üretradan geçer. Hareketli izler yönü gösterir.',
    outcome:'İşeme tamamlandığında mesane küçülür. Bu referansta belirgin artık idrar gösterilmiyor.',
  },
  about:'Geçiş zonu idrar çıkışını nasıl etkiler?',factors:'Mekanizma',location:'Yerleşim',obstruction:'Direnç',emptying:'Boşalma',
  texts:[
    'İyi huylu prostat hiperplazisi çoğunlukla üretranın mesaneye yakın bölümünü çevreleyen geçiş zonunda başlar. Bu örnekte iki yan lob büyür. Hiperplazi kanser öncüsü değildir.',
    'Büyüyen doku kanalı yanlardan sıkıştırır. Çıkış direncine düz kas tonusu da katkıda bulunabilir. Benzer büyüklükte prostatları olan kişiler farklı yakınmalar yaşayabilir.',
    'İşemeden sonra mesanede idrar kalması çıkışta direnç artışıyla veya mesane kasının yeterince kasılamamasıyla ilişkili olabilir. Tek başına tıkanıklığı kanıtlamaz.',
  ],
  limit:'Her iki panel aynı açı ve ölçektedir. Lümen görünürlük için genişletildi. Renkler, büyüme süresi, akış izleri ve sıvı miktarı temsilîdir.',
  atlas:'Erkek pelvisini aç',r1:'NIDDK – Prostat büyümesi',r2:'McNeal – Geçiş zonu',r3:'Prostat anatomisi',r4:'EAU – Artık idrar',
  hint:'Modeli sürükleyerek döndür. İki parmakla veya tekerlekle yakınlaştır. Yakın planda sürükleyerek kaydır. Bir yapıya dokunarak ilgili ana git.',
};

export const en={
  title:'Benign prostatic hyperplasia',description:'Compare how growing transition zone nodules compress the urethra in matched sections.',
  ref:'Reference',case:'Case',pair:'Compare',view:'View',target:'Structure',auto:'Start',
  bladderLabel:'Bladder',neckLabel:'Bladder neck',prostateLabel:'Prostate',zoneLabel:'Transition zone',noduleLabel:'Nodules',
  urethraLabel:'Prostatic urethra',outcomeLabel:'After voiding',
  start:'Outlet',growth:'Growth',flow:'Voiding',end:'Outcome',
  glass:'Transparency',labels:'Labels',color:'Color',residual:'Residual urine',
  play:'Play',pause:'Pause',restart:'Restart',language:'Türkçe',phases:'Stage',timeline:'Time',
  in:'Zoom in',out:'Zoom out',reset:'Reset view',
  plate:'Section of the bladder and prostate. Use arrow keys to rotate or pan, plus and minus to zoom.',
  loading:'Preparing sections…',fail:'Unable to start the 3D view. Check WebGL support.',
  scales:[['Longitudinal section','Longitudinal section'],['Axial section','Over months and years'],['Open lumen','Compressed lumen'],['Bladder emptied','Possible residual urine']],
  empty:'Delayed emptying',
  bladder:['Vesica urinaria (urinary bladder)','Look below the bladder for the prostate surrounding the urethra. The urine pathway starts open in both specimens.'],
  neck:['Cervix vesicae (bladder neck)','Trace the single channel descending from the tapering base of the bladder. It carries urine through the prostate.'],
  prostate:['Prostata (prostate)','The line locates the cut in the upper half of the gland. Viewed from above, the anterior side is at the bottom of the screen.'],
  transition:['Zona transitionis (transition zone)','Find the small regions on either side of the urethra. The dark opening in this section is the urethral lumen.'],
  nodules:['Nodular growth in the transition zone','In the case, glandular and stromal tissue proliferate over time. Benign nodules enlarge on both sides and compress the urethra from outside.'],
  urethra:['Pars prostatica urethrae (prostatic urethra)','The narrowed urethra can increase outlet resistance. Follow the arrows and compare how much each bladder shrinks over the same period.'],
  outcome:['Bladder after voiding','Some urine remains in this case. This is one possible outcome. Turn off the residual urine example to see delayed emptying instead.'],
  complete:'The bladder took longer to empty in the case. Prostate size alone does not predict symptom severity.',
  caseFlow:'Growing nodules compress the urethra from both sides. This narrowing can increase outlet resistance. The arrows indicate flow direction.',
  healthy:{
    bladder:'Urine passes through the bladder neck into the urethra. The trails indicate flow direction.',
    nodules:'The transition zone surrounds the proximal urethra. In this specimen the tissue on either side leaves the lumen open.',
    urethra:'As the bladder contracts, urine passes through the open prostatic urethra. The moving trails indicate direction.',
    outcome:'The bladder shrinks after voiding. No appreciable residual urine is shown in this reference.',
  },
  about:'How does the transition zone affect the outlet?',factors:'Mechanism',location:'Location',obstruction:'Resistance',emptying:'Emptying',
  texts:[
    'Benign prostatic hyperplasia typically arises in the transition zone surrounding the proximal urethra. This example shows bilateral lateral lobe enlargement. BPH is not a precursor to cancer.',
    'Growing tissue presses inwards on the channel from either side. Smooth muscle tone also contributes to resistance. People with similar prostate sizes can have different symptoms.',
    'Urine remaining after voiding may reflect increased outlet resistance or weak bladder contraction. Residual urine alone does not prove obstruction.',
  ],
  limit:'Both panels share one angle and scale. The lumen is exaggerated for visibility. Colours, growth time, flow trails and fluid amounts are illustrative.',
  atlas:'View male pelvis',r1:'NIDDK – Enlarged prostate',r2:'McNeal – Transition zone',r3:'Prostate anatomy',r4:'EAU – Residual urine',
  hint:'Drag to rotate. Pinch or scroll to zoom. Drag to pan when zoomed in. Tap a structure to visit its key moment.',
};
