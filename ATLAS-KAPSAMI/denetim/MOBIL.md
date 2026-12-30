# Telefon ve tablet için Vitruvian

[Anatomi denetimi](README.md) · [Derleme betiği](../../scripts/build-portable.mjs) · [Dokunmatik denetim](../../scripts/review-portable.mjs)

## Yerel paket

Node.js 24 ile proje kökünde `npm ci` çalıştır. Testlerde Chrome veya Playwright Chromium kullanılır.

| Komut | Hedef | Boyut | İçerik |
|---|---|---:|---|
| `npm run build:site` | `dist/` | 178,08 MB | Türkçe ve İngilizce arayüzler aynı geometri, görsel, video ve yazı tipi dosyalarını paylaşır. |
| `npm run build:portable` | `dist-app/` | 30,47 MB | Her iki vücudun genel görünümü, bölge çalışmaları, sınamalar ve etkileşimli vaka modelleri yereldir. Ayrıntılı sistemler ve sessiz kayıtlar gerektiğinde indirilir. |
| `npm run build:portable:offline` | `dist-app/` | 152,55 MB | Tüm 3B katmanlar ve sessiz kayıtlar pakettedir. |

[M73–M78](M73-M78.md) ile 113 vaka ve 565 aşama bulunuyor. Web paketi 178.078.532 bayt, hafif paket 30.474.809 bayt ve çevrimdışı paket 152.547.895 bayt oldu. Web ve çevrimdışı paketler 142.422 bayt, hafif paket 142.427 bayt büyüdü. Web ve çevrimdışı paketlerde toplam 93.731.291 bayt tutan 84 video var. Hafif pakette video yok. Yeni modeller etkileşimli 3B geometriyle çalışıyor. Paket boyutu ilk açılışta indirilen veri miktarından farklıdır.

[M67–M72](M67-M72.md) ile toplam 107 vaka ve 535 aşama var. Web paketi 177.936.110 bayt, hafif paket 30.332.382 bayt, çevrimdışı paket 152.405.473 bayt oldu. Üç paketin her biri önceki sürüme göre 137.121 bayt büyüdü. Altı yeni model kodla üretiliyor. Web ve çevrimdışı paketlerdeki 84 video toplam 93.731.291 bayt. Hafif paket video içermiyor. Bu değerler kurulum boyutudur. İlk sayfa açılışında aktarılan veri, seçilen modele ve önbelleğe göre değişir.

[M61–M66](M61-M66.md) eklendiğinde 101 vakalık web önizlemesi 177.798.989 bayta, hafif paket 30.195.261 bayta ve çevrimdışı paket 152.268.352 bayta ulaştı. Web paketinde artış 125.611 bayt, iki uygulama paketinde 125.605 bayt oldu. Altı yeni mekanizma mevcut anatomik veriler ve kodla çalışıyor. Web ve çevrimdışı pakette 84 kayıt toplam 93.731.291 bayt yer kaplıyor. Hafif pakete video eklenmedi.

[M55–M60](M55-M60.md) ile 95 vakalık web önizlemesi 177.673.378 bayt, hafif paket 30.069.656 bayt ve çevrimdışı paket 152.142.747 bayt oldu. Her pakette artış 127.835 bayt. Yeni video eklenmedi. Altı sahne iki dilde aynı 3B verileri kullanıyor. Bu ölçüler paketlerin diskteki boyutunu gösterir.

[M49–M54](M49-M54.md) ile 89 vakalık web önizlemesi 177.545.543 bayt, hafif paket 29.941.821 bayt, çevrimdışı paket 152.014.912 bayt oldu. Her pakette artış 125.989 bayt. Altı yeni model aynı anatomi dosyalarını kullanıyor ve gerektiğinde yükleniyor. Yeni video eklenmedi. Bu ölçüler diskteki toplam boyutu gösterir. İlk açılışta indirilen veri bağlantı ve önbelleğe göre değişir.

[İlk 81 modele](MEKANIZMA-81.md) [iki yeni vaka](M47-M48.md) eklenince web sürümü 177.419.554 bayt, hafif paket 29.815.832 bayt, çevrimdışı paket 151.888.923 bayt oldu. 76 vakanın denetimi ve iki yeni sahne sonrasında hafif paket önceki 29.773.499 baytlık ölçüme göre 42.333 bayt büyüdü. İki dil aynı modelleri kullanıyor. Web ve çevrimdışı paketlerdeki 84 kayıt 93.731.291 bayt tutuyor.

