# Sıradaki 46 model

[Üretim sırasındaki 46 vaka adını düz metin olarak aç](URETIM-SIRASI.txt). Her satır ortak promptun ilk satırına doğrudan yapıştırılabilir. Önce beş başlangıç vakası, ardından sistemlerin kendi üretim sırası gelir.

Bir vaka seçince [ortak üretim promptunu](README.md#ortak-prompt) yeni bir proje sohbetine yapıştır ve ilk satıra vaka adını yaz. Aşağıdaki her vaka bağlantısı o modelin ayrıntılı çekim ve kabul talimatlarını açar.

Her sistemde ilk satır, üretime önerilen ilk vakadır. Seçimde hastalık yükü, mevcut modelde eksik kalan mekanizma ve o farkın üç boyutta görülebilmesi birlikte değerlendirildi. Karşılaştırılabilir bir nüfus çalışması bulunmayan alanlarda klinik bağlam verildi. Örneğin yenidoğan kohortunda kapak morfolojisi, hastane kohortunda akut böbrek hasarı ölçülür. Bu oranlar doğrudan karşılaştırılamaz.

## Türkiye verisini nasıl kullandık?

TÜİK 2025 araştırmasında 15 yaş ve üzerindekilerin son 12 ay için bildirdiği başlıklar arasında bel bölgesi sorunları %24,3, hipertansiyon %16,9, boyun bölgesi sorunları %16,7, diyabet %11,9 ve yüksek kan lipitleri %10,1 düzeyindeydi. Hipertansiyon zaten atlasta var. Genel bel sorunu, diyabet veya lipit yüksekliği oranlarını tek bir alt tipe taşımadık. [TÜİK · Türkiye Sağlık Araştırması 2025](https://veriportali.tuik.gov.tr/tr/press/53990/metadata) · [Bülten verilerinin açık metni · TRT Haber](https://www.trthaber.com/haber/saglik/turkiyede-obezite-orani-yuzde-218e-yukseldi-946879.html)

## İlk üretim turu

Birbirinden farklı mekanizmaları erken sınamak için bu beş dosyayla başlanabilir.

- [Tip 2 diabetes mellitus](promptlar/endokrin/type-2-diabetes.md). Hormon ile hedef hücre arasındaki sinyali gösterir. Pankreas, karaciğer ve kas daha sonraki metabolizma vakalarında yeniden kullanılabilir.
- [Diz osteoartriti](promptlar/kemik-eklem/knee-osteoarthritis.md). Yük ve eklem aralığı aynı hareket evresinde karşılaştırılabilir.
- [Diş çürüğü](promptlar/agiz-dis/dental-caries.md). Kavitasyon öncesi mineral kaybı ile madde kaybını diş kesitinde ayırır.
- [Demir eksikliği anemisi](promptlar/kan/iron-deficiency-anemia.md). Kemik iliği ve periferik yaymayı bağlayan karşılaştırma, B12 modeline de temel sağlar.
- [Miyopi · aksiyel örnek](promptlar/goz/axial-myopia.md). Işınların retina önünde kesişmesi etiketsiz bir görüntüyle sınanabilir.

## Sisteme göre dosyalar

[Kalp ve dolaşım](#dolasim) · [Solunum sistemi](#solunum) · [Sindirim ve hepatobiliyer sistem](#sindirim) · [Böbrek ve idrar yolları](#uriner) · [Merkezî, periferik ve otonom sinir sistemi](#sinir) · [İskelet ve eklem sistemi](#kemik-eklem) · [Kas, tendon ve fasya sistemi](#kas-tendon) · [Deri ve deri ekleri](#deri) · [Endokrin, beslenme ve metabolizma](#endokrin) · [Kan ve kan yapıcı dokular](#kan) · [Lenfatik sistem ve bağışıklık](#lenf-bagisiklik) · [Ağız, diş ve çene](#agiz-dis) · [Kadın üreme sistemi ve meme](#kadin-ureme) · [Erkek üreme sistemi](#erkek-ureme) · [Görme sistemi](#goz) · [İşitme ve denge sistemi](#kulak) · [Gebelik, plasenta ve yenidoğan](#gebelik) · [Ruh sağlığı, davranış ve işlevsellik](#ruh) · [Onkoloji ve doku invazyonu](#onkoloji) · [Enfeksiyonlar ve çoklu organ yanıtı](#enfeksiyon)

<a id="dolasim"></a>

## Kalp ve dolaşım

Mevcut kapak modeli kalsifik darlığı, doğumsal kalp modeli septum açıklığını gösteriyor. Yeni sahneler LDL temizlenmesini, ayağa kalkma yanıtını ve yaprakçık morfolojisini açıyor.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Primer hiperkolesterolemi · LDL temizlenmesi](promptlar/dolasim/primary-hypercholesterolemia.md) | Türkiye Sağlık Araştırması 2025’te 15 yaş ve üzerindekilerin %10,1’i son 12 ayda yüksek kan lipitleri bildirdi. Bu grup kolesterol veya trigliserit yüksekliğini içerir. LDL reseptörü üzerinden gösterilen mekanizma bu grubun bir örneğidir. [TÜİK, Türkiye Sağlık Araştırması 2025](https://veriportali.tuik.gov.tr/tr/press/53990/metadata) [NHLBI, kan kolesterolünü etkileyen etmenler](https://www.nhlbi.nih.gov/health/blood-cholesterol/causes) | [ICD-11 · 5C80.00](https://icd.who.int/browse/2026-01/mms/tr#163750325) |
| 2 | [Ortostatik hipotansiyon](promptlar/dolasim/orthostatic-hypotension.md) | İrlanda’daki TILDA çalışmasında yaş ilerledikçe ayağa kalkıştan sonra kan basıncının toparlanması gecikiyordu. Bu sahne, atlasın arteriyel hipertansiyon örneğine postür değişimini ekler. [TILDA, ayağa kalkınca kan basıncı yanıtı](https://pubmed.ncbi.nlm.nih.gov/25278101/) | [BA21 · Ortostatik hipotansiyon](https://icd.who.int/browse/2026-01/mms/tr#56009591) |
| 3 | [Biküspit aort kapağı](promptlar/dolasim/bicuspid-aortic-valve.md) | Kopenhag'daki yenidoğan kohortunda biküspit aort kapağı prevalansı %0,77 idi. Bu doğumsal morfoloji, atlasta ayrı paketleri bulunan kalsifik aort darlığı ve ventriküler septal defektten ayırt edilebilir. [Kopenhag yenidoğan ekokardiyografi kohortu](https://pubmed.ncbi.nlm.nih.gov/33560321/) | [LA8A.22 · Biküspit aort kapağı](https://icd.who.int/browse/2026-01/mms/tr#1328968452) |

<a id="solunum"></a>

## Solunum sistemi

Astım, amfizem ve lober pnömoniden sonra üst hava yolu, uyku sırasında farinks ve akut bronş mukozası ele alınıyor.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Soğuk algınlığı · akut nazofarenjit](promptlar/solunum/common-cold.md) | CDC'ye göre ABD'de erişkinler yılda ortalama iki ila üç kez soğuk algınlığı geçirir. Bu değer kişi başına atak sayısıdır. Çocuklarda ataklar daha sık olabilir. [CDC, soğuk algınlığı](https://www.cdc.gov/common-cold/about/index.html) | [CA00 · Akut nazofarenjit](https://icd.who.int/browse/2026-01/mms/tr#2066255370) |
| 2 | [Obstrüktif uyku apnesi](promptlar/solunum/obstructive-sleep-apnea.md) | 30–69 yaş grubuna ait nüfus tahminlerinde yaygındır. Atlasın astım ve amfizem sahneleri alt hava yolunu anlatır. [Benjafield ve ark., erişkinlerde küresel uyku apnesi tahmini](https://pubmed.ncbi.nlm.nih.gov/31300334/) | [7A41 · Obstrüktif uyku apnesi](https://icd.who.int/browse/2026-01/mms/tr#1919233290) |
| 3 | [Akut bronşit](promptlar/solunum/acute-bronchitis.md) | Akut öksürükle başvuranlarda sık karşılaşılan, çoğunlukla viral bir klinik tablodur. [CDC, akut bronşit](https://www.cdc.gov/acute-bronchitis/about/index.html) | [CA42 · Akut bronşit](https://icd.who.int/browse/2026-01/mms/tr#727572936) |

<a id="sindirim"></a>

## Sindirim ve hepatobiliyer sistem

İBS ve ileus paketlerinde bulunmayan iki hedef, engelsiz yavaş kolon geçişi ve apendiks duvarında akut inflamasyon.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Kronik kabızlık · yavaş geçiş örneği](promptlar/sindirim/slow-transit-constipation.md) | ABD'li erişkinlerin yaklaşık %16'sı kabızlık belirtileri bildirir. Bu oran seçilen yavaş geçiş alt tipinin prevalansı değildir. [NIDDK, kabızlık](https://www.niddk.nih.gov/health-information/digestive-diseases/constipation/definition-facts) | [DB32.1 · Yavaş geçiş konstipasyonu](https://icd.who.int/browse/2026-01/mms/tr#1981595639) |
| 2 | [Akut apandisit](promptlar/sindirim/acute-appendicitis.md) | ABD’de her 100 kişiden yaklaşık 5–9’u yaşamı boyunca apandisit geçirir. Acil cerrahi değerlendirmede sık karşılaşılan bir tablodur. [NIDDK, apandisit](https://www.niddk.nih.gov/health-information/digestive-diseases/appendicitis/definition-facts) | [DB10.0 · Akut apandisit](https://icd.who.int/browse/2026-01/mms/tr#40398753) |

<a id="uriner"></a>

## Böbrek ve idrar yolları

Kronik nefron kaybı, taş ve sistit var. Yeni kesitler pelvik desteği ve akut renal perfüzyonu gösteriyor.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Stres tipi idrar kaçırma](promptlar/uriner/stress-urinary-incontinence.md) | Özellikle kadınlarda ve doğum sonrasında görülen yaygın idrar kaçırma tiplerinden biri. Kaynak semptom tiplerini ayırır. [NIDDK, idrar kaçırma tipleri](https://www.niddk.nih.gov/health-information/urologic-diseases/bladder-control-problems/symptoms-causes) | [MF50.20 · Stres inkontinans](https://icd.who.int/browse/2026-01/mms/tr#444605491) |
| 2 | [Akut böbrek hasarı · perfüzyon azalması](promptlar/uriner/acute-kidney-injury.md) | KDIGO ile eşdeğer tanım kullanan çok ülkeli çalışmalarda erişkinlerde birleştirilmiş akut böbrek hasarı insidansı %21,6 idi. Verilerin çoğu hastane kohortlarından gelir. Bu oran, prerenal alt tipe veya genel topluma ait değildir. [Çok ülkeli hastane kohortlarının AKI meta-analizi](https://pmc.ncbi.nlm.nih.gov/articles/PMC3805065/) | [GB60 · Akut böbrek yetmezliği](https://icd.who.int/browse/2026-01/mms/tr#476391827) |

<a id="sinir"></a>

## Merkezî, periferik ve otonom sinir sistemi

Mevcut radikülopati kök basısını, inme kalıcı olabilen doku hasarını ele alıyor. Yeni sahneler periferik tuzak, geçici görsel aura ve ağrı bildirimini ayırıyor.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Gerilim tipi baş ağrısı](promptlar/sinir/tension-type-headache.md) | Çok yaygın bir birincil baş ağrısıdır. Migrenle aynı anlama gelmez. Parankim hasarı olmadan klinik örüntüyü gösterebilmek önemlidir. [Uluslararası Baş Ağrısı Derneği, gerilim tipi baş ağrısı](https://ichd-3.org/2-tension-type-headache/) | [8A81 · Gerilim tipi baş ağrısı](https://icd.who.int/browse/2026-01/mms/tr#1410019257) |
| 2 | [Migren · tipik görsel aura](promptlar/sinir/migraine-with-aura.md) | Migren sık bir birincil baş ağrısıdır. Görsel aura seçilmiş alt tiptir. Küresel yük için DSÖ baş ağrısı bilgi notuna bak. [Uluslararası Baş Ağrısı Derneği, auralı migren](https://ichd-3.org/1-migraine/1-2-migraine-with-aura/) | [8A80.1 · Auralı migren](https://icd.who.int/browse/2026-01/mms/tr#525744634) |
| 3 | [Karpal tünel sendromu](promptlar/sinir/carpal-tunnel-syndrome.md) | Elde sık karşılaşılan tuzak nöropatisi. Mevcut radikülopati modelinde bası omurga düzeyindedir. [NHS, karpal tünel sendromu](https://www.nhs.uk/conditions/carpal-tunnel-syndrome/) | [8C10.0 · Karpal tünel sendromu](https://icd.who.int/browse/2026-01/mms/tr#1275186848) |

<a id="kemik-eklem"></a>

## İskelet ve eklem sistemi

Yeni eklem ve trabeküler kemik kesitleri gerekiyor. Mevcut omurga sahnesi sinir kökü basısına odaklı.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Diz osteoartriti](promptlar/kemik-eklem/knee-osteoarthritis.md) | Diz, osteoartritin en sık etkilediği eklemdir. Hareketli kesit radyografideki eklem aralığı daralmasını anlamayı kolaylaştırır. [DSÖ, osteoartrit](https://www.who.int/news-room/fact-sheets/detail/osteoarthritis) | [FA01 · Dizin osteoartriti](https://icd.who.int/browse/2026-01/mms/tr#1685726407) |
| 2 | [Osteoporoz](promptlar/kemik-eklem/osteoporosis.md) | Yaşla ve özellikle menopoz sonrasında kırılganlık kırıkları açısından önem kazanan yaygın kemik hastalığı. [NIAMS, osteoporoz](https://www.niams.nih.gov/health-topics/osteoporosis) | [FB83.1 · Osteoporoz](https://icd.who.int/browse/2026-01/mms/tr#2113001430) |

<a id="kas-tendon"></a>

## Kas, tendon ve fasya sistemi

Gösterilecek hedefler hareket örüntüsü, tendonun yapışma yüzeyi ve tekrarlı yükte lif yapısı.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Özgül olmayan bel ağrısı](promptlar/kas-tendon/nonspecific-low-back-pain.md) | Türkiye Sağlık Araştırması 2025’te 15 yaş ve üzerindekilerin %24,3’ü son 12 ayda bel bölgesi sorunu bildirdi. Bu geniş başlığın mekanik ağrı ve disk sorunları dahil çeşitli nedenleri vardır. [TÜİK, Türkiye Sağlık Araştırması 2025](https://veriportali.tuik.gov.tr/tr/press/53990/metadata) [DSÖ, bel ağrısı](https://www.who.int/news-room/fact-sheets/detail/low-back-pain) | [ME84.2 · Bel ağrısı](https://icd.who.int/browse/2026-01/mms/tr#1815305992) |
| 2 | [Rotator manşet yırtığı](promptlar/kas-tendon/rotator-cuff-tear.md) | Erişkinde omuz ağrısı ve işlev kaybının sık nedenlerindendir. Belirti vermeyen yırtıklar da olabilir. [AAOS, rotator manşet yırtıkları](https://orthoinfo.aaos.org/en/diseases--conditions/rotator-cuff-tears/) | [FB53.1 · Rotator kaf sendromu](https://icd.who.int/browse/2026-01/mms/tr#1471943310) |
| 3 | [Lateral dirsek tendinopatisi](promptlar/kas-tendon/lateral-elbow-tendinopathy.md) | Tekrarlayan kavrama ve el bileği ekstansiyonuyla ilişkili sık bir dış dirsek yakınması. Sporcu olmayanlarda da görülür. [AAOS, lateral epikondilalji](https://orthoinfo.aaos.org/en/diseases--conditions/tennis-elbow-lateral-epicondylitis/) | [FB55.1 · Dirseğin lateral epikondiliti](https://icd.who.int/browse/2026-01/mms/tr#1254324785) |

<a id="deri"></a>

## Deri ve deri ekleri

Deri kesitini iki vaka paylaşabilir. Folikül lümeni ile epidermis bariyeri ayrı odaklar.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Akne vulgaris](promptlar/deri/acne-vulgaris.md) | Özellikle ergenlik ve genç erişkinlikte sık görülen pilosebase ünite hastalığı. [NIAMS, akne](https://www.niams.nih.gov/health-topics/acne) | [ED80 · Akne](https://icd.who.int/browse/2026-01/mms/tr#1892393023) |
| 2 | [Atopik dermatit](promptlar/deri/atopic-dermatitis.md) | Özellikle çocuklukta yaygın, ataklarla seyreden inflamatuvar deri hastalığı. [NIAMS, atopik dermatit](https://www.niams.nih.gov/health-topics/atopic-dermatitis) | [EA80 · Atopik ekzema](https://icd.who.int/browse/2026-01/mms/tr#215767047) |

<a id="endokrin"></a>

## Endokrin, beslenme ve metabolizma

Hepatosteatoz modelinden farklı olarak hormon sinyali, hedef dokunun yanıtı ve geri bildirim izleniyor.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Tip 2 diabetes mellitus](promptlar/endokrin/type-2-diabetes.md) | Dünya çapında diyabet olgularının büyük çoğunluğunu tip 2 oluşturur. Türkiye'deki anketlerin tüm diyabet tiplerini içeren oranı doğrudan tip 2 prevalansı değildir. [DSÖ, diyabet](https://www.who.int/news-room/fact-sheets/detail/diabetes) | [5A11 · Tip 2 diabetes mellitus](https://icd.who.int/browse/2026-01/mms/tr#119724091) |
| 2 | [Obezite · yağ dokusu ve enerji dengesi](promptlar/endokrin/obesity.md) | Yaygın, kronik ve çok etmenli bir hastalıktır. Tip 2 diyabet ve hepatosteatoz sahneleriyle bağlantılı olsa da ayrı bir model gerektirir. [DSÖ, obezite ve fazla kilo](https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight) | [5B81 · Obezite](https://icd.who.int/browse/2026-01/mms/tr#149403041) |
| 3 | [Primer hipotiroidi · Hashimoto örneği](promptlar/endokrin/hashimoto-hypothyroidism.md) | ABD'de 12 yaş ve üzerindekilerin yaklaşık %5'inde hipotiroidi vardır. Bu sayı sadece Hashimoto olgularını saymaz. [NIDDK, hipotiroidi](https://www.niddk.nih.gov/health-information/endocrine-diseases/hypothyroidism) | [5A03.20 · Hashimoto tiroiditi](https://icd.who.int/browse/2026-01/mms/tr#972507934) |

<a id="kan"></a>

## Kan ve kan yapıcı dokular

Aynı kemik iliği ve periferik yayma ölçeğinde iki ayrı eritrosit olgunlaşma sorunu karşılaştırılabilir.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Demir eksikliği anemisi](promptlar/kan/iron-deficiency-anemia.md) | Demir eksikliği anemisi, aneminin en sık türüdür. Üst sindirim sistemi kanaması veya menstrüel kayıp olası bağlamlardan biridir. [NHLBI, demir eksikliği anemisi](https://www.nhlbi.nih.gov/health/anemia/iron-deficiency-anemia) | [3A00 · Demir eksikliği anemisi](https://icd.who.int/browse/2026-01/mms/tr#1577750667) |
| 2 | [B12 eksikliğine bağlı megaloblastik anemi](promptlar/kan/b12-deficiency-anemia.md) | B12 eksikliği ileri yaşta veya emilim bozukluğunda özellikle önemlidir. Eksikliği olan herkeste anemi gelişmez. [NIH, nüfusa göre B12 durumu](https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/) [NHLBI, B12 eksikliği anemisi](https://www.nhlbi.nih.gov/health/anemia/vitamin-b12-deficiency-anemia) | [3A01.3 · İntrinsik faktör eksikliğine bağlı B12 vitamini eksikliği anemisi](https://icd.who.int/browse/2026-01/mms/tr#1045857957) |

<a id="lenf-bagisiklik"></a>

## Lenfatik sistem ve bağışıklık

Astım ve venöz yetmezliğin yanında nazal mast hücresi yanıtı ve lenfatik drenaj için ayrı sahneler gerekiyor.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Alerjik rinit](promptlar/lenf-bagisiklik/allergic-rhinitis.md) | Alerjen maruziyetiyle sık görülen üst hava yolu yakınması. Atlasın astım modeli alt solunum yollarındaki farklı bir olayı gösterir. [NHS, alerjik rinit](https://www.nhs.uk/conditions/allergic-rhinitis/) | [CA08.0 · Alerjik rinit](https://icd.who.int/browse/2026-01/mms/tr#1711769234) |
| 2 | [Sekonder üst ekstremite lenfödemi](promptlar/lenf-bagisiklik/secondary-lymphedema.md) | Aksiller lenfatikleri etkileyen meme kanseri tedavisinden sonra belirgin risk taşıyan bir grupta sıklaşır. Sıklık uygulamaya ve izlem süresine bağlıdır. [ABD Ulusal Kanser Enstitüsü, lenfödem](https://www.cancer.gov/about-cancer/treatment/side-effects/lymphedema/lymphedema-hp-pdq) | [BD93.1 · Sekonder lenfödem](https://icd.who.int/browse/2026-01/mms/tr#643334575) |

<a id="agiz-dis"></a>

## Ağız, diş ve çene

Aynı diş kesiti kullanılabilir. Bir vakada mine ve dentin, diğerinde periodontal ataşman değişir.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Diş çürüğü](promptlar/agiz-dis/dental-caries.md) | Tedavisiz daimi diş çürüğü küresel hastalık yükünde en yaygın durumlar arasındadır. Ağız sağlığı için ilk model önerisidir. [DSÖ, ağız sağlığı](https://www.who.int/news-room/fact-sheets/detail/oral-health) | [DA08.0 · Diş çürüğü](https://icd.who.int/browse/2026-01/mms/tr#1983306720) |
| 2 | [Periodontitis](promptlar/agiz-dis/periodontitis.md) | Şiddetli periodontal hastalık da dünya ölçeğinde çok kişiyi etkiler. Çürükten farklı olarak dişi taşıyan dokular hedeflenir. [DSÖ, periodontal hastalık yükü](https://www.who.int/news-room/fact-sheets/detail/oral-health) | [DA0C · Periodontal hastalık](https://icd.who.int/browse/2026-01/mms/tr#1171555810) |

<a id="kadin-ureme"></a>

## Kadın üreme sistemi ve meme

Pelvik anatomi ortak olabilir. Primer dismenorede kasılma, endometrioziste ektopik odak, PKOS örneğinde folikül gelişimi izlenir.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Primer dismenore](promptlar/kadin-ureme/primary-dysmenorrhea.md) | ACOG'a göre adet gören kadınların yarıdan fazlası her ay bir veya iki gün ağrı yaşar. Bu bildirim ağrılı adeti kapsar. Primer dismenore için ayrı bir nüfus tahmini olarak kullanılmamalıdır. [ACOG, ağrılı adet ve primer dismenore](https://www.acog.org/womens-health/faqs/dysmenorrhea-painful-periods) | [GA34.3 · Dismenore](https://icd.who.int/browse/2026-01/mms/tr#1703914672) |
| 2 | [Endometriozis](promptlar/kadin-ureme/endometriosis.md) | Üreme çağındaki kadınların yaklaşık onda birini etkilediği tahmin edilir. Pelvisteki anatomik konumu karşılaştırmayla anlaşılır. [DSÖ, endometriozis](https://www.who.int/news-room/fact-sheets/detail/endometriosis) | [GA10 · Endometriyozis](https://icd.who.int/browse/2026-01/mms/tr#1838213761) |
| 3 | [Polikistik over sendromu](promptlar/kadin-ureme/polycystic-ovary-syndrome.md) | Üreme çağında sık rastlanan endokrin bozukluklardan biridir. Seçilen örnek ovülasyon düzensizliğini görünür kılar. [DSÖ, polikistik over sendromu](https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome) | [5A80.1 · Polikistik over sendromu](https://icd.who.int/browse/2026-01/mms/tr#1213633323) |

<a id="erkek-ureme"></a>

## Erkek üreme sistemi

Mevcut idrar yolu tıkanıklığı sahnesi üreter taşını gösteriyor. Yeni odaklar prostatik üretra ve spermatik kordonda venöz drenaj.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Benign prostat hiperplazisi](promptlar/erkek-ureme/benign-prostatic-hyperplasia.md) | Yaş ilerledikçe erkeklerde sıklaşır. Üriner semptomlarla üreme sistemine ait bir organı aynı sahnede buluşturur. [NIDDK, benign prostat hiperplazisi](https://www.niddk.nih.gov/health-information/urologic-diseases/prostate-problems/enlarged-prostate-benign-prostatic-hyperplasia) | [GA90 · Prostat hiperplazisi](https://icd.who.int/browse/2026-01/mms/tr#978159279) |
| 2 | [Varikosel](promptlar/erkek-ureme/varicocele.md) | Erişkin erkeklerin yaklaşık %15'inde görülür. Birçoğunda belirti yoktur. [Johns Hopkins Medicine, varikosel](https://www.hopkinsmedicine.org/health/conditions-and-diseases/varicocele) | [BD75.1 · Skrotal varisler](https://icd.who.int/browse/2026-01/mms/tr#315302008) |

<a id="goz"></a>

## Görme sistemi

Aynı gözde iki farklı optik mekanizma gösterilebilir. Aksiyel miyopide odak düzlemi, kataraktta mercek içi saçılma değişir.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Miyopi · aksiyel örnek](promptlar/goz/axial-myopia.md) | Sık görülen kırma kusurlarındandır. Aksiyel uzunluk değişiminin optik etkisi doğrudan karşılaştırılabilir. [ABD Ulusal Göz Enstitüsü, miyopi](https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/nearsightedness-myopia) | [9D00.0 · Miyopi](https://icd.who.int/browse/2026-01/mms/tr#1666440799) |
| 2 | [Yaşa bağlı katarakt](promptlar/goz/age-related-cataract.md) | İleri yaşta sıklaşır ve görme kaybının önde gelen nedenlerindendir. Kırma kusurundan farklı bir optik mekanizması vardır. [ABD Ulusal Göz Enstitüsü, katarakt](https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/cataracts) | [9B10.0 · Yaşa bağlı katarakt](https://icd.who.int/browse/2026-01/mms/tr#1412073350) |

<a id="kulak"></a>

## İşitme ve denge sistemi

Orta kulakta ses iletimi ile iç kulakta baş hareketinin algılanması farklı kesitler gerektirir.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Akut orta kulak iltihabı](promptlar/kulak/acute-otitis-media.md) | Çocuklarda orta kulak enfeksiyonu sıktır; NIDCD'ye göre altı çocuktan beşi üçüncü yaş gününe kadar en az bir kez kulak enfeksiyonu geçirir. [NIDCD, çocuklarda orta kulak enfeksiyonları](https://www.nidcd.nih.gov/health/ear-infections-children) | [AB00 · Akut otitis media](https://icd.who.int/browse/2026-01/mms/tr#476505279) |
| 2 | [Benign paroksismal pozisyonel vertigo · arka kanal](promptlar/kulak/posterior-canal-bppv.md) | Almanya'daki erişkin toplum çalışmasında BPPV'nin bir yıllık prevalansı %1,6, yaşam boyu prevalansı %2,4 bulundu. Sahne arka kanal kanalolitiazisini örnekler. [NIDCD, denge bozuklukları](https://www.nidcd.nih.gov/health/balance-disorders) [Almanya erişkin toplum çalışması, BPPV](https://pubmed.ncbi.nlm.nih.gov/17135456/) | [AB31.2 · Benign pozisyonel paroksismal vertigo](https://icd.who.int/browse/2026-01/mms/tr#1300772836) |

<a id="gebelik"></a>

## Gebelik, plasenta ve yenidoğan

Tip 2 diyabet adayından farklı olarak fetoplasental değişim, ikinci vakada yenidoğanın bilirubin metabolizması var.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Gestasyonel diyabet](promptlar/gebelik/gestational-diabetes.md) | CDC'ye göre ABD'deki gebeliklerin yıllık yaklaşık %5–9'u etkilenir. Tip 2 diyabet paketinden farklı olarak plasenta ve anne-fetüs dolaşımları merkezde olmalı. [CDC, gestasyonel diyabet](https://www.cdc.gov/diabetes/about/gestational-diabetes.html) | [JA63.2 · Gebelikte ortaya çıkan diabetes mellitus](https://icd.who.int/browse/2026-01/mms/tr#1320503631) |
| 2 | [Yenidoğan sarılığı · fizyolojik örnek](promptlar/gebelik/neonatal-jaundice.md) | Yaşamın ilk haftasında sık karşılaşılan bir bulgudur. Zamanında doğmuş bebek için fizyolojik örnek seçilir. [NICE CG98, yenidoğan sarılığı](https://www.nice.org.uk/guidance/cg98/chapter/Recommendations) | [KA87 · Yenidoğan hiperbilirubinemisi](https://icd.who.int/browse/2026-01/mms/tr#628615515) |

<a id="ruh"></a>

## Ruh sağlığı, davranış ve işlevsellik

Bedensel işaretler ve kişinin bildirimleri ayrı gösterilecek. Atlasın aritmi sahnesindeki ritim ölçümü burada psikiyatrik bir tanı ölçütü olarak kullanılamaz.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Depresif dönem · işlevsellik ve zaman](promptlar/ruh/depressive-episode.md) | Yaygın ruhsal bozukluklardan biridir. Bir doku lezyonuna indirgenemeyen hastalıklar için kullanılabilecek temsil biçimini sınar. [DSÖ, depresif bozukluk](https://www.who.int/news-room/fact-sheets/detail/depression) | [6A70 · Tek dönem depresif bozukluk](https://icd.who.int/browse/2026-01/mms/tr#578635574) |
| 2 | [Panik bozukluğu · atak ve beklenti döngüsü](promptlar/ruh/panic-disorder.md) | Tekrarlayan beklenmedik ataklarla giden, birinci basamak ve ruh sağlığı eğitiminde karşılaşılan bir bozukluk. Sıklık bağlamı için [NIMH, ABD erişkinleri](https://www.nimh.nih.gov/health/statistics/panic-disorder). [NIMH, panik bozukluğu](https://www.nimh.nih.gov/health/publications/panic-disorder-when-fear-overwhelms) | [6B01 · Panik bozukluğu](https://icd.who.int/browse/2026-01/mms/tr#56162827) |

<a id="onkoloji"></a>

## Onkoloji ve doku invazyonu

Normal kanal ve bağırsak duvarı korunarak invazyonun geçtiği doku sınırı izlenir. Mevcut ileus sahnesi mekanik geçişi gösterir.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [İnvaziv meme karsinomu · duktal örnek](promptlar/onkoloji/invasive-breast-carcinoma.md) | Meme kanseri kadınlarda en sık tanı alan kanserlerden biridir. Bu veri hastalık grubuna aittir. Sahne duktal bir örnektir. [DSÖ, meme kanseri](https://www.who.int/news-room/fact-sheets/detail/breast-cancer) | [2C61.0 · Memenin invaziv duktal karsinomu](https://icd.who.int/browse/2026-01/mms/tr#175963120) |
| 2 | [Kolorektal adenokarsinom · adenom örneği](promptlar/onkoloji/colorectal-adenocarcinoma.md) | Dünya çapında sık tanı alan kanserlerdendir. Polip, invazyon ve mekanik bağırsak tıkanıklığı arasındaki ayrımı öğretir. [DSÖ, kolorektal kanser](https://www.who.int/news-room/fact-sheets/detail/colorectal-cancer) | [2B90.30 · Sigmoid kolon adenokarsinomu](https://icd.who.int/browse/2026-01/mms/tr#104485936) |

<a id="enfeksiyon"></a>

## Enfeksiyonlar ve çoklu organ yanıtı

Lober pnömoni ve idrar yolu enfeksiyonu atlasın parçası. Buradaki vakalar üst hava yolunun konak yanıtını ve enteritte sıvı dengesini izletir.

| Üretim sırası | Vaka ve bağımsız prompt | Sıklık ve hedef topluluk | Sınıflama |
| --- | --- | --- | --- |
| 1 | [Mevsimsel influenza](promptlar/enfeksiyon/seasonal-influenza.md) | Dünya çapında her yıl yüksek hastalık yükü oluşturan mevsimsel enfeksiyondur. Bronşit sahnesinden farklı olarak hava yolu savunması ve sistemik belirtiler birlikte gösterilir. [DSÖ, mevsimsel influenza](https://www.who.int/news-room/fact-sheets/detail/influenza-(seasonal)) | [1E30 · Tanımlanmış mevsimsel influenza virüsü kaynaklı influenza](https://icd.who.int/browse/2026-01/mms/tr#753780243) |
| 2 | [Akut viral gastroenterit · norovirüs örneği](promptlar/enfeksiyon/viral-gastroenteritis.md) | Norovirüs akut kusma ve ishalin önde gelen nedenlerindendir. Hastalık yükü etkene ve yaş grubuna göre değişir. [CDC, norovirüs yükü](https://www.cdc.gov/norovirus/data-research/index.html) | [1A23 · Norovirus kaynaklı enterit](https://icd.who.int/browse/2026-01/mms/tr#1465325727) |
