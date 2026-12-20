export const seconds = 18;
// Seek to a readable example within each phase, including while paused.
export const chapters = [0, .36, .64, .96];
export const positions = {
  auto:0, cej:.10, sulcus:.174, gingiva:.36, attachment:.56,
  cementum:.61, pocket:.77, ligament:.865, bone:1,
};

export function smooth(x, a, b) {
  const u = Math.max(0,Math.min(1,(x-a)/(b-a)));
  return u*u*(3-2*u);
}

export function frameAt(t) {
  const chapter = t<.2 ? 0 : t<.45 ? 1 : t<.68 ? 2 : 3;
  const focus = t<.14 ? 'cej' : t<.2 ? 'sulcus' : t<.45 ? 'gingiva' : t<.585 ? 'attachment' :
    t<.635 ? 'cementum' : t<.80 ? 'pocket' : t<.89 ? 'ligament' : 'bone';
  return {
    chapter, focus, depot:focus, open:1, approach:0, reveal:0,
    settle:smooth(t,0,.135), plaque:smooth(t,.2,.32),
    edema:smooth(t,.2,.36), detachment:smooth(t,.45,.635),
    resorption:smooth(t,.68,.955),
  };
}

export const tr = {
  title:'Periodontitis ve diş desteği',
  description:'Diş eti, ataşman ve kemik desteğini aynı dişin iki kesitinde karşılaştırın.',
  plate:'Alt küçük azı dişi ve destek dokularının boyuna kesiti',
  ref:'Referans', case:'Vaka', pair:'Karşılaştır', view:'Görünüm', part:'Yapı', auto:'Başlangıç',
  start:'Sağlıklı doku', swelling:'Gingivit', loss:'Ataşman kaybı', defect:'Kemik kaybı',
  border:'Mine-sement sınırı', groove:'Sulkus', gum:'Diş eti', junction:'Ataşman', root:'Sement',
  depth:'Periodontal cep', fibres:'Periodontal bağ', crest:'Alveol kemiği',
  play:'Oynat', pause:'Duraklat', restart:'Başa al', in:'Yakınlaştır', out:'Uzaklaştır', reset:'Görünümü sıfırla',
  glass:'Saydamlık', labels:'Etiket', color:'Renk', phases:'Evre', timeline:'Zaman', language:'English',
  loading:'Kesitler hazırlanıyor…', fail:'3B görüntü açılamadı. WebGL desteğini kontrol edip sayfayı yenile.',
  scales:[
    ['Sabit sınır','Sabit sınır'],['İnce diş eti kenarı','Şişmiş diş eti kenarı'],
    ['Sığ sulkus','Derinleşen cep'],['Yüksek kret','Azalmış destek'],
  ],
  cej:['Mine-sement sınırı (CEJ)','Enamelum (mine) ile cementum (sement) dişin boynunda birleşir. Kesitin sağında bu sabit noktaya göre diş etini ve kemiği izle.'],
  sulcus:['Sulcus gingivalis (diş eti oluğu)','Diş eti kenarı ile diş yüzeyi arasındaki sığ oluğun tabanı, mine-sement sınırının yakınındadır.'],
  gingiva:['Gingiva (diş eti)','Plak biriken tarafta diş eti kızarır ve şişer. Oluk derin görünebilir. Tutunma düzeyi ve kemik yüksekliği şimdilik korunur.'],
  attachment:['Epithelium junctionale (birleşim epiteli)','Bu duyarlı bireyde dişe tutunma kaybı başlar. Cebin tabanı mine-sement sınırından kök ucuna doğru ilerler. Her gingivit böyle ilerlemez.'],
  cementum:['Cementum (sement)','Kökü örten ince tabakanın bir bölümü artık cebin duvarıdır. Kron ve kök aynı konumda kalır.'],
  pocket:['Periodontal cep','Kök yüzeyi ile diş eti arasındaki koyu aralığı izle. Cep tabanı artık sabit mine-sement sınırının altında.'],
  ligament:['Ligamentum periodontale (periodontal bağ)','Kök sementini kemiğe bağlayan eğik lifleri karşılaştır. Kemik kaybıyla birlikte kökün üst bölümündeki lif desteği azalır.'],
  bone:['Os alveolare (alveol kemiği)','Sağdaki kemik kretini sabit mine-sement sınırıyla karşılaştır. Kron sağlam kalırken kret kök ucuna yaklaşır ve dişin desteği azalır.'],
  healthy:{
    gingiva:'Diş eti kenarı dişe doğru incelir. Sığ oluğun tabanı mine-sement sınırına yakındır.',
    attachment:'Birleşim epiteli oluğun tabanında dişe tutunur ve alttaki dokuların korunmasına yardım eder.',
    cementum:'Kök dentinini örten sement, periodontal bağ liflerinin tutunduğu mineralize tabakadır.',
    pocket:'Bu kesitte diş eti oluğu sığdır. Tutunma düzeyi korunur.',
    ligament:'Lif demetleri kök sementi ile diş yuvasının duvarı arasında uzanır ve çiğneme yükünü dağıtır.',
    bone:'Alveol kemiğinin üst kenarı olan kret, mine-sement sınırının biraz altında kalır.',
  },
  healthyPocket:'Sulcus gingivalis (diş eti oluğu)',
  more:'Cep derinliği ile ataşman kaybı nasıl ayrılır?', factors:'Destek dokuları',
  texts:[
    'Sondalama derinliği diş eti kenarından oluğun ya da cebin tabanına kadar değerlendirilir. Şişme, kenarı krona doğru yükselterek bu derinliği tek başına artırabilir.',
    'Klinik ataşman düzeyi, diş eti kenarı değişse bile sabit kalan mine-sement sınırına göre değerlendirilir. Gingivit ataşman kaybı olmadan da görülebilir.',
    'Bu örnekte kayıp kesitin sağ yüzünde yoğunlaşır. Cep tabanı, kemik kreti ve diş eti kenarı üç ayrı anatomik düzeydir.',
  ],
  limit:'Tek köklü bir küçük azı dişinin temsili kesitidir. Zaman hızlandırılmıştır. Lifler ve ince doku katmanları okunabilirlik için büyütülmüştür. Evreler klinik sınıflama değildir.',
  atlas:'Atlasta küçük azı dişi', nidcr:'NIDCR diş eti hastalığı', histology:'Periodonsiyum histolojisi', isp:'Periodontal değerlendirme',
  hint:'Döndürmek için yana, kaydırmak için yukarı veya aşağı sürükle. İki parmakla ya da tekerlekle yakınlaş. Saydamlık ön mine yüzeyini ayarlar.',
};