Taşınabilir derlemeler aynı klasöre yazılır. Son çalıştırılan komut hangi sürümün orada kalacağını belirler. Her derlemeden sonra `npm run test:portable` çalıştır. Tam çevrimdışı pakette boyut sınırı yoktur. Derleyici kayıtların SHA-256 özetlerini `portable.json` içine yazar. Test paket boyutunu bildirir, her kaydın değişmeden kopyalandığını sınar ve eksik ya da fazladan kayıt bulursa durur. Hafif sürümde 32 MB kontrolü ve videoların gerektiğinde yüklenmesi korunur.

Önceki iki dilli web derlemesi 293,1 MB, tam yerel paket 180,8 MB idi. Önceki Pages önizlemesinde eski derleme dosyalarıyla birlikte 311,0 MB vardı. Boyutlar dizindeki dosyaların bayt toplamıdır (1 MB = 1.000.000 bayt). Web sayfası açıldığında yalnızca istenen içerik aktarılır. Telefonda uygulamanın kaplayacağı alanı ve çalışan uygulamanın bellek kullanımını ayrıca ölçmek gerekir.

İlk sürümde [81 anatomik model ve üç ek görünüm](REFERANS-81.md) yerleşik yüzeylerden yararlanır. İki dil aynı vaka verisini paylaşır. [On olgunun beşer aşamalı mekanizması](MEKANIZMA-10.md) eklendikten sonra web paketi 177.024.652 bayt, hafif paket 29.420.930 bayt, çevrimdışı paket 151.494.021 bayt oldu. Web ve çevrimdışı paketlere 143.040’ar bayt eklendi. Hafif paketteki 28 anatomi dosyası kayıpsız sıkıştırmayla 9.946.603 bayttan 7.364.280 bayta indi. Açılmış veriler kaynaklarla bayt bayt karşılaştırıldı. Böylece hafif paket 31.860.213 bayttan 2.439.283 bayt küçüldü. 84 kaydın toplamı değişmedi ve 93.731.291 bayt kaldı. Web ve çevrimdışı kopyaların SHA-256 değerleri eşleşti.

[İlk altı vaka](ILK-ALTI.md) eklenince hafif paket 31,2 MB’tan 31,5 MB’a, tam çevrimdışı paket 105,2 MB’tan 109,3 MB’a çıktı. Altı sessiz kaydın toplamı 3,75 MB. Aşağıdaki süre ölçümleri 16c4518 sürümüne aittir.

[İkinci grupta](IKINCI-GRUP.md) altı kayıt 7,29 MB yer kaplıyor. Hafif pakette iki dilde aynı içeriğe sahip, bağımsız kitaplık dosyaları ortak kullanılıyor. Tam çevrimdışı pakette ayrıca 25 katman, yerel bölge dosyalarında bulunan yüzeyleri tekrar kullanıyor. Üretim betiği bu katmanların açılmış verisini kaynakla bayt bayt karşılaştırıyor. Kazanç 8.083.480 bayt. Tam paketi taşırken `dist-app/` dizinini bir bütün olarak kopyala. Bölge dosyalarının silinmesi bunlara bağlı gövde katmanlarının açılmasını engeller.

[Üçüncü grupta](UCUNCU-GRUP.md) altı kayıt toplam 3,70 MB. Tam pakette geometri verileri artık sıkıştırmadan önce konum, yüzey normali, gölgeleme ve üçgen indislerine göre gruplanabiliyor. [Paketleyici](../../scripts/mesh-streams.mjs) yalnızca daha küçük çıkan ve açıldığında kaynakla birebir eşleşen dosyalara bu düzeni uyguluyor. 52 dosyada 2.835.753 bayt daha kazanıldı. Web ve hafif paketin geometri dosyaları aynı kaldı.

[Dördüncü grupta](DORDUNCU-GRUP.md) altı sahne eklendi. İki taşınabilir sürümde de vücut katalogları `catalog.bin` içinde gzip ile saklanıyor. Web, `index.json` kullanmaya devam ediyor. İki katalog toplam 1.119.274 bayt küçüldü. `npm run test:portable` açılan veriyi kaynakla karşılaştırıyor ve ön yükleme yolunu denetliyor.

