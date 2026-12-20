// All four chapters use the same clock for the two samples and the silent recording.
export const seconds = 14;
export const chapters = [0, .19, .44, .67];

function smooth(t, a, b) {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

export function frameAt(t, selection = 'auto') {
  const chapter = chapters.findLastIndex(start => t >= start);
  const depot = selection !== 'auto' ? selection :
    t < .315 ? 'subcutaneous' : t < .44 ? 'omentum' : 'visceral';
  return {
    chapter, depot,
    open: smooth(t, .03, chapters[1]),
    approach: smooth(t, .49, .55),
    reveal: smooth(t, .53, .63),
    growth: smooth(t, chapters[3], .956),
    focus: chapter === 0 ? 'outline' : t < .575 ? depot :
      t >= .956 ? 'nucleus' : chapter === 3 ? 'growth' : 'sample',
  };
}

export const tr = {
  description:'Benzer karın kesitlerinde yağ dokusunun dağılımını ve hücrelerin büyümesini aynı ölçekte karşılaştırın.',
  title:'Yağ dokusu ve enerji dengesi', section:'Kesit', stores:'Depolar', sample:'Örnekleme', growth:'Büyüme',
  ref:'Referans', case:'Vaka', pair:'Karşılaştır', view:'Görünüm', depot:'Yağ deposu', auto:'Otomatik',
  under:'Deri altı', inside:'Mezenter', apron:'Büyük omentum', glass:'Saydamlık', labels:'Etiket', color:'Renk',
  play:'Oynat', pause:'Duraklat', restart:'Başa al', language:'English', phases:'Evre', timeline:'Zaman',
  plate:'Karın kesiti ve yağ hücreleri', in:'Yakınlaştır', out:'Uzaklaştır', reset:'Görünümü sıfırla',
  loading:'Kesit hazırlanıyor…', fail:'3B görünüm başlatılamadı. Atlas içindeki sessiz kaydı açabilirsin.',
  macro:'Ön taraf yukarıda', micro:'Hücre ölçeği', from:'Örnek alınan yer',
  outline:['Karın kesiti', 'Dış hatlar benzer olsa da yağ dokusunun nerede biriktiği değişebilir. Dış görünüşten tanı konulamaz.'],
  subcutaneous:['Tela subcutanea (deri altı doku)', 'Deri ile karın duvarı kasları arasındaki yağ tabakasını izle. Bu kesitte referans örneğin dış halkası daha kalın.'],
  omentum:['Omentum majus (büyük omentum)', 'Bağırsakların önünü örten bu periton kıvrımındaki yağ, visseral yağ dokusunun bir parçasıdır.'],
  visceral:['Mesenterium (mezenter)', 'Bağırsak kıvrımları arasında mezenterin taşıdığı visseral yağı bul. Bu kesitte vakada daha geniş bir alan kaplıyor.'],
  sampleText:['Adipocytus (yağ hücresi)', 'Beyaz yağ hücresinde büyük bir lipit damlacığı vardır. Örnekleri aynı büyütmede izliyorsun.'],
  growthText:['Adiposit hipertrofisi', 'Uzun süreli enerji fazlasında hücre lipit depolayarak büyüyebilir. Bu örnekte zaman hızlandırıldı.'],
  refGrowth:['Adipocytus (yağ hücresi)', 'Referansta hücre boyutu sabit tutuluyor. Büyümeyi izlemek için karşılaştırma görünümünü seç.'],
  nucleus:['Nucleus (çekirdek)', 'Lipit damlacığı büyüdükçe yassı çekirdek hücrenin kenarında kalır. Yağ dokusu hücre sayısı artarak da genişleyebilir.'],
  energy:'Enerji dengesini neler etkiler?', factors:'Etmenler', biology:'Biyoloji', environment:'Çevre', social:'Sosyal koşullar',
  texts:[
    'Yağ hücrelerinin salgıladığı leptin kanla taşınır. Hypothalamus (hipotalamus) ve beyin sapı bu ve başka sinyalleri birlikte işleyerek iştah ve enerji harcamasının düzenlenmesine katılır.',
    'Ulaşılabilir gıdaların çeşitliliği ve güvenle hareket edilebilen alanlar, günlük beslenme ve fiziksel etkinlik olanaklarını etkiler.',
    'Gelir, çalışma saatleri ve bakım sorumlulukları besleyici gıdaya erişimi, uyku düzenini ve harekete ayrılabilen zamanı etkileyebilir.',
  ],
  limit:'Bu etmenler birlikte işler. Temsili kesitler tek bir kişinin zaman içindeki görüntüleri değildir.',
  r1:'Yağ dokusu', r2:'Enerji dengesi', r3:'DSÖ kaynakları', brain:'Hipotalamusu 3B aç',
  hint:'Kesitte bir yağ deposuna dokun. Sürükleyerek döndür veya yukarı aşağı kaydır. İki parmakla ya da tekerlekle yakınlaştır.',
};
export const en = {
  description:'Compare abdominal fat distribution and fat cell growth at matching magnification.',
  title:'Adipose tissue and energy balance', section:'Section', stores:'Depots', sample:'Sample', growth:'Growth',
  ref:'Reference', case:'Case', pair:'Compare', view:'View', depot:'Fat depot', auto:'Automatic',
  under:'Subcutaneous', inside:'Mesentery', apron:'Greater omentum', glass:'Transparency', labels:'Labels', color:'Color',
  play:'Play', pause:'Pause', restart:'Restart', language:'Türkçe', phases:'Stage', timeline:'Time',
  plate:'Abdominal section and fat cells', in:'Zoom in', out:'Zoom out', reset:'Reset view',
  loading:'Preparing the section…', fail:'3D view unavailable. Open the silent recording in the atlas.',
  macro:'Anterior at top', micro:'Cellular scale', from:'Sampled from',
  outline:['Abdominal section', 'Similar outlines can conceal different fat distributions. Appearance alone cannot establish a diagnosis.'],
  subcutaneous:['Tela subcutanea (subcutaneous tissue)', 'Follow the fat between the skin and the abdominal muscles. The outer band is thicker in this reference section.'],
  omentum:['Omentum majus (greater omentum)', 'The fat in this peritoneal fold draped over the bowel is part of the visceral fat depot.'],
  visceral:['Mesenterium (mesentery)', 'Find the visceral fat in the mesentery between loops of bowel. It occupies a larger area in this case.'],
  sampleText:['Adipocytus (fat cell)', 'A white fat cell contains one large lipid droplet. Both specimens use the same magnification.'],
  growthText:['Adipocyte hypertrophy', 'Over a prolonged energy surplus, cells may grow as they store lipids. The animation speeds up this process.'],
  refGrowth:['Adipocytus (fat cell)', 'Cell size stays constant in the reference. Select Compare to see growth in the other sample.'],
  nucleus:['Nucleus', 'As the lipid droplet grows, the flattened nucleus stays at the cell edge. Adipose tissue can also expand by adding cells.'],
  energy:'What affects energy balance?', factors:'Factors', biology:'Biology', environment:'Environment', social:'Social factors',
  texts:[
    'Fat cells release leptin into the bloodstream. The hypothalamus and brainstem integrate this and other signals to help regulate appetite and energy expenditure.',
    'The range of food available and access to safe places to move influence daily options for eating and physical activity.',
    'Income, work schedules and caregiving responsibilities can affect access to nutritious food, sleep patterns and time for physical activity.',
  ],
  limit:'These factors interact. The sections represent two different examples at the same level.',
  r1:'Adipose tissue', r2:'Energy balance', r3:'WHO overview', brain:'View the hypothalamus in 3D',
  hint:'Tap a fat depot in the section. Drag sideways to rotate or vertically to pan. Pinch or use the mouse wheel to zoom.',
};
