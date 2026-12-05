# Epilepsy | Kabul kaydı

**Soru**
Fokal olay nerede başlıyor ve hangi topluluk daha sonra katılıyor? Örnekte hastanın sol temporal korteksindeki yerel bir topluluk seçildi. Geniş yayılım seçeneğinde komşu topluluğun ardından daha uzak bir topluluk katılıyor.

**Etiketsiz prova**
İlk tarayıcı çıktısında hücre kümeleri göründü, bağlantı çizgileri görünmedi. Bağlantı malzemesinin WebGL gölgelendiricisindeki ayrılmış değişken adı düzeltildi. Gerçek Chrome çıktısı yeniden alındı ve yakalama testine tarayıcı konsolu hata kontrolü eklendi.

Vaka adını ve kaynak kodunu görmeyen bağımsız Luna inceleyicisine sessiz kaydın nötr adlı kopyası ile aynı kayıttan çıkarılmış 30 sıralı kare verildi. İnceleyici kareleri değerlendirdi. Kendi sözleriyle gözlemi:

> Beyin yüzeyindeki küçük hücre kümelerinden biri turuncuya dönüyor. Turuncu vurgu önce alt tarafta sağa, ardından kıvrımlı bağlantı boyunca yukarı ilerleyip sağ üstteki kümeye ulaşıyor; son karede yolun tamamı turuncu görünüyor.

İnceleyici başlangıç kümesini, ilerleme yönünü ve daha sonra katılan uzak kümeyi doğru yerleştirdi. Yüzeyin beyne ait olduğunu gördü. Yorumu şematik bir sinyal iletimiydi. Salt görüntüden hastalık tanısı çıkarmadı. Bu prova odağın ve yönün okunmasını sınar. Tek bir nöbet örneği epilepsi tanısı koydurmaz.

**Teknik kabul**

| Denetim | Sonuç |
| --- | --- |
| Sağlıklı, fokal kalış ve geniş yayılım | Üç örnek aynı açı, zaman ve ölçekte görüntülendi. Başlangıç, odak ve geç evreden toplam dokuz PNG alındı. |
| Sessiz kayıt | Tarayıcı yüzeyinden alınan 168 kare, 820 × 640, 12 kare/sn, 14 sn, yalnızca görüntü içeren VP8/WebM. Dışa aktarılan dosyanın 168 karesi çözüldü. |
| Masaüstü ve telefon | Gerçek Chrome, 1360 × 860 masaüstü ve 390 × 844 dokunmatik telefon emülasyonu. Son karede durma, yeniden başlatınca ilk kareyle piksel eşleşmesi, oynatma/duraklatma, seçimler, evre sürgüsü, etiketler, döndürme, yakınlaştırma ve kamera sıfırlama sınandı. |
| Teslim yolu | Üretim derlemesi, yerel /v2/ altında aynı kaynaklı iframe içinde oynatma ve iki kanıt dosyasına erişim. |
| Tasarım | Hallmark beş tarayıcı görünümünde uygulandı. |

[Çalıştırma sırası, kaynaklar ve lisanslar](README.md) · [Karşılaştırma](../../public/evidence/epilepsy/karsilastirma.png) · [Sessiz kayıt](../../public/evidence/epilepsy/sessiz.webm)
