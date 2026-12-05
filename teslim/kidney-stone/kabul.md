# Böbrek taşı modelinin kabul provası

**Kimlik** `kidney-stone` · [Çevrimdışı giriş](model.html) · [Kaynak ve yeniden çalıştırma komutları](../../src/models/kidney-stone/README.md)

## Kör okuma

İnceleyici ajanlara başlık, tanı ve beklenen yanıt verilmedi. Gerçek Chromium görüntüsünden üretilen sessiz WebM’nin sırayla çözülmüş kareleri ve 390 × 844 telefon karesi nötr dosya adlarıyla gösterildi. İlk inceleyici taşın ilerlemesini ve genişlemeyi gördü, fakat takılmanın aşağısında da akış işareti okudu. Bunun üzerine boş kalan distal üreterin duvar tonu koyulaştırıldı ve taşın silueti belirginleştirildi. Kayıt yeniden alındı. İkinci bağımsız inceleyicinin son kayda ilişkin sözleri aşağıdadır.

> Sağ panelde sarı köşeli parça, soldaki böbreğin üst kolunda beliriyor. Kola doğru içeri, sonra merkezden çıkışa ve aşağıya ilerliyor. Böbrekten çıkan kanalın üst bölümünde duruyor. Bunun ardından parçanın aşağısındaki kanal koyulaşıyor ve bu bölümde beyaz akış okları görünmüyor. Yukarıdaki kısa bölümde oklar parçada toplanıyor gibi. Daha sonra böbreğin içindeki üç kollu turkuaz alan belirgin biçimde genişliyor.
>
> Sol panelde iki kanal da böbreklerden keseye kadar aydınlık ve oklar aşağı yönlü. Sağ panelin sağ kanalında da bu akış sürüyor. Sağ panelin sol kanalını parçadan keseye kadar ince, koyu, çift sınırlı bir hat olarak takip edebiliyorum.
>
> Telefon karesinde aynı karşılaştırma üst üste duruyor. Sarı parçayı, altındaki koyu kanalı, genişlemiş turkuaz iç alanı ve diğer kanaldaki aşağı akışı seçebiliyorum. Koyu kanalın iki kenarı ince olsa da keseye kadar izlenebiliyor. En küçük iç oklar ve merkezdeki çizgi kesişmeleri telefonda daha zor okunuyor.

İnceleyicinin “sağ panelde soldaki böbrek” olarak tarif ettiği organ hastanın sağ böbreğidir. Serbest taş evresinde iki örnekteki kaliks ve havuzcuk çapları eşleşir. Sağ üst üreterde taş durduktan sonra, ayrı genişleme evresinde yalnız engelin yukarısındaki toplayıcı sistem genişler. Distal üreter ve mesaneye ulaşan karşı üreter son karede birlikte görünür.

## Görsel kanıtlar

[Serbest taş](kalikste-serbest.png) · [Genişlemeden önce takılma](takilma.png) · [Genişleme](genisleme.png) · [Eşlenmiş karşılaştırma](karsilastirma.png) · [Sağlıklı](saglikli.png) · [Tıkanıklık](tikaniklik.png) · [Telefon](telefon.png) · [12 saniyelik sessiz kayıt](sessiz.webm)

## Tekrar edilebilir denetimler

**Sonuç:** Üretim derlemesi, TypeScript denetimi, masaüstü ve telefon boyutunda atlas provası, çevrimdışı prova ve kodlanmış videonun piksel testleri geçti. Hallmark beş görünümde ekran görüntüsü üretti ve son taramayı sıfır uyarı ve sıfır hatayla tamamladı. Atlasın yüklediği WebM ile kör incelemeye verilen dosyanın SHA-256 değeri aynıdır (`dff6c7c3c389d8648e688e82d80b855774fab8923a38e27d25835647e73c0855`).

- `capture.mjs` çevrimdışı modeli Chromium’da açar. Etiketleri ve tüm kontrolleri gizleyip aynı kamera ve akış evresinde iki örneği çeker. Her PNG’de her panelin gerçekten çizildiğini piksel değerlerinden denetler.
- `encode.py` 1200 × 720 boyutunda 144 tarayıcı karesini saniyede 12 kare hızında sessiz VP8 WebM olarak kodlar. Videoyu tekrar çözüp kare sayısını, tek taraflı genişlemeyi, karşı taraftaki hareketi ve son karenin tutulmasını denetler.
- `accept.mjs` yerel üretim çıktısını `/v2/` altında yükler. 1280 ve 390 piksel genişliklerde atlasın model ve kayıt sekmelerini, bağımsız kontrolleri, son evreyi ve yeniden başlatmayı sınar. Telefon boyutunda azaltılmış hareketle evreler elle ilerletilir. Çevrimdışı girişte dış ağ isteği ve tarayıcı hatası aranır. Telefon provası Chromium viewport emülasyonunda yapılmıştır.