[M25 modelinde](M25.md) etkileşimli iki örnek ortak hücre geometrisini kullanır. O tarihteki 1.338.773 baytlık kayıt hafif pakete dahil edilmedi. O sürümün çevrimdışı paketi 109.672.959 bayttı.

### 25 modelde anatomik ayrıntılar

[Yeni sahneler ve sınırları](GERCEKLIK-25.md) her vakanın bağlantısını ve kaynaklarını içerir. 25 kayıt 29.869.507 bayttan 30.573.859 bayta çıktı. Toplam 84 kaydın boyutu 93.731.291 bayt. Web paketinde iki dilin aynı içerik ve bağımlılıklara sahip kod ve stil dosyaları ortak kullanılıyor. Bu sürümde 127 dosyada 6.551.710 bayt tasarruf edildi. Görseller ve video kareleri bu işlemden etkilenmiyor.

25 animasyonun yenilendiği sürümde web paketi 176.724.175 bayt, hafif paket 31.704.190 bayt ve çevrimdışı paket 151.193.536 bayt. Referans beyin ve femur geometrileri etkileşimli modellerle birlikte gelir. Atlasın sessiz kayıtları hafif pakette hâlâ istek üzerine indirilir. Telefon ve tablet kontrolleri Chrome emülasyonunda yapıldı. Fiziksel cihaz, Safari ve uygulama mağazası paket boyutu ayrıca doğrulanmalı.

### Önceki sürümde 81 vakada anatomik inceleme

[İnceleme tablosu](ANATOMI-81.md) her vakada kontrol edilen yapıyı ve ilgili kaynağı gösterir. 26 vakada 28 yeni video var. Üç vakada yalnız etiket veya isteğe bağlı katman değişti. Eski ve yeni kayıtlar arasında 7.486.684 bayt fark var. 84 kayıt toplam 93.026.939 bayt tutuyor. Bu videolar 26.642.137 baytlık hafif pakete dahil edilmez. Web derlemesi 173.516.217 bayt. Daha önce indirilen sürümler için yeni paketle birlikte güncel kayıt dizinini kullan.

### İlk 76 vakanın kayıtları

[Kalite denetimi](KAYIT-76.md) sonucunda 27 kayıt yeniden üretildi. Web derlemesi 166.010.943 bayt, tam paket 137.925.321 bayt oldu. 84 video toplam 85.540.255 bayt tutuyor. Videoları ihtiyaç anında alan hafif sürüm 26.627.012 bayt olarak kaldı. Karşılaştırma sayfası dahil önizleme dizini 167.796.727 bayt. Adresleri yenilenen kayıtlara erişmek için güncel hafif paketi kullan.

### Önceki sürümde M42–M46 için VP9 RGB dağıtımı

[Beş kayıtta kalite karşılaştırması](M42-M46.md) sonucunda panik bozukluğu, meme karsinomu ve influenza için CRF 46 seçildi. Kolorektal adenokarsinom ile viral gastroenteritte ince yüzey ayrıntılarını korumak için CRF 40 kullanıldı. Kaynaklar Git geçmişindedir. Etkileşimli modeller ve diğer 79 kaydın içerikleri değişmedi.

| Ölçüm | Önce, bayt | Sonra, bayt |
|---|---:|---:|
| Beş sessiz kayıt | 266.048.310 | 13.702.946 |
| 84 sessiz kayıt | 323.880.824 | 71.535.460 |
| Web derlemesi | 404.351.512 | 152.006.148 |
| Hafif paket | 26.627.012 | 26.627.012 |
| Tam çevrimdışı paket | 376.265.890 | 123.920.526 |
| Karşılaştırma sayfası dahil yayımlanan anatomi dizini | 406.137.171 | 153.791.932 |

Tam paketteki kazanç 252.345.364 bayt (%67,07). Yayımlanan dizin, web derlemesine ek olarak bağımsız kolorektal karşılaştırmayı içerir. Bu değerler ilk açılıştaki ağ trafiğini veya Git geçmişinin boyutunu göstermez. Önceki video adresleri derleme ile değiştiğinden eski hafif paketler için güncel derlemeyi kullan.

