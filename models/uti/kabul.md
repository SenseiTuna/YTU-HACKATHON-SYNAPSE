# UTI — tarayıcı ve kör gözlem provası

## Tekrar çalıştırma

Model dalının kökünde proje bağımlılıkları, Playwright Chromium ve libx264 destekli FFmpeg ile çalıştırın. Sistem tarayıcısı için `PLAYWRIGHT_CHROMIUM_EXECUTABLE`, FFmpeg PATH dışında ise `FFMPEG_PATH` değişkenini kullanın.

```sh
npm ci
npx playwright install chromium
node scripts/package-uti.mjs
node scripts/uti-capture.mjs
npm test
npm run build
```

Karşılaştırmanın sol sütunu sağlıklı, sağ sütunu enfeksiyonlu örnektir. Üst satır mesane, alt satır böbrek son karesidir. Her satır aynı tarayıcı karesindeki eş kamera ve eş zamanlı iki panelden oluşur. Videonun her bölümünde olay sekiz saniye ilerler ve iki saniye son karede bekler. İkinci bölüme geçiş ayrı üst sistem vakasının seçimidir.

Kör kabulün sorusu, izleyicinin alt ve üst olayların bittiği iki farklı dokuyu gösterebilmesidir. Buna ek olarak hareket yönü, hangi tarafın etkilendiği ve izleyicinin belirsiz bulduğu ayrıntılar kaydedilir.

## İlk prova ve değişiklik

İlk inceleyici mesanenin iç yüzeyinde kalınlaşan kıvrımları ve ikinci sahnede tek üreterden böbreğe çıkan izleri seçti. Teknik incelemede üreter uçlarının mesane duvarından içeri fazla uzandığı görüldü. Duvar girişleri yeniden şekillendirildi. Mesane mukozasındaki ve böbrek parankimindeki inflamasyon alanları alttaki dokuya yedirildi; böbrekteki küçük odaklar kesit içinde dağıtıldı. Son kayıt güncellenmiş modelden yeniden alındı.

## Son kaydı gören inceleyici

Yeni ve bağımsız yapay zekâ inceleyicisine yalnızca nötr adla kaydedilen etiketsiz MP4 verildi. Kopya ile teslim videosunun SHA-256 özetleri eşleşti. İnceleyicinin kendi sözleri:

> Sağ panelde iki dönem de alttaki üretra ağzından başlıyor. 2–4 s turuncu kısa çubuklar üretradan mesaneye yükselip üst iç duvara ulaşıyor, 5–8 s kıvrımlı iç yüzeyde geniş kızarık odak kalıyor. 11–13 s tekrar alttan geliyorlar, mesanede bu kez ekranın sağına sapıp tek üreter ağzına giriyorlar. 14–16.5 s yeşil üreter boyunca yukarı çıkarak böbrek havuzuna ve dallanan toplayıcı yapıya ulaşıyorlar. 17–19 s dalın ötesindeki üst-dış böbrek dokusunda turuncu noktalar ve yerel kızarıklık görülüyor. Sol panelde beyazımsı noktalar böbrekten mesaneye doğru aşağı ilerliyor, turuncu yükseliş veya iki doku odağında kızarma görülmüyor. Görüntü etkenin türünü veya kişinin anatomik sağ/solunu saptatmıyor.

İki farklı son odak ve ters yönlü hareketler seçildi. İnceleyici görüntüden etken türü çıkarmadı. 1160 × 660 masaüstü ve 390 × 844 telefon tarayıcı provalarında her iki vaka son evrede durdu. Yeniden başlatma seçilen vakayı koruyarak saati sıfırladı. Döndürme, yakınlaştırma, duraklatma, katman kontrolleri ve gömülü görünüm doğrulandı. 20 saniyelik video 300 kare, bir görüntü izi ve sıfır ses izi içerir. 29 proje testi ve üretim derlemesi geçti.
