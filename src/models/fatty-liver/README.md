# Karaciğer yağlanması — model paketi

Kimlik `fatty-liver`. [Çevrimdışı modeli](../../../teslim/fatty-liver/model.html) doğrudan tarayıcıda açabilirsiniz. Vite girişi proje kökündeki `fatty-liver.html` dosyasıdır. Hologram alanında aynı kaynaktan `./fatty-liver.html?inline=1` yüklenir. V2 derlemesi bu girişi katalog kimliği üzerinden bulur.

## Ne gösteriliyor?

Karaciğerde seçilen bölgeden bir lobüle, oradan işaretli hepatositin kesitine geçilir. Sağlıklı ve steatotik örneklerde kesit ile büyütme eşleşir. Bir tarafta hücre içinde lipit damlacığı büyürken çekirdek hücrenin çevresine doğru yer değiştirir. Lobüle geri dönüldüğünde incelenen hücrenin konumu işaretlenir.

Seçilen örnek MASLD bağlamında basit makroveziküler steatozdur. Yağlanmanın nedeni tek başına bu morfolojiden çıkarılamaz. Fibrozis, damar tıkanması veya ölçülmüş perfüzyon kaybı gösterilmez. Renkler ve büyümenin ekrandaki süresi şematiktir. [NIDDK](https://www.niddk.nih.gov/health-information/liver-disease/nafld-nash/definition-facts) · [AASLD histopatoloji](https://www.aasld.org/liver-fellow-network/core-series/pathology-pearls/liver-biopsy-importance-and-interpretation) · [MASLD adlandırması](https://www.aasld.org/new-masld-nomenclature)

## Entegrasyon ve yeniden üretim

Ekran organ görünümünde açılır. **Oynat** ile başlayan 10 saniyelik anlatımda 1,6. saniyede lobüle, 3,4. saniyede hepatosite geçilir. Damlacık 7. saniyede son büyüklüğüne ulaşır. Hücre 1,4 saniye bu evrede tutulur. 8,4. saniyede geri dönülen lobülde büyütülen hücre halka içinde kalır. **Karaciğer**, **Lobül** ve **Hepatosit** düğmeleri ölçeği, **Yağ damlası** sürgüsü evreyi seçer. **Duraklat** zamanı durdurur; **Yeniden başlat** ilk görünümü getirir. Sürükleyerek döndürebilir ve tekerlekle yakınlaştırabilirsiniz.

Sessiz kayıt `teslim/fatty-liver/sessiz.webm` dosyasıdır. V2 atlası aynı kaydı göreli dosya adresiyle paketler. [Karşılaştırma](../../../teslim/fatty-liver/karsilastirma.png) ve [kör inceleme kaydı](../../../teslim/fatty-liver/kabul.md) teslim klasöründedir.

`Model.tsx` tipli React Three Fiber bileşenidir. `scale` için `organ`, `lobule` veya `cell`, `stage` için 0–1 arasında bir değer verin. `diseased` örneği, `marked` lokalizasyon işaretini seçer. Karşılaştırılan iki örnek aynı evreyi ve kamera ayarlarını paylaşır. `Preview.tsx` kullanıcı etkileşimlerini ve zaman çizelgesini yönetir.

Proje kökünde Node bağımlılıklarını kurun. Playwright Chromium veya `PLAYWRIGHT_CHROMIUM_EXECUTABLE` ile belirtilen sistem Chrome'u ve video kodlaması için Python ile `opencv-python` gerekir.

```sh
npm run build
node src/models/fatty-liver/package.mjs
node src/models/fatty-liver/accept.mjs
node src/models/fatty-liver/capture.mjs
python src/models/fatty-liver/encode.py
```

Organ görünümünde Vitruvian'ın yerel geometrisi kullanılır. Mikroskobik kesitler ve tarayıcı görüntüleri bu paket için üretilmiştir. Görüntüler şematik 3B sahnenin tarayıcı çıktılarıdır. Bağımlılık ve yazı tipi lisansları çevrimdışı modelin yanındadır.