Her iki mobil paketi yeniden derledik. Yeni beş dosyanın SHA-256 değerleri kaynak dizininde, web çıktısında, yayımlanan dizinde ve tam çevrimdışı pakette aynı. Diğer 79 kaydın paket içindeki adları ve özetleri önceki sürümle eşleşiyor. Chrome’da 84 videonun oynatma, ileri sarma ve bitiş kontrolüyle beş vakaya yönelik 22 masaüstü ve telefon görünümü testi geçti. [Yayından](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/actions/runs/50648942934) sonra WebGL kapalıyken beş video da 19. saniyeye kadar otomatik oynadı. Testler fiziksel cihazlarda tekrarlanmadı.

### İlk M42–M46 derlemesi ve kayıpsız kaynaklar

[Son beş vaka](M42-M46.md) ile bütün modeller ve kayıtlar çevrimdışı pakette. Boyutlar iki dil birlikte ölçüldü. Aşağıdaki değerler derleme dizinlerinin toplamıdır. Sayfa açılışındaki ağ trafiği ve telefon belleği farklı ölçümlerdir.

| Çıktı | M36–M41 sonu, bayt | M42–M46 sonu, bayt | Artış, bayt |
|---|---:|---:|---:|
| Web | 137.845.801 | 404.351.512 | 266.505.711 |
| Hafif paket | 26.368.336 | 26.627.012 | 258.676 |
| Tam çevrimdışı paket | 109.950.977 | 376.265.890 | 266.314.913 |

Beş kayıpsız video toplam 266.048.310 bayt. Önceki 79 kaydın içeriği aynen kaldı. Tam paketin 84 kaydı 323.880.824 bayt tutuyor. Bu pakette 110 MB tavanı kaldırıldı. Yeni kayıtlar için [üretim betiği](../../scripts/record-comparison.mjs) orijinal ve çözülmüş her karede RGB değerlerini karşılaştırır. Eski kayıplı kayıtların önceki sürümleri aşağıda belgelenmiştir.

Hafif pakete video eklenmedi. Etkileşimli sahnede video indirilmediği [oynatma testinde](../../tests/browser/inlinePlayback.ts) kontrol edildi. Kullanıcı kaydı açtığında veya WebGL kullanılamadığında seçili video indirilir. Yavaş bağlantılarda bu işlem zaman alabilir. Yeni videolar VP9 RGB destekleyen bir oynatıcı gerektirir.

Her iki pakette dokunma, dil seçimi ve katman yükleme denetlendi. Çevrimdışı modda 26 örnek model dış bağlantılar kapalıyken Türkçe ve İngilizce açıldı. Yeni beş modelin son evre seçimi de denendi. Önceki sayılar aşağıda sürüm geçmişi için korunuyor.

### M36–M41 ile paket boyutu

[Altı sahnenin](M36-M41.md) sessiz kayıtları toplam 6.469.438 bayt. Web dizini 137.845.801 bayt, hafif paket 26.368.336 bayt ve tam paket 109.950.977 bayt. Önceki sekizli gruba göre hafif paket 709.386 bayt küçüldü. Tam paket 501.331 bayt büyüdü. Bu aşamada kullanılan 110 MB eşiği M42–M46 ile kaldırıldı.

- Yüzey normalleri için [üçgenlerden kestirim](../../src/systems/meshPrediction.ts) ve gerçek değerle aradaki fark birlikte saklanıyor. Orijinal baytlar geri alınabiliyor. Önizleme katmanları hızlı yolda kaldı. Denenen 87 dosyanın 57’sinde VMS4, ikisinde VMS3, 26’sında VMS2, ikisinde VLS1 kullanıldı. Aynı varlıklarda 5.258.297 bayt kazanç ölçüldü.
- En büyük kas katmanı 6.959.661 bayttan 6.152.080 bayta indi. Yerel Node.js ölçümünde dosya açma ve geometri çözme süresinin yedi çalışmadaki ortancası WebAssembly ile 110 ms’den 229 ms’ye, JavaScript ile 297 ms’den 390 ms’ye çıktı. Bu süreler telefon performansını göstermez. [Arka plan işlemi](../../src/systems/backgroundMesh.ts) büyük dosyaların çözülmesini arayüzden ayırıyor. Chrome’da işlem engellendiğinde de aynı kas görüntüsü elde edildi.
- [Ortak dosyalar](../../scripts/portable-assets.mjs) için iki dilin bağımlılıkları ve içerikleri karşılaştırılıyor. Gerçek içe aktarma yolları dışında metinler korunuyor. Son iyileştirmeyle 18 ek dosya paylaşıldı ve 459.935 bayt daha kazanıldı. Beş ek görselin kayıpsız dönüşümünde saydamlık dahil piksel değerleri karşılaştırıldı. Video kalitesi ve süresi değiştirilmedi.
- Hafif ve tam paket telefon ve tablet boyutlarında denendi. Dış bağlantılar kapalıyken 390 × 844 görünümde 21 örnek Türkçe ve İngilizce açıldı. M36–M41 için son evre seçimi kontrol edildi.

