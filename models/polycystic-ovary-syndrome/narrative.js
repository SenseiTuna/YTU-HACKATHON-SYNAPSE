export const seconds=18;
export const chapters=[0, .225, .526, .758];
export const positions={ovary:0,follicles:.18,dominant:.493,oocyte:.693,luteum:1};

export function frameAt(t) {
  const chapter=chapters.findLastIndex(u=>t>=u);
  const focus=chapter===0?(t<.092?'ovary':'follicles'):['','dominant','oocyte','luteum'][chapter];
  return {chapter,focus,depot:focus,open:1,reveal:0,approach:0};
}

export const tr={
  title:'Polikistik over sendromu',
  description:'Baskın folikül gelişimini, ovülasyonu ve sarı cisim oluşumunu seçilmiş bir anovulatuvar döngüyle karşılaştırın.',
  language:'English',plate:'Over kesitlerinde folikül gelişimi ve ovülasyon',
  in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',play:'Oynat',pause:'Duraklat',restart:'Başa al',
  phases:'Evre',section:'Kesit',growth:'Seçilim',release:'Ovülasyon',luteal:'Sonuç',timeline:'Zaman',
  depot:'Yapı',auto:'Başlangıç',organ:'Yumurtalık',antral:'Antral foliküller',leading:'Baskın folikül',egg:'Oosit',yellowBody:'Sarı cisim',
  view:'Görünüm',pair:'Karşılaştır',ref:'Referans',case:'Vaka',glass:'Saydamlık',labels:'Etiket',color:'Renk',
  ovary:{
    names:['Ovarium (yumurtalık)','Ovarium (yumurtalık)'],
    captions:['Ovülasyonlu döngü','Ovülasyonsuz bir döngü'],
    notes:['Referansta foliküller dıştaki kortekste, damarlar içteki medullada görülür.','Vaka kesitinde kortekste daha çok küçük folikül var.'],
  },
  follicles:{
    names:['Folliculi ovarici (over folikülleri)','Folliculi ovarici (over folikülleri)'],
    captions:['Sıvı dolu antrum','Çok sayıda küçük antral folikül'],
    notes:['Referansta bir grup folikül büyümeye başlar.','Vakada görülen küçük boşluklar foliküllerin sıvı dolu antrumlarıdır.'],
  },
  dominant:{
    names:['Baskın folikül','Küçük antral foliküller'],
    captions:['Tek folikül belirginleşir','Baskın folikül gelişmez'],
    notes:['Referansta bir folikül büyüyerek yüzeyi kabartır, diğerleri geriler.','Bu örnekte küçük foliküllerin gelişimi duraklar ve hiçbiri baskınlaşmaz.'],
  },
  oocyte:{
    names:['Oocytus (oosit)','Ovülasyon gerçekleşmez'],
    captions:['Oosit ve çevresindeki hücreler','Yüzey kapalı kalır'],
    notes:['Referansta folikül duvarı açılır ve oosit çevresindeki hücrelerle birlikte çıkar.','Bu döngüde over yüzeyi açılmaz ve oosit salınmaz.'],
  },
  luteum:{
    names:['Corpus luteum (sarı cisim)','Sarı cisim oluşmaz'],
    captions:['Kıvrımlı sarı cisim','Küçük foliküller varlığını korur'],
    notes:['Referansta boşalan folikülün duvarı kıvrılır ve progesteron salgılayan sarı cisim gelişir.','Seçilen vakada ovülasyon olmadığı için sarı cisim oluşmaz.'],
  },
  energy:'Çok sayıda folikül varken ovülasyon neden aksayabilir?',
  factors:'Folikül gelişimini etkileyen süreçler',biology:'Folikül gelişimi',androgen:'Androjenler',insulin:'İnsülin',
  texts:[
    'Folikül sayısı, bir oositin salınmaya hazır olduğunu göstermez. PKOS’ta foliküller erken antral evreye kadar gelişebilir. Biri baskınlaşarak olgunlaşmazsa o döngüde ovülasyon gerçekleşmeyebilir.',
    'Androjenler folikül gelişiminde rol oynar. Fazlalıkları, folikülün hormonal uyarılara verdiği yanıtı değiştirerek baskın folikülün seçilmesini güçleştirebilir.',
    'İnsülin direnci olan bazı kişilerde kandaki insülin artar. İnsülin, overin teka hücrelerinde androjen üretimini artırabilir. Bu etki her kişide aynı değildir.',
  ],
  limit:'İki kesit farklı döngüleri aynı ölçekte karşılaştırır. Küçük antral foliküllerle büyük patolojik kistleri ayırt etmek gerekir. Tek başına over görünümü PKOS tanısı koydurmaz. PKOS’ta ovülasyon bazı döngülerde gerçekleşebilir.',
  brain:'Atlasta yumurtalık',r1:'DSÖ · PKOS',r2:'Folikül gelişimi ve PKOS',r3:'Leeds · Over histolojisi',
  hint:'Hareket ve süre temsilîdir. Oosit ve çevresindeki hücreler büyütülmüştür. Döndürmek için sürükleyin. Yakınlaştırınca kesiti kaydırabilirsiniz.',
  loading:'Over kesitleri hazırlanıyor…',fail:'Kesitler görüntülenemedi. WebGL desteğini kontrol edin ve sayfayı yenileyin.',
};

