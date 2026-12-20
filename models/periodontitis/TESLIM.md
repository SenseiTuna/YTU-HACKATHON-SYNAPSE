# M30 · Periodontitis

## Entegrasyon

- Kimlik `periodontitis`, organ `teeth`, grup **Ağız ve dişler**. Giriş `models/periodontitis/index.html`. Gömülü kullanım `/v2/models/periodontitis/index.html?inline=1`. İngilizce için `&lang=en` eklenebilir. Bağımsız sayfadaki dil düğmesi iki yönlü çalışır.
- Odak, alt ikinci küçük azı dişinin boynunda, kesitin sağındaki mine-sement sınırı (CEJ). Atlas bağlantısı erkek referansındaki `FJ1257` dişini açar. Etkileşimli modelin geometrisi özgün olarak üretilmiştir. Bu kimlik yalnızca bağlam bağlantısıdır.
- `player.js`, `scene.js` ve `model.css` sırasıyla ortak `../comparison/player.js` içindeki `startComparison`, `../comparison/scene.js` içindeki `createPairViewer` ve `../comparison/model.css` dosyasını kullanır. Ortak dizin bu dalda bulunmadığından yerel doğrulama için kopyalandı. Teslim commit’inde yalnızca `models/periodontitis/` bulunur.
- `#plate` üzerinde iki panel aynı ortografik kamera, büyütme ve zamanla çizilir. `#view` seçenekleri `pair`, `ref`, `case`. `#glass` ön mine yüzeyinin saydamlığını, `#labels` panel etiketleri ve işaretçileri, `#color` doku rengini ayarlar. `#structure` ve `#phases` seçimi oynatmayı ilgili karede durdurur.
- `#timeline` 0–1000 değerini 18 saniyeye eşler. `#play`, `#restart`, `#time`, `.viewer[data-t][data-focus]` ortak oynatıcıya bağlıdır. Azaltılmış harekette ilk kare bekler. Olağan oynatım son karede durur. Sürükleme döndürür ve düşey kaydırır. Büyütülmüş görünümde yatay sürükleme kaydırır, Shift ile sürükleme döndürür. Tekerlek veya iki parmakla büyütme ve Home ile sıfırlama desteklenir.
- Etiketsiz çekim için `?blind=1`, gri tonlu çekim için `?blind=1&mono=1` kullanılır. `.viewer[data-t]` hazır olduktan sonra örnek son kare çağrısı aşağıdadır.

```js
window.dispatchEvent(new CustomEvent('vitruvian-frame', {detail: {t: 1}}))
```

## Kesit ve zamanlama

Tek köklü, tek kanallı alt küçük azının yanak-dil doğrultusundaki boyuna kesitinde kron üstte, kök ucu alttadır. Görüntünün sağı seçilmiş lokal lezyon alanıdır. Anatomik hasta tarafı belirtmez. Sağlıklı örnek ve vakanın karşı duvarı korunur. Diş, diş eti, kök yüzeyi, alveol duvarı ve kret katı yüzeylerle, lif ve damarlar eğriler boyunca modellenmiştir. Doku gölgelemesi ve süngerimsi kemik örüntüsü kodla oluşur.

| Süre | Evre | Görsel olay | Evre düğmesinin açtığı kare |
| --- | --- | --- | --- |
| 0–3,60 sn | Sağlıklı doku | İlk 2,43 saniyede senkron yaklaşma tamamlanır. İki kesitte sığ sulkus, yüksek kret ve aynı destek görülür. | 0,00 sn |
| 3,60–8,10 sn | Gingivit | Plak ve şişme belirir. Diş eti kenarı krona doğru yükselirken oluk tabanı ve kret yerinde kalır. | 6,48 sn |
| 8,10–12,24 sn | Ataşman kaybı | Duyarlı birey örneğinde cep tabanı sabit CEJ’nin altına ilerler. Sement açığa çıkar, kret henüz değişmez. | 11,52 sn |
| 12,24–18,00 sn | Kemik kaybı | Kök yanındaki kret alçalır, bağ liflerinin uzandığı alan daralır ve cep derinleşir. Son durum 17,19 saniyeden itibaren korunur. | 17,28 sn |

Evre düğmeleri duraklatılmış durumda değişimin görülebileceği kareyi açar. `narrative.js` içinde otomatik odak ve seçili yapı zamanları ayrı tanımlıdır.

| Yapı anahtarı | Türkçe | English | Seçim zamanı |
| --- | --- | --- | --- |
| `cej` | Mine-sement sınırı | Cementoenamel junction | 1,80 sn |
| `sulcus` | Diş eti oluğu | Gingival sulcus | 3,132 sn |
| `gingiva` | Diş eti | Gingiva | 6,48 sn |
| `attachment` | Ataşman, birleşim epiteli | Attachment, junctional epithelium | 10,08 sn |
| `cementum` | Sement | Cementum | 10,98 sn |
| `pocket` | Periodontal cep | Periodontal pocket | 13,86 sn |
| `ligament` | Periodontal bağ | Periodontal ligament | 15,57 sn |
| `bone` | Alveol kemiği ve kret | Alveolar bone and crest | 18,00 sn |

