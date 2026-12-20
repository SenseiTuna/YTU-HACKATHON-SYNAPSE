export const seconds=18;
export const chapters=[0,.244,.557,.814];
export const positions={auto:0,bowel:.033,villi:.25,enterocyte:.339,capillary:.414,lumen:.584,transit:.728,losses:.864,dehydration:1};

function smooth(t,a,b) {
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return u*u*(3-2*u);
}

export function frameAt(t){
  const chapter=t<.176?0:t<.454?1:t<.78?2:3;
  const focus=t<.145?'bowel':t<.295?'villi':t<.38?'enterocyte':t<.454?'capillary':
    t<.646?'lumen':t<.78?'transit':t<.911?'losses':'dehydration';
  return {
    t,chapter,focus,depot:t>.088&&t<.708?'villi':focus,
    open:1,approach:0,close:smooth(t,.065,.156)*(1-smooth(t,.613,.729)),
    reveal:smooth(t,.134,.226)*(1-smooth(t,.617,.708)),
    overview:smooth(t,.753,.836),hours:smooth(t,.813,1),
  };
}

export function stateAt(view,affected) {
  const t=view.t;
  const impaired=affected?smooth(t,.298,.586):0;
  const retention=affected?smooth(t,.37,.677):0;
  const depletion=affected?smooth(t,.824,.99):0;
  return {
    impaired,retention,depletion,
    flow:t*1.4+(affected?3.11*Math.max(0,t-.365)**1.55:0),
    inward:t*4.7-(affected?2.63*Math.max(0,t-.349):0),
    outward:t*2.47+(affected?3.86*Math.max(0,t-.347):0),
  };
}

export const tr={
  title:'Akut viral gastroenterit',
  description:'Norovirüs örneğinde ince bağırsaktan sıvı emilimini ve karşılanmayan kayıpların vücut sıvısına etkisini karşılaştırın.',
  plate:'İnce bağırsak kesiti, villuslarda sıvı hareketi ve bedensel sıvı dengesi',language:'English',
  phases:'Evreler',start:'Kesit',exchange:'Emilim',flow:'Geçiş',outcome:'Sıvı kaybı',
  part:'Yapı',auto:'Başlangıç',gut:'İnce bağırsak',folds:'Villuslar',cell:'Enterosit',vessel:'Kapiller',space:'Lümen',
  passage:'Sıvı geçişi',outputs:'Dışkı ve kusma',balance:'Dehidrasyon',
  view:'Görünüm',pair:'Karşılaştır',ref:'Referans',case:'Vaka',
  play:'Oynat',pause:'Duraklat',restart:'Başa al',timeline:'Zaman',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  glass:'Saydamlık',labels:'Etiket',color:'Renk',
  scales:[
    ['Açık lümen','Açık lümen'],
    ['Emilim baskın','Emilim azalıyor'],
    ['Daha az sıvı ilerler','Daha fazla sıvı ilerler'],
    ['Sıvı dengesi korunur','Kayıp alımı aşar'],
  ],
  bowel:['Intestinum tenue (ince bağırsak)','İç yüzeydeki kıvrımları izleyin. İnce bağırsak, içeriği ileri taşırken su ve elektrolitleri geri emer.'],
  villi:['Villi intestinales (bağırsak villusları)','Parmak biçimli uzantılar emilim yüzeyini artırır. Lümendeki suyun fırçamsı kenardan epitel altındaki kapiller ağa geçişini izle.'],
  enterocyte:['Enterosit (emici epitel hücresi)','Enterositlerin fırçamsı kenarı lümene bakar. Norovirüs örneğinde bazı villuslar kısalır ve emilim azalır.','Enterositlerin lümene bakan fırçamsı kenarı emilim yüzeyini genişletir.'],
  capillary:['Vas capillare (kılcal damar)','Emilen su, epitelin altındaki dokudan kapiller ağa geçer. Emilim azaldığında lümende daha çok sıvı kalır.','Emilen su, epitelin altındaki dokudan villusun kılcal damarlarına geçerek dolaşıma katılır.'],
  lumen:['Lumen intestini (bağırsak lümeni)','Bu örnekte lümene sıvı geçişi artar ve emilim azalır. Yüzeyin büyük bölümü korunurken lümende daha çok sıvı kalır.','Villuslar arasındaki kriptlerden lümene de sıvı geçer. Emilim baskın olduğunda lümende daha az sıvı kalır.'],
  transit:['Bağırsak içeriğinin geçişi','Bu norovirüs örneğinde lümende daha çok sıvı kalır ve içerik daha hızlı ilerler. Lümen açık kalır.','Emilim sayesinde bağırsak boyunca taşınan sıvı miktarı azalır.'],
  losses:['Saatler içinde sıvı kaybı','Sulu dışkı ve kusma vücuttan su ve elektrolit kaybına yol açar. Damladaki seviye vücudun sıvı durumunu temsil eder.','Sıvı alımı ve kayıplar dengedeyken damladaki seviye sabit kalır.'],
  dehydration:['Dehidrasyon (vücutta sıvı eksikliği)','Sulu dışkı ve kusmayla kaybedilen sıvı alınandan fazlaysa dehidrasyon gelişebilir. Bu örnekte damladaki seviye düşer.','Alım kayıpları karşıladığında vücudun sıvı dengesi korunur.'],
  balanced:'Korunan sıvı dengesi',exchangeBoth:'Emilim ve sekresyon',
  more:'Bağırsaktaki sıvı dengesi bütün bedeni nasıl etkiler?',factors:'Klinik mekanizma',
  texts:[
    'Su ve elektrolitler epitelin iki yönünde hareket eder. Emilimde sıvı lümenden dokuya, sekresyonda ise dokudan lümene geçer. Villusun ucunda emilimi, kriptlerde ise salgıyı izle.',
    'Bu norovirüs örneğinde emilim yüzeyi kısmen azalır ve lümene sıvı geçişi artar. Kalın bağırsağın da geri ememediği fazla su dışkıyla atılabilir.',
    'Kusma ayrı bir kayıp yoludur. Kayıplar karşılanamazsa ağız kuruluğu ve idrar miktarında azalma görülebilir. Dehidrasyonun derecesi kişiden kişiye değişir.',
  ],
  limit:'Bu sahne tek bir klinik örneği anlatır. Hareket hızları ve damladaki seviye temsilîdir. Saat simgesi, kayıpların saatler içinde biriktiğini gösterir.',
  hint:'Villuslarda içe, kriptlerden lümene doğru ilerleyen akışı izleyin. Döndürmek için sürükleyin. Yakınlaştırınca kesiti kaydırabilirsiniz.',
  atlas:'Atlasta jejunum',cdc:'CDC · Norovirüs',niddk:'NIDDK · Sıvı kaybı',study:'İnce bağırsak mukozası',
  loading:'Bağırsak kesitleri hazırlanıyor…',fail:'Kesitler açılamadı. WebGL desteğini kontrol edip sayfayı yenileyin.',
};

