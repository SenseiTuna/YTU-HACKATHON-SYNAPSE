import type { ClinicalProfile } from './clinicalProfiles';

export const clinicalRespiratoryDigestive = {
  pneumonia: {
    causes: 'Pnömoni akciğer dokusunun enfeksiyonudur. Toplumdan edinilen lober pnömoninin klasik etkenlerinden biri pnömokoktur (Streptococcus pneumoniae). Başka bakteriler ve solunum virüsleri de pnömoni yapabilir. İleri yaş, yutma güçlüğü ve kronik akciğer hastalığı enfeksiyona yatkınlığı artırır.',
    mechanism: 'Bu vakada sağ alt lobdaki alveollerin içine inflamasyon sıvısı ve hücreler dolar. Bu bölge solukla daha az havalanırken çevresindeki kapillerlerden kan geçmeye devam eder. Kana yeterince oksijen aktarılamaması hipoksemiyi, hava içeriğinin azalması da grafideki konsolidasyonu açıklar.',
    presentation: 'Ateş, öksürük, balgam ve soluk almakla artan yan ağrısı görülebilir. Tutulan alanda inspiratuvar raller veya bronşiyal solunum sesi duyulabilir. Yaşlı bir hastada yeni konfüzyon, takipne ya da işlev kaybı, belirgin ateş ve öksürükten önce fark edilebilir.',
    diagnosis: 'Solunum sayısı, oksijen satürasyonu ve dolaşım bulguları hastalığın ağırlığını değerlendirmeye yardım eder. Uygun klinik tabloya eşlik eden yeni akciğer opasitesi tanıyı destekler. Lober dağılım tek başına etkeni belirlemez. Kan ve balgam kültürü gibi mikrobiyolojik incelemeler özellikle ağır vakalarda veya belirli etkenlerden şüphelenildiğinde seçilir.',
    complications: 'İnflamasyon plevraya uzanırsa parapnömonik efüzyon, sıvı enfekte olursa ampiyem gelişebilir. Yaygın tutulum solunum yetersizliğine, sistemik enfeksiyon sepsise yol açabilir. Hızla artan solunum sıkıntısı, siyanoz veya bilinç değişikliği acil değerlendirme gerektirir.',
    sources: [
      ['NHLBI · Pnömoni ve alveol tutulumu', 'https://www.nhlbi.nih.gov/health/pneumonia'],
      ['NHLBI · Pnömonide tanısal incelemeler', 'https://www.nhlbi.nih.gov/health/pneumonia/diagnosis'],
    ],
  },
  asthma: {
    causes: 'Astımda genetik yatkınlık ve çevresel maruziyetler hava yollarının aşırı duyarlılığına katkı sağlar. Alerjenler, viral solunum yolu enfeksiyonları, egzersiz, soğuk hava veya iş yerindeki duyarlılaştırıcı maddeler yakınmaları tetikleyebilir. Bir kişide birden fazla tetikleyici bulunabilir.',
    mechanism: 'Bronş çevresindeki düz kasın kasılması, mukoza ödemi ve mukus birikimi lümeni daraltır. Daralmış küçük hava yollarından nefes verirken hava daha zor çıkar. Bir sonraki soluk başladığında önceki soluğun havası tam boşalmamış olabilir. Bu durum hava hapsine ve göğüste sıkışmaya katkıda bulunur.',
    presentation: 'Hışıltı, öksürük, nefes darlığı ve göğüste sıkışma ataklar halinde gelir. Gece veya sabaha karşı artış ve günler arasında değişkenlik tipiktir. Ataklar arasında muayene normal olabilir. Ağır atakta hava hareketi çok azaldığında hışıltının kaybolup solunum seslerinin belirgin azalması tehlike işaretidir.',
    diagnosis: 'Değişken semptom öyküsüne, ekspiratuvar hava akımının değişken olduğunu gösteren objektif kanıt aranır. Spirometride bronkodilatör sonrası akım artışı bunu destekler. İlk ölçüm normalse semptom sırasında tekrarlama, seri tepe akım ölçümleri veya seçilmiş olguda bronş provokasyonu yardımcı olabilir.',
    complications: 'Ağır alevlenmede solunum kasları yorulabilir, karbondioksit yükselebilir ve solunum yetersizliği gelişebilir. Yalnızca birkaç sözcükle konuşabilme, uykuya eğilim veya belirgin solunum çabası acil değerlendirme gerektirir. Bazı hastalarda uzun dönemde hava akımı kısıtlılığının bir bölümü kalıcı hale gelir.',
    sources: [
      ['GINA · Astım tanısı ve alevlenme değerlendirmesi', 'https://ginasthma.org/2026-gina-summary-guide/'],
      ['GINA · Astım strateji raporu', 'https://ginasthma.org/wp-content/uploads/2026/05/GINA-2026-Strategy-Report-WMS.pdf'],
    ],
  },
  emphysema: {
    causes: 'Amfizem, KOAH içinde görülebilen yapısal bir akciğer hasarıdır. En sık neden uzun süreli tütün dumanı maruziyetidir. Biyokütle dumanı ve mesleki tozlar da KOAH riskine katkıda bulunur. Genç yaşta başlayan veya sigara öyküsüyle açıklanamayan yaygın amfizemde alfa-1 antitripsin eksikliği akla gelir.',
    mechanism: 'Alveoller arasındaki bölmelerin yıkılması komşu hava boşluklarını birleştirir. Gaz değişim yüzeyi ve küçük hava yollarını açık tutan elastik doku desteği azalır. Ekspirasyonda bu yollar erken kapanınca akciğerde hava kalır. Eforla nefes araları kısaldığında hava hapsi artabilir ve hasta yeni bir nefes almakta zorlanabilir.',
    presentation: 'Başlangıçta yokuşta veya olağan yürüyüş hızında nefes darlığı gelişebilir. Efor kapasitesi giderek azalır. Öksürük ve balgam miktarı kişiye göre değişir. İleri hastalıkta uzamış ekspirasyon, azalmış solunum sesleri veya büzük dudakla soluma görülebilir.',
    diagnosis: 'Semptom ve maruziyet öyküsüyle birlikte bronkodilatör sonrası spirometride FEV₁/FVC oranının 0,70’in altında olması kalıcı akım kısıtlılığını destekler. Amfizemin anatomik dağılımı BT ile değerlendirilebilir. Karbonmonoksit difüzyon kapasitesindeki düşüş, alveol-kapiller yüzey kaybıyla uyumludur. BT’deki amfizem ile spirometrik KOAH tanısı farklı bulguları tarif eder.',
    complications: 'Fiziksel etkinlik ve solunum rezervi giderek azalabilir. Bülün plevraya açılması ani pnömotoraksa yol açabilir. İleri hastalık kronik hipoksemi, pulmoner hipertansiyon ve sağ kalp yüklenmesiyle seyredebilir. Yeni, ani tek taraflı göğüs ağrısı ve nefes darlığı acil değerlendirme gerektirir.',
    sources: [
      ['GOLD · KOAH tanısında spirometri', 'https://goldcopd.org/spirometry-quick-guide/'],
      ['NHLBI · KOAH risk etkenleri', 'https://www.nhlbi.nih.gov/health/copd/causes'],
      ['NHLBI · Alfa-1 antitripsin eksikliği', 'https://www.nhlbi.nih.gov/health/alpha-1-antitrypsin-deficiency'],
    ],
  },
  pneumothorax: {
    causes: 'Pnömotoraks bilinen akciğer hastalığı olmayan bir kişide kendiliğinden gelişebilir. Amfizem gibi altta yatan hastalıklar da hava kaçağına zemin hazırlar. Göğüs travması, bazı girişimler veya pozitif basınçlı ventilasyon diğer olası nedenlerdir.',
    mechanism: 'Hava visseral ve parietal plevra arasına girdiğinde akciğeri göğüs duvarına doğru açık tutan basınç farkı azalır. Akciğer kendi elastik geri çekilmesiyle içe doğru küçülür. Kaçak tek yönlü hale gelir ve basınç giderek yükselirse mediastinal yapılar etkilenir, kalbe venöz dönüş azalabilir. Bu tablo tansiyon pnömotoraksıdır.',
    presentation: 'Ani başlayan tek taraflı, batıcı ve solukla artan göğüs ağrısı ile nefes darlığı tipiktir. Etkilenen tarafta solunum sesleri azalabilir. Küçük pnömotoraksta muayene bulguları silik kalabilir. Altta ciddi akciğer hastalığı varsa sınırlı bir kollaps bile belirgin solunum sıkıntısı yapabilir.',
    diagnosis: 'Stabil hastada akciğer grafisinde visseral plevra çizgisi ve çizginin dışında damar izlerinin kaybolması aranır. Yatak başı ultrasonografi yardımcı olabilir, belirsiz olgularda BT kullanılabilir. Hızla bozulan dolaşım ve ciddi solunum sıkıntısıyla tansiyon pnömotoraksından şüphelenildiğinde klinik acil müdahale görüntüleme için geciktirilmez.',
    complications: 'Devam eden hava kaçağı akciğerin yeniden genişlemesini güçleştirebilir. Daha sonra aynı veya karşı tarafta nüks olabilir. Tansiyon pnömotoraksında hipotansiyon obstrüktif şoka ve dolaşım durmasına ilerleyebilir. Ani göğüs ağrısına ağır nefes darlığı veya bayılma eşlik ediyorsa Türkiye’de 112 aranmalıdır.',
    sources: [
      ['NHLBI · Plevral boşlukta hava ve pnömotoraks', 'https://www.nhlbi.nih.gov/health/pleural-disorders/types'],
      ['NHLBI · Plevral hastalıklarda tanı', 'https://www.nhlbi.nih.gov/health/pleural-disorders/diagnosis'],
      ['NICE · Travmada tansiyon pnömotoraksının acil değerlendirilmesi', 'https://www.nice.org.uk/guidance/ng39/chapter/Recommendations'],
    ],
  },
  'pulmonary-embolism': {
    causes: 'Pulmoner emboli çoğunlukla bacak veya pelvisin derin venlerinde oluşan trombüsün bir parçasının kopmasıyla gelişir. Büyük ameliyat, immobilizasyon, aktif kanser, gebelik ve östrojen kullanımı venöz tromboemboli riskini artırır. Her hastada belirgin bir tetikleyici saptanamayabilir.',
    mechanism: 'Embolus sağ kulakçık ve sağ karıncıktan geçerek pulmoner arterin bir dalına yerleşir. O bölgedeki alveoller havalanmayı sürdürürken kapiller perfüzyon azalır ve fizyolojik ölü boşluk artar. Tıkanıklık yükü büyükse pulmoner damar direnci aniden yükselir. Sağ karıncığın genişlemesi ve debisinin düşmesi sistemik hipotansiyona yol açabilir.',
    presentation: 'Ani nefes darlığı, takipne ve soluk almakla artan göğüs ağrısı sık ipuçlarıdır. Hemoptizi, senkop veya tek bacakta yeni şişlik eşlik edebilir. Bacak bulgularının olmaması emboliyi dışlamaz. Ani nefes darlığına bayılma, göğüs ağrısı veya dolaşım bozukluğu eşlik ediyorsa Türkiye’de 112 aranmalıdır.',
    diagnosis: 'Stabil hastada önce klinik olasılık değerlendirilir. Düşük veya orta olasılıkta uygun eşikle negatif D-dimer emboliyi dışlamaya yardım eder. Pozitif sonuç enfeksiyonda ve başka durumlarda da görülebilir. Yüksek olasılıkta doğrudan görüntülemeye geçilir. BT pulmoner anjiyografi arter içindeki dolum kusurunu gösterir. Uygun hastalarda ventilasyon-perfüzyon sintigrafisi alternatif sağlar.',
    complications: 'Periferik emboli plevraya komşu hemorajik infarkta yol açabilir. Büyük akut embolide sağ karıncık yetersizliği ve şok gelişebilir. Olaydan aylar sonra süren efor dispnesi varsa kalıcı damar tıkanıklığı ve kronik tromboembolik pulmoner hipertansiyon açısından değerlendirme gerekebilir.',
    sources: [
      ['AHA/ACC · Erişkinde akut pulmoner emboli kılavuzu', 'https://doi.org/10.1161/CIR.0000000000001415'],
      ['NHLBI · Pulmoner embolinin bulguları ve sonuçları', 'https://www.nhlbi.nih.gov/health/pulmonary-embolism'],
    ],
  },
  gerd: {
    causes: 'Mide içeriğinin yemek borusuna geri kaçışı rahatsız edici yakınmalara veya doku hasarına yol açtığında gastroözofageal reflü hastalığı düşünülür. Alt özofagus sfinkterinin geçici gevşemeleri, hiatus hernisi ve artmış karın içi basınç reflüyü kolaylaştırır. Obezite ve gebelik de riski artırır.',
    mechanism: 'Alt özofagus sfinkteri ve diyafram krusları gastroözofageal bileşkede bir basınç bariyeri oluşturur. Bariyer gevşediğinde mide içeriği basınç farkıyla distal özofagusa doğru yükselir. Özofagusun peristaltik temizliği yetersizse mukoza ile temas süresi uzar. Bazı hastalarda yakınmalar belirginken endoskopide erozyon görülmeyebilir.',
    presentation: 'Yemek sonrası veya yatarken artan retrosternal yanma ve ağza ekşi içerik gelmesi tipiktir. Disfaji, yutarken ağrı, gastrointestinal kanama veya istemsiz kilo kaybı ileri inceleme gerektirir. Yeni göğüs ağrısı özellikle nefes darlığı, terleme veya eforla ilişki varsa acilen kalp kaynaklı nedenler açısından değerlendirilir.',
    diagnosis: 'Tipik yakınmalar ve alarm bulgularının varlığı ilk yaklaşımı belirler. Endoskopi özofajit, darlık veya Barrett özofagusu gibi komplikasyonları değerlendirebilir. Normal endoskopide tanı hâlâ belirsizse ambulatuvar pH veya pH-impedans izlemi özofagustaki reflü maruziyetini ve yakınmalarla zaman ilişkisini ölçer.',
    complications: 'Süregen maruziyet eroziv özofajit ve kanamaya yol açabilir. İyileşme sırasında gelişen skar dokusu peptik darlık oluşturarak katı gıdalarda takılmaya neden olabilir. Bazı kişilerde gelişen Barrett metaplazisi özofagus adenokarsinomu riskini artırır.',
    sources: [
      ['NIDDK · Reflü belirtileri ve nedenleri', 'https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/symptoms-causes'],
      ['NIDDK · Endoskopi ve reflü izlemi', 'https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/diagnosis'],
    ],
  },
  'gastritis-ulcer': {
    causes: 'Helicobacter pylori kronik gastritin ve peptik ülserin başlıca nedenlerindendir. Nonsteroid antiinflamatuvar ilaçlar (NSAİİ) mukozanın koruyucu prostaglandinlerini azaltarak gastropati ve ülser riskini artırır. Otoimmün gastritte bağışıklık yanıtı mide gövdesindeki pariyetal hücreleri hedef alır.',
    mechanism: 'Gastritte mide mukozasında inflamasyon vardır. Peptik ülserde mide veya duodenum duvarındaki doku kaybı mukozanın kas tabakasını (muscularis mucosae) aşar. Daha yüzeysel erozyon bu tabakayı geçmez. Ülserin tabanında damar açığa çıkarsa kanama, hasar duvarın tamamına ilerlerse perforasyon gelişebilir. Gastrit her hastada ülsere ilerlemez.',
    presentation: 'Epigastrik yanma veya ağrı, erken doyma ve bulantı görülebilir. Ağrının öğünlerle zaman ilişkisi ülserin yerini güvenle belirlemez. Bazı hastalarda ilk bulgu demir eksikliği anemisi, siyah katranımsı dışkı (melena) ya da kanlı kusmadır. Ani şiddetli karın ağrısı ve karında sertlik perforasyon düşündürür.',
    diagnosis: 'Öyküde NSAİİ kullanımı ve kanama bulguları sorgulanır. Aktif H. pylori enfeksiyonu üre nefes testi veya dışkı antijeniyle araştırılabilir. Yakın zamanda kullanılan proton pompası inhibitörleri ve antibiyotikler yalancı negatif sonuca yol açabilir. Gerektiğinde endoskopi ülseri gösterir. Biyopsi gastritin tipini ve şüpheli mide ülserinde malignite olasılığını değerlendirmeye yardım eder.',
    complications: 'Peptik ülser kanaması akut hacim kaybına, perforasyon peritonite ve pilor yakınındaki skar mide çıkış tıkanıklığına yol açabilir. Otoimmün atrofik gastritte intrinsik faktör kaybına bağlı B₁₂ eksikliği gelişebilir. Kanlı kusma, melena ile baygınlık veya ani yaygın karın ağrısı acil değerlendirme gerektirir.',
    sources: [
      ['NIDDK · Gastritte tanı ve biyopsi', 'https://www.niddk.nih.gov/health-information/digestive-diseases/gastritis-gastropathy/diagnosis'],
      ['NIDDK · Peptik ülserde tanı', 'https://www.niddk.nih.gov/health-information/digestive-diseases/peptic-ulcers-stomach-ulcers/diagnosis'],
      ['NIDDK · Peptik ülser ve komplikasyonlar', 'https://www.niddk.nih.gov/health-information/digestive-diseases/peptic-ulcers-stomach-ulcers/definition-facts'],
    ],
  },
  gallstones: {
    causes: 'Safra içindeki kolesterol veya bilirubin bileşikleri kristalleşip büyüyerek taş oluşturabilir. Obezite, hızlı kilo kaybı ve gebelik kolesterol taşı gelişimine katkıda bulunabilir. Kronik hemolizde bilirubin yükünün artması pigment taşı oluşumuna zemin hazırlar. Kesede taş bulunması her zaman yakınma yaratmaz.',
    mechanism: 'Taş kese çıkışını geçici olarak kapatırsa kasılan kese içinde basınç artar ve biliyer ağrı oluşur. Sistik kanal tıkanıklığı sürerse akut kolesistit gelişebilir. Koledoka geçen taş ise karaciğerden duodenuma safra akışını engeller. Ampulla düzeyinde pankreas kanalının drenajı da etkilenebilir.',
    presentation: 'Biliyer kolik çoğunlukla sağ üst kadranda veya epigastriumda, sağ kürek kemiğine yayılabilen ve bir süre sürekli kalan ağrıdır. Ağrıya bulantı eşlik edebilir. Saatlerce süren ağrı, ateş ve lokal hassasiyet kolesistiti düşündürür. Sarılık ve koyu idrar eşlik ettiğinde ana safra yolu tıkanıklığı araştırılır.',
    diagnosis: 'Ultrasonografi safra kesesi taşlarını, kese duvarını ve safra yolu çapını değerlendirir. Bilirubin, alkalen fosfataz ve transaminazlar kanal tıkanıklığı açısından yorumlanır. Ultrasonda koledok taşı görülmese bile klinik şüphe sürüyorsa MR kolanjiyopankreatografi veya endoskopik ultrasonografi yardımcı olabilir. ERCP aynı seansta taşı çıkarmaya da olanak verir.',
    complications: 'Sistik kanal tıkanıklığının sürmesi kese duvarında inflamasyon ve nadiren perforasyon oluşturabilir. Koledok tıkanıklığına enfeksiyon eklenmesi akut kolanjite, ampuller tıkanıklık akut pankreatite neden olabilir. Ateş veya titreme, sarılık ve sağ üst kadran ağrısının birlikteliği acil değerlendirme gerektirir.',
    sources: [
      ['NIDDK · Safra taşı belirtileri ve nedenleri', 'https://www.niddk.nih.gov/health-information/digestive-diseases/gallstones/symptoms-causes'],
      ['NIDDK · Safra yolu görüntüleme yöntemleri', 'https://www.niddk.nih.gov/health-information/digestive-diseases/gallstones/diagnosis'],
      ['NIDDK · Safra taşı ile pankreatit ilişkisi', 'https://www.niddk.nih.gov/health-information/digestive-diseases/pancreatitis/symptoms-causes'],
    ],
  },
  'fatty-liver': {
    causes: 'Hepatik steatoz, hepatositlerde yağ birikimini tarif eder. Bu vakada metabolik işlev bozukluğu ile ilişkili steatotik karaciğer hastalığı (MASLD) ele alınır. Tip 2 diyabet, abdominal obezite ve dislipidemi sık eşlik eder. Alkol maruziyeti, bazı ilaçlar ve başka karaciğer hastalıkları öyküde ayrıca değerlendirilir.',
    mechanism: 'İnsülin direnciyle yağ dokusundan karaciğere daha fazla yağ asidi gelir ve karaciğerin yağ sentezi artabilir. Hepatositler trigliseridi damlacıklar halinde depolar. Bazı hastalarda hücre hasarı, balonlaşma ve inflamasyon eklenerek steatohepatit (MASH) gelişir. Süren hasara eşlik eden bağ dokusu birikimi fibrozis oluşturabilir.',
    presentation: 'Çoğu kişi belirtisizdir ve yağlanma başka nedenle yapılan görüntülemede saptanır. Halsizlik veya sağ üst kadranda dolgunluk özgül olmayan yakınmalardır. Asit, sarılık ya da bilinç değişikliği ileri karaciğer hastalığı olasılığını gündeme getirir.',
    diagnosis: 'Değerlendirmede metabolik riskler, alkol kullanımı ve diğer nedenler gözden geçirilir. Görüntüleme yağlanmayı gösterebilir. Normal aminotransferazlar ileri fibrozisi dışlamaz. FIB-4 gibi kan temelli skorlar ve gerektiğinde elastografi fibrozis riskini sınıflandırır. Seçilmiş olgularda biyopsi steatohepatiti ve fibrozisin evresini değerlendirmeye yardım eder.',
    complications: 'Karaciğerle ilişkili uzun dönem risk, özellikle fibrozisin derecesiyle artar. İleri fibrozis siroza, portal hipertansiyona, dekompansasyona ve hepatoselüler karsinoma ilerleyebilir. Basit steatozu olan her kişide bu seyir görülmez. Eşlik eden metabolik riskler nedeniyle kardiyovasküler olaylar da önemlidir.',
    sources: [
      ['EASL–EASD–EASO · MASLD klinik uygulama kılavuzu', 'https://easl.eu/publication/easl-easd-easo-clinical-practice-guidelines-managment-of-metabolic-dysfunction-associated-steatotic-liver-disease/'],
      ['NIDDK · Karaciğer yağlanması ve fibrozisin değerlendirilmesi', 'https://www.niddk.nih.gov/health-information/liver-disease/nafld-nash/diagnosis'],
    ],
  },
  ibs: {
    causes: 'İrritabl bağırsak sendromu bağırsak-beyin etkileşiminin çok etkenli bir bozukluğudur. Bazı kişilerde yakınmalar akut gastroenterit sonrasında başlar. Bağırsak hareketlerindeki değişkenlik, viseral duyarlılık ve stres yanıtı yakınmaları etkileyebilir. Belirli gıdalar kişiye göre tetikleyici olabilir.',
    mechanism: 'Sindirim kanalındaki olağan gerilme, viseral hassasiyeti artmış bir kişide ağrı olarak algılanabilir. İçeriğin ilerleme hızındaki değişim ishal, kabızlık veya bunların birbirini izlemesiyle sonuçlanabilir. Şemada lümen açık kalır. Fokal bir tıkaç, ülser veya kalıcı doku yıkımı bu sendromu açıklamaz.',
    presentation: 'Tekrarlayan karın ağrısı dışkılamayla ilişkili olabilir ve dışkı sıklığı veya biçimindeki değişikliklere eşlik eder. Dışkılama sonrasında ağrı hafifleyebilir ya da artabilir. Şişkinlik, acil dışkılama hissi veya tam boşalamama görülebilir. Kanama, açıklanamayan kilo kaybı ya da anemi başka nedenlerin araştırılmasını gerektirir.',
    diagnosis: 'Tanı, yakınmaların örüntüsü ve süresi, muayene ve alarm bulgularının değerlendirilmesiyle konabilir. İshalin baskın olduğu uygun olgularda çölyak serolojisi, inflamatuvar bağırsak hastalığı şüphesinde dışkı kalprotektini gibi hedeflenmiş testler yararlıdır. Kolonoskopi gereksinimi yaş, tarama durumu, öykü ve alarm bulgularına göre belirlenir.',
    complications: 'Tekrarlayan ağrı ve öngörülemeyen dışkılama düzeni işe devamı, sosyal yaşamı ve beslenmeyi belirgin etkileyebilir. İBS ilerleyerek mekanik tıkanıklık veya bağırsak kanseri oluşturmaz. Önceden İBS tanısı olan bir kişide yeni kanama ya da kalıcı bir yakınma değişikliği yine de ayrıca değerlendirilir.',
    sources: [
      ['NIDDK · İBS belirtileri ve bağırsak-beyin etkileşimi', 'https://www.niddk.nih.gov/health-information/digestive-diseases/irritable-bowel-syndrome/symptoms-causes'],
      ['ACG · İrritabl bağırsak sendromu kılavuzu', 'https://doi.org/10.14309/ajg.0000000000001036'],
    ],
  },
  'bowel-obstruction': {
    causes: 'Mekanik ince bağırsak tıkanıklığının önemli nedenleri önceki karın ameliyatlarına bağlı yapışıklıklar ve fıtıklardır. Tümörler de bağırsak lümenini daraltabilir. Paralitik ileusta ise ameliyat sonrası dönem, peritonit, hipokalemi veya opioid kullanımı bağırsak hareketlerini baskılayabilir.',
    mechanism: 'Mekanik tıkanmada içerik belirli bir geçiş noktasının önünde birikir. Proksimal anslar gaz ve sıvıyla genişler, distal anslar daha az doludur. Kapalı ans tıkanmasında venöz dönüş, ardından arteriyel perfüzyon bozulabilir. Paralitik ileusta fiziksel engel olmadan daha yaygın peristaltizm kaybı ve distansiyon oluşur.',
    presentation: 'Karın şişliği, kusma, kramp tarzında ağrı, gaz ve dışkı çıkaramama görülebilir. Kısmi tıkanmada veya erken dönemde bir miktar dışkılama sürebilir. Sürekli şiddetli ağrı, defans, ateş veya taşikardi strangülasyon ya da perforasyon açısından kaygı vericidir. Bağırsak sesleri tek başına iki tabloyu ayırmaya yetmez.',
    diagnosis: 'Ameliyat ve ilaç öyküsü alınır, fıtık bölgeleri ve periton irritasyonu bulguları araştırılır. Elektrolitler, böbrek işlevi ve gerektiğinde laktat sıvı kaybı ve olası hipoperfüzyonla birlikte yorumlanır. BT mekanik geçiş noktasını, kapalı ansı ve iskemi işaretlerini gösterebilir. Belirgin bir geçiş noktası olmaksızın yaygın genişleme, uygun klinik bağlamda ileusu destekler.',
    complications: 'Kusma ve bağırsak içine sıvı kaybı dehidratasyon, elektrolit bozukluğu ve akut böbrek hasarı yapabilir. Kanlanması bozulan bağırsak nekroza, perforasyona ve sepsise ilerleyebilir. İlerleyen distansiyonla birlikte sürekli ağrı, inatçı kusma veya karında sertlik acil değerlendirme gerektirir.',
    sources: [
      ['WSES · Yapışıklığa bağlı ince bağırsak tıkanıklığı kılavuzu', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6006983/'],
      ['NIDDK · Karın içi yapışıklıklar ve bağırsak tıkanıklığı', 'https://www.niddk.nih.gov/health-information/digestive-diseases/abdominal-adhesions'],
      ['Cleveland Clinic · Paralitik ileus', 'https://my.clevelandclinic.org/health/diseases/21853-paralytic-ileus'],
    ],
  },
} satisfies Record<string, ClinicalProfile>;
