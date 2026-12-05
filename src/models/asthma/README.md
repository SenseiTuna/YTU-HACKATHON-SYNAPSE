# Astım modeli

Kimlik `asthma`. [Model girişi](../../../asthma.html) Vite üzerinden açılır. Hologram alanındaki `asthma.html?inline=1` sağlıklı bronşla astımlı bronşu aynı kesitte gösterir ve atak evresini oynatır. Azaltılmış hareket tercihinde kesit atak evresinin sonunda bekler. Çevrimdışı HTML üretmek için derlemeden sonra `node src/models/asthma/package.mjs` çalıştırın.

Trakeadan seçilen bronşa ilerleyin. Eşleşen segmentleri önce parçacıklar kapalıyken enine, ardından parçacıklar açıkken yandan inceleyin. Atak evresinde düz kas kasılır, mukoza içe kıvrılır ve örnek mukus birikimi açık yolu yerel olarak daraltır. Nefes sonunda distal bölümde kalan işaretler gecikmiş boşalmayı görünür kılar. Parçacık sayısı hasta ölçümü değildir. Uzun süreli duvar değişimi yalnız kendi kontrolüyle ilerler. [NHLBI, hava yollarında astıma bağlı değişiklikler](https://www.nhlbi.nih.gov/health/asthma/causes)

## Kullanım

`Model.tsx` her iki kesiti aynı segmentten üreten tipli React Three Fiber bileşenidir. `view` için `long` veya `cross`, `diseased` ve `particles` için boolean, `attack`, `chronic` ve `breath` için 0–1 aralığında değer verin. `breath=0.42` inspirasyon sonudur. `anchors(props)` etiketlerin model uzayındaki konumlarını döndürür. Her iki örneğe aynı kamera ve zaman değerlerini iletin.

Modelin düğmeleri nefes alma, nefes verme, nefes sonu, oynatma, duraklatma, yeniden başlatma, parçacıklar, etiketler, kadraj ve kesit seçimini denetler. Nefes 6 saniye, hızlandırılmış atak geçişi 2,6 saniye ve uzun süreli değişim geçişi 4,4 saniye sürer. Son ikisi gerçek klinik süre tahmini değildir. Fareyle sürükleme döndürür, tekerlek yakınlaştırır.

## Tekrar edilebilir kabul

Depo kökünde Node bağımlılıklarını kurun. Sistem Chrome'u kullanacaksanız `PLAYWRIGHT_CHROMIUM_EXECUTABLE` değişkenine çalıştırılabilir dosyanın yolunu verin. Alternatif olarak `npx playwright install chromium` kullanın. Video kodlama Python ve `opencv-python` gerektirir.

```sh
npm run build
node src/models/asthma/package.mjs
node src/models/asthma/accept.mjs
node src/models/asthma/capture.mjs
python src/models/asthma/encode.py
```

Kabul betiği derlenmiş modülü `/v2/` altında aynı kaynaklı iframe içinde açar. Kayıt betiği çevrimdışı girişin gerçek tarayıcı karelerini üretir. [Sessiz kayıt](../../../teslim/asthma/sessiz.webm) ve [kör inceleme](../../../teslim/asthma/kabul.md) teslim dizinindedir. Geometri, malzemeler, parçacıklar ve kayıt bu proje için kodla üretilmiştir. Hasta verisi veya üçüncü taraf klinik görüntüsü kullanılmamıştır. Bağımlılık lisansları modelin yanındaki `bagimlilik-lisanslari.txt` dosyasındadır.
