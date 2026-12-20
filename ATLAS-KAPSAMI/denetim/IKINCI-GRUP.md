# İkinci gruptaki altı hastalık modeli

[Görev panosu](../GOREVLER.md) · [Önizleme sürümü](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/commit/43007f069b4086214c5677447213afd7bf37e11e) · [Önceki altı vaka](ILK-ALTI.md) · [Mobil paket](MOBIL.md)

Önizlemede 81 vakanın 47’sinde etkileşimli hastalık modeli bulunuyor. Aşağıdaki bağlantılardan birini açınca sahne atlasın içinde başlar. **Normal anatomi** ile ilgili bölgeye geçebilir, **Hastalık modeli** ile animasyona dönebilirsin. Hareketi azaltma tercihi açıksa oynatmayı elle başlat.

| Model | Sahne süresi | İzlerken nereye bakmalı? | Konu kaynağı |
|---|---:|---|---|
| M07 · [Ortostatik hipotansiyon](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=43007f0#atlas/organ/vessels/orthostatic-hypotension) | 10 sn | Ayağa kalkma sırasında bacaklardaki kan dağılımını ve kalbe dönüşü iki örnekte karşılaştır. Nörojenik örnekteki akış işaretleri temsili. | [ASH](https://pmc.ncbi.nlm.nih.gov/articles/PMC8033893/) |
| M08 · [Biküspit aort kapağı](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=43007f0#atlas/organ/heart/bicuspid-aortic-valve) | 14 sn | Kapağı üstten izle. İki ve üç yaprakçığın açılma biçimlerini karşılaştır. Son karede iki kapak da kapanıyor. Bu sahne kapak darlığını ayrıca modellemiyor. | [MedlinePlus](https://medlineplus.gov/ency/article/007325.htm) |
| M09 · [Soğuk algınlığı](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=43007f0#atlas/organ/nose/common-cold) | 14,8 sn | Koronal kesitteki iki burun boşluğunu, mukoza kalınlığını ve açık kalan hava yolunu akut evre ile toparlanmada karşılaştır. | [CDC](https://www.cdc.gov/common-cold/about/index.html) |
| M10 · [Obstrüktif uyku apnesi](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=43007f0#atlas/organ/pharynx/obstructive-sleep-apnea) | 15 sn | Yandan kesitte yutağın kapanmasını, göğüs kafesindeki solunum çabasını ve hava yolunun yeniden açılmasını izle. | [NHLBI](https://www.nhlbi.nih.gov/health/sleep-apnea/causes) |
| M11 · [Akut bronşit](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=43007f0#atlas/organ/airways/acute-bronchitis) | 15 sn | Bronşun iç boşluğunu ve alttaki silli epitel yakın planını birlikte izle. Günlerle gösterilen evrelerin zaman ölçeği öksürük hareketinden farklı. | [CDC](https://www.cdc.gov/acute-bronchitis/about/index.html) |
| M12 · [Yavaş geçişli kabızlık](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=43007f0#atlas/organ/intestines/slow-transit-constipation) | 12 sn | Aynı sürede bağırsak içeriğinin iki örnekte ne kadar ilerlediğine bak. Bu örnek tek bir geçiş mekanizmasını ele alıyor. | [NIDDK](https://www.niddk.nih.gov/health-information/digestive-diseases/constipation/symptoms-causes) |

Süreler sahnenin oynatma süresidir. Renkler, boyutlar, hızlar ve parçacıklar açıklama amacıyla sadeleştirildi. Kaynaklar konu hakkında ek okuma sağlar. Modellerin anatomik ve klinik doğruluğunun uzmanlarca incelenmesi ayrı bir görevdir.

## Teknik kontrol

- Canlı önizlemede altı doğrudan bağlantı telefon görünümünde açıldı. Türkçe ve İngilizce dönüşümlü kullanıldı. Her sahnede animasyonun başlaması, beş klinik bilgi alanı ve sessiz kaydın oynatılması kontrol edildi. Hafif paketin indirdiği kalp katmanı bağlantı kesildikten sonra aynı dosya özetiyle önbellekten açıldı.

- [Sahne testleri](../../tests/browser/secondSixModels.spec.ts) masaüstü ve telefon görünümlerinde atlas içi açılış, iki dil, hareketi azaltma tercihi, duraklatma, evre seçimi, son kareye ulaşma ve sessiz kaydı kapsıyor. [Kapak testi](../../tests/bicuspid-aortic-valve.test.ts) her iki geometride de merkez açıklığını ve kapanışı ışınlarla denetliyor.
- Demir eksikliği anemisi ile primer hiperkolesterolemi sahnelerinde etiketler kenara alındı. Küçük ekranlarda hareket eden parçacıkları izlemek için bağlantı çizgisi kullanılıyor.
- 115 birim testi ve 54 tarayıcı testi geçti. İngilizce hesap ekranına ait iki test bu koşuda atlandı. Son etiket düzenlemesini içeren derlemede ilk 12 modelin 24 tarayıcı testi tekrar geçti. Telefon ve tablet kontrolleri Chrome emülasyonunda yapıldı. Fiziksel iOS ve Android doğrulaması bekliyor.
- Dış erişim kapalıyken tam pakette erkek vücudunun 15 ve kadın vücudunun 18 katmanı açıldı. 27 bölge ve 47 vaka için normal anatomiye erişim kontrol edildi. Animasyon bulunan vakalarla normal anatomi bağlantısı bulunan vakaların sayısı bu sürümde aynı olsa da kapsamları farklı.

## Aktarım ve saklama

| İki dilli derleme | İlk grup | İkinci grup |
|---|---:|---:|
| Web dizininin toplam boyutu | 109,3 MB | 116,9 MB |
| Ayrıntıları gerektiğinde indiren paket | 31,5 MB | 31,1 MB |
| Tüm kayıtları içeren çevrimdışı paket | 109,3 MB | 108,1 MB |

Web dizini bütün sahneleri içeriyor. Bu toplam ilk sayfa açılışındaki indirme miktarını göstermez. [Çevrimdışı katman testi](../../tests/offlineLayers.test.ts) ortak yüzeylerden oluşturulan 25 katmanın açılmış verisini orijinaliyle bayt bayt karşılaştırıyor. Böylece 8.083.480 bayt kazanıldı.

Altı yeni kaydın toplamı 16.268.206 bayttan 7.287.186 bayta indi. Dört kayıtta yeniden kodlama uygulandı. Toplam 831 karenin çözünürlükleri ve zamanlamaları korundu. En düşük VMAF 95,74 ve SSIM 0,99763 olarak ölçüldü. Kayıplı sıkıştırma renk ve kenarlarda küçük farklar yaratabilir. Uyku apnesi ve biküspit kapak kayıtları özgün biçimlerinde kaldı. Bu işlem etkileşimli modelin geometrisini değiştirmiyor.
