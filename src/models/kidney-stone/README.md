# Böbrek taşı ve üreter tıkanıklığı

Katalog kimliği `kidney-stone`. [Çevrimdışı model](../../../teslim/kidney-stone/model.html) doğrudan tarayıcıda açılır. Geliştirme girişi `kidney-stone.html`, atlas içindeki göreli adres `./kidney-stone.html?inline=1` biçimindedir.

## Modelin varsayımı

Koronal kesitte hastanın sağ böbreği izleyicinin solundadır. Kaliksteki serbest taş bu örnekte idrar geçişini engellemez. Taş havuzcuktan üst üretere ilerleyip dar noktada takıldığında aynı taraftaki geçiş durur. İdrar oluşumu sürerken engelin yukarısındaki toplayıcı sistem zamanla genişler. Karşı böbrek ve üreteri açık kalır. Bu, tek taraflı tam tıkanmayı anlatan bir örnektir. [NIDDK](https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-stones/definition-facts) · [Urology Care Foundation](https://www.urologyhealth.org/urology-a-z/k/kidney-stones/what-are-kidney-stones)

Taşın yer değiştirmesi, engel sonrası genişleme ve idrarın hareketi ayrı değişkenlerdir. Akış işaretlerinden idrar miktarı, basınç veya böbrek işlevi hesaplanamaz. Ekranda hızlandırılan genişlemenin süresi klinik bir zaman tahmini değildir.

## Entegrasyon

Model iki böbrek, üreterler ve mesaneyi eşlenmiş iki genel görünümde açar. Oynat ile başlayan anlatımın ilk 1,2 saniyesi genel görünümdür. 1,2–2,4 saniyede koronal kesitte serbest taş görülür. Taş 2,4–5 saniyede yol alır, 5–6,5 saniyede üst üreterde sabit kalır. Kaliksler ve havuzcuk 6,5–10 saniyede genişler. Son durum 11,2 saniyede donar. [Sessiz kayıt](../../../teslim/kidney-stone/sessiz.webm) son kareyi biraz daha tutarak 12 saniyeyi tamamlar.

**Kullanım.** `Kalikste serbest`, `Üretere ilerliyor` ve `Üreterde takılı` düğmeleriyle evre seçilir. `Taşın konumu`, `Üst yolun genişlemesi` ve `Akış evresi` ayrı sürgülerdir. `Oynat`, `Duraklat` ve `Yeniden başlat` anlatımı yönetir. `Genel görünüm`, `Koronal kesit`, `Etiketler` ve `Parçacıklar` görünümü değiştirir. Sürükleme, tekerlek veya kamera düğmeleri iki örneği birlikte döndürür ve yakınlaştırır. Azaltılmış harekette Oynat her basışta bir sonraki evreye geçer.

`Model.tsx` tipli React Three Fiber bileşenidir. `diseased` örneği, `view` genel görünüm veya kesiti, `particles` akış işaretlerini seçer. `movement` taşın yol üzerindeki durumunu, `dilation` tıkanma sonrası doku evresini, `flow` parçacıkların çevrim içindeki konumunu belirler (0–1). Karşılaştırmada aynı evre, kamera ve ölçek iki örneğe de iletilir. `anchors(props)` döndürme sırasında takip edilebilen etiket konumlarını sağlar.

## Kabulü tekrarlama

Depo kökünde Node bağımlılıklarını kurun. Playwright Chromium veya `PLAYWRIGHT_CHROMIUM_EXECUTABLE` ile belirtilen Chrome kullanılabilir. Video kodlaması için Python ve `opencv-python` gerekir.

```sh
npm run build
node src/models/kidney-stone/package.mjs
node src/models/kidney-stone/accept.mjs
node src/models/kidney-stone/capture.mjs
python src/models/kidney-stone/encode.py
```

Kesit geometrileri, malzemeler, hareket ve kayıt bu proje için kodla üretilmiştir. Klinik kaynaklar anatomiye dayanak sağlar. Model hasta verisi içermez. Bağımlılık ve yazı tipi lisansları teslim klasöründedir.
