import type { ClinicalProfile } from './clinicalProfiles';

export const clinicalHeart = {
  mitral: {
    causes: 'Bu vakada mitral kapağın arka yaprakçığı (cuspis posterior) sol kulakçığa doğru sarkar. Dejeneratif kapak hastalığında yaprakçık dokusunun gevşemesi veya yaprakçığı papiller kasa bağlayan korda tendineaların uzaması buna yol açabilir. Bir kordanın kopması kaçağı aniden ağırlaştırabilir.',
    mechanism: 'Sol karıncık sistolde kasılırken iki yaprakçığın kenarları tam birleşemez. Kanın bir kısmı aorta ilerlerken bir kısmı açıklıktan sol kulakçığa döner. Arka yaprakçık prolapsusunda kaçak jeti çoğunlukla öne yönelir. Geri kaçan hacim bir sonraki diyastolde yeniden karıncığa dolduğu için zamanla her iki boşluk da genişleyebilir.',
    presentation: 'Kronik kaçak uzun süre sessiz kalabilir. İlk ipucu, yürüyüş hızının azalması veya yokuşta gelişen nefes darlığı olabilir. Oskültasyonda kalp tepesinde sistolik üfürüm duyulur. Prolapsta sistol ortasındaki klik sesini geç sistolik üfürüm izleyebilir. Akut ağır kaçakta ilk bulgu ani solunum sıkıntısı olabilir.',
    diagnosis: 'Transtorasik ekokardiyografi sarkan yaprakçığı, kapanma aralığını ve sol kalp boşluklarının boyutlarını gösterir. Kulakçık duvarına yapışarak ilerleyen eksantrik jet, renkli Doppler görüntüsünde olduğundan küçük görünebilir. Bu nedenle jetin en dar kesiti, kaçak hacmi ve pulmoner ven akımı birlikte yorumlanır.',
    complications: 'Sol kulakçığın genişlemesi atriyal fibrilasyona zemin hazırlar. Basıncın akciğer toplardamarlarına iletilmesi efor dispnesine ve zamanla pulmoner hipertansiyona yol açabilir. Korda kopmasıyla birden gelişen ağır kaçakta kulakçık henüz genişlememiş olsa bile akut akciğer ödemi ortaya çıkabilir.',
    sources: [
      ['ESC/EACTS · Kalp kapak hastalıkları kılavuzu (2025)', 'https://doi.org/10.1093/eurheartj/ehaf194'],
      ['American Heart Association · Mitral yetersizliği', 'https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-mitral-valve-regurgitation/'],
      ['Doppler çalışması · Prolapsusta kaçak jetinin yönü', 'https://pubmed.ncbi.nlm.nih.gov/2598943/'],
    ],
  },
  aortic: {
    causes: 'Bu örnekte normalde üç yaprakçıklı olan aort kapağında yıllar içinde fibrozis ve kalsiyum birikimi gelişir. Yaprakçıklar sertleşir ve sistolde tam açılamaz. Doğuştan iki yaprakçıklı aort kapağı benzer bir daralmayı daha genç yaşta oluşturabilir.',
    mechanism: 'Aynı atım hacmini daha dar açıklıktan geçirmek için sol karıncık daha yüksek basınç üretir. Kapaktan geçen kan hızlanır ve karıncık ile çıkan aort arasında basınç farkı doğar. Sürekli basınç yükü karıncık duvarını kalınlaştırır. Kalınlaşan kas daha zor gevşediğinden doluş basıncı yükselebilir.',
    presentation: 'Merdiven çıkarken göğüs ağrısı, nefes darlığı veya bayılma görülmesi ileri darlığı düşündürür. Artmış kas kütlesi oksijen ihtiyacını yükselttiği için koroner damarda ek bir darlık olmasa da anjina gelişebilir. En iyi sağ ikinci interkostal aralıkta duyulan, şiddeti önce artıp sonra azalan sistolik üfürüm boyun damarlarına yayılabilir.',
    diagnosis: 'Doppler ekokardiyografide en yüksek jet hızı, ortalama basınç farkı ve hesaplanan kapak alanı birlikte değerlendirilir. Ağır, yüksek gradyanlı darlıkta tipik değerler sırasıyla en az 4 m/sn, en az 40 mmHg ve en çok 1,0 cm²’dir. Atım hacmi düşükken gradyan daha düşük kalabilir. Uyumsuz ölçümlerde akım, ölçüm tekniği ve gerektiğinde BT ile kapak kalsiyumu değerlendirilir.',
    complications: 'Dolum basıncı yükseldikçe akciğerlerde konjesyon ve kalp yetersizliği gelişebilir. İleri dönemde sol karıncığın kasılma gücü de azalabilir. Ciddi darlığı olan bir kişide eforla senkop veya yeni başlayan anjina gelişmesi, semptomatik evreye geçiş açısından önem taşır.',
    sources: [
      ['ESC/EACTS · Kalp kapak hastalıkları kılavuzu (2025)', 'https://doi.org/10.1093/eurheartj/ehaf194'],
      ['American Heart Association · Aort kapağı darlığı', 'https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-aortic-valve-stenosis'],
    ],
  },
  coronary: {
    causes: 'Sol ön inen koroner arterin (ramus interventricularis anterior, LAD) duvarında aterosklerotik plak gelişir. LDL içeren parçacıkların damar duvarında birikmesine zamanla inflamasyon ve fibröz doku oluşumu eşlik eder. Sigara, diyabet, hipertansiyon ve uzun süre yüksek LDL kolesterole maruz kalmak hastalık olasılığını artırır.',
    mechanism: 'Sabit darlığın ötesindeki küçük direnç damarları genişleyerek dinlenme akımını koruyabilir. Eforla kalp hızı ve oksijen ihtiyacı arttığında bu damarların daha fazla genişleme kapasitesi sınırlı kalır. Plak aynı boyuttayken bile LAD’nin beslediği ön duvarda geçici iskemi gelişmesi, koroner akım rezervindeki bu azalmayla açıklanır.',
    presentation: 'Benzer efor düzeyinde tekrarlayan, göğüs kemiği arkasında baskı veya sıkışma hissi ve dinlenmeyle dakikalar içinde rahatlama tipiktir. Ağrı kola ya da çeneye yayılabilir. Bazı kişiler yalnızca efor dispnesi tarif eder. Yakınmanın istirahatte başlaması, uzaması veya daha düşük eforla ortaya çıkması akut koroner sendrom olasılığını gündeme getirir.',
    diagnosis: 'Semptomların eforla ilişkisi, risk etkenleri ve istirahat EKG’si ilk değerlendirmeye yön verir. Ağrısız dönemde EKG olağan olabilir. Koroner BT anjiyografi plağın yerini ve lümen darlığını gösterir. Stres görüntülemesi ise aynı bölgede efor veya ilaçla oluşturulan yük altında kanlanmanın bozulup bozulmadığını araştırır.',
    complications: 'Tekrarlayan iskemi efor kapasitesini sınırlar. Aterosklerotik plağın yüzeyi yırtılır veya aşınır ve üzerinde trombüs gelişirse akut koroner sendrom ortaya çıkabilir. Başlangıçtaki darlığın derecesi, hangi plağın ne zaman bu değişimi göstereceğini tek başına öngöremez.',
    sources: [
      ['ESC · Kronik koroner sendromlar kılavuzu (2024)', 'https://www.escardio.org/guidelines/clinical-practice-guidelines/all-esc-practice-guidelines/chronic-coronary-syndromes/'],
      ['NHLBI · Koroner kalp hastalığı', 'https://www.nhlbi.nih.gov/health/coronary-heart-disease'],
    ],
  },
  infarction: {
    causes: 'Bu vakada LAD içindeki aterosklerotik plağın fibröz örtüsü yırtılır. Açığa çıkan yüzeye trombositler tutunur ve yerinde büyüyen trombüs lümeni tıkar. Plak yüzeyinin erozyonu da koroner trombozu başlatabilir. Bu aterotrombotik tablo eski sınıflamada tip 1 enfarktüs olarak adlandırılırdı. 2026 evrensel tanımı bu vakayı primer miyokart enfarktüsü kapsamında değerlendirir.',
    mechanism: 'Kan akımı kesilince LAD’nin beslediği kas bölgesinin kasılması kısa sürede zayıflar. İskemi uzarsa hücre ölümü iç tabakaya yakın miyokarttan dışa doğru ilerleyebilir. Etkilenen alanın büyüklüğünü tıkanmanın yeri, süresi ve komşu damarlardan gelen kollateral akım belirler.',
    presentation: 'İstirahatte süren göğüs baskısına soğuk terleme, bulantı veya nefes darlığı eşlik edebilir. Özellikle ileri yaşta ya da diyabette göğüs ağrısı hafif kalabilir ve belirgin yakınma nefes darlığı olabilir. Yeni başlayan ve süren bu tür yakınmalar acil değerlendirme gerektirir. Türkiye’de 112 aranır.',
    diagnosis: 'İlk değerlendirmede 12 derivasyonlu EKG ve seri yüksek duyarlıklı kardiyak troponin kullanılır. Akut enfarktüste troponinde yükselme veya düşme, en az bir ölçümün teste ve cinsiyete özgü 99. persantil sınırını aşması ve akut iskemi kanıtı birlikte aranır. İlk ölçüm erken dönemde normal olabilir. EKG akut koroner tıkanmayı açıkça gösteriyorsa acil reperfüzyon için troponin sonucu beklenmez.',
    complications: 'İlk saatlerde ventriküler fibrilasyon veya geniş kas kaybına bağlı kardiyojenik şok gelişebilir. Sonraki günlerde yeni üfürümle birlikte ani dolaşım bozulması, septum ya da papiller kas yırtılması gibi mekanik komplikasyonları düşündürür. Geniş ön duvar enfarktüsü sonrasında apeksin hareketsiz kalması sol karıncıkta trombüs oluşmasına zemin hazırlar.',
    sources: [
      ['ESC · Akut koroner sendromlar kılavuzu (2023)', 'https://www.escardio.org/guidelines/clinical-practice-guidelines/all-esc-practice-guidelines/acute-coronary-syndromes/'],
      ['ESC · Miyokart enfarktüsünün beşinci evrensel tanımı (2026)', 'https://www.escardio.org/guidelines/clinical-practice-guidelines/all-esc-practice-guidelines/universal-definition-myocardial-infarction/'],
      ['NHLBI · Kalp krizinin nedenleri', 'https://www.nhlbi.nih.gov/health/heart-attack/causes'],
    ],
  },
  failure: {
    causes: 'Düşük ejeksiyon fraksiyonlu kalp yetersizliği (HFrEF) birden çok hastalığın ortak sonucu olabilir. Geçirilmiş enfarktüs kasılabilen kas dokusunu azaltır. Dilate kardiyomiyopati, miyokardit, bazı kardiyotoksik ilaçlar ve uzun süre hızlı seyreden aritmiler de sol karıncığın sistolik işlevini bozabilir.',
    mechanism: 'Ejeksiyon fraksiyonu, bir atımda atılan hacmin diyastol sonunda karıncıkta bulunan hacme oranıdır. Modelde aynı hacimle dolan iki karıncıktan zayıf kasılanda sistol sonunda daha fazla kan kalır. Gerçekte karıncık zamanla genişleyebilir. Böbreklerin tuz ve su tutması ve doluş basıncının artması akciğer konjesyonunu ağırlaştırabilir.',
    presentation: 'İlk yakınmalar eforla çabuk yorulma ve nefes darlığı olabilir. Yatınca nefesin daralması (ortopne) ve geceleri nefes darlığıyla uyanma akciğerlerdeki basınç artışını düşündürür. Boyun toplardamarlarında dolgunluk, iki taraflı ayak bileği ödemi ve kısa sürede kilo artışı sistemik konjesyonu destekler.',
    diagnosis: 'Kalp yetersizliğine ait belirti ve bulgularla birlikte ekokardiyografide sol karıncık ejeksiyon fraksiyonunun %40 veya altında olması HFrEF ile uyumludur. Ekokardiyografi ayrıca bölgesel duvar hareketini ve kapakları değerlendirir. BNP ve NT-proBNP tanıyı destekler. Böbrek işlev bozukluğu ve atriyal fibrilasyon değerleri yükseltebilir, obezitede değerler beklenenden düşük kalabilir.',
    complications: 'Konjesyonun hızla artması akut akciğer ödemine yol açabilir. Düşük ileri akım ve venöz basınç artışı böbrek işlevini birlikte bozabilir. Miyokarttaki skar ve yapısal değişiklikler ventriküler taşikardiye zemin hazırlar. Enfeksiyon veya yeni bir aritmi daha önce dengede olan hastada kötüleşmeyi tetikleyebilir.',
    sources: [
      ['ESC · Kalp yetersizliği kılavuzunun klinik özeti (2021)', 'https://www.escardio.org/static-file/Escardio/Guidelines/Products/Essential%20Messages/2021-EM_HF_for%20web.pdf'],
      ['NHLBI · Kalp yetersizliğinin tanısı', 'https://www.nhlbi.nih.gov/health/heart-failure/diagnosis'],
      ['NHLBI · Kalp yetersizliğinde semptomlar', 'https://www.nhlbi.nih.gov/health/heart-failure/symptoms'],
    ],
  },
  arrhythmia: {
    causes: 'Atriyal fibrilasyonda pulmoner venlerin sol kulakçığa açıldığı bölgelerden gelen erken uyarılar atağı başlatabilir. Yaş, hipertansiyon, mitral kapak hastalığı ve kalp yetersizliği kulakçıkta genişleme veya fibrozise yol açarak aritminin sürmesini kolaylaştırır. Hipertiroidi, obezite ve uyku apnesi de değerlendirilir.',
    mechanism: 'Kulakçık kası eşgüdümlü biçimde kasılma yeteneğini kaybeder. Uyarıların bir kısmı atriyoventriküler düğümden değişken aralıklarla geçer. Karıncık atımları bu yüzden düzensizleşir. Kısa aralığı izleyen atımda doluma daha az zaman kaldığından nabız dalgasının gücü de atımdan atıma değişebilir.',
    presentation: 'Çarpıntı, efor kapasitesinde azalma, nefes darlığı, sersemlik veya yalnızca halsizlik görülebilir. Bazı kişilerde ilk bulgu rutin muayenede saptanan düzensiz nabızdır. Ataklar kendiliğinden sonlanabildiği için semptomların başlangıç zamanı, süresi ve sıklığı tanısal kayıt yöntemini seçmeye yardım eder.',
    diagnosis: 'Tanı bir EKG kaydında doğrulanır. Tipik kayıtta düzenli P dalgaları seçilmez ve R–R aralıkları belirgin bir düzen göstermez. Kısa EKG semptomsuz bir ana denk geldiyse daha uzun süreli ritim kaydı gerekebilir. Ekokardiyografi kulakçık boyutunu ve kapakları gösterir. Tiroid ve böbrek işlevleri eşlik eden sorunlar açısından değerlendirilir.',
    complications: 'Kan özellikle sol kulakçık apendiksinde (auricula sinistra) göllenebilir. Burada oluşan trombüs sistemik dolaşıma geçerse iskemik inmeye neden olabilir. Tromboemboli riski yaş ve eşlik eden hastalıklarla değişir. Uzun süre kontrolsüz hızlı karıncık yanıtı kasılma gücünü azaltarak taşikardiye bağlı kardiyomiyopatiye yol açabilir.',
    sources: [
      ['ESC · Atriyal fibrilasyon kılavuzu (2024)', 'https://www.escardio.org/guidelines/clinical-practice-guidelines/all-esc-practice-guidelines/atrial-fibrillation/'],
      ['NHLBI · Atriyal fibrilasyon tanısı', 'https://www.nhlbi.nih.gov/health/atrial-fibrillation/diagnosis'],
    ],
  },
  congenital: {
    causes: 'Ventriküler septal defekt (VSD), iki karıncık arasındaki bölmenin anne karnında gelişimi sırasında oluşan açıklıktır. Bu vakada açıklığın tüm kenarlarını kas dokusu çevreler. Müsküler VSD tek başına bulunabilir ve çoğu bebekte belirli bir neden saptanamaz.',
    mechanism: 'Doğumdan sonraki haftalarda akciğer damar direnci azalır. Sistolde daha yüksek basınçlı sol karıncıktan sağ karıncığa geçen kan akciğerlere gider ve sol kalbe geri döner. Büyük bir şant bu nedenle sol kulakçık ve sol karıncıkta hacim yükü oluşturur. Şant miktarı açıklığın boyutuna ve iki dolaşımın damar dirençlerine bağlıdır.',
    presentation: 'Küçük defektli bebek iyi büyüyebilir ve tek bulgu sternumun sol alt kenarında duyulan sistolik üfürüm olabilir. Küçük, kısıtlayıcı bir açıklıktan hızlı geçen kan belirgin üfürüm oluşturabildiği için sesin şiddeti delik boyutunu göstermez. Büyük şantta ilk haftalarda hızlı soluma, emerken terleme, beslenmeye ara verme ve yetersiz kilo alımı gelişebilir.',
    diagnosis: 'Renkli Doppler ekokardiyografi açıklığın kaslı septumdaki yerini, boyutunu ve şantın yönünü gösterir. Doppler ile jet hızı ölçülerek karıncıklar arasındaki sistolik basınç farkı tahmin edilir. Sol kalp boşluklarında genişleme ve pulmoner basınç bulguları, defektin dolaşımı ne ölçüde etkilediğini değerlendirmeye yardım eder.',
    complications: 'Küçük müsküler defektlerin bir bölümü çocuklukta kendiliğinden kapanır. Büyük ve uzun süreli şant kalp yetersizliğine ve akciğer damarlarında kalıcı değişikliklere yol açabilir. Pulmoner damar direnci çok yükselirse akım tersine dönebilir. Sağdan sola şantla birlikte siyanoz gelişmesi Eisenmenger fizyolojisini düşündürür.',
    sources: [
      ['CDC · Ventriküler septal defekt', 'https://www.cdc.gov/heart-defects/about/ventricular-septal-defect.html'],
      ['American Heart Association · VSD ve uzun dönem seyri', 'https://www.heart.org/en/health-topics/congenital-heart-defects/about-congenital-heart-defects/Ventricular-Septal-Defect-VSD'],
    ],
  },
  hypertension: {
    causes: 'Primer hipertansiyonda genetik yatkınlık, yaşla artan arter sertliği, fazla sodyum alımı ve obezite gibi etkenler birlikte rol oynar. Genç yaşta başlayan, aniden ağırlaşan veya tedaviye dirençli hipertansiyonda böbrek hastalığı, primer aldosteronizm, uyku apnesi ve kan basıncını yükselten ilaçlar gibi ikincil nedenler araştırılır.',
    mechanism: 'Sol karıncık, kanı yüksek sistemik arter basıncına karşı pompalar. Süreğen basınç yüküne yanıt olarak kas hücrelerinin enine büyümesi duvarı kalınlaştırabilir. Bu konsantrik hipertrofi zamanla gevşemeyi güçleştirir. Ejeksiyon fraksiyonu korunurken bile doluş basıncı yükselebilir ve efor dispnesi gelişebilir.',
    presentation: 'Uzun yıllar belirti vermeyebilir. Baş ağrısı veya çarpıntı kan basıncının düzeyini güvenilir biçimde göstermez. Çok yüksek basınca ani görme kaybı, yeni nörolojik bulgu, göğüs ağrısı veya akut solunum sıkıntısı eşlik ediyorsa akut hedef organ hasarı açısından acil değerlendirme gerekir.',
    diagnosis: '2024 ESC kılavuzunda ofiste sistolik basıncın en az 140 mmHg veya diyastolik basıncın en az 90 mmHg olması hipertansiyon aralığıdır. Acil durumlar dışında doğru manşetle standart koşullarda alınan ölçümler tekrarlanır. Evde veya 24 saatlik ambulatuvar ölçüm, yalnızca ofiste yüksek olan beyaz önlük hipertansiyonu ile ofis dışında yükselen maskeli hipertansiyonu ayırır. Ofis dışı ölçümlerin eşikleri farklıdır.',
    complications: 'Sürekli yüksek basınç inme, koroner hastalık, kalp yetersizliği ve kronik böbrek hastalığı riskini artırır. Sol karıncık hipertrofisi ekokardiyografide, böbrek etkilenmesi ise idrarda albümin/kreatinin oranı ve tahmini glomerüler filtrasyon hızıyla araştırılabilir. Belirti vermeyen bir kişide bu bulgular birikmiş organ hasarını ortaya çıkarabilir.',
    sources: [
      ['ESC · Yüksek kan basıncı ve hipertansiyon kılavuzu (2024)', 'https://www.escardio.org/guidelines/clinical-practice-guidelines/all-esc-practice-guidelines/elevated-blood-pressure-and-hypertension/'],
      ['NHLBI · Hipertansiyonun nedenleri ve risk etkenleri', 'https://www.nhlbi.nih.gov/health/high-blood-pressure/causes'],
    ],
  },
} satisfies Record<string, ClinicalProfile>;
