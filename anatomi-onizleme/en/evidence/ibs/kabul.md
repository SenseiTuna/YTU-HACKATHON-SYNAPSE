# İBS modelinin kör kabulü

Vaka adı ve kod gösterilmeden bağımsız bir yapay zekâ inceleyicisine son sessiz videodan çözülen 17 sıralı kare ve 390 × 844 telefondan iki etiketsiz görüntü verildi. İlk provada inceleyici gecikmeyi gördü, ancak iki paketin de son karede içeride kaldığını düşündü. Çıkış halkası ve son konumlar düzeltildi. Duyu yolunun ulaştığı beyin silueti belirginleştirildi. Son kayda ilişkin gözlemi aşağıdadır.

> **İlk deneyde** kalın bağırsağın ekranda sağda kalan dik bölümü çerçeveleniyor. Ardından yan yana iki bağırsak kesitinde aynı yükseklikte başlayan sarı parçalar görülüyor. Duvarın daralan bölgesi her parçanın hemen arkasından aşağı ilerliyor. Soldaki parça alt açıklıktan bütünüyle çıktığında sağdaki hâlâ içeride. Dokuzuncu karede ikisi de açıklıkların altında, aynı hizada. Her parça ile bağırsak duvarının alt kenarı arasında koyu bir boşluk açıkça seçiliyor.
>
> **İkinci deneyde** iki bağırsak duvarı, ince sinir liflerinin bağlandığı yerde benzer ölçüde dışa doğru kabarıyor. Işıklı noktalar buradan lifler boyunca ilerliyor ve dik bir hat üzerinden beyne yükseliyor. Sağda daha fazla ışık birden çok yolu izliyor. Son karede soldaki beyinde bir, sağdakinde üç parlak nokta sayılıyor. Görüntü tek başına bu noktaların hangi duyumu temsil ettiğini açıklamıyor.
>
> **Telefonda** ilk görüntüde sol parçanın çıkış ağzını geçtiği, sağdakinin ise kesitin ortasında kaldığı kolay seçiliyor. İkinci görüntüde bağırsak, beyin ve aralarındaki bağlantı tanınabiliyor. Sağdaki ek yollar ve küçük ışıklar daha zor ayırt ediliyor. Üç bitiş noktasını masaüstündeki kadar güvenle sayamadım. Telefon karelerinde yazı görünmüyor.

**Kabul sonucu.** İki eşit paket de açık lümenden geçiyor. İnceleyici geciken geçişi, iki duvarın benzer gerilmesini ve duvardan beyne yayılan farklı uyarı örüntülerini ayırt etti. Sinir yolundaki noktalar kavramsal işaretlerdir. Ağrı puanı veya tanı karşılığı yoktur.

Gerçek Chrome’da 1366 × 900 masaüstü ve 390 × 844 dokunmatik telefon kabulü geçti. Deney saatlerinin bağımsızlığı, son evrede durma, yeniden başlatma, elle evre seçimi, kamera, yüzeye bağlı etiketler ve gömülü giriş denetlendi. Paket konumları ve duvar gerilmesi tarayıcı pikselleriyle karşılaştırıldı. [Yeniden çalıştırma talimatı](../../../src/models/ibs/README.md) · [Test kodu](../../../tests/ibs/browser.mjs)

| Çıktı | İçerik |
| --- | --- |
| [Sağlıklı](./healthy.png) ve [İBS-K](./affected.png) | Aynı kamera ve evrede hareket karşılaştırması |
| [Hareket](./comparison.png) | İki örnek birlikte |
| [Duyu](./sensation.png) | Aynı duvar gerilmesi ve şematik duyu yolları |
| [Sessiz kayıt](./silent.webm) | 1000 × 620, 214 kare, 16 kare/sn, yalnız VP9 video izi |