## Klinik kapsam ve kaynaklar

Bu eğitim örneği, gingivitin her bireyde ilerlemediğini TR/EN anlatımında açıklar. Dört bölüm anlatım sırasını verir. Gerçekte doku kaybı süreçleri örtüşebilir. Modeldeki zaman ve mesafeler klinik evreleme ya da ölçüm amacı taşımaz. Görünürlüğü artırmak için ince tabakalar, lifler, sulkus ve cep genişliği büyütüldü. Pulpal damarlar, plak, kılcal dallar ve trabeküler doku temsili olarak gösterilir. Mikroskopik hücre hareketi modellenmedi. Hasta görüntüsü veya ölçüm verisi kullanılmadı.

- [NIDCR, Periodontal (Gum) Disease](https://www.nidcr.nih.gov/health-info/gum-disease) plak, şişme ve destek dokusu kaybı için klinik dayanak sağlar.
- [ISP, Good clinical practice recommendations for gum care](https://pmc.ncbi.nlm.nih.gov/articles/PMC9979817/) sondalama derinliği ile CEJ’ye göre ataşman düzeyinin ayrımını destekler.
- [MSD Manual, Periodontitis](https://www.msdmanuals.com/professional/dental-disorders/periodontal-disorders/periodontitis) ilerleme farklılıklarını, cep oluşumunu ve kemik yıkımını açıklar.
- [NCBI Bookshelf, Histology, Periodontium](https://www.ncbi.nlm.nih.gov/books/NBK570604/) diş eti, sement, ligament ve alveol kemiğinin komşuluklarını ve liflerin yönlerini açıklar.
- [Cleghorn ve arkadaşları, alt ikinci küçük azı kökü ve kanal morfolojisi](https://pubmed.ncbi.nlm.nih.gov/17931927/) tek köklü ve tek kanallı örnek seçimini destekler. Diğer kök ve kanal varyantları gösterilmez.
- [DSÖ, Oral health](https://www.who.int/news-room/fact-sheets/detail/oral-health) periodontal hastalığın toplumsal yükü için genel kaynaktır.

Görsel, ağ modeli veya hazır doku aktarılmadı. Three.js MIT lisanslıdır. Ortak oynatıcının Space Grotesk ve JetBrains Mono yazı tipleri SIL Open Font License 1.1 kapsamındadır. Lisans metinleri proje bağımlılıklarının `LICENSE` dosyalarındadır.

## Yerel doğrulama

Kanıtlar bu çalışma ağacındaki `.qa/periodontitis/` dizinindedir. Testler yalnızca bu girişle ve yerel Chrome ile çalıştırıldı. Genel katalog, merkezî paket ve video çalışması kapsam dışındadır.

- `geometry.json` iki örneği 201 zaman noktasında karşılaştırır. Yaklaşma tamamlandığında CEJ konumu ile dişin dönüşüm matrisi sabit kaldı. Şişme boyunca ataşman düzeyi ve kret değişmedi. Ataşman kaybı kret kaybından önce başladı. Görünür lif grupları referansta 60, son vakada 43 oldu. Bu sayılar çizim öğelerini sayar. Örneklenmiş ağlarda koordinatlar, normaller ve dizin sınırları kontrol edildi.
- `playback.json` masaüstü 1320 × 920 ve dokunmatik telefon emülasyonu 390 × 844 için dört ayrı duraklatma, sürdürme, 18. saniyede bekleme ve başa alma kaydı içerir. `desktop-stop.png`, `phone-stop.png`, `desktop-pause-0.png` ile `desktop-pause-3.png` ve telefon karşılıkları oynatma sırasında alındı.
- `controls.json` sekiz yapı, dört evre, TR/EN, panel seçimi, klavye, işaretlenen dokuya tıklama, saydamlık, etiket, gri ton, kamera, yakınlaştırma ve azaltılmış hareket kontrollerini içerir. Örnekler `desktop-tr.png`, `desktop-en.png`, `phone-tr.png`, `phone-en.png`, `phone-single.png`.
- Aynı açıdaki etiketsiz seri `healthy.png`, `gingivitis.png`, `attachment.png`, `final.png`. Gri tonlu seride dosya adları `gray-` ile başlar. Teknik ve görsel inceleme yapıldı. Hastalık adını bilmeyen bağımsız bir insana gösterim yapılmadı.
- `layouts.json` 320–1920 piksel arasında 11 genişlikte yatay taşma olmadığını kaydeder. Hallmark statik HTML/CSS kontrolü temizdir. Hallmark’ın kendi görüntüleme testi için Puppeteer mevcut değildi. Görüntüler Playwright ile yerel Chrome’dan alındı.
- `build.json` Vite ile `configFile:false` ve `base:'./'` kullanılarak alınan tek girişli derlemeyi, `standalone.json` bağımsız çıktının açıldığını doğrular. Vite, Three.js dahil küçültülmüş tek JS parçası 532.850 bayt olduğu için 500 kB uyarısı verdi. Ortak derleme ayarları değiştirilmedi.