export const en={
  title:'Acute viral gastroenteritis',
  description:'Compare fluid absorption in the small intestine and the effects of unreplaced losses in a norovirus example.',
  plate:'Small intestinal section, fluid movement across villi and whole-body fluid balance',language:'Türkçe',
  phases:'Phases',start:'Section',exchange:'Absorption',flow:'Transit',outcome:'Fluid loss',
  part:'Structure',auto:'Start',gut:'Small intestine',folds:'Villi',cell:'Enterocyte',vessel:'Capillary',space:'Lumen',
  passage:'Fluid transit',outputs:'Stool and vomiting',balance:'Dehydration',
  view:'View',pair:'Compare',ref:'Reference',case:'Case',
  play:'Play',pause:'Pause',restart:'Restart',timeline:'Time',in:'Zoom in',out:'Zoom out',reset:'Reset view',
  glass:'Transparency',labels:'Labels',color:'Colour',
  scales:[
    ['Open lumen','Open lumen'],
    ['Net absorption','Reduced absorption'],
    ['Less fluid moves on','More fluid moves on'],
    ['Fluid balance maintained','Loss exceeds intake'],
  ],
  bowel:['Intestinum tenue (small intestine)','Follow the folds of the lining. The small intestine absorbs water and electrolytes as it moves its contents forward.'],
  villi:['Villi intestinales (intestinal villi)','Finger-like projections increase the area for absorption. Follow water from the lumen across the brush border to the capillaries beneath the epithelium.'],
  enterocyte:['Enterocyte (absorptive epithelial cell)','The brush border faces the lumen. In this norovirus example some villi shorten and absorption decreases.','The brush border of each enterocyte faces the lumen and increases the absorptive surface.'],
  capillary:['Vas capillare (capillary)','Absorbed water reaches capillaries through the tissue beneath the epithelium. Reduced absorption leaves more fluid in the lumen.','Absorbed water reaches the circulation through the capillaries in each villus.'],
  lumen:['Lumen intestini (intestinal lumen)','More fluid enters the lumen and less is absorbed. Much of the lining remains intact as fluid accumulates.','Crypts between villi also secrete fluid into the lumen. Net absorption leaves less fluid in the lumen.'],
  transit:['Intestinal transit','In this norovirus example, more fluid moves through the open lumen at a faster rate.','Absorption reduces the volume of fluid travelling along the small intestine.'],
  losses:['Fluid loss over hours','Watery stools and vomiting carry water and electrolytes out of the body. The level in the drop represents hydration.','When intake balances losses, the level in the drop stays steady.'],
  dehydration:['Dehydration','Dehydration can develop when fluid lost through watery stools and vomiting exceeds intake. The level in the drop falls.','When intake replaces losses, the body maintains fluid balance.'],
  balanced:'Fluid balance maintained',exchangeBoth:'Absorption and secretion',
  more:'How does intestinal fluid balance affect the whole body?',factors:'Clinical mechanism',
  texts:[
    'Water and electrolytes move in both directions across the epithelium. Follow absorption across the villus surface and secretion from the crypts into the lumen.',
    'In this norovirus example some absorptive surface is lost and more fluid enters the lumen. Excess water that the colon cannot reclaim can leave in the stool.',
    'Vomiting is a separate route of fluid loss. Dry mouth and reduced urination can occur when losses go unreplaced. The degree of dehydration varies.',
  ],
  limit:'This is one clinical example. Speeds and the level in the drop are illustrative. The clock represents losses accumulating over hours.',
  hint:'Follow inward flow across villi and outward flow from the crypts. Drag to rotate, or to pan when zoomed in.',
  atlas:'Jejunum in the atlas',cdc:'CDC · Norovirus',niddk:'NIDDK · Dehydration',study:'Small intestinal mucosa',
  loading:'Preparing intestinal sections…',fail:'Unable to display the sections. Check WebGL support and reload the page.',
};
