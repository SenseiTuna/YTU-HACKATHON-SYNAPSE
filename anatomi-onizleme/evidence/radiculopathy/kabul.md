# Radikülopati · kör kabul kaydı

Bağımsız bir yapay zekâ inceleyicisi yalnızca sessiz videodan çözülen 28 sıralı kareyi ve 390 × 844 telefondan altı etiketsiz ekran görüntüsünü inceledi. Dosya adları sayısaldı. İnceleyici vaka adını veya kaynak kodunu görmedi.

### Son kayda ilişkin gözlem

> **Bel dizisi (01–14).** Diskin ekranın sağ altına bakan kenarı kanalın içine doğru kabarıyor. 09–10. karelerde çıkıntı, kanalın sağ kenarındaki kalın sarı sinir köküne dayanıyor. Son görüntüde önden görülen figürün sol bacağında, diz altından ayak bileğine ve ayak sırtından başparmak tarafına uzanan yeşil bir alan var.
>
> **Boyun dizisi (15–28).** Çıkıntı yine ekranın sağında, bu kez daha dışta, sinir kökünün kanaldan yana çıktığı yerde gelişiyor. 23–24. karelerde diskin ucu sarı kökün üst kenarına oturuyor ve kök tam orada hafifçe aşağı kıvrılıyor. Temas yerinde görünür boşluk kalmıyor. Ortadaki kelebek desenli omurilik kesitiyle çıkıntı arasında ise açıklık var. Son karelerde yeşil alan figürün sol önkolunun başparmak tarafı boyunca bileğe ve başparmağa uzanıyor.
>
> **Telefonda** bel ve boynu gösteren kısa çizgiler, her iki temas noktası ve son karelerdeki yeşil alanlar seçiliyor. Özellikle beşinci telefon karesinde sarı kökü çıkıntının altından dışarı doğru takip etmek ve küçük kıvrımı görmek mümkün. Kesitlerde sağ-sol işareti veya omur düzeyi yazmıyor. Vücudun sol tarafını önden görülen figürden belirledim.

### Kabul sonucu

İlk tarayıcı testinde durum değişince deri renginin güncellenmediği saptandı ve düzeltildi. İlk kör provada inceleyici bel temasını ve her iki dağılımı tarif etti, boyundaki temasın kesinliğinden emin olamadı. C6 kökünün disk yüzeyine oturduğu kısa bölüm yeniden modellendi. Sağlıklı karşılaştırmada aralık açık kaldı. Tekrarlanan kör provada inceleyici her iki temas noktasını ve karşılık gelen ekstremiteyi doğru gösterdi.

1366 × 900 masaüstü ve 390 × 844 dokunmatik telefon testlerinde iki bölgenin turları tamamlandı. Sabit son kare, yeniden başlatma, duraklatma, aynı kamera ile varyant değiştirme, döndürme, yakınlaştırma, etiketlerin dönerken yüzeyi izlemesi, azaltılmış hareket ve gömülü giriş geçti. Çekim 1000 × 620, 16 kare/sn ve 398 karedir (24,875 saniye). Tek VP9 video izi vardır. [Testi ve çekimi yeniden üretme](../../../src/models/radiculopathy/README.md)

| Bölge | Sağlıklı aksiyel kesit | Hernili aksiyel kesit |
| --- | --- | --- |
| L4–L5 | [Sağlıklı bel](./lumbar-healthy.png) | [Sol L5 köküyle temas](./lumbar-affected.png) |
| C5–C6 | [Sağlıklı boyun](./cervical-healthy.png) | [Sol C6 köküyle temas](./cervical-affected.png) |

[Dörtlü karşılaştırma](./comparison.png) · [Sessiz kayıt](./silent.webm) · [Kabul betiği](../../../tests/radiculopathy/browser.mjs)