### M28–M35 ile paket boyutu

[M28–M35](M28-M35.md) kayıtları birlikte 6.400.010 bayt. Web dizini 130.893.405 bayt, hafif paket 27.077.722 bayt, tam paket 109.449.646 bayt. Bu sürümde tam paketin 110.000.000 bayt sınırına 550.354 bayt kalmıştı.

[Geometri paketleyici](../../scripts/mesh-streams.mjs) üçgen indislerini meshoptimizer ile kodlayıp her üçgen için iki bit ayırarak ilk köşenin konumunu saklıyor. Bu düzen daha küçük olduğunda seçiliyor. 87 yerel geometri dosyasının 83’ünde kullanıldı. Kodlama değişikliği aynı varlıklarda tam pakette 5.531.348, hafif pakette 1.291.017 bayt kazandırdı. Her iki çözücüde de açılan baytlar kaynakla karşılaştırıldı. Paket dağıtımında meshoptimizer MIT bildirimi bulunur.

Maliyet, en büyük kas katmanında daha uzun çözme süresi. Yerel ölçümde açma süresi önceki 70 ms’den WebAssembly ile 117 ms’ye, JavaScript yedeğinde 272 ms’ye çıktı. Bu süreler dosya açma ve geometri çözmeyi kapsıyor. Telefonun ilk ekran açılışını ölçmek için ayrıca fiziksel cihaz deneyi gerekiyor.

Her iki paketin dokunma, dil ve veri yükleme kontrolleri geçti. Tam pakette dış bağlantılar engellendiğinde 390 × 844 görünümünde sekiz yeni vaka ve yedi eski örnek iki dilde açıldı. Yeni modellerin son evre seçimi de sınandı.

### M27 ile paket boyutu

[B12 emilim modeli](M27.md) eklendiğinde tam paket 108.011.078 bayta çıktı. Önceki sürüme göre fark 725.888 bayt. Yeni sessiz kayıt 667.108 bayt ve yalnızca web ile tam pakette bulunuyor. Hafif pakette kayıt seçilince indirilir. O sürümdeki 110 MB eşiğine 1.988.922 bayt kalmıştı. Bu sayı ilk yüklemede indirilen veri miktarını göstermez.

Telefon ve tablet emülasyonunda iki paket de denetlendi. Ağ erişimi kapatıldığında M27 dahil yedi örnek her iki dilde yerel dosyalardan açıldı. Web sürümündeki 65 kayıtta oynatma, sona atlama ve bitiş olayı kontrol edildi.

### M26 ile paket boyutu

[P12 paketleme değişikliği](../../scripts/portable-assets.mjs) ile önce M25 sürümü yeniden derlendi. Çevrimdışı paket 106.561.105 bayta düştü. [M26 Hashimoto sahnesi](M26.md) eklenince 107.285.190 bayt oldu. Dönemin 110 MB hedefinde 2.714.810 bayt kalmıştı. Bu boyutlar paket dizininin toplamıdır.

- İki dilde aynı olan yerel betik ve stiller ortak kopyayı kullanır. Betiğin statik bağımlılıkları da aynı olmalıdır. Dil farkı, dinamik bağımlılık, çevrim veya modül adresine bağlı kod varsa her iki kopya korunur. Kendi içinde bağlantı barındıran stiller ayrıdır.
- Paketlemede Sharp 11 opak PNG dosyasını daha küçük kayıpsız WebP dosyalarına çevirdi. Çözülmüş RGBA değerleri karşılaştırıldı. Kazanç 1.597.315 bayt oldu. Saydamlık, farklı renk profili veya piksel farkı varsa PNG dosyası korunur. Uygulama çalışırken Sharp gerekmez.
- Yerel 26 önizlemeden 24’ü daha küçük boyutta aynı geometriyi saklıyor. Kazanç 454.986 bayt oldu. [İki çözücüyle yapılan sınama](../../tests/portablePreviews.test.ts) açılan verinin kaynakla eşleşmesini kontrol ediyor. Uzaktan istenen katmanların adı ve verisi değişmedi.
- M26 öncesindeki 63 video olduğu gibi korundu. Yeni sessiz kayıt 619.043 bayt. [Taşınabilir dosya testleri](../../tests/portableAssets.test.ts) görüntü eşliğini ve dile bağlı modüllerin ayrı kalmasını sınar.

