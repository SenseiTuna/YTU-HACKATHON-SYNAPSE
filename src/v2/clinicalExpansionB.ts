import type { ClinicalProfile } from './clinicalProfiles.ts';

export const clinicalExpansionB: Record<string, ClinicalProfile> = {
  'atopic-dermatitis': {
    causes: 'Genetik yatkınlık, deri bariyerindeki farklılıklar ve bağışıklık yanıtı birlikte rol oynar. Ailede egzama, astım veya alerjik rinit öyküsü olasılığı artırır. Kuru hava ve tahriş edici ürünler alevlenmeyi tetikleyebilir.',
    mechanism: 'Epidermisin en dış katmanı suyu tutma işlevini yitirince deri kurur ve tahrişe daha açık hale gelir. İnflamasyon kaşınmayı artırır. Kaşıma ise yüzeyde küçük çatlaklar açarak bariyer hasarını sürdürür.',
    presentation: 'Yoğun kaşıntıya kuru ve pürtüklü plaklar eşlik eder. Bebeklerde yanak ve saçlı deri, daha büyük çocuklarda dirsek ve diz kıvrımları sık tutulur. Deride koyulaşma veya açılma, inflamasyonun bıraktığı görünür iz olabilir.',
    diagnosis: 'Tanı kaşıntının seyri, döküntünün yaşa göre dağılımı ve deri muayenesiyle konur. Öykü temas alerjisini düşündürüyorsa yama testi gibi hedefli incelemeler seçilebilir.',
    complications: 'Tekrarlayan kaşıma deriyi kalınlaştırabilir. Kaşıntı uykuyu ve gündüz dikkatini bozabilir. Hasarlı bölgede bakteriyel enfeksiyon oluşursa akıntı, kabuklanma ve ağrıda artış görülebilir.',
    sources: [
      ['NIAMS · Atopik dermatitin nedenleri ve belirtileri', 'https://www.niams.nih.gov/health-topics/atopic-dermatitis'],
      ['NIAMS · Atopik dermatit tanısı', 'https://www.niams.nih.gov/health-topics/atopic-dermatitis/diagnosis-treatment-and-steps-to-take'],
    ],
  },
  obesity: {
    causes: 'Obezite, genetik yatkınlık ile gıda ortamı, fiziksel etkinlik olanakları, uyku, ilaçlar ve sosyal koşulların etkileşebildiği kronik bir hastalıktır. Etmenlerin ağırlığı kişiden kişiye değişir.',
    mechanism: 'Enerji uzun süre gereksinimin üzerinde depolandığında adipositler büyüyebilir ve sayıları artabilir. Karın içi yağ dokusunun artışı, insülin direnci ve metabolik riskle özellikle ilişkilidir. Deri altı ve visseral yağ depolarının göreli payı bireyler arasında değişir.',
    presentation: 'Başlangıçta belirgin yakınma olmayabilir. Efor kapasitesindeki azalma, eklem yakınmaları veya horlamayla birlikte gündüz uykululuğu eşlik eden sağlık sorunlarına işaret edebilir.',
    diagnosis: 'Erişkinlerde beden kitle indeksi taramada kullanılır. Yağ dağılımı ve sağlık etkileri için bel çevresi, kan basıncı ve metabolik ölçümler klinik değerlendirmeyi tamamlar. Çocuklarda büyüme referansları yaş ve cinsiyete göre yorumlanır.',
    complications: 'Tip 2 diyabet, hipertansiyon, obstrüktif uyku apnesi ve metabolik işlev bozukluğuyla ilişkili yağlı karaciğer hastalığı olasılığı artar. Yük taşıyan eklemlerde ağrı ve hareket kısıtlılığı günlük işlevi etkileyebilir.',
    sources: [
      ['DSÖ · Obezite ve fazla kilo', 'https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight'],
      ['NIDDK · Fazla kilo ve obeziteyle ilişkili sağlık riskleri', 'https://www.niddk.nih.gov/health-information/weight-management/adult-overweight-obesity/health-risks'],
    ],
  },
  'hashimoto-hypothyroidism': {
    causes: 'Hashimoto tiroiditinde bağışıklık sistemi tiroid dokusunu hedef alır. Otoimmün hastalıkların kişisel veya ailevi öyküsü yatkınlığı artırabilir. Tiroidit yıllarca hormon eksikliği oluşturmadan seyredebilir.',
    mechanism: 'Kronik inflamasyon işlevsel tiroid foliküllerini azaltabilir. Tiroid hormonu üretimi yeterince düşünce hipofiz üzerindeki negatif geri bildirim zayıflar ve TSH yükselir. Tiroid, artan uyarıya rağmen yeterli hormon üretemezse belirgin primer hipotiroidi gelişir.',
    presentation: 'Yorgunluk, soğuğa tahammülsüzlük, kabızlık, cilt kuruluğu ve nabızda yavaşlama görülebilir. Bazı kişilerde tiroid büyümesi boynun önünde dolgunluk yapar. Yakınmalar genellikle yavaş gelişir.',
    diagnosis: 'Yüksek TSH ile düşük serbest T4, belirgin primer hipotiroidiyle uyumludur. Yüksek TSH ile normal serbest T4 subklinik örüntüdür. Anti-TPO antikorları otoimmün nedeni destekler.',
    complications: 'Süren belirgin hormon eksikliğinde LDL kolesterol yükselebilir ve üreme işlevi etkilenebilir. Ağır ve uzun süre tedavisiz kalmış hipotiroidi nadiren hipotermi ve bilinç baskılanmasıyla seyreden miksödem komasına ilerler.',
    sources: [
      ['NIDDK · Hashimoto hastalığı', 'https://www.niddk.nih.gov/health-information/endocrine-diseases/hashimotos-disease'],
      ['NIDDK · Hipotiroidinin değerlendirilmesi', 'https://www.niddk.nih.gov/health-information/endocrine-diseases/hypothyroidism'],
    ],
  },
  'b12-deficiency-anemia': {
    causes: 'B12 eksikliği yetersiz alım veya emilim bozukluğuyla gelişebilir. Otoimmün gastritte intrinsik faktör eksikliği, terminal ileum hastalığı ve bazı mide-bağırsak ameliyatları emilimi azaltabilir.',
    mechanism: 'B12, DNA sentezi için gereken folat döngüsüne katkı sağlar. Eksikliğinde kemik iliğinde çekirdek olgunlaşması gecikir ve etkisiz kan hücresi üretimi gelişir. Yaymada iri oval eritrositler ve hipersegmente nötrofiller görülebilir.',
    presentation: 'Anemi halsizlik, solukluk ve eforla nefes darlığı yapabilir. Dilde yanma, el ve ayaklarda uyuşma, titreşim duyusunda azalma veya dengesiz yürüme eşlik edebilir. Nörolojik bulgular anemi olmadan da gelişebilir.',
    diagnosis: 'Kan sayımı ve yayma megaloblastik örüntüyü gösterebilir. B12 değeri sınırdaysa metilmalonik asit tanıyı destekleyebilir. Böbrek işlev bozukluğu da bu değeri yükseltebilir. Otoimmün emilim bozukluğu şüphesinde intrinsik faktör antikoru araştırılabilir.',
    complications: 'Ağır eksiklikte lökosit ve trombosit sayıları da düşebilir. Uzayan B12 eksikliğinde omurilik ve periferik sinir hasarının bir bölümü kalıcı olabilir.',
    sources: [
      ['NHLBI · B12 eksikliği anemisi', 'https://www.nhlbi.nih.gov/health/anemia/vitamin-b12-deficiency-anemia'],
      ['NIH ODS · B12 emilimi, eksikliği ve değerlendirme', 'https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/'],
    ],
  },
  'allergic-rhinitis': {
    causes: 'Polen, ev tozu akarı, hayvan kepeği ve küf gibi havayla taşınan alerjenler duyarlanmış kişilerde belirtileri tetikleyebilir. Polenle ilişkili tablo mevsimsel, ev içi alerjenlerle ilişkili tablo yıl boyu sürebilir.',
    mechanism: 'Alerjenle yeniden karşılaşmada burun mukozasındaki mast hücrelerine bağlı özgül IgE etkinleşir ve histamin gibi mediyatörler salınır. Konka mukozası şişer, sulu salgı artar ve burundan hava geçişi azalır.',
    presentation: 'Peş peşe hapşırma, burun kaşıntısı, berrak akıntı ve tıkanıklık tipiktir. Gözlerde kaşınma ve sulanma eşlik edebilir. Belirtilerin belli bir ortamda veya mevsimde yeniden başlaması alerjenle bağlantıyı destekler.',
    diagnosis: 'Klinisyen belirti örüntüsünü maruziyet öyküsü ve muayeneyle birlikte değerlendirir. Tanı belirsizse veya sorumlu alerjeni belirlemek yönetimi değiştirecekse deri prik testi ya da serumda özgül IgE kullanılabilir.',
    complications: 'Süren burun tıkanıklığı uykuyu, dikkati ve okul ya da iş performansını etkileyebilir. Eşlik eden astım, hışıltı veya alt hava yolu yakınmaları açısından ayrı değerlendirme gerektirebilir.',
    sources: [
      ['AAFP · Alerjik rinitin klinik değerlendirmesi', 'https://www.aafp.org/afp/2023/0500/allergic-rhinitis'],
      ['NHS · Alerjik rinit belirtileri ve tetikleyicileri', 'https://www.nhs.uk/conditions/allergic-rhinitis/'],
    ],
  },
  'secondary-lymphedema': {
    causes: 'Koltuk altı lenf düğümlerinin çıkarılması veya bölgenin radyoterapi görmesi koldan dönen lenf için kullanılabilir yolları azaltabilir. Risk, uygulanan tedavinin kapsamına ve kişisel etmenlere bağlıdır.',
    mechanism: 'Drenaj kapasitesi doku sıvısı yükünün altında kalınca protein içeren sıvı deri altında birikir. Başlangıçta basmakla çukur kalabilir. Zamanla kronik inflamasyon ve fibrozis dokuyu daha sert hale getirebilir.',
    presentation: 'Kolda veya el sırtında şişlik, ağırlık ve gerginlik hissi görülebilir. Yüzük veya giysi kolu sıkmaya başlayabilir. Belirtiler kanser tedavisinden aylar ya da yıllar sonra da ortaya çıkabilir.',
    diagnosis: 'Tedavi öyküsü, cilt ve doku bulguları ile iki kolun çevre veya hacim ölçümleri birlikte değerlendirilir. Yeni tek taraflı şişlikte derin ven trombozu, enfeksiyon veya tümöre bağlı tıkanma olasılığı araştırılır.',
    complications: 'Şişlik ve sertlik eklem hareketini ve el kullanımını kısıtlayabilir. Cilt enfeksiyonları tekrarlayabilir. Şiş kolda aniden gelişen kızarıklık, ısı artışı ve ateş selüliti düşündürür.',
    sources: [
      ['NCI · Kansere ve tedaviye bağlı lenfödem', 'https://www.cancer.gov/about-cancer/treatment/side-effects/lymphedema/lymphedema-hp-pdq'],
    ],
  },
  periodontitis: {
    causes: 'Diş eti kenarında biriken mikrobiyal biyofilm inflamasyonu başlatır. Sigara ve yeterince kontrol edilmeyen diyabet, duyarlı kişilerde destek dokusu kaybı riskini artırır.',
    mechanism: 'İnflamasyon derine ilerlediğinde periodontal bağın dişe tutunması bozulur ve alveol kemiği rezorbe olur. Ataşman kaybıyla diş çevresindeki cep derinleşebilir. Kemik kaybı gingivit ile periodontitis arasındaki başlıca anatomik farklardan biridir.',
    presentation: 'Diş eti kanaması, çekilme, kalıcı ağız kokusu ve çiğnerken rahatsızlık görülebilir. Destek kaybı ilerlediğinde dişler yer değiştirebilir veya sallanabilir. Erken evrede belirgin ağrı olmayabilir.',
    diagnosis: 'Diş hekimi sondla cep derinliğini ve ataşman düzeyini ölçer. Radyografiler alveol kemiği yüksekliğini ve kemik kaybının dağılımını gösterir. Kanama inflamasyonu, ataşman ölçümü ise dişi destekleyen dokudaki kaybı değerlendirir.',
    complications: 'Tedavisiz ilerleme çiğneme işlevini bozabilir ve diş kaybına yol açabilir. Derin bir periodontal cep akut apseyle ağrılı hale gelebilir.',
    sources: [
      ['NIDCR · Diş eti hastalığı ve periodontal değerlendirme', 'https://www.nidcr.nih.gov/health-info/gum-disease'],
      ['DSÖ · Ağız sağlığı ve periodontal hastalık', 'https://www.who.int/news-room/fact-sheets/detail/oral-health'],
    ],
  },
  'primary-dysmenorrhea': {
    causes: 'Primer dismenore, belirlenebilir bir pelvik hastalık olmaksızın adetle ilişkili ağrıdır. Sıklıkla ilk adetten sonraki aylar içinde, ovülasyonlu döngüler yerleştikçe başlar.',
    mechanism: 'Adet başında endometriumdan salınan prostaglandinler miyometriyum kasılmalarını güçlendirir. Kasılan rahim duvarındaki geçici kan akımı azalması bazı kişilerde kramp tarzı ağrıya katkıda bulunabilir.',
    presentation: 'Alt karın krampları kanamadan saatler önce veya kanamayla başlayabilir. Ağrı bele ya da uyluklara yayılabilir ve ilk bir ila üç günde hafifler. Bulantı, ishal ve baş ağrısı eşlik edebilir.',
    diagnosis: 'Adetle tutarlı zamanlama ve öykü tipik olgularda klinik tanıyı destekler. Giderek artan, adet dışında da süren veya beklenmeyen kanamayla birlikte olan ağrıda muayene ve gerektiğinde ultrasonla sekonder nedenler değerlendirilir.',
    complications: 'Şiddetli kramplar uykuyu, okul veya işe devamı ve günlük etkinliği bozabilir. Süre veya örüntüde yeni bir değişiklik, endometriozis gibi bir sekonder nedenin değerlendirilmesini gerektirebilir.',
    sources: [
      ['AAFP · Primer ve sekonder dismenore', 'https://www.aafp.org/afp/2021/0800/p164'],
    ],
  },
  endometriosis: {
    causes: 'Rahim iç tabakasına benzer doku, rahim dışında yerleşir. Kesin neden bilinmez. Aile öyküsü yatkınlıkla ilişkilidir ve lezyonların oluşumuna birden fazla biyolojik süreç katkıda bulunabilir.',
    mechanism: 'Periton veya overdeki odaklar yerel inflamasyona yol açabilir. Tekrarlayan inflamasyon ve onarım fibrozis ile yapışıklık oluşturabilir. Over dokusunda endometrioma gelişebilir. Lezyonların yaygınlığı ile ağrının şiddeti her zaman paralel seyretmez.',
    presentation: 'Günlük yaşamı aksatan adet ağrısı, kronik pelvik ağrı, derin cinsel ilişki ağrısı veya adet döneminde ağrılı dışkılama görülebilir. Bazı olgular yalnızca infertilite araştırmasında fark edilir.',
    diagnosis: 'Belirti öyküsü ve muayene şüpheyi yönlendirir. Vajinal ultrason veya MRG endometriomayı ve bazı derin odakları gösterebilir. Normal görüntüleme yüzeyel periton tutulumunu dışlamaz. Seçilmiş olgularda laparoskopi tanıya katkı sağlar.',
    complications: 'Yapışıklıklar pelvik organların hareketini kısıtlayabilir. Hastalık kronik ağrı ve gebelik elde etmede güçlükle ilişkili olabilir. Bazı derin odaklar bağırsak veya üriner sistem işlevini etkileyebilir.',
    sources: [
      ['DSÖ · Endometriozis belirtileri ve sonuçları', 'https://www.who.int/news-room/fact-sheets/detail/endometriosis'],
      ['ESHRE · Endometriozis klinik kılavuzu', 'https://www.eshre.eu/Guideline/Endometriosis'],
    ],
  },
  'polycystic-ovary-syndrome': {
    causes: 'PKOS genetik yatkınlık, overde androjen üretimi ve metabolik etmenlerin katkıda bulunabildiği bir sendromdur. İnsülin direnci sık görülür ve çeşitli beden ağırlıklarında ortaya çıkabilir.',
    mechanism: 'Bazı olgularda insülin ve androjen sinyalleri folikül olgunlaşmasını aksatır. Baskın folikül seçilemeyince ovülasyon gecikebilir veya gerçekleşmeyebilir. Görüntülemede görülen çok sayıdaki küçük yapı çoğunlukla antral foliküllerdir.',
    presentation: 'Seyrek veya düzensiz adet, yüzde ve vücutta kıllanma artışı, akne ve bazen saçlarda seyrelme görülebilir. Gebe kalmada güçlük, düzensiz ovülasyonun fark edildiği ilk durum olabilir.',
    diagnosis: 'Erişkinde benzer nedenler dışlandıktan sonra ovülasyon düzensizliği, androjen fazlalığı ve polikistik over morfolojisi ölçütlerinden ikisi aranır. Uygun koşullarda AMH, erişkinde morfoloji değerlendirmesine alternatif olabilir. Ergenlerde tanı için hem ovülasyon düzensizliği hem androjen fazlalığı gerekir.',
    complications: 'Uzun süre seyrek ovülasyon endometrium hiperplazisi riskini artırır. Glikoz metabolizması bozukluğu, tip 2 diyabet ve gebelikte bazı komplikasyonlar daha sık görülebilir.',
    sources: [
      ['DSÖ · Polikistik over sendromu', 'https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome'],
      ['Monash Üniversitesi · Uluslararası tanı ve izlem kılavuzu', 'https://www.monash.edu/medicine/mchri/pcos/guideline'],
    ],
  },
  'benign-prostatic-hyperplasia': {
    causes: 'Prostatın iyi huylu stromal ve bez dokusu çoğalması yaşla birlikte sıklaşır. Yaşlanma ve androjenlerle ilişkili doku değişimleri sürece katkıda bulunabilir.',
    mechanism: 'Geçiş zonundaki nodüller prostat içinden geçen üretrayı ve mesane boynunu sıkıştırabilir. Düz kas tonusu çıkış direncine eklenir. Direncin artması mesane kasının daha fazla çalışmasına ve bazen boşalmanın yetersiz kalmasına yol açar.',
    presentation: 'İşemeyi başlatmada gecikme, zayıf veya kesintili akım ve tam boşalmama hissi görülebilir. Sıkışma, sık idrara çıkma ve gece işemek için uyanma da eşlik edebilir. Belirtilerin şiddeti prostat hacmiyle her zaman orantılı değildir.',
    diagnosis: 'Öykü, fizik muayene ve idrar tahlili benzer yakınmalara yol açan hastalıkların değerlendirilmesine yardım eder. Gerektiğinde tepe idrar akımı ve işeme sonrası artık idrar ölçülür. PSA ölçümünün gerekliliği klinik bağlama göre belirlenir.',
    complications: 'İşeme sonrası önemli miktarda idrar kalması enfeksiyon ve mesane taşı riskini artırabilir. Ağır çıkış engeli akut idrar retansiyonuna, uzun sürerse üst idrar yollarında genişleme ve böbrek işlev kaybına yol açabilir.',
    sources: [
      ['NIDDK · Benign prostat hiperplazisi ve alt idrar yolu bulguları', 'https://www.niddk.nih.gov/health-information/urologic-diseases/prostate-problems/enlarged-prostate-benign-prostatic-hyperplasia'],
    ],
  },
  varicocele: {
    causes: 'Varikosel, spermatik kordondaki pampiniform ven ağının genişlemesidir. Testiküler venlerin boşalma biçimi solda yatkınlık yaratır. Venöz reflü ve uzun bir damar boyunca iletilen hidrostatik basınç genişlemeye katkıda bulunabilir.',
    mechanism: 'Ayakta dururken venlerdeki basınç artabilir ve testisin üstündeki ince toplardamarlar belirginleşir. Pampiniform ağ normalde testise giden arteriyel kanın ısısını düzenlemeye yardım eder. Venöz göllenme bu işlevi etkileyebilir.',
    presentation: 'Olguların çoğu belirti vermez. Künt ağrı, ağırlık veya testisin üstünde ele gelen yumuşak damarlar olabilir. Yakınma ayakta veya eforla artıp yatınca hafifleyebilir.',
    diagnosis: 'Skrotum ayakta ve gerekirse Valsalva sırasında muayene edilir. Muayene belirsizse Doppler ultrason ven genişliğini ve reflüyü değerlendirebilir. Üreme işlevi araştırılıyorsa semen analizi eklenebilir.',
    complications: 'Bazı olgularda testis hacmi azalabilir veya semen parametreleri etkilenebilir. Üreme üzerindeki etkiler kişiden kişiye değişir ve varikoseli olan birçok kişide infertilite gelişmez.',
    sources: [
      ['Johns Hopkins Medicine · Varikoselin anatomisi ve klinik değerlendirmesi', 'https://www.hopkinsmedicine.org/health/conditions-and-diseases/varicocele'],
    ],
  },
  'age-related-cataract': {
    causes: 'Yaş ilerledikçe doğal göz merceğindeki protein ve liflerin düzeni değişebilir. Sigara, diyabet, ultraviyole maruziyeti ve uzun süreli kortikosteroid kullanımı katarakt olasılığını artırabilir.',
    mechanism: 'Mercek saydamlığı azaldıkça ışığın bir bölümü saçılır. Nükleer örnekte bu değişim merceğin merkezindedir. Retinaya ulaşan görüntüde kontrast düşer, özellikle parlak ışık kaynakları çevresinde kamaşma artar.',
    presentation: 'Görme genellikle yavaş ve ağrısız bulanıklaşır. Parlak ışıkta kamaşma, far çevresinde halkalar ve gece görmede güçlük belirginleşebilir. Renkler daha soluk veya sarımsı algılanabilir.',
    diagnosis: 'Görme keskinliği ve kırma kusuru ölçülür. Göz hekimi yarık lamba ile opasitenin mercek içindeki konumunu değerlendirir. Göz bebeği genişletilerek retina ve görme siniri de incelenebilir.',
    complications: 'İlerleyen görme kaybı okumayı, araç kullanmayı ve bağımsız hareket etmeyi güçleştirebilir. Görme işlevinin azalması düşme riskine katkıda bulunabilir.',
    sources: [
      ['NEI · Kataraktın belirtileri, riskleri ve göz muayenesi', 'https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/cataracts'],
    ],
  },
  'acute-otitis-media': {
    causes: 'Akut orta kulak iltihabı sıklıkla bir üst solunum yolu enfeksiyonunu izler. Orta kulak sürecinde virüsler ve bakteriler rol oynayabilir. Küçük çocuklarda işitme tüpünün yapısı ve işlevi yatkınlığı artırır.',
    mechanism: 'İşitme tüpünün havalandırması bozulunca orta kulakta sıvı birikebilir. Akut inflamasyonla sıvı basıncı artar ve kulak zarı dışa doğru bombeleşir. Zarın ve kemikçiklerin hareketi kısıtlanırsa ses iletimi azalır.',
    presentation: 'Yeni başlayan kulak ağrısı, ateş ve geçici işitme azlığı görülebilir. Küçük çocuklarda huzursuzluk veya uyku bozukluğu öne çıkabilir. Zar delinirse kulakta akıntı gelişebilir.',
    diagnosis: 'Otoskopide orta kulak sıvısı ile birlikte kulak zarında bombeleşme tanıyı destekler. Pnömatik otoskopi veya timpanometri sıvının değerlendirilmesine yardımcı olabilir. Tek başına kızarık zar akut orta kulak iltihabını doğrulamaz.',
    complications: 'Enfeksiyon geçtikten sonra kalabilen sıvı geçici iletim tipi işitme kaybına yol açabilir. Zar perforasyonu görülebilir. Kulak arkasında yeni şişlik ve hassasiyet nadir bir komplikasyon olan mastoiditi düşündürür.',
    sources: [
      ['NIDCD · Çocuklarda orta kulak enfeksiyonları', 'https://www.nidcd.nih.gov/health/ear-infections-children'],
      ['AAFP · Akut orta kulak iltihabında otoskopi ve tanı', 'https://www.aafp.org/afp/2019/0915/p350'],
    ],
  },
  'posterior-canal-bppv': {
    causes: 'Utrikülde yer alan küçük kalsiyum karbonat parçacıkları yerinden ayrılıp arka yarım daire kanalına girebilir. Bazen kafa travması veya bir iç kulak hastalığı sonrasında gelişir. Birçok olguda belirgin bir tetikleyici olay bulunmaz.',
    mechanism: 'Baş konumu değişince arka kanaldaki serbest parçacıklar yerçekimiyle hareket eder ve endolenfi sürükler. Kupulanın geçici sapması, başın hareketi sona erdikten sonra da kısa süre dönme sinyali oluşturabilir.',
    presentation: 'Yatakta dönme, yataktan kalkma veya yukarı bakma kısa bir dönme hissini tetikleyebilir. Atak genellikle bir dakikadan kısa sürer ve bulantı eşlik edebilir. Aralarda hafif dengesizlik olabilir.',
    diagnosis: 'Dix–Hallpike testinde tipik vertigoyla birlikte yukarı vuran torsiyonel nistagmus arka kanal tutulumunu destekler. Sürekli vertigo, yeni işitme kaybı veya nörolojik bulgular başka nedenleri değerlendirmeyi gerektirir.',
    complications: 'Dengesizlik özellikle ileri yaşta düşmeye yol açabilir. Belirtiler düzeldikten sonra ataklar tekrarlayabilir. Pozisyon değişikliğinden korkma günlük etkinliği kısıtlayabilir.',
    sources: [
      ['NIDCD · İç kulak ve pozisyonel vertigo', 'https://www.nidcd.nih.gov/health/balance-disorders'],
      ['AAO-HNS · Arka kanal BPPV tanı ölçütleri', 'https://www.entnet.org/resource/aao-hnsf-updated-cpg-bppv-press-release-fact-sheet/'],
    ],
  },
  'gestational-diabetes': {
    causes: 'Gebelik ilerledikçe plasentayla ilişkili hormonal değişimler insülin direncini artırır. Pankreas bu artışı yeterli insülin salgısıyla karşılayamazsa hiperglisemi gelişebilir. Önceki gestasyonel diyabet ve ailede tip 2 diyabet öyküsü riski artırır.',
    mechanism: 'Anne kanındaki glikoz plasentadan fetal dolaşıma geçer. Fetüs artan glikoza kendi pankreasından daha fazla insülin salgılayarak yanıt verebilir. Bu yanıt bazı gebeliklerde fetal büyümeyi ve yağ depolanmasını artırır.',
    presentation: 'Çoğu kişide belirgin yakınma olmaz ve durum taramada saptanır. Belirti olduğunda artmış susama veya sık idrara çıkma görülebilir. Bu yakınmalar olağan gebelik değişimleriyle de örtüşebilir.',
    diagnosis: 'Uygulanan kılavuza göre bir veya iki basamaklı glikoz testleri kullanılır. Bilinen diyabeti olmayan gebelerde rutin test genellikle 24–28. haftalarda yapılır. Gebeliğin erken dönemindeki belirgin hiperglisemi, gebelikten önce var olabilecek diyabet açısından değerlendirilir.',
    complications: 'Preeklampsi, gebelik haftasına göre iri bebek ve doğumda omuz takılması riski artabilir. Doğumdan sonra annenin glikoz desteği kesilirken yenidoğanın insülini bir süre yüksek kalabilir ve hipoglisemi gelişebilir. Annede ilerleyen yıllarda tip 2 diyabet riski artar.',
    sources: [
      ['CDC · Gestasyonel diyabet ve gebelik sonuçları', 'https://www.cdc.gov/diabetes/about/gestational-diabetes.html'],
      ['AAFP · Gestasyonel diyabette tarama ve tanı', 'https://www.aafp.org/afp/2023/0900/gestational-diabetes'],
    ],
  },
  'neonatal-jaundice': {
    causes: 'Fizyolojik örnekte yenidoğanın eritrosit döngüsü erişkinlerden daha hızlıdır ve karaciğerde bilirubin işleyen sistem henüz olgunlaşmaktadır. Prematürite ve yetersiz beslenme bilirubin artışı açısından ayrıca değerlendirilir.',
    mechanism: 'Eritrosit yıkımından açığa çıkan hem, konjuge olmayan bilirubine çevrilir ve albümine bağlı olarak karaciğere taşınır. Yenidoğanda konjugasyon kapasitesi görece düşük, bağırsaktan yeniden emilim görece yüksektir. Bu denge ilk günlerde geçici birikimi açıklar.',
    presentation: 'Tipik fizyolojik örüntüde cilt ve göz aklarında sararma ilk 24 saatten sonra belirir ve ilk günlerde artıp sonra azalır. Deri renginden bilirubinin düzeyi güvenilir biçimde kestirilemez.',
    diagnosis: 'Bilirubin ölçümü doğumdan sonraki saat, gebelik haftası ve risk etmenleriyle birlikte yorumlanır. İlk 24 saatte başlayan veya olağandışı seyreden sarılıkta hemoliz, enfeksiyon ve kolestaz gibi nedenler değerlendirilir.',
    complications: 'Tipik fizyolojik yükselme kendiliğinden geriler. Çok yüksek konjuge olmayan bilirubin düzeyleri akut bilirubin ensefalopatisine ve kalıcı kernikterusa yol açabilir. Bu tehlike ölçüm ve klinik risk değerlendirmesiyle belirlenir.',
    sources: [
      ['AAP · Yenidoğanda hiperbilirubinemi kılavuzu ve kaynakları', 'https://www.aap.org/en/patient-care/hyperbilirubinemia/'],
      ['Merck Manual · Fizyolojik ve patolojik yenidoğan sarılığı', 'https://www.merckmanuals.com/en-ca/professional/pediatrics/metabolic-electrolyte-and-toxic-disorders-in-neonates/neonatal-hyperbilirubinemia'],
    ],
  },
  'depressive-episode': {
    causes: 'Depresif dönem biyolojik yatkınlık, zorlayıcı yaşam olayları, sosyal koşullar ve bedensel hastalıkların katkıda bulunabildiği bir tablodur. Kayıp, kronik ağrı veya uzun süreli stres riski artırabilir.',
    mechanism: 'Duygudurum, ödül ve uyku düzeniyle ilişkili süreçler birlikte etkilenebilir. Örneğin ilgi kaybı etkinliği azaltırken uyku ve enerji değişimleri olağan etkinliklere dönmeyi güçleştirebilir. Mekanizmaların katkısı kişiden kişiye değişir.',
    presentation: 'Çökkün duygudurum veya ilgi ve haz kaybı günün büyük bölümünde, hemen her gün sürebilir. Uyku, iştah, enerji ve odaklanma değişiklikleri, yoğun suçluluk veya ölüm düşünceleri eşlik edebilir.',
    diagnosis: 'Görüşmede süre, belirti kümesi ve günlük işlev değerlendirilir. Tipik depresif dönem en az iki hafta sürer. Geçmiş mani veya hipomani belirtileri, ilaç ve madde etkisi ile benzer belirti veren bedensel durumlar da sorgulanır.',
    complications: 'Dönem iş, eğitim, ilişkiler ve öz bakımda belirgin aksama yaratabilir. Belirtiler tekrarlayabilir. İntihar düşüncesi bildirildiğinde klinik değerlendirme kişinin güvenliğini ve desteğe erişimini de kapsar.',
    sources: [
      ['DSÖ · Depresif dönem, belirtiler ve işlevsellik', 'https://www.who.int/news-room/fact-sheets/detail/depression'],
      ['NIMH · Depresyonun belirtileri ve değerlendirilmesi', 'https://www.nimh.nih.gov/health/topics/depression'],
    ],
  },
  'panic-disorder': {
    causes: 'Ailevi yatkınlık, stres ve bedensel duyumlara duyarlılık panik bozukluğuna katkıda bulunabilir. Tek bir zorunlu tetikleyici yoktur. Ataklar bazen dinlenme veya uyku sırasında beklenmedik biçimde ortaya çıkar.',
    mechanism: 'Atakta otonom uyarılma çarpıntı, titreme ve solunum değişikliklerine yol açabilir. Bu duyumların tehlike işareti olarak yorumlanması korkuyu büyütebilir. Sonraki atağı beklemek, kaçınma davranışını ve bedensel duyumlara dikkati sürdürebilir.',
    presentation: 'Yoğun korku veya rahatsızlık dakikalar içinde doruğa ulaşır. Çarpıntı, terleme, göğüste sıkışma, baş dönmesi, uyuşma ve kontrolü kaybetme korkusu görülebilir. Atak geçtikten sonra yeniden olacağı kaygısı sürebilir.',
    diagnosis: 'Tanıda yineleyen beklenmedik ataklar ve en az bir ataktan sonra bir ay veya daha uzun süren kaygı ya da belirgin davranış değişikliği aranır. Yakınmalara göre aritmi, tiroid bozukluğu ve madde etkisi gibi başka nedenler değerlendirilir.',
    complications: 'Kaçınma, yolculuğu veya evden çıkmayı zorlaştırabilir ve işlevi kısıtlayabilir. Bazı kişilerde agorafobi veya eşlik eden depresyon gelişir.',
    sources: [
      ['NIMH · Panik atağı ve panik bozukluğu', 'https://www.nimh.nih.gov/health/publications/panic-disorder-when-fear-overwhelms'],
    ],
  },
  'invasive-breast-carcinoma': {
    causes: 'Meme epiteli hücrelerinde biriken genetik değişiklikler normal büyüme denetimini bozabilir. Yaş, aile öyküsü ve bazı kalıtsal varyantlar riski artırır. Birçok olguda belirli bir kalıtsal neden saptanmaz.',
    mechanism: 'Duktal in situ örnekte tümör hücreleri süt kanalının anatomik sınırları içinde kalır. İnvaziv örnekte hücreler bazal membranı aşarak stromaya girer ve lenf ya da kan damarlarına ulaşabilir. İnvazyon ile uzak metastaz ayrı evre bulgularıdır.',
    presentation: 'Yeni, çoğu kez ağrısız bir kitle fark edilebilir. Deride çöküntü, meme başında yeni çekilme, kanlı akıntı veya koltuk altında kitle görülebilir. Bazı olgular belirti vermeden mamografide saptanır.',
    diagnosis: 'Tanısal mamografi ve ultrason şüpheli bölgeyi değerlendirir. Doku biyopsisi invazyonu ve histolojik tipi belirler. Östrojen ve progesteron reseptörleri ile HER2 durumu tümörün tedaviye yön veren biyolojik özellikleridir.',
    complications: 'Tümör komşu dokulara veya bölgesel lenf düğümlerine yayılabilir. Uzak yayılım kemik, akciğer, karaciğer ya da beyinde görülebilir. Sonuçlar evreye ve tümörün biyolojik özelliklerine göre değişir.',
    sources: [
      ['DSÖ · Meme kanseri belirtileri ve yayılımı', 'https://www.who.int/news-room/fact-sheets/detail/breast-cancer'],
      ['NCI · Meme kanserinde biyopsi ve tanı', 'https://www.cancer.gov/types/breast/diagnosis'],
    ],
  },
  'colorectal-adenocarcinoma': {
    causes: 'Kolorektal adenokarsinom, kalın bağırsak bez epitelinden gelişir. Yaş, aile öyküsü, Lynch sendromu ve uzun süreli kolonik inflamatuvar bağırsak hastalığı gibi etmenler riski artırır. Olası öncüllerden biri adenomatöz poliptir.',
    mechanism: 'Adenom örneğinde displastik bezler yıllar içinde daha ileri değişiklikler biriktirebilir. Kanser hücrelerinin muskularis mukozayı geçip submukozaya ulaşması invaziv yayılımı gösterir. Bu anatomik sınırın aşılması, lümenin ne kadar daraldığından bağımsızdır.',
    presentation: 'Dışkıda kan, bağırsak alışkanlığında yeni değişiklik, açıklanamayan demir eksikliği anemisi veya kilo kaybı görülebilir. Erken kanser belirti vermeyebilir ve taramada saptanabilir.',
    diagnosis: 'Kolonoskopi lezyonun yerini gösterir ve biyopsi alınmasını sağlar. Patolog, doku örneğinde adenokarsinomu saptayabilir. Yüzeysel bir örnek invaziv odağı içermeyebilir. Çıkarılan dokuda invazyon derinliği ve varsa bölgesel lenf düğümleri değerlendirilir. Görüntüleme evrelemeyi tamamlar.',
    complications: 'Süren kanama anemiye, ileri yerel büyüme bağırsak tıkanmasına veya nadiren delinmeye neden olabilir. Tümör bölgesel lenf düğümlerine ve uzak organlara, özellikle karaciğere yayılabilir.',
    sources: [
      ['DSÖ · Kolorektal kanser riskleri ve belirtileri', 'https://www.who.int/news-room/fact-sheets/detail/colorectal-cancer'],
      ['NCI · Kolon kanserinde duvar katmanları ve evreleme', 'https://www.cancer.gov/types/colorectal/hp/colon-treatment-pdq'],
    ],
  },
  'seasonal-influenza': {
    causes: 'Mevsimsel gribe influenza A ve B virüsleri neden olur. Gebelik, ileri yaş, küçük yaş ve bazı kronik hastalıklar ağır seyir olasılığını artırabilir.',
    mechanism: 'Solunum yolu epitelindeki inflamasyon ve silya işlevindeki geçici bozulma öksürüğe katkı sağlar. Ateş, yaygın kas ağrısı ve halsizlik, konağın enfeksiyona verdiği sistemik inflamatuvar yanıtla ilişkilidir.',
    presentation: 'Hastalık sıklıkla ani ateş veya titreme, baş ve kas ağrısı, halsizlik, kuru öksürük ve boğaz ağrısıyla başlar. Bazı kişilerde ateş ölçülmeyebilir. Öksürük ve yorgunluk diğer belirtiler geriledikten sonra sürebilir.',
    diagnosis: 'Belirtiler ve toplumda influenza etkinliği klinik olasılığı artırır. Test sonucunun yönetimi değiştireceği veya ciddi hastalığın değerlendirildiği durumlarda moleküler testler tanıyı destekler. Hızlı antijen testinin negatifliği tek başına gribi dışlamaz.',
    complications: 'Primer viral pnömoni, ikincil bakteriyel pnömoni ve kronik kalp veya akciğer hastalığında alevlenme gelişebilir. İyileşmenin ardından ateşin dönmesi veya nefes darlığının artması komplikasyon olasılığını düşündürür.',
    sources: [
      ['DSÖ · Mevsimsel influenza ve ağır hastalık riski', 'https://www.who.int/news-room/fact-sheets/detail/influenza-%28seasonal%29'],
      ['CDC · İnfluenza tanısında kullanılan testler', 'https://www.cdc.gov/flu/hcp/testing-methods/index.html'],
    ],
  },
  'viral-gastroenteritis': {
    causes: 'Norovirüs, ani başlangıçlı viral gastroenteritin sık etkenlerinden biridir. Benzer kusma ve ishal örüntüsünü başka virüsler ve bazı bakteriyel hastalıklar da oluşturabilir.',
    mechanism: 'Norovirüs enfeksiyonunda ince bağırsak epitelinin bariyer işlevi bozulabilir. Emilim azalırken bağırsak boşluğuna (lümene) iyon ve su salgılanması artabilir. Sulu dışkı ve kusmayla kaybedilen sıvı yerine konmazsa dolaşımdaki sıvı hacmi azalabilir.',
    presentation: 'Bulantı, kusma, sulu ve genellikle kansız ishal ile karın krampları öne çıkar. Hafif ateş eşlik edebilir. Çoğu olgu bir ila üç günde düzelir.',
    diagnosis: 'Tipik hafif vakada öykü ve muayene genellikle yeterlidir. Ağız kuruluğu, az idrar ve baş dönmesi sıvı kaybı açısından değerlendirilir. Etken doğrulaması gerektiğinde dışkıda moleküler inceleme kullanılabilir.',
    complications: 'Başlıca komplikasyon dehidrasyondur. Küçük çocuklar, ileri yaştakiler ve bağışıklığı baskılanmış kişiler sıvı kaybına daha duyarlı olabilir. Ağır kayıpta elektrolit bozuklukları ve böbrek perfüzyonunda azalma gelişebilir.',
    sources: [
      ['CDC Yellow Book · Norovirüsün klinik seyri ve tanısı', 'https://www.cdc.gov/yellow-book/hcp/travel-associated-infections-diseases/norovirus.html'],
      ['NIDDK · Viral gastroenteritte belirtiler ve dehidrasyon', 'https://www.niddk.nih.gov/health-information/digestive-diseases/viral-gastroenteritis/symptoms-causes'],
    ],
  },
};
