# Safra yolu modeli için kabul provası

## Yeniden üretim

Model dalının kökünde proje bağımlılıklarını kurun. Playwright tarafından yüklenen Chromium yerine sistem tarayıcısı kullanılıyorsa `PLAYWRIGHT_CHROMIUM_EXECUTABLE` değişkenine tarayıcının yolunu verin. FFmpeg PATH dışında ise `FFMPEG_PATH` değişkenine libx264 destekli yürütülebilir dosyanın yolunu yazın.

```sh
npm ci
npx playwright install chromium
node scripts/package-gallstones.mjs
node scripts/gallstones-capture.mjs
npm test
npm run build
```

Karşılaştırmada sol sütun sağlıklı, sağ sütun taşlı örnektir. Üstten alta sıralar kesedeki serbest taşı, sistik kanal tıkanmasını ve koledok tıkanmasını gösterir. Her sırada iki örnek aynı anda, aynı açıdan kaydedilir. Kayıtta önce üst karından kesite yaklaşılır, ardından üç konum sırayla izlenir. Kabul için izleyicinin en az iki konumda hangi yolun açık kaldığını sahnede tarif edebilmesi gerekir.

## Kör gözlem

Bağımsız yapay zekâ inceleyicisine yalnızca vaka adı taşımayan bir dizindeki etiketsiz, sessiz video verildi. Bu kopya ile teslim MP4’ünün SHA-256 özeti eşleşti. İnceleyicinin kendi sözleri:

> 0–9 sn iki panelde de ışık noktaları üstteki dallardan aşağıdaki ortak kanala, yandaki keseden kıvrımlı boyundan birleşme yerine ve alttaki mor C biçimli bağırsağın içine uzanıyor. Sağda turuncu taş başlangıçta kese dibinde. 10–15 sn taş yan kanalın ortasında, birleşimden önce duruyor; keseden gelen noktalar taşın kese tarafında toplanırken üst dallardan ana kanala ve bağırsağa giden akış sürüyor. 16–21 sn taş birleşimin aşağısında ortak kanalın mor bağırsakla kesiştiği alt bölümde; üst ve yan koldan birleşime varış izlenebiliyor ama taşın ötesinde kanal ucu boş ve bağırsağa dökülen noktalar kayboluyor. Soldaki kontrolün çıkışı her aşamada açık.

**Sonuç:** Üç konumun üçünde de açık veya kesilmiş yol doğru tarif edildi. İlk dört saniye organ görünümünden kesite geçiş, sonraki üç altı saniyelik aralık ise ayrı konumlardaki akışın gözlemidir.

## Teknik sonuç

Chrome’da 1160 × 660 masaüstü ve 390 × 844 telefon görünümünde üç konumun son evresi ve yeniden başlatılması doğrulandı. Duraklatma, elle evre seçimi, döndürme ve katman düğmeleri sınandı. Üretim derlemesi aynı kaynaktaki iframe içinde `/v2/models/gallstones/index.html?inline=1` yolundan iki WebGL paneliyle açıldı. 22 saniyelik kayıt 330 kare, bir görüntü izi ve sıfır ses izi içeriyordu. Tarayıcı kabulünde JavaScript hatası görülmedi. 29 proje testi ve üretim derlemesi geçti.