Web derlemesinin ardından `npm run test:recordings` komutu tüm sessiz kayıtları Chrome’da açar. Her kayıtta oynatmayı başlatır, sona yakın bir noktaya gider ve oynatıcının bitiş olayını bekler. Çevrimdışı paket için `npm run test:recordings -- dist-app` kullan. Bu testin çalışması için tüm kayıtların yerel dizinde olması gerekir.

## Ayrıntı ve depolama

- Gövde açıldığında önce iskelet ve ana organlar, ardından kalan görünür sistemler gelir. Bu iki dosyanın toplamı erkek modelinde 5,30 MB, kadın modelinde 1,13 MB. Genel görünümde üçgen sayısı azaltılmıştır. Bir sistemi tek başına açmak veya bir yapı seçmek ilgili sistemin özgün paketini yükler. **Tam ayrıntı** kalan açık katmanları yükler. Düğmede yazan boyut, önbelleğe bakılmadan hesaplanan dosya toplamıdır.
- Bölge çalışmalarında önce modelin sabit görüntüsü gösterilir. Büyük bölgelerde etkileşimli önizleme bunu izler. Yapı seçimi ve sınama özgün modeli bekler. Açık sekmede doğrulanmış bölge paketleri için 4 MiB bellek ayrılır. Üç kalp karşılaştırması aynı paketi paylaşır. Dokunmatik aygıtlarda ayrıntılı sistemler sırayla açılır ve kapatılan katmanların çizim kaynakları bırakılır.
- Hafif paketin uzak dizini varsayılan olarak [anatomi önizlemesine](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/) işaret eder. Yeni dağıtımlar için web derlemesini sürüme özel bir HTTPS dizininde yayımla ve taşınabilir paketi derlerken `VITRUVIAN_MEDIA_BASE` değerini o dizine ayarla. Dizin, uygulama kökeninden dosya alımına ve video oynatımına izin vermeli. Önceki uygulama sürümlerinin ihtiyaç duyduğu dosyaları sunucuda koru.
- Yalnızca hafif pakette, uzak 3B katmanın boyutu ve SHA-256 özeti kontrol edilir. Doğrulama için Web Crypto destekli güvenli bir uygulama kökeni gerekir. En son kullanılan sıkıştırılmış katmanların IndexedDB içindeki toplamı 16 MiB ile sınırlıdır. **Sistemler ve arama → İndirilen katmanları sil** bunları temizler. Bu sınır tarayıcının kendi medya önbelleğini veya veritabanı ek yükünü kapsamaz. Depolama kullanılamıyorsa model ağ üzerinden açılır.
- Sessiz kayıtlar kullanıcı oynatmayı seçtiğinde yüklenir. İlk 38 kaydın 25’i aynı çözünürlük ve süreyle yeniden kodlandı. Toplam boyut 70,2 MB’tan 27,9 MB’a indi. Kayıplı kodlama ince gölgeleri yumuşatabilir. Özgün kayıtlar `779ee7b` sürümünde bulunur. [Kalite kontrol betiğini](../../scripts/optimize-clips.mjs) özgün kayıtlar üzerinde çalıştır. `FFMPEG_PATH` ile libx264, libvpx-vp9 ve libvmaf içeren FFmpeg uygulamasının yolunu belirt. Betik sonuçları `.qa/optimized-clips/` altına yazar.
- WebGL 2 gerekir. Yerleşik gzip akışı yoksa paket içindeki çözücü kullanılır. Yeni modeller eklendiğinde `npm run pack:anatomy` sonrasında `npm run build:site`, `npm run pack:posters` ve tekrar `npm run build:site` çalıştırarak bekleme görsellerini güncelle.

## Yükleme ölçümü

`npm run measure:anatomy -- --body` komutu Chrome’da 390 × 844 piksel telefon emülasyonu kullanır. Yerel üretim derlemelerinde 120 ms gecikme, 400.000 bayt/sn indirme hızı ve her rota için temiz bir tarayıcı bağlamıyla yapılan tek karşılaştırmanın sonuçları aşağıdadır. Süreler sayfayı açtıktan sonra geçen saniyedir.