export const en = {
  title:'Periodontitis and tooth support',
  description:'Compare the gingiva, attachment and bone supporting the same tooth in two sections.',
  plate:'Longitudinal section of a mandibular premolar and its supporting tissues',
  ref:'Reference', case:'Case', pair:'Compare', view:'View', part:'Structure', auto:'Start',
  start:'Healthy tissue', swelling:'Gingivitis', loss:'Attachment loss', defect:'Bone loss',
  border:'Cementoenamel junction', groove:'Sulcus', gum:'Gingiva', junction:'Attachment', root:'Cementum',
  depth:'Periodontal pocket', fibres:'Periodontal ligament', crest:'Alveolar bone',
  play:'Play', pause:'Pause', restart:'Restart', in:'Zoom in', out:'Zoom out', reset:'Reset view',
  glass:'Transparency', labels:'Labels', color:'Color', phases:'Stage', timeline:'Time', language:'Türkçe',
  loading:'Preparing sections…', fail:'Unable to display the 3D view. Check WebGL support and reload.',
  scales:[
    ['Fixed junction','Fixed junction'],['Thin gingival margin','Swollen gingival margin'],
    ['Shallow sulcus','Deepening pocket'],['High crest','Reduced support'],
  ],
  cej:['Cementoenamel junction (CEJ)','Find the point where the pale enamel of the crown meets the cementum covering the root. Watch the tissues on the right of the section against this fixed landmark.'],
  sulcus:['Sulcus gingivalis (gingival sulcus)','The shallow groove between the gingival margin and the tooth ends near the cementoenamel junction.'],
  gingiva:['Gingiva (gum)','The margin reddens and swells where plaque accumulates. The sulcus may look deeper while the attachment and bone levels remain stable.'],
  attachment:['Junctional epithelium','This susceptible individual begins to lose attachment. The pocket base moves towards the root tip. Gingivitis does not always progress this way.'],
  cementum:['Cementum','Part of the thin covering of the root now forms one wall of the pocket. The crown and root stay in place.'],
  pocket:['Periodontal pocket','Follow the dark space between the root and the gingiva. Its base now lies below the fixed cementoenamel junction.'],
  ligament:['Ligamentum periodontale (periodontal ligament)','Compare the oblique fibres linking the cementum to bone. As bone is lost, fewer fibres support the upper part of the root.'],
  bone:['Os alveolare (alveolar bone)','Compare the crest on the right with the fixed cementoenamel junction. It moves towards the root tip. The crown remains intact as the tooth loses support.'],
  healthy:{
    gingiva:'The gingival margin tapers towards the tooth. The shallow groove ends near the cementoenamel junction.',
    attachment:'Junctional epithelium attaches to the tooth at the base of the sulcus and helps protect the tissues below.',
    cementum:'Cementum is the mineralised layer over root dentine that anchors the periodontal ligament fibres.',
    pocket:'The sulcus is shallow here. Attachment is preserved.',
    ligament:'Fibre bundles span the gap between root cementum and socket wall and distribute chewing forces.',
    bone:'The upper edge of alveolar bone, the crest, lies just below the cementoenamel junction.',
  },
  healthyPocket:'Sulcus gingivalis (gingival sulcus)',
  more:'How do pocket depth and attachment loss differ?', factors:'Supporting tissues',
  texts:[
    'Probing depth is assessed from the gingival margin to the base of the sulcus or pocket. Swelling alone may increase it by raising the margin towards the crown.',
    'Clinical attachment level is assessed relative to the fixed cementoenamel junction even when the gingival margin changes. Gingivitis can occur without attachment loss.',
    'Loss is concentrated on the right of this section. The pocket base, alveolar crest and gingival margin are three distinct landmarks.',
  ],
  limit:'Illustrative single-rooted premolar. Time is compressed and fibres and thin layers are enlarged for visibility. The four scenes do not represent clinical staging.',
  atlas:'Premolar in the atlas', nidcr:'NIDCR gum disease', histology:'Periodontium histology', isp:'Periodontal assessment',
  hint:'Drag sideways to rotate or vertically to pan. Pinch or scroll to zoom. Transparency adjusts the front enamel surface.',
};
