# Pelvis ve idrar yolları

Başlangıç `8e2d1a4`. Yalnızca bölgesel örnekler eklendi. Genel manken, sahne ve arayüz değişmedi. Parça kimlikleri, köşeler ve üçgenler yerel kataloglarla aynı. Kaynak ve CC BY 4.0 künyeleri [credits.txt](../../public/anatomy/credits.txt) içinde.

| Bölge | Referans | Hedef | Parça | Bayt |
| --- | --- | ---: | ---: | ---: |
| pelvis-female | HuBMAP HRA kadın v1.10 | 14 | 28 | 272.155 |
| pelvis-male | BodyParts3D erkek 4.0 | 15 | 15 | 79.604 |
| urinary | HuBMAP HRA kadın v1.10 | 13 | 39 | 447.012 |

## Konum ve bağlantılar

- Önden anatomik sağ ekranın solunda. Tarafı belirtilmiş tüm parçalarda X sınırları denetlendi. Yandan kadın örneğinde mesane, rahim ve vajina, rektum sırası ve erkek örneğinde mesane altındaki prostat ile arkasındaki rektum görüldü. [Kadın iç genital organları](https://www.ncbi.nlm.nih.gov/sites/books/NBK554601/), [rahim](https://www.ncbi.nlm.nih.gov/sites/books/NBK470297/), [erkek ürogenital sistemi](https://www.ncbi.nlm.nih.gov/books/NBK562291/?report=printable) ve [rektum](https://www.ncbi.nlm.nih.gov/sites/books/NBK537245/) ile karşılaştırıldı.
- [Tüp bölümleri](https://www.ncbi.nlm.nih.gov/sites/books/NBK547660/) her iki tarafta rahim köşesinden saçaklara kadar birbirine ulaşıyor. Saçaklarla yumurtalık arasında aralık var. HRAF0417–0418 bağ adlarında taraflar koordinatlarla çelişiyor. HRAF0434, adına göre dış uçta beklenirken rahim köşelerinde. Bu üç parça alınmadı. Yan görünümde tüp kökünde küçük bir yüzey açıklığı var.
- [Testis ve epididim](https://www.ncbi.nlm.nih.gov/sites/books/NBK470201/) ile sperm kanalları sağ ve solda izlendi. Ejakülasyon kanalları ayrı modellenmemiş. Prostat ve mesane yüzeyleri tam bitişik değil. Rektumun bölge sınırında sonlanması ve küçük yüzey aralıkları kaynak geometrisine ait.
- Yirmi küçük kaliksin her biri büyük bir kalikse, yedi büyük kaliks kendi havuzcuğuna ulaşıyor. İki üreter de mesane duvarına erişiyor. [Mesane üçgeni](https://www.ncbi.nlm.nih.gov/books/NBK538533/?report=reader) ve [idrar yolu](https://www.niddk.nih.gov/health-information/urologic-diseases/urinary-tract-how-it-works) karşılaştırıldı. Kadın referansı boyunda biter. Erkek üretrası yalnız erkek pelvisinde.
- Sağ üreterin ucu (HRAF0592) ile ağzı (HRAF0613) arasında küçük bir aralık var. Kadın kataloğundaki sağ havuzcuk ve üreter grubunun 15/15, mesane grubunun 6/6 parçası `urinary.bin` içinde. Katalogda ayrıca duvar içi bağlantı yok. Sağ üreter ve üreter ağızları açıklamaları iki dilde de bu aralığın hastalık bulgusu olmadığını belirtiyor.
- Uterus ve böbrek damarlarının ana gövdeleri, testis damarlarının üst bağlantıları bu bölgelerin dışında. Açık damar ucu göstermemek için arter ve ven katmanları alınmadı. Ek kemik veya kas yok.

## Sağ üreterin duvar içi seyri

[StatPearls](https://www.ncbi.nlm.nih.gov/books/NBK532980/?report=reader) ve [insan mesanesinde diseksiyon çalışması](https://pubmed.ncbi.nlm.nih.gov/8290918/) üreterin mesane duvarını eğik geçerek kendi ağzına açıldığını destekliyor. [Ayrı katman kaydı](../../src/systems/connections/pelvic.ts) yalnız HRAF0592 ile HRAF0613 arasındaki ilişkiyi gösterir. Sağ ağız yüzeyinin tek sınır halkası var. Sol ağızdaki ikinci, dar halka sağda yok. Açık lümen veya doku yüzeyi çıkarılamadığı için kayıt `guide` türünde. Kaynak paketler değişmedi.

- Ölçüler `unpack()` dünya birimindedir. En kısa yüzey aralığı sağda 0,00188454, solda (HRAF0608–HRAF0614) 0,00011190. Sağ ağız çukurunun en arka noktasından üreterin en yakın son yüzüne izdüşüm alındı. Bu doğrultuya dik, her iki uçtan kendi parçasına doğru 0,00020 içerideki kesit çevrelerinin uzunluk ağırlıklı merkezleri kaynak yüzeylere geri izdüşürüldü. İki merkez arasındaki 0,00225957 uzunluğundaki düz eksen anatomik sağda, içe, aşağı ve öne yönelir.
- Sol ağızdaki dar halkanın merkezinden geçen, X yönü ters çevrilmiş karşılaştırma kesitinde üreter çevresi / 2π yaklaşık 0,00047, sağ ağız çukurunun kesitinde 0,00042. Görsel rehberin yarıçapı 0,00040'tan 0,00028'e daralır. Bu değerler klinik çap veya duvar kalınlığı değildir. Sol yüzey kopyalanmadı.
- Yerel `.qa/check-pelvic-link.mjs` denetiminde iki uç merkezinin kendi üçgenlerine uzaklığı 10⁻⁹ birimin altında. İki uçta da kesit halkalarını birleştiren kenarlar kaynak yüzeylere değiyor. Eksenin 101/101 örneğinde `±(0, 1, 0.3)` doğrultusunda kubbe ve alt duvar karşılıklı bulundu. En büyük yarıçap ve örnek aralığının yarısı çıkarıldığında diğer yüzeylerle kalan mesafe en az 0,00050. Kaynaktaki yüzeyler açık olduğundan kapalı bir duvar hacmi veya kesintisiz lümen doğrulanamaz.

## Doğrulama

`pack-practicals.mjs` ve `review-studies.mjs` yalnız bu üç kimlikle çalıştı. `tests/practicals.test.ts` 14/14, `tsc --noEmit` başarılı. Chromium sınavında Türkçe telefonda dokunarak ve İngilizce masaüstünde tıklayarak 42/42 ilk seçim doğru. 1440×900 ve 390×844 genel ve ayrıntı karelerinde model kırpılması, yanlış taraf etiketi veya erişilemeyen hedef görülmedi. Mobilde Latin etiketler panelde. İnce üreterler ve yumurtalık bağlarında yakınlaştırma yararlı. Yerel kareler `.qa/anatomy-review/` altında (`region`, `detail`, `round`).

Bu bir mühendislik ve kaynak denetimidir. Klinik onay için özellikle tüp kökleri, sağ üreterin duvar içi seyri ve prostat–mesane ilişkisi uzman incelemesi bekliyor.
