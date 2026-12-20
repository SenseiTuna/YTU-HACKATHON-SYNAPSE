# M45 · Mevsimsel influenza

Giriş `models/seasonal-influenza/index.html` · Katalog `seasonal-influenza` · Enfeksiyonlar · `airways`, `lungs` · UÇEP 153. 1E30 tanımlanmış mevsimsel influenza virüsüyle ilişkili hastalığı ifade eder. Gösterilen belirtiler tek başına etkeni belirlemez.

## Kesit ve hareket

Sol profilde burundaki mukus arkaya, trakeadaki mukus yukarı, yutağa doğru ilerler. Halka vestibülün gerisinde, nazofarinkse yakın silli burun tabanını işaretler. Yakın planda yutak sağdadır. Silyalar uzanarak sağa vurur, bükülerek geri döner. Açık izler mukusun yönünü temsil eder.

| Zaman | Görüntü | Düğme konumu |
| --- | --- | --- |
| 0–3,96 sn | Nazofarinks, trakea, burun tabanındaki odak | 0 |
| 3,96–8,64 sn | Silli epitel, yutağa doğru mukus akışı | 0,407 |
| 8,64–13,32 sn | Orta bölgede azalan silya hareketi, lamina propriada şişme ve damar genişlemesi | 0,67 |
| 13,32–18 sn | Bedene dönüş ve günler ölçeğinde genel belirtiler | **0,76** |

Son evre seçimi 13,68. saniyede durur. Oynatınca termometre, kas ağrısı ve halsizlik simgeleri sırasıyla belirir. `fatigue` doğrudan son kareyi açar. 11 odak anahtarı `nasopharynx`, `trachea`, `mucosa`, `cilia`, `mucus`, `surface`, `lamina`, `response`, `fever`, `myalgia`, `fatigue`.

Dış simgeler belirtileri temsil eder. Kaslara enfeksiyon atfedilmez. Solunum yakınmaları ve genel belirtiler birlikte başlayabilir. Anlatım sırası evrensel bir klinik sıra değildir. Pnömoni gösterilmez. Hareket ve boyutlar öğretim amacıyla değiştirildi. Hasta ölçümü kullanılmadı.

## Dayanaklar

[DSÖ mevsimsel influenza](https://www.who.int/news-room/fact-sheets/detail/influenza-(seasonal)) ve [CDC klinik bulgular](https://www.cdc.gov/flu/hcp/clinical-signs/index.html) belirtiler ve zaman ölçeği için kullanıldı. [Solunum epiteli](https://www.ncbi.nlm.nih.gov/books/NBK541061/), [mukus yönü](https://www.ncbi.nlm.nih.gov/books/NBK218161/) ve [silya vuruşu](https://pmc.ncbi.nlm.nih.gov/articles/PMC3906518/) sağlıklı hareketi destekler. [İnfluenza patolojisi](https://pmc.ncbi.nlm.nih.gov/articles/PMC2504709/) ve [konak yanıtı](https://pmc.ncbi.nlm.nih.gov/articles/PMC7173415/) yerel değişikliklerle genel belirtilerin ayrımına dayanak sağlar.

## Entegrasyon ve kontrol

Ortak `../comparison/` oynatıcısı, `?inline=1&lang=en`, `?mode=pair|ref|case`, `?blind=1&mono=1` ve `vitruvian-frame` olayının `detail.t` değeri 0–1 desteklenir. İşaretler ve belirtiler doğrudan `#plate` üzerinde çizilir. Özgün geometri ve işlemsel doku kullanıldı. Dış varlık veya yeni bağımlılık yok. Three.js MIT, ortak Space Grotesk ve JetBrains Mono SIL OFL 1.1 lisanslıdır.

Yerel kanıtlar `.qa/seasonal-influenza/` içindedir. Chrome’da 1080 × 432 ve 1620 × 648 etiketsiz kareler, 390 × 844 dokunmatik emülasyon, TR/EN, 11 seçim, dört evrede durdurup sürdürme, son kare, başa alma ve azaltılmış hareket kontrol edildi. `canvas.json`, `geometry.json`, `controls.json`, `playback.json` ve `standalone.json` teknik sonuçları içerir. Hallmark statik denetimi temizdir. Puppeteer bulunmadığı için görsel denetim Playwright ile yerel Chrome’da yapıldı. Tek girişli Vite derlemesi JS boyutu için 500 kB uyarısı verdi. Bağımsız insanla kör değerlendirme yapılmadı. Video ve genel entegrasyon merkez ekibindedir.
