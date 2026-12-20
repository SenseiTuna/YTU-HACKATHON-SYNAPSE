# Dördüncü gruptaki altı hastalık modeli

[Görev panosu](../GOREVLER.md) · [Önizleme sürümü](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/commit/6bd32f48f19ee9c6ed0fde3c45775eb837866d2b) · [Önceki grup](UCUNCU-GRUP.md) · [Mobil paket](MOBIL.md)

Bu sürümde 81 vakanın 59’unda etkileşimli hastalık modeli var. Altı yeni sahne doğrudan atlas içinde açılıyor. Hareketi azaltma ayarı açıksa animasyon ilk karede bekliyor. Tablodaki süreler etkileşimli sahnelerin oynatma süresini gösterir. Sessiz video kayıtlarında başta veya sonda kısa bir bekleme olabilir.

| Model | Süre | Görüntüde izlenecek ayrıntı | Konu kaynağı |
|---|---:|---|---|
| M19 · [Osteoporoz](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=6bd32f4#atlas/organ/lumbar-spine/osteoporosis) | 12 sn | Omur gövdesinin içinde kemik kirişçiklerinin sayısını, kalınlığını ve aralarındaki boşlukları karşılaştır. Yük altında şekil değişimini izlemek için olası kompresyon kırığı seçeneğini aç. | [NIAMS](https://www.niams.nih.gov/health-topics/osteoporosis) |
| M20 · [Özgül olmayan bel ağrısı](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=6bd32f4#atlas/organ/lumbar-spine/nonspecific-low-back-pain) | 15 sn | Öne eğilme ve doğrulma sırasında bel ile pelvisin harekete katılımını izle. Koruyucu hareket bir örnek olarak gösteriliyor. Bu sahneden belirli bir doku hasarı çıkarılamaz. | [Dünya Sağlık Örgütü](https://www.who.int/news-room/fact-sheets/detail/low-back-pain) |
| M21 · [Rotator manşet yırtığı](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=6bd32f4#atlas/organ/shoulder/rotator-cuff-tear) | 15 sn | Supraspinatus tendonunun kemiğe tutunduğu bölgeye yaklaş. Kolu kaldırırken yırtık merkezindeki boşluğu ve iki yanındaki sağlam lifleri gözle. **Normal anatomi** ile supraspinatus kasını omuz içinde bul. | [AAOS](https://orthoinfo.aaos.org/en/diseases--conditions/rotator-cuff-tears/) |
| M22 · [Lateral dirsek tendinopatisi](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=6bd32f4#atlas/organ/elbow/lateral-elbow-tendinopathy) | 12 sn | Önkolun tamamından tendon kesitine geç. El bileği hareketi sırasında liflerin yönünü, ardından kronik değişim görünümünü karşılaştır. **Normal anatomi** dirsek bölgesini açar. | [AAOS](https://orthoinfo.aaos.org/en/diseases--conditions/tennis-elbow-lateral-epicondylitis/) |
| M23 · [Akne vulgaris](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=6bd32f4#atlas/organ/skin/acne-vulgaris) | 20 sn | İki folikülün çıkışını ve biriken sebumu izle. Sonraki karelerde yalnızca bir folikülün çevresinde belirginleşen şişliği karşılaştır. | [NIAMS](https://www.niams.nih.gov/health-topics/acne) |
| M24 · [Atopik dermatit](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=6bd32f4#atlas/organ/skin/atopic-dermatitis) | 10 sn | Dirsek kıvrımından epidermis kesitine geç. Sağlıklı örnek ve vaka arasında yüzeyi aşan su işaretlerini karşılaştır. Cilt tonu ve katman seçeneklerini ayrı ayrı değiştirebilirsin. | [NIAMS](https://www.niams.nih.gov/health-topics/atopic-dermatitis) |

## Geometri ve oynatma

- Omur ve dirsek modelleri artık [aynı yüzey oluşturma kodunu](../../src/models/pairedSpecimens/boneSurface.ts) kullanıyor. İki modelde 133.896 üçgenin köşe konumları önceki üretimle aynı kaldı. Bu bilgisayarda yalnızca kemik geometrisi oluşturma adımı omurda 1.269 ms’den 185 ms’ye, dirsekte 1.479 ms’den 235 ms’ye indi. Bunlar sayfa yükleme süresi ölçümleri değildir.
- Bel modelinde beş diskin komşu omur yüzeyleriyle teması iki örnekte, 21 hareket noktasında denetlendi. Omuzda 21 yük düzeyinde 65 lif sırasının yapışma yüzü, dirsekte 101 açıda 13 bağlantı noktası kontrol edildi. Bel ve omuz kayıtları düzeltilen sahnelerden yeniden üretildi.
- [Akne testleri](../../tests/acne-vulgaris.test.ts) tıkanma ve yüzey değişimleri arasındaki sırayı denetliyor. Atopik dermatitte iki paneldeki su geçişi işaretleri sayıldı. Renk ve hızlar temsili. Çok dar ekranlarda uzun yapı adları seçim kutusunda kısalabilir. Tam ad modelin altında okunabilir.
- 124 birim testi geçti. İlk tarayıcı koşusunda bel ve omuz kayıtları masaüstünde ve telefon emülasyonunda açılamadı. İki kayıt yeniden kodlandı. [Dördüncü grubun](../../tests/browser/fourthSixModels.spec.ts) 12 testi son derlemede geçti. Etkileşimli oynatma, duraklatma, son kare, sessiz kayıt, iki dil ve azaltılmış hareket kontrol edildi. İngilizce hesap ekranına ait iki test bu turda atlandı.
- Canlı önizlemede telefon boyutunda altı modelin açılışı, klinik metinleri ve sessiz kayıtları doğrulandı. İlk turda İngilizce arayüzdeki `cardiacCycle` dosyası bir kez HTTP 503 döndürdü. İki ayrı istekte HTTP 200 alındı ve içerik yerel derlemeyle birebir eşleşti. Yeni tarayıcı oturumunda altı bağlantı da hatasız açıldı.
- Çevrimdışı pakette 33 vücut katmanı, 27 bölge ve 49 normal anatomi bağlantısı açıldı. Hafif pakette kalp katmanı canlı sunucudan indirilip ağ bağlantısı kesilince aynı dosya özetiyle tekrar açıldı.

## Paket boyutu

| İki dilli derleme | Üçüncü grup | Dördüncü grup |
|---|---:|---:|
| Web dizininin toplamı | 120,9 MB | 121,0 MB |
| Ayrıntıları gerektiğinde indiren paket | 31,4 MB | 30,7 MB |
| Tüm kayıtlar ve katmanlarla çevrimdışı paket | 109,3 MB | 108,2 MB |

Web dizininin toplamı ilk açılıştaki indirme miktarından farklıdır. Tam pakette 110 MB sınırına yaklaşık 1,8 MB kaldı. Yeni içerik eklerken bu boyutu tekrar ölç.

- İki anatomik kataloğun toplamı 1.341.348 bayttan 222.074 bayta düştü. Açılmış veriler kaynaklarla birebir eşleşti. Görsel dönüştürme denemesinde 17 dosyadan birinin piksel değerleri eşleşmediği için özgün görüntü biçimlerini koruduk.
- Altı yeni sessiz kaydın son toplamı 4.091.710 bayt. Önceki 15 kayıt özgün kaynaklarından yeniden kodlanarak 4.368.653 bayt küçüldü. 21 kayıtta toplam 4.520 karenin zamanlaması kontrol edildi. En düşük dosya ortalaması VMAF için 95,48 ve SSIM için 0,9911 oldu. Kayıplı video sıkıştırması küçük renk ve kenar farklılıkları yaratabilir.
- [Kayıt testi](../../scripts/review-recordings.mjs) 62 videoda Chrome oynatmasını, son bölüme atlamayı ve bitiş olayını doğruladı. Test, her videonun bütün süresini baştan sona izlemiyor. Altı etkileşimli animasyon ise ileri atlamadan oynatıldı.

Görüntüler açıklama amacıyla sadeleştirildi. Konu kaynakları, oluşturulan geometrilere klinik onay verildiği anlamına gelmez. Uzman incelemesi ve fiziksel iOS ile Android cihaz testleri bekliyor.