| Görünüm | Önceki ilk 3B çizim | Yeni sabit görüntü | Yeni ilk 3B çizim | Önceki tam ayrıntı | Yeni tam ayrıntı |
|---|---:|---:|---:|---:|---:|
| Göz | 2,85 | 1,03 | 2,52 | 3,31 | 3,04 |
| Koroner damarlar | 2,68 | 0,57 | 2,49 | 3,27 | 3,02 |
| Pelvis | 3,25 | 0,64 | 2,72 | 3,25 | 2,72 |

Gövde sayfasında ilk sabit görüntü 0,78 saniyede, ilk 3B çizim 4,06 saniyede, genel görünümün tamamı 15,86 saniyede hazırdı. Tam ayrıntı ayrıca seçilir. Sayfanın ilk aktarımı 23.202.498 bayttan 5.955.581 bayta düştü. Yerel sunucunun 600 saniyelik önbellek süresi içinde ikinci açılışta 0 bayt aktarıldı. Süreler gerçek bağlantıda, cihazda ve tarayıcının saklayabildiği veriye göre değişir.

## Canlı önizleme

[Pages sürümünde](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=16c4518#anatomi) hız sınırı koymadan yaptığımız tek telefon emülasyonu denemesinde gövdenin ilk 3B çizimi 1,27 saniye, genel görünümün tamamı 2,36 saniye sürdü. Aynı sayfa ikinci kez 0,77 saniyede hazırdı. Göz modelinin tam çözünürlüğü ilk açılışta 2,29 saniye, ikinci açılışta 0,45 saniye sürdü. Bu değerler o denemenin bağlantısını ve makinesini yansıtır.

Hafif paket yerel sunucuda açıldı. Canlı medya dizininden 237.456 baytlık kalp katmanı alındı, özeti doğrulandı ve dış ağ kapatıldığında aynı katman yeniden açıldı. İndirilen katmanları temizledikten sonra depodaki veri ve dizin sayısı sıfıra düştü. Mitral kapak kaydı canlı sunucudan bölüm bölüm alınarak oynatıldı.

## Kapsam

| Akış | Doğrulama |
|---|---|
| Tablet | 820 × 1180 ve 1180 × 820. Korneayı gösterme, iki parmakla büyütme, tek parmakla döndürme, cihaz yönünü değiştirme, sınama moduna geçiş ve mitral karşılaştırma. |
| Telefon | 844 × 390 ve 390 × 844. İngilizce diz incelemesi, kalp katmanı, vaka içinde normal kapak ve sessiz kayıt. Yerleşik gzip akışı kapatılarak ikinci yol da denendi. Hafif pakette bozuk katman, eksik video ve yeniden deneme akışları yerel test dosyalarıyla sınandı. |
| İnternet gerektiren işlemler | Buluttaki sağlık asistanı, giriş, hesap eşitleme ve harici kaynak bağlantıları. Bu hizmetler yerel içerik testinin dışında. |

Görüntüler `.qa/portable/` altında üretilir. Tarayıcı emülasyonu gerçek bir iPad, iPhone veya Android cihazının grafik sürücüsünü, ısınmasını ya da bellek sınırını ölçmez.

## Uygulamaya geçiş

1. [Capacitor kurulumunda](https://capacitorjs.com/docs/getting-started) web içeriği için [webDir](https://capacitorjs.com/docs/config) değerini `dist-app` seç. Yerel uygulama sunucusu iki dilin alt dizinlerini, göreli model yollarını ve medya isteklerini sunabilmeli. HTML dosyasını doğrudan dosya yöneticisinden açmak bu ortamı sağlamaz.
2. iOS ve Android için uygulama kimliği, imza, yetki ve kimlik doğrulama dönüş bağlantılarını ayrı yapılandır. API tarafında izin verilen uygulama kökenlerini denetle. Gizli anahtarları uygulama paketine ekleme.
3. Cihazlarda uçak modunda soğuk başlatmayı, en ağır katmanları arka arkaya açıp kapatmayı, ekran yönünü, çentik ve sistem çubuklarını, videoları ve uygulama arka plandan döndüğünde 3B görünümün korunmasını sına. Ağa yeniden bağlanınca oturum ve senkronizasyon akışlarını ayrıca kontrol et.
