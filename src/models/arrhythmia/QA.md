# Tarayıcı kabul kaydı

4 Aralık 2026 tarihinde paketlenmiş `public/models/arrhythmia/index.html` dosyası yerel dosya adresinden Google Chrome’da açıldı. Playwright ile 1440 × 900 masaüstü ve 390 × 844 dokunmatik telefon profili sınandı. Telefon deneyi masaüstü Chrome’un cihaz emülasyonunda yürütüldü. Görsel denetimlerde WebGL çizim tamponundan gerçek pikseller okundu.

| Denetim | Tarayıcıda gözlenen sonuç |
| --- | --- |
| İlk açı | Normal hareket tercihinde vücuttaki konum açıldı ve ön kesite kendiliğinden yaklaştı. İki boyutta da denetimle vücut ve kesit arasında gidip gelindi. |
| Oynatma | Oynat düğmesi model saatini ilerletti. Duraklatma ve elle ilerletme sınandı. Sistol 0,83, diyastol 1,24 saniyeyi seçti. İleri düğmesi zamanı 1/24 saniye ilerletti. Kaydırıcıyla 2,735 saniyeye gidildi. |
| Kamera | Sabit evrede sürükleme ve tekerlekle yakınlaştırma çizilen pikselleri değiştirdi. Telefon profilinde yerel dokunma olaylarıyla sürükleme de modeli döndürdü. |
| Etiketler | Dört Latince–Türkçe yapı düğmesinin her biri kesitte ayrı bir noktayı işaretledi. Etiketler kapatılınca işaret kalktı. |
| Elektrik katmanı | Aynı zaman ve açıda katmanı açıp kapatma, masaüstünde ve telefonda çizimi değiştirdi. Kılavuz gösterim önce sağlıklı elektrik ve duvarı, sonra aynı sağlıklı atımı yalnız duvarla, ardından hastalıklı diziyi elektrik ve duvarla açtı. |
| Karşılaştırma | Yan yana seçiminde her iki model de çizildi. Telefon genişliğinde seçici ve iki kesit yatay kaydırma gerektirmedi. İki şeritte sekizer atım işareti sayıldı. Sağlıklı işaretler eşit aralıklıydı. Hastalıklı şeridin ikinci aralığı ilkinin iki katından uzundu. |
| Kısa ve uzun doluş | Tekrar düğmesi hastalıklı görünüme geçti. Sunum saati üçüncü kasılmaya ulaşıp ilk aralığa döndü. Döngü iki boyutta da duraklatılabildi. |
| Azaltılmış hareket | Telefon profilinde model 0,83 saniyedeki sabit kesitle açıldı. Saat yerinde kaldı, iki şerit aralıkların göreli sürelerini korudu. Oynatma kullanıcı denetimiyle başladı. |

İlk denemede kalp duvarlarının biçim değiştirme ağırlıkları hazırlanmadığı için Chrome çizim hatası verdi. Ağırlıklar başlatıldıktan sonra denetimler yeniden çalıştırıldı. Yerel görselleri de içeren pakette her iki profilde tarayıcı yürütme hatası kaydedilmedi.

Son üretim derlemesi, 21 birim testi ve 12 Playwright senaryosu geçti. Atlas vaka bağlantısından açılış, aynı saatte iki modeli durdurma ve Atlas'a geri dönüş her iki ekran boyutunda doğrulandı. Hallmark beş tarayıcı görüntüsünde hata, tasarım bulgusu veya uyarı bildirmedi. FFprobe her iki MP4'te 12 saniyelik tek video akışı ve 288 kare saydı.
