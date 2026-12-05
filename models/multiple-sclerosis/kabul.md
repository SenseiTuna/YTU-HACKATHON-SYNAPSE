# Multipl skleroz modelinin kabul provası

## Tekrar çalıştırma

Model dalının kökünde proje bağımlılıkları, Playwright Chromium ve libx264 destekli FFmpeg ile çalıştırın. Başka bir Chrome kurulumunu kullanmak için `PLAYWRIGHT_CHROMIUM_EXECUTABLE`, FFmpeg PATH dışında ise `FFMPEG_PATH` değişkenine ilgili yürütülebilir dosyayı verin.

```sh
npm ci
npx playwright install chromium
node scripts/package-multiple-sclerosis.mjs
node scripts/multiple-sclerosis-capture.mjs
node scripts/multiple-sclerosis-signals.mjs
npm test
npm run build
node scripts/multiple-sclerosis-inline.mjs
```

Karşılaştırmada sol panel sağlıklı, sağ panel demiyelinize aksondur. Önce impuls kapalıyken hasarlı segmentin, sağlam lifteki düzenli düğümlerden ayırt edilebilmesi beklenir. İmpuls açıldığında iki lif aynı anda uyarılır. İnceleyici gecikmenin kılıf kaybıyla aynı yere denk geldiğini izleyebilmeli, geç varış ile ayrı blok örneğinde varış olmamasını ayırt edebilmelidir.

## İlk kör prova

İnceleyiciye nötr adla yalnızca sessiz, etiketsiz tarayıcı kaydı verildi. İnceleyici “İki panelde vurgu aynı anda/aynı yerde değil” dedi. Kılıf kaybının yerini ve iki farklı uç sonucunu belirleyemedi. İlk prova görsel kabul ölçütünü karşılamadı.

## Tarayıcı denetimleri

Masaüstü ve 390 × 844 dokunmatik telefon emülasyonunda iki iletim seçeneğinin son karede durması, duraklatma, elle evre seçimi ve yeniden başlatma sınanır. Eşlenmiş kameralar, katman düğmeleri ve yatay taşma ayrıca kontrol edilir. Üretim derlemesindeki iki WebGL sahnesi yerel HTTP üzerinden aynı kaynaktaki /v2/models/multiple-sclerosis/index.html?inline=1 iframe’inde sınanır. Bu denetim fiziksel telefon kullanımını ölçmez.

Son kaydın çözünürlüğü 1160 × 660, süresi 34 saniye ve kare hızı 15 fps. Chrome, 510 karelik dosyada bir video izi ve sıfır ses izi bildirdi. FFmpeg ile çözülen 5., 7., 14., 18., 20., 22. ve 33. saniye karelerinde her iki panelin alt ve üst uçları ayrı ayrı ölçüldü. Yedi kontrol de geçti. 14. saniyede yalnızca sağlıklı üst uç, 18. saniyede iki üst uç, 33. saniyede yine yalnızca sağlıklı üst uç yanıyordu.

Masaüstü ve telefon kontrolleri, üretim iframe provası, TypeScript derlemesi ve mevcut 29 proje testi geçti. Son üretim provasında hem karşılaştırma PNG’sine hem MP4’e /v2/ altındaki göreli medya yolundan erişildi. Tarayıcı konsolunda ya da kaynak yüklemesinde hata görülmedi.

İnceleyiciye verilen son dosyanın ve teslim edilen MP4’ün SHA-256 özeti aynıdır.

`A9DED8B3A1E62B7986DCFB405EC0FC189BCF7E09BBBF19FD6F96A3B42C99094C`

## Revizyon sonrası kör prova

Uzun orta segmentteki kılıf kaybı genişletildi, yırtık kenarlar ve impuls işareti belirginleştirildi. Gecikme ve blok örnekleri arasında göstergeler söndürüldü. İkinci bağımsız inceleyiciye kaynak kodu, vaka adı ve ilk incelemenin sonucu verilmedi. Yalnızca nötr adlı MP4 gösterildi.

İnceleyicinin kendi sözleriyle:

> Sağ görünümde aynı uzun orta-üst bölüm turkuaz örtüsüz, ince turuncu çekirdek halinde; alt ucunda küçük, yırtık/çentikli turkuaz kenarlar var.

> Sağda halka turuncu açık bölgeye gelince, özellikle 11–13 sn boyunca onun alt ucu/hasarlı çentik çevresinde toplanıyor; o sırada sol taraftaki halka üst segmente geçmiştir.

> 17–19 sn’de sağda da üst uç parıltısı görülüyor; sonra 20–21’de söner.

İkinci uyarı için sağ üst ucun “aynı şekilde görünür biçimde parlamıyor” olduğunu belirtti. Açık segmenti uyarıdan önce buldu, hareketi alttan üste izledi, gecikmeyi aynı segmente yerleştirdi ve ilk denemedeki geç varış ile ikinci denemedeki sönük ucu ayırt etti. Bu gözlemler vakanın etiketsiz kabul ölçütünü karşılıyor. İnceleyicinin zamanları yaklaşıktır. Son karelerde sağdaki hareketin ne zaman tamamen söndüğünü kesin olarak ayırmadı. Üst uçların son durumu ayrıca kayıt piksellerinden doğrulandı.
