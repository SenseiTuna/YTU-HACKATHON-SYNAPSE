import type { ClinicalProfile } from './clinicalProfiles.ts';

export const clinicalExpansionA: Record<string, ClinicalProfile> = {
  'type-2-diabetes': {
    causes: 'Aile öyküsü, yaşla artan risk, fiziksel hareketsizlik ve özellikle karın çevresinde yağlanma tip 2 diyabete yatkınlığı artırabilir. Başlangıçta pankreas insülin salgısını artırarak dokuların insüline verdiği zayıf yanıtı karşılayabilir.',
    mechanism: 'İnsülin direncinde kas hücreleri yemekten sonra daha az glikoz alır ve karaciğer glikoz üretimini yeterince baskılayamaz. Pankreasın beta hücreleri bu artan ihtiyacı karşılayamadığında glikoz kan dolaşımında birikir.',
    presentation: 'Hastalık yıllarca belirti vermeden ilerleyebilir. Kan glikozu belirgin yükseldiğinde sık idrara çıkma, çok susama, yorgunluk ve bulanık görme görülebilir. Bazı kişilerde tanıyı ilk düşündüren bulgu iyileşmesi geciken bir yaradır.',
    diagnosis: 'Gebelik dışında tanı için kullanılan ölçütler arasında HbA1c’nin en az %6,5 veya açlık plazma glikozunun en az 126 mg/dL olması bulunur. Belirgin hiperglisemi ve tipik belirtiler yoksa tanı ikinci bir anormal test sonucuyla doğrulanır.',
    complications: 'Uzun süre yüksek glikoz düzeylerine maruz kalmak retinaya, böbreklere ve periferik sinirlere zarar verebilir. Ayakta duyu kaybı ve dolaşım bozukluğu ülser riskini artırır. Ayrıca kalp krizi ve inme riski yükselir.',
    sources: [
      ['NIDDK · Tip 2 diyabet', 'https://www.niddk.nih.gov/health-information/diabetes/overview/what-is-diabetes/type-2-diabetes'],
      ['NIDDK · Diyabet testleri ve tanı', 'https://www.niddk.nih.gov/health-information/diabetes/overview/tests-diagnosis'],
    ],
  },
  'knee-osteoarthritis': {
    causes: 'Yaş, önceki diz yaralanmaları, fazla vücut ağırlığı ve yıllarca yinelenen eklem yükü diz osteoartriti riskini artırabilir. Geçirilmiş menisküs ya da bağ yaralanması, yükün eklem yüzeylerine dağılımını değiştirebilir.',
    mechanism: 'Eklem kıkırdağı bölgesel olarak incelir. Kıkırdağın altındaki kemik yeniden şekillenir ve eklem kenarında osteofit adı verilen kemik çıkıntıları gelişebilir. Menisküs değişiklikleri ve eklem zarındaki inflamasyon da belirtiye katkıda bulunabilir.',
    presentation: 'Yürüyüş, merdiven çıkma veya çömelmeyle artan ağrı tipiktir. Sabah tutukluğu çoğunlukla kısadır. Hareket sırasında sürtünme hissi, zaman zaman şişlik ve dizi tam bükmekte güçlük görülebilir.',
    diagnosis: 'Tipik öykü ve muayene ile klinik tanı konabilir. Görüntüleme gerektiğinde yük vererek çekilen grafide eklem aralığında daralma, osteofit ve kıkırdak altı kemikte yoğunlaşma aranır. Grafideki değişikliklerin derecesi ile kişinin ağrısı her zaman örtüşmez.',
    complications: 'İleri olgularda hareket açıklığı azalabilir, dizde biçim değişikliği gelişebilir ve yürüyüş zorlaşabilir. Ağrı nedeniyle fiziksel aktivitenin azalması, uyluk kaslarının gücünü ve günlük işlevi düşürebilir.',
    sources: [
      ['Dünya Sağlık Örgütü · Osteoartrit', 'https://www.who.int/news-room/fact-sheets/detail/osteoarthritis'],
      ['AAOS · Diz osteoartriti ve diğer diz artritleri', 'https://www.orthoinfo.org/bodypart/kneelower-leg/arthritis-of-the-knee/'],
    ],
  },
  'dental-caries': {
    causes: 'Diş yüzeyindeki biyofilmde yaşayan bakteriler, yiyecek ve içeceklerdeki şekerleri kullanarak asit üretir. Şekere sık maruz kalma, ağız kuruluğu ve florürden yetersiz yararlanma çürük riskini artırır.',
    mechanism: 'Asit atakları mine kristallerinden mineral çözer. Atakların arasında tükürük ve florür mineralin geri kazanılmasına yardım edebilir. Kayıp onarımı aştığında önce mine dokusu içinde, yüzeyin hemen altında gözenekli bir lezyon gelişir. Yüzey çökerse kavite oluşur. Lezyon dentine ilerleyebilir.',
    presentation: 'Erken mine lezyonu ağrısız olabilir ve mat, beyaz bir alan olarak görülebilir. Dentine ulaştığında soğuk, sıcak veya tatlıyla sızlama olabilir. Derin çürük kendiliğinden başlayan ağrıya neden olabilir.',
    diagnosis: 'Diş hekimi yüzeyi temizleyip kuruttuktan sonra mineral kaybı ve kaviteyi değerlendirir. Uygun olgularda ısırma grafileri, doğrudan görülemeyen diş aralarındaki lezyonları ve dentine ne kadar ilerlediklerini değerlendirmeye yardım eder.',
    complications: 'Çürük pulpaya ulaşırsa pulpa iltihabı ve doku ölümü gelişebilir. Enfeksiyon kök ucuna yayıldığında apse oluşabilir. İleri doku kaybı dişin kırılmasına veya kaybına yol açabilir.',
    sources: [
      ['NIDCR · Diş çürüğü ve mineral kaybı', 'https://www.nidcr.nih.gov/health-info/tooth-decay'],
    ],
  },
  'iron-deficiency-anemia': {
    causes: 'Yoğun adet kanaması ve kronik sindirim sistemi kanaması demir kaybına neden olabilir. Gebelikte artan demir gereksinimi, besinlerle yetersiz alım ve çölyak hastalığı gibi emilim sorunları da demir depolarını azaltabilir.',
    mechanism: 'Önce demir depoları azalır. Kemik iliğine hemoglobin yapımı için yeterli demir ulaşmazsa eritrositler zamanla daha küçük ve soluk üretilir. Hemoglobin düştüğünde kanın oksijen taşıma kapasitesi azalır.',
    presentation: 'Halsizlik, solukluk, baş dönmesi ve eforla nefes darlığı görülebilir. Sürekli buz çiğneme isteği demir eksikliğine işaret edebilir. Belirtilerin şiddeti, hemoglobinin ne kadar ve ne hızla düştüğüne bağlıdır.',
    diagnosis: 'Tam kan sayımı anemiyi, ferritin ve transferrin satürasyonu demir durumunu değerlendirmeye yardım eder. Düşük ferritin demir eksikliğini destekler. İnflamasyon ferritini yükseltebildiği için değer diğer bulgularla yorumlanır. Demir kaybının nedeni de araştırılır.',
    complications: 'Anemi ağırlaştıkça efor kapasitesi düşebilir ve kalbin iş yükü artabilir. Ağır veya uzun süreli anemide çarpıntı ve kalp yetersizliği görülebilir. Gebelikte demir eksikliği anemisi erken doğum riskinin artmasıyla ilişkilidir.',
    sources: [
      ['NHLBI · Demir eksikliği anemisi', 'https://www.nhlbi.nih.gov/health/anemia/iron-deficiency-anemia'],
    ],
  },
  'axial-myopia': {
    causes: 'Aksiyel miyopide gözün ön-arka uzunluğu, gözün toplam kırma gücüne göre fazladır. Ailede miyopi öyküsü ve çocuklukta dışarıda daha az zaman geçirme, miyopi gelişme olasılığını artıran etmenlerdir.',
    mechanism: 'Uzak bir cisimden gelen ışınlar, göz uyum yapmıyorken retina önünde odaklanır. Retinaya ulaştıklarında yeniden dağılmaya başladıkları için görüntü bulanıktır. Eksi güçlü mercek, odağı geriye, retina üzerine taşır.',
    presentation: 'Uzağı bulanık görme ve netleştirmek için gözleri kısma tipiktir. Çocuklar sınıfta tahtayı okumakta zorlanabilir. Yakına odaklanmanın görece kolay olması, okul veya uzak görme taraması yapılana dek yakınmanın fark edilmesini geciktirebilir.',
    diagnosis: 'Görme keskinliği ve refraksiyon muayenesi, eksi mercekle düzelen uzak görme kusurunu gösterir. Çocuklarda damla ile geçici olarak gevşetilen göz uyumu ölçümü daha güvenilir kılabilir. Optik biyometri gözün ön-arka uzunluğunu ölçebilir.',
    complications: 'Göz belirgin uzadığında retina ve altındaki dokular gerilebilir. Özellikle yüksek miyopide retina yırtığı ve dekolmanı ile miyopik maküla hasarı riski artar. Düzeltici mercek uzak görüşü netleştirir, gözün aksiyel uzunluğu ise aynı kalır.',
    sources: [
      ['Ulusal Göz Enstitüsü · Miyopi', 'https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/nearsightedness-myopia'],
      ['Macular Society · Miyopik maküla dejenerasyonu', 'https://www.macularsociety.org/macular-disease/macular-conditions/myopic-macular-degeneration/'],
    ],
  },
  'primary-hypercholesterolemia': {
    causes: 'Primer LDL yüksekliği birden çok genetik etmenin birleşiminden kaynaklanabilir. Bu örnekte karaciğerde işlevsel LDL reseptörü sayısını azaltan ailesel hiperkolesterolemi mekanizması gösterilir.',
    mechanism: 'Hepatosit yüzeyindeki LDL reseptörü, LDL parçacığındaki apoB-100’ü tanır ve parçacığın hücreye alınmasını sağlar. Reseptör işlevi azalınca yeni parçacıkların dolaşıma giriş hızı aynı kalsa bile LDL kanda daha uzun kalır.',
    presentation: 'LDL yüksekliği çoğunlukla belirti vermez. Bazı ailesel olgularda Aşil veya el tendonlarında kolesterol birikimine bağlı ksantomlar görülebilir. Ailede genç yaşta koroner hastalık bulunması önemli bir ipucudur.',
    diagnosis: 'Lipit paneli LDL kolesterol düzeyini ölçer veya hesaplar. Sonuç aile öyküsü ve muayene bulgularıyla değerlendirilir ve hipotiroidi gibi ikincil nedenler araştırılır. Ailesel hiperkolesterolemi şüphesinde genetik inceleme ve yakın akrabaların taranması gündeme gelebilir.',
    complications: 'LDL parçacıklarına yıllarca maruz kalan arter duvarında aterosklerotik plak oluşumu hızlanabilir. Erken başlayan ve yüksek düzeyde seyreden LDL yüksekliği koroner arter hastalığı ve kalp krizi riskini özellikle artırır.',
    sources: [
      ['MedlinePlus Genetics · Ailesel hiperkolesterolemi', 'https://medlineplus.gov/genetics/condition/familial-hypercholesterolemia/'],
      ['NHLBI · Yüksek kolesterolün tanısı', 'https://www.nhlbi.nih.gov/health/blood-cholesterol/diagnosis'],
    ],
  },
  'orthostatic-hypotension': {
    causes: 'Sıvı kaybı, kanama ve bazı ilaçlar ayağa kalkınca kan basıncının düşmesine neden olabilir. Nörojenik örnekte Parkinson hastalığı ya da otonom nöropati gibi durumlar tansiyonu dengede tutan otonom yanıtı zayıflatır.',
    mechanism: 'Ayağa kalkınca kanın bir kısmı bacak ve karın toplardamarlarında göllenir, kalbe venöz dönüş kısa süreli azalır. Normalde barorefleks damarların daralmasını sağlar. Otonom yanıt yetersiz kalırsa basınç düşüşü sürer ve kalp hızı beklenenden az artabilir.',
    presentation: 'Ayağa kalkınca sersemlik, görmede kararma, güçsüzlük veya bayılma görülebilir. Oturmak ya da yatmak yakınmaları genellikle hafifletir. Bazı kişilerde ölçülebilir basınç düşüşüne karşın belirti olmaz.',
    diagnosis: 'En az beş dakika sırtüstü dinlenme sonrası kan basıncı ve nabız ölçülür. İlk üç dakika içinde sistolik basıncın en az 20 mmHg veya diyastolik basıncın en az 10 mmHg düşmesi klasik biçimi destekler. Nabız yanıtı ve ilaç öyküsü nedenin ayrımına yardım eder.',
    complications: 'Bayılma ve denge kaybı düşme, kafa travması ve kırığa yol açabilir. Tekrarlayan yakınmalar uzun süre ayakta kalmayı, yürümeyi ve günlük işleri kısıtlayabilir.',
    sources: [
      ['AAFP · Ortostatik hipotansiyonun klinik değerlendirmesi', 'https://www.aafp.org/afp/2022/0100/p39'],
    ],
  },
  'bicuspid-aortic-valve': {
    causes: 'Biküspit aort kapağı doğuştan gelişen bir kapak yapısıdır. En sık görülen biçiminde iki yaprakçık birleşerek tek işlevsel yaprakçık gibi hareket eder. Aile içinde birden fazla kişide görülebilir.',
    mechanism: 'Birleşik yaprakçıkta rafe denen bir çizgi bulunabilir. İki işlevsel yaprakçık açılırken kapak açıklığı sıklıkla eliptik görünür. Kan akımının yönü değişebilir. Bazı kapaklarda darlık veya kaçak yıllar içinde ortaya çıkar.',
    presentation: 'Kapak işlevi korunmuş bir çocuk ya da genç erişkinin yakınması olmayabilir. Üfürüm araştırılırken veya başka nedenle yapılan ekokardiyografide fark edilebilir. Kapak bozukluğu ilerlerse eforla nefes darlığı, göğüs ağrısı ya da bayılma gelişebilir.',
    diagnosis: 'Transtorasik ekokardiyografi sistolde yaprakçık sayısını ve açılma biçimini değerlendirir. Doppler darlık veya kaçağı ölçmeye yardım eder. Aort kökü ile çıkan aort ölçülür. Ekoda yeterince görülemeyen aort bölümleri BT veya MR ile incelenebilir.',
    complications: 'Zamanla aort kapağında darlık veya yetersizlik gelişebilir. Bazı kişilerde aort kökü veya çıkan aort genişler. Belirgin genişlemede aort diseksiyonu riski artar. Kapak işlevi ve aort çapı bu nedenle ayrı izlenir.',
    sources: [
      ['ACC/AHA · Kalp kapak hastalıkları kılavuzu, biküspit aort kapağı', 'https://www.jacc.org/doi/full/10.1016/j.jacc.2020.11.018'],
      ['Adult Congenital Heart Association · Biküspit aort kapağı', 'https://www.achaheart.org/your-heart/educational-qas/types-of-heart-defects/bicuspid-aortic-valve-bav/'],
    ],
  },
  'common-cold': {
    causes: 'Rinovirüsler başta olmak üzere pek çok solunum virüsü soğuk algınlığına yol açabilir. Tek bir etken sorumlu olmadığı için kişi farklı virüslerle yeniden soğuk algınlığı geçirebilir.',
    mechanism: 'Burun ve nazofarinks mukozası viral enfeksiyona inflamasyonla yanıt verir. Damarlar genişler, mukoza ödemlenir ve salgı artar. Havanın geçtiği boşluk yumuşak dokunun şişmesi nedeniyle daralır.',
    presentation: 'Burun akıntısı, tıkanıklık, hapşırık, boğaz ağrısı ve öksürük görülebilir. Belirtiler genellikle ilk birkaç günde en belirgin düzeye ulaşır ve sonra hafifler. Çoğu kişide ateş yoktur ya da hafiftir.',
    diagnosis: 'Tipik ve hafif olguda klinik öykü ve muayene yeterlidir. Salgının koyulaşması tek başına bakteriyel enfeksiyonu göstermez. İnfluenza veya COVID-19 benzer başlayabileceğinden, test gereksinimi klinik bulgular ve kişinin risk durumuna göre değerlendirilir.',
    complications: 'Çoğu atak kendiliğinden düzelir. Bazı kişilerde orta kulak iltihabı veya sinüzit gelişebilir. Viral enfeksiyon, astımı olan kişilerde hırıltı ve astım alevlenmesini tetikleyebilir.',
    sources: [
      ['CDC · Soğuk algınlığı', 'https://www.cdc.gov/common-cold/about/index.html'],
      ['CDC · Erişkinde üst solunum yolu enfeksiyonlarının değerlendirilmesi', 'https://www.cdc.gov/antibiotic-use/hcp/clinical-care/adult-outpatient.html'],
    ],
  },
  'obstructive-sleep-apnea': {
    causes: 'Yutak açıklığını koruyan kasların tonusu uykuda azalır. Boyun çevresinde yağ birikimi, büyük bademcikler veya çene ve yutak yapısının hava yoluna az yer bırakması tıkanmaya yatkınlık yaratabilir.',
    mechanism: 'Uyku sırasında yutak kısmen daralır ya da tamamen kapanır. Diyafram ve göğüs kafesi solunum çabasını sürdürürken hava akımı azalır veya kesilir. Oksijen düşüşü ve kısa uyanıklık yanıtı görülebilir. Hava yolu yeniden açıldığında döngü tekrarlayabilir.',
    presentation: 'Yüksek sesle horlama, tanıklı solunum duraklamaları ve boğulur gibi uyanma geceye ait ipuçlarıdır. Gündüz uykululuğu, dinlenmemiş kalkma veya dikkat azalması görülebilir. Horlama tek başına tanı koydurmaz.',
    diagnosis: 'Polisomnografi hava akımını, solunum çabasını, oksijen düzeyini ve uyku evrelerini birlikte kaydeder. Uygun seçilmiş erişkinlerde evde uyku apnesi testi kullanılabilir. Kaydedilen solunumsal olaylar ve klinik bulgular birlikte değerlendirilir.',
    complications: 'Tekrarlayan oksijen düşüşü ve uykunun bölünmesi, yüksek tansiyon ve diğer kardiyovasküler sorunlarla ilişkilidir. Gündüz uykululuğu sürüş ve iş kazası riskini artırabilir.',
    sources: [
      ['NHLBI · Uyku apnesi', 'https://www.nhlbi.nih.gov/health/sleep-apnea'],
      ['NHLBI · Uyku apnesinin tanısı', 'https://www.nhlbi.nih.gov/health/sleep-apnea/diagnosis'],
    ],
  },
  'acute-bronchitis': {
    causes: 'Akut bronşit çoğunlukla bir solunum yolu virüsüne bağlıdır ve bazen soğuk algınlığının ardından başlar. Öksürük nöbetleri haftalarca sürüyorsa boğmaca gibi başka nedenler de değerlendirilir.',
    mechanism: 'Bronş mukozası inflamasyonla ödemlenir, salgı artar ve öksürük refleksi duyarlı hâle gelir. Alt solunum yollarındaki bu değişiklikler, burun ve boğaz yakınmaları hafifledikten sonra da öksürüğü sürdürebilir.',
    presentation: 'En belirgin yakınma balgamlı ya da balgamsız öksürüktür. Boğaz veya göğüste rahatsızlık ve yorgunluk eşlik edebilir. Öksürük çoğu kişide üç haftadan kısa sürer. Balgamın sarı veya yeşil olması tek başına bakteri varlığını göstermez.',
    diagnosis: 'Tanıda en önemli ayrım zatürredir. Ateş, hızlı solunum veya akciğerde belirli bir alana sınırlı anormal muayene bulguları varsa göğüs grafisi gündeme gelebilir. Sağlıklı bir erişkinde tipik, komplikasyonsuz olgu için rutin görüntüleme gerekmez.',
    complications: 'Çoğu olgu kendiliğinden düzelir. Uzayan öksürük uykuyu ve günlük etkinlikleri bozabilir. Yeni solunum güçlüğü, kanlı balgam ya da geçmeyen ateş geliştiğinde zatürre veya başka bir neden açısından değerlendirme gerekir.',
    sources: [
      ['CDC · Akut bronşit', 'https://www.cdc.gov/acute-bronchitis/about/index.html'],
      ['CDC · Erişkinde ayaktan değerlendirme, akut bronşit', 'https://www.cdc.gov/antibiotic-use/hcp/clinical-care/adult-outpatient.html'],
    ],
  },
  'slow-transit-constipation': {
    causes: 'Kalın bağırsak hareketleri birincil olarak yavaşlayabilir. Opioidler ve bazı başka ilaçlar da geçişi yavaşlatabilir. Dışkıyı çıkarırken pelvik tabanın yeterince gevşeyememesi, ayrı veya eşlik eden bir kabızlık nedeni olabilir.',
    mechanism: 'Kalın bağırsağın dışkıyı ileri taşıyan kasılmaları yetersiz kaldığında içerik bağırsakta daha uzun bekler. Su emilimi sürdüğü için dışkı sertleşebilir. Bu süreç, dışkının rektuma ulaştığı fakat çıkışın güçleştiği pelvik taban sorunundan farklıdır.',
    presentation: 'Seyrek dışkılama, sert veya topaklı dışkı ve ıkınma sık görülür. Karında şişkinlik eşlik edebilir. Dışkılama sayısı ve dışkı şekli fikir verir, ancak geçiş hızını tek başına belirleyemez.',
    diagnosis: 'Öykü, ilaçlar ve rektal muayene değerlendirilir. Yakınmalar sürüyorsa anorektal manometri ve balon çıkarma testi, dışkılama kaslarının eşgüdümünü inceleyebilir. Gerektiğinde yutulan radyopak işaretçilerin takip grafisindeki konumu kolon geçişi hakkında bilgi verir.',
    complications: 'Kronik ıkınma hemoroid yakınmalarına, sert dışkı ise anal fissüre yol açabilir. Ağır olgularda katı dışkı rektumda birikebilir ve çevresinden sıvı dışkı sızarak taşma tipi kaçırmaya neden olabilir.',
    sources: [
      ['AGA · Kabızlığın değerlendirilmesi ve yönetimi', 'https://gastro.org/clinical-guidance/evaluation-and-management-of-constipation/'],
      ['NIDDK · Kabızlığın belirtileri ve nedenleri', 'https://www.niddk.nih.gov/health-information/digestive-diseases/constipation/symptoms-causes'],
    ],
  },
  'acute-appendicitis': {
    causes: 'Apendiks lümeni sert bir dışkı parçası ya da lenfoid doku şişmesiyle tıkanabilir. Her olguda tıkanma veya tek bir başlangıç nedeni saptanamaz.',
    mechanism: 'Tıkanma örneğinde apendiks içinde salgı birikir ve basınç artar. Duvar ödemi ve kanlanma bozukluğu ilerlerse doku hasarı gelişebilir. İltihap komşu karın zarına ulaştığında ağrı sağ alt karında daha belirgin hissedilir.',
    presentation: 'Ağrı göbek çevresinde başlayıp saatler içinde sağ alt karına yerleşebilir. İştahsızlık, bulantı ve ateş eşlik edebilir. Apendiksin konumuna ve kişinin yaşına göre ağrının yeri ve belirtilerin sırası değişebilir.',
    diagnosis: 'Ağrının zaman içindeki seyri ve karın muayenesi ilk ipuçlarını verir. Kan ve idrar testleri ayırıcı tanıya yardım eder. Yaş, gebelik ve klinik olasılığa göre ultrason, BT veya MR ile apendiks ve çevresi değerlendirilir.',
    complications: 'Apendiks duvarı delinirse enfeksiyon karın içine yayılabilir. Enfeksiyon çevre dokularla sınırlanırsa apse oluşabilir. Yaygın peritonit veya sepsis yaşamı tehdit edebilir.',
    sources: [
      ['NIDDK · Apandisit belirtileri ve nedenleri', 'https://www.niddk.nih.gov/health-information/digestive-diseases/appendicitis/symptoms-causes'],
      ['NIDDK · Apandisit tanısı', 'https://www.niddk.nih.gov/health-information/digestive-diseases/appendicitis/diagnosis'],
    ],
  },
  'stress-urinary-incontinence': {
    causes: 'Gebelik ve vajinal doğum üretra desteğini oluşturan pelvik taban dokularını etkileyebilir. Prostat ameliyatı sonrası üretra sfinkterinin zayıflaması da sızıntıya neden olabilir. Kronik öksürük ve fazla vücut ağırlığı karın içi basınç yükünü artırabilir.',
    mechanism: 'Öksürük ya da sıçramayla karın içi basınç ve mesane içi basınç birden yükselebilir. Üretra desteği veya sfinkter kapanması yetersizse mesane içi basınç üretra içi basıncı aşabilir ve idrar sızabilir. Bu sırada mesane kasının kasılması gerekmez.',
    presentation: 'Öksürme, hapşırma, gülme veya koşma sırasında idrar kaçırma tipiktir. Öncesinde ani ve güçlü sıkışma hissi olmadan gelişebilir. Bazı kişilerde fiziksel zorlanmayla kaçırma ve sıkışma ile kaçırma birlikte görülür.',
    diagnosis: 'Kaçağın hangi hareketle ve ne zaman olduğu sorgulanır. Uygun dolulukta mesaneyle öksürük testi, öksürükle eşzamanlı kaçağı gösterebilir. İdrar tahlili enfeksiyon gibi başka nedenlerin araştırılmasına yardım eder.',
    complications: 'Tekrarlayan sızıntı egzersiz, iş ve sosyal etkinlikleri kısıtlayabilir. İdrarla uzun süre temas ciltte tahrişe yol açabilir. Yakınmanın etkisi, kaçak miktarının yanı sıra ne kadar sık ve hangi ortamlarda gerçekleştiğine de bağlıdır.',
    sources: [
      ['NIDDK · İdrar kaçırmanın belirtileri ve nedenleri', 'https://www.niddk.nih.gov/health-information/urologic-diseases/bladder-control-problems/symptoms-causes'],
      ['NIDDK · İdrar kaçırmanın değerlendirilmesi', 'https://www.niddk.nih.gov/health-information/urologic-diseases/bladder-control-problems/diagnosis'],
    ],
  },
  'acute-kidney-injury': {
    causes: 'Kusma, ishal veya kanamayla dolaşan hacim azalabilir. Ağır kalp yetersizliği ya da sepsis de böbreğe ulaşan etkili kan akımını düşürebilir. Atlas örneği, bu dolaşım değişikliğinden kaynaklanan akut böbrek hasarını gösterir.',
    mechanism: 'Böbrek, kan akımı azalınca glomerüldeki süzme basıncını bir süre koruyabilir. Perfüzyon daha fazla düşerse glomerüler filtrasyon azalır ve kreatinin kanda birikir. Şiddetli veya uzamış düşük akım tübül hücrelerine de zarar verebilir.',
    presentation: 'İdrar miktarı azalabilir, ancak bazı olgularda korunur. Yakınmalar ilk başta sıvı kaybı, enfeksiyon veya kalp sorunu gibi altta yatan duruma ait olabilir. Böbrek işlevindeki değişim bazen ilk kez kan tahlilinde görülür.',
    diagnosis: 'Kreatininin önceki değerle karşılaştırılması ve idrar miktarının izlenmesi tanıya yardım eder. Kreatininin 48 saatte en az 0,3 mg/dL artması ölçütlerden biridir. Muayene, ilaç öyküsü ve idrar incelemesi nedeni araştırır. Tıkanıklık düşünülüyorsa ultrason kullanılabilir.',
    complications: 'Ağır olgularda potasyum yükselebilir, kanda asit birikebilir veya sıvı birikimine bağlı akciğer ödemi gelişebilir. Böbrek işlevi toparlansa bile sonraki kronik böbrek hastalığı riski artabilir.',
    sources: [
      ['NICE · Akut böbrek hasarının saptanması ve değerlendirilmesi', 'https://www.nice.org.uk/guidance/ng148/resources/acute-kidney-injury-prevention-detection-and-management-pdf-66141786535621#page=14'],
      ['Merck Manual Professional · Akut böbrek hasarı ve perfüzyon azalması', 'https://www.merckmanuals.com/professional/nephrology/acute-kidney-injury/acute-kidney-injury-aki'],
    ],
  },
  'tension-type-headache': {
    causes: 'Gerilim tipi baş ağrısı, atakları tek bir lezyonla açıklanamayan bir primer baş ağrısıdır. Stres, yorgunluk ve uykusuzluk bazı kişilerde atakları kolaylaştırabilir.',
    mechanism: 'Baş ve boyun çevresindeki dokulardan gelen ağrı sinyalleri epizodik biçimde rol oynayabilir. Muayenede bu alanlar basmakla hassas olabilir. Sık veya kronik olgularda sinir sisteminin ağrı sinyallerine duyarlılığının artması da önem kazanabilir.',
    presentation: 'Ağrı sıkıştırıcı veya baskılayıcı niteliktedir, genellikle iki taraflı ve hafif ya da orta şiddettedir. Yürümek veya merdiven çıkmak çoğunlukla ağrıyı artırmaz. Tipik epizodik tabloda bulantı ve kusma görülmez.',
    diagnosis: 'Tanı ağrının süresi, sıklığı ve eşlik eden belirtilerin öyküsüne dayanır. Baş ağrısı günlüğü atak günlerini saymayı kolaylaştırır. Yeni, ani ve çok şiddetli ağrı veya nörolojik muayene bulgusu başka bir neden açısından değerlendirilir.',
    complications: 'Ayda en az 15 gün ağrının üç aydan uzun sürmesi kronik biçimi düşündürür. Ağrı sıklaştıkça iş ve uyku etkilenebilir. Akut ağrı için kullanılan ilaçların sık alınması, ilaç aşırı kullanım baş ağrısıyla birlikte görülebilir.',
    sources: [
      ['Uluslararası Baş Ağrısı Derneği · Gerilim tipi baş ağrısı sınıflaması', 'https://ichd-3.org/2-tension-type-headache/'],
    ],
  },
  'migraine-with-aura': {
    causes: 'Migren yatkınlığında kalıtsal etmenlerin rolü vardır. Aynı kişi bazı ataklarda aura yaşarken bazı ataklarda yalnız baş ağrısı yaşayabilir. Stres veya uyku düzenindeki değişiklikler bazı kişilerde atakla ilişkili olabilir.',
    mechanism: 'Görsel aurayı açıklayan başlıca mekanizma, görme korteksinde yavaş ilerleyen bir elektriksel etkinlik dalgası ve onu izleyen geçici etkinlik baskılanmasıdır. Görsel bozukluk dalgayla birlikte görüş alanında yer değiştiriyor gibi hissedilebilir.',
    presentation: 'Parıldayan zikzak çizgiler, titreşen ışıklar veya genişleyen bir kör alan görülebilir. Belirti genellikle dakikalar içinde kademeli yayılır, iki gözün görüş alanını etkiler ve tamamen geçer. Baş ağrısı aura sırasında veya sonrasında başlayabilir, bazen hiç gelişmez.',
    diagnosis: 'Tekrarlama, kademeli yayılma ve her görsel belirtinin çoğunlukla 5–60 dakika içinde düzelmesi tanıya yardım eder. İlk kez ortaya çıkan, aniden başlayan, yalnız tek gözü etkileyen veya kalıcı görme kaybı başka nedenler açısından acil değerlendirilir.',
    complications: 'Geçici görme bozukluğu, atak sırasında okumayı veya araç kullanmayı güçleştirebilir. Auralı migren iskemik inme riskinde artışla ilişkilidir. Uzayan veya alışılmış biçimden farklı bir nörolojik belirti ayrıca değerlendirilir.',
    sources: [
      ['Uluslararası Baş Ağrısı Derneği · Auralı migren tanı ölçütleri', 'https://ichd-3.org/1-migraine/1-2-migraine-with-aura/'],
      ['Mayo Clinic · Auralı migren, görsel belirtiler ve mekanizma', 'https://www.mayoclinic.org/diseases-conditions/migraine-with-aura/symptoms-causes/syc-20352072'],
    ],
  },
  'carpal-tunnel-syndrome': {
    causes: 'Karpal tünel, el bileği kemikleri ile transvers karpal bağ arasında kalan dar bir geçittir. Gebelikte sıvı tutulumu, romatoid artrit, diyabet ve tekrarlayan zorlu el bileği kullanımı sinirin bu alanda sıkışmasına yatkınlık oluşturabilir.',
    mechanism: 'Median sinir parmakları büken tendonlarla aynı tünelden geçer. Tünel basıncı yükselirse sinirin kanlanması ve sinyal iletimi etkilenebilir. Uzun süren ağır basıda sinir liflerinde kalıcı hasar gelişebilir.',
    presentation: 'Başparmak, işaret ve orta parmak ile yüzük parmağının başparmağa bakan yarısında uyuşma ve karıncalanma gelişebilir. Yakınmalar sıklıkla gece uyandırır. İlerlediğinde başparmak güçsüzleşebilir ve küçük nesneleri tutmak zorlaşabilir.',
    diagnosis: 'Yakınmanın dağılımı, el kaslarının gücü ve duyu muayenesi değerlendirilir. Bileği belirli konumlarda tutmak veya sinir üzerine bası yapmak tipik belirtileri ortaya çıkarabilir. Gerektiğinde sinir iletim çalışmaları veya ultrason tanıyı destekler.',
    complications: 'İleri olgularda kalıcı uyuşma ve başparmak kökündeki kaslarda erime gelişebilir. Başparmağı diğer parmakların karşısına getirmek zorlaştığında düğme ilikleme ve sıkı kavrama gibi işler etkilenir.',
    sources: [
      ['AAOS · Karpal tünel sendromu', 'https://www.orthoinfo.org/bodypart/hand-wrist/carpal-tunnel-syndrome/'],
    ],
  },
  'osteoporosis': {
    causes: 'Yaşlanma, menopozla azalan östrojen, düşük başlangıç kemik kütlesi ve uzun süre glukokortikoid kullanımı kırılganlık riskini artırabilir. Bazı hormonal hastalıklar ve uzun süre hareketsizlik de kemik kaybına katkıda bulunur.',
    mechanism: 'Kemik yıkımı yapımı aştığında kemik kütlesi ve iç mimarisi değişir. Omur gövdesinin içindeki kemik kirişçikleri incelip bağlantılarını kaybedebilir. Dış biçim benzer görünse bile omurun yük taşıma dayanıklılığı azalabilir.',
    presentation: 'Kırık oluşana kadar çoğunlukla belirti görülmez. Omur kırıkları ani sırt ağrısıyla başlayabilir veya sessiz kalabilir. Birden fazla omur kırığında boy kısalması ve sırtın öne doğru eğilmesi fark edilebilir.',
    diagnosis: 'Kalça ve bel omurlarında DXA ile kemik mineral yoğunluğu ölçülebilir. Menopoz sonrası kadınlarda ve 50 yaş ve üzeri erkeklerde uygun ölçüm bölgesinde −2,5 veya altındaki T skoru osteoporozu destekler. Kırık öyküsü ve diğer risk etmenleri de değerlendirilir.',
    complications: 'Ayakta durma yüksekliğinden düşme gibi düşük enerjili olaylarda kalça, el bileği veya omur kırığı gelişebilir. Kalça kırığı hareketliliği ve bağımsız yaşamı azaltabilir. Bir kırılganlık kırığı, sonraki kırıklar için riskin arttığını gösterir.',
    sources: [
      ['NIAMS · Osteoporozun nedenleri ve belirtileri', 'https://www.niams.nih.gov/health-topics/osteoporosis'],
      ['NIAMS · Osteoporoz tanısı ve kemik yoğunluğu ölçümü', 'https://www.niams.nih.gov/health-topics/osteoporosis/diagnosis-treatment-and-steps-to-take'],
    ],
  },
  'nonspecific-low-back-pain': {
    causes: 'Özgül olmayan bel ağrısında öykü ve muayene tek bir doku hasarı ya da belirli bir hastalığa işaret etmez. Alışılmadık yüklenme, uzun süre aynı duruşta kalma veya daha önce bel ağrısı geçirmiş olma bir atakla ilişkili olabilir.',
    mechanism: 'Bel kasları ve çevre dokulardan gelen ağrı sinyalleri ile ağrıya verilen koruyucu kas yanıtı hareketi sınırlayabilir. Muayenede ağrının tek bir kas, eklem veya diskten geldiğini güvenilir biçimde belirlemek çoğu zaman mümkün olmaz.',
    presentation: 'Bel bölgesindeki ağrı ve tutukluk eğilme, yük kaldırma veya oturup kalkmayla değişebilir. Ağrı kalçaya ve uyluğa yayılabilir. Bir sinir kökünün dağılımına uyan uyuşma ve güç kaybı, başka bir klinik örüntü düşündürür.',
    diagnosis: 'Öykü ve muayene ile sinir tutulumu, kırık, enfeksiyon veya başka özgül nedenlere işaret eden bulgular aranır. Tipik olguda rutin görüntüleme gerekmez. Yeni idrar tutukluğu ile birlikte oturma bölgesinde duyu kaybı veya ilerleyen bacak güçsüzlüğü acil değerlendirilir.',
    complications: 'Çoğu atak düzelir, ancak ağrı tekrar edebilir veya kalıcı hâle gelebilir. Süregelen ağrı uyku, iş ve gündelik hareketleri kısıtlayabilir. Hareketten kaçınma uzadığında fiziksel işlev daha da azalabilir.',
    sources: [
      ['NICE · Bel ağrısı ve siyatiğin değerlendirilmesi', 'https://www.nice.org.uk/guidance/ng59/chapter/Recommendations'],
      ['NIAMS · Bel ve sırt ağrısının belirtileri ve nedenleri', 'https://www.niams.nih.gov/health-topics/back-pain'],
    ],
  },
  'rotator-cuff-tear': {
    causes: 'Yırtık yaşla değişen tendon dokusunda yavaş gelişebilir veya düşme ve ani yüklenme sonrası ortaya çıkabilir. Omuz başına tutunan supraspinatus tendonu sık etkilenir. Bir yırtık birden fazla tendonu da içerebilir.',
    mechanism: 'Rotator manşet tendonları kas kuvvetini kemiğe iletir ve hareket sırasında humerus başını eklem yuvasında ortalamaya yardım eder. Tam kat yırtıkta açıklık tendonun eklem yüzünden bursa yüzüne kadar uzanır. Sağlam kas ve tendonlar bir miktar hareketi sürdürebilir.',
    presentation: 'Kolu kaldırırken veya döndürürken ağrı ve kuvvet kaybı hissedilebilir. Etkilenen omuz üzerine yatmak gece ağrısını artırabilir. Bazı yırtıklar belirti vermez ve başka nedenle yapılan görüntülemede fark edilir.',
    diagnosis: 'Muayenede omuz hareket açıklığı ve belirli yönlerde kas gücü değerlendirilir. Ultrason veya MR tendonun hangi bölümünde ve ne büyüklükte yırtık olduğunu gösterebilir. Görüntü, ağrı ve güç kaybıyla birlikte yorumlanır.',
    complications: 'Bazı yırtıklar zamanla büyür. Tendon geri çekilebilir ve ona bağlı kasta zayıflama ve yağlanma gelişebilir. Büyük, uzun süredir var olan yırtıklar omuz işlevini ciddi biçimde azaltabilir ve eklemde yıpranmaya yol açabilir.',
    sources: [
      ['AAOS · Rotator manşet yırtıkları', 'https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-tears/'],
    ],
  },
  'lateral-elbow-tendinopathy': {
    causes: 'Tekrarlayan güçlü kavrama ve el bileğini yukarı kaldırma, ön kolun ekstansör tendonlarına yük bindirir. El aleti kullanma, ağır kaldırma ve raket sporları yakınmayı tetikleyebilir. En sık kısa radyal el bileği ekstansörünün tendonu etkilenir.',
    mechanism: 'Ortak ekstansör tendonun dirseğin dış tarafındaki yapışma bölgesinde tekrarlayan yükle birlikte doku yapısı değişebilir ve küçük lif hasarları oluşabilir. Kavrama sırasında el bileğini sabitleyen kaslar bu bölgeye çekme kuvveti uygular.',
    presentation: 'Dirseğin dış kemik çıkıntısının çevresinde ağrı ve hassasiyet hissedilir. Kavanoz açmak, el sıkışmak veya bir kupayı kaldırmak ağrıyı artırabilir. Ağrı ön kola yayılabilir ve kavrama gücü azalabilir.',
    diagnosis: 'Dirseğin dış yanında noktasal hassasiyet ve dirence karşı el bileği ekstansiyonuyla ortaya çıkan tanıdık ağrı klinik tanıyı destekler. Görüntüleme çoğunlukla gerekmez. Kalıcı veya alışılmadık bulgularda sinir sıkışması ve eklem kaynaklı ağrı da araştırılabilir.',
    complications: 'Bazı kişilerde yakınmalar aylarca sürebilir ve alet kullanmayı, yük taşımayı veya sporu sınırlayabilir. Ağrı nedeniyle kavrama gücünün azalması, özellikle el gücü gerektiren işlerde günlük işlevi etkiler.',
    sources: [
      ['AAOS · Lateral dirsek tendinopatisi', 'https://www.orthoinfo.org/bodypart/elbow/tennis-elbow-lateral-epicondylitis/'],
    ],
  },
  'acne-vulgaris': {
    causes: 'Akne, kıl kökü ve ona açılan yağ bezinin birlikte oluşturduğu birimde gelişir. Ergenlikte androjen etkisiyle yağ salgısının artması, folikül ağzında hücre birikimi ve ailesel yatkınlık rol oynayabilir.',
    mechanism: 'Sebum ve dökülen hücreler folikül ağzında biriktiğinde komedon oluşur. Tıkanan folikülde normal deri bakterilerinin de katıldığı inflamasyon gelişebilir. Folikül duvarı hasarlanırsa içerik çevre dokuya yayılır ve daha derin inflamatuvar lezyonlar oluşabilir.',
    presentation: 'Açık komedon siyah nokta, kapalı komedon küçük ve açık renkli kabarıklık olarak görünür. İltihaplı papül ve püstüller kızarabilir. Derin nodüller ağrılı olabilir. Yüz, göğüs ve üst sırt sık tutulan bölgelerdir.',
    diagnosis: 'Tanı lezyonların görünümü ve dağılımına dayanır. Açık ve kapalı komedonların varlığı, görünümü benzeyen rozasea veya folikülitten ayırmaya yardım eder. İltihaplı lezyonların derinliği, iz ve renk değişiklikleri ayrıca değerlendirilir.',
    complications: 'Derin veya uzun süreli inflamasyon, deride çökük ya da kabarık kalıcı izler bırakabilir. Lezyon iyileştiğinde kalan düz, koyu renk değişikliği zamanla açılabilir. Görünür lezyonlar ve izler kişinin ruhsal ve sosyal yaşamını da etkileyebilir.',
    sources: [
      ['NIAMS · Akne tipleri, nedenleri ve risk etmenleri', 'https://www.niams.nih.gov/health-topics/acne'],
      ['Amerikan Dermatoloji Akademisi · Akne izlerinin oluşumu', 'https://www.aad.org/public/diseases/acne/derm-treat/scars/causes'],
    ],
  },
};
