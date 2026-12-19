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
- Sağ üreterin ucu (HRAF0592) ile ağzı (HRAF0613) arasında küçük bir aralık var. Kadın kataloğundaki sağ havuzcuk ve üreter grubunun 15/15, mesane grubunun 6/6 parçası `urinary.bin` içinde. Katalogda ayrıca duvar içi bağlantı yok. Aralık kaynak modele ait. Ek parça veya yapay bağlantı kullanılmadı. Sağ üreter ve üreter ağızları açıklamaları iki dilde de bunun hastalık bulgusu olmadığını belirtiyor.
- Uterus ve böbrek damarlarının ana gövdeleri, testis damarlarının üst bağlantıları bu bölgelerin dışında. Açık damar ucu göstermemek için arter ve ven katmanları alınmadı. Ek kemik, kas veya çizilmiş bağlantı yok.

## Doğrulama

`pack-practicals.mjs` ve `review-studies.mjs` yalnız bu üç kimlikle çalıştı. `tests/practicals.test.ts` 14/14, `tsc --noEmit` başarılı. Chromium sınavında Türkçe telefonda dokunarak ve İngilizce masaüstünde tıklayarak 42/42 ilk seçim doğru. 1440×900 ve 390×844 genel ve ayrıntı karelerinde model kırpılması, yanlış taraf etiketi veya erişilemeyen hedef görülmedi. Mobilde Latin etiketler panelde. İnce üreterler ve yumurtalık bağlarında yakınlaştırma yararlı. Yerel kareler `.qa/anatomy-review/` altında (`region`, `detail`, `round`).

Bu bir mühendislik ve kaynak denetimidir. Klinik onay için özellikle tüp kökleri, sağ üreterin duvar içi seyri ve prostat–mesane ilişkisi uzman incelemesi bekliyor.