export const en={
  title:'Polycystic ovary syndrome',
  description:'Compare dominant follicle selection, ovulation and corpus luteum formation with one anovulatory cycle.',
  language:'Türkçe',plate:'Follicle development and ovulation in ovarian sections',
  in:'Zoom in',out:'Zoom out',reset:'Reset view',play:'Play',pause:'Pause',restart:'Restart',
  phases:'Phase',section:'Section',growth:'Selection',release:'Ovulation',luteal:'Outcome',timeline:'Time',
  depot:'Structure',auto:'Start',organ:'Ovary',antral:'Antral follicles',leading:'Dominant follicle',egg:'Oocyte',yellowBody:'Corpus luteum',
  view:'View',pair:'Compare',ref:'Reference',case:'Case',glass:'Transparency',labels:'Labels',color:'Colour',
  ovary:{
    names:['Ovarium (ovary)','Ovarium (ovary)'],
    captions:['Ovulatory cycle','One anovulatory cycle'],
    notes:['The reference shows peripheral follicles surrounding a vascular core.','The case shows more small follicles in the cortex.'],
  },
  follicles:{
    names:['Folliculi ovarici (ovarian follicles)','Folliculi ovarici (ovarian follicles)'],
    captions:['Fluid-filled antrum','Many small antral follicles'],
    notes:['A cohort of follicles starts to grow in the reference.','The small spaces in the case are the fluid-filled cavities of antral follicles.'],
  },
  dominant:{
    names:['Dominant follicle','Small antral follicles'],
    captions:['One follicle enlarges','No dominant follicle develops'],
    notes:['One follicle bulges at the surface as others regress in the reference.','In this case growth stalls before a dominant follicle emerges.'],
  },
  oocyte:{
    names:['Oocytus (oocyte)','No ovulation'],
    captions:['Oocyte and surrounding cells','Intact surface'],
    notes:['The reference follicle ruptures, releasing the oocyte with its surrounding cells.','The ovarian surface remains intact in this case and no oocyte is released.'],
  },
  luteum:{
    names:['Corpus luteum (yellow body)','No corpus luteum'],
    captions:['Folded corpus luteum','Small follicles remain'],
    notes:['The emptied follicle wall folds inwards to form the progesterone-secreting corpus luteum.','Without ovulation in this cycle, no corpus luteum forms in the case.'],
  },
  energy:'Why can ovulation fail when so many follicles are present?',
  factors:'Factors in follicle development',biology:'Follicle growth',androgen:'Androgens',insulin:'Insulin',
  texts:[
    'Follicle count alone cannot tell us whether an oocyte is ready for release. In PCOS, several follicles may reach the early antral stage. Ovulation may fail if none becomes dominant and matures.',
    'Androgens play a role in follicle development. An excess can alter the response to hormonal signals and interfere with dominant follicle selection.',
    'In some people, insulin resistance raises circulating insulin. Insulin can stimulate androgen production in ovarian theca cells. This effect varies among individuals.',
  ],
  limit:'The sections compare different cycles at the same scale. Small antral follicles are distinct from large pathological cysts. Ovarian appearance alone cannot establish a diagnosis of PCOS. People with PCOS can ovulate in some cycles.',
  brain:'Ovary in the atlas',r1:'WHO · PCOS',r2:'Follicle development in PCOS',r3:'Leeds · Ovarian histology',
  hint:'Motion and timing are illustrative. The oocyte and surrounding cells are enlarged. Drag to rotate, or to pan when zoomed in.',
  loading:'Preparing ovarian sections…',fail:'Unable to display the sections. Check WebGL support and reload the page.',
};
