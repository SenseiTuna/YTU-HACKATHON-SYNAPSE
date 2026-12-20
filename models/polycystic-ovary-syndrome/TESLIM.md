# M33 · Polikistik over sendromu

Tek bir anovulatuvar döngü, ovülasyonun gerçekleştiği bir referansla karşılaştırılır. İki kesit farklı döngülere aittir. Bunlar bir kişinin sağ ve sol overlerini temsil etmez. Her ikisinde hilus ve damar girişi alt solda kalır. Uzun eksen boyunca aynı açı, büyütme ve zaman kullanılır.

## Atlas bağlantısı

- Model kimliği `polycystic-ovary-syndrome`, giriş `models/polycystic-ovary-syndrome/index.html`. UÇEP 259, ICD-11 5A80.1.
- Görsel odak `ovaries`, bölge `pelvis-female`. Katalogdaki `adipose` ilişkisi metabolik bağlamdır. Bu kesitte yağ dokusu gösterilmez. Anatomi bağlantısı kadın atlasındaki `HRAF0432` (sol over) parçasına gider.
- Bağımlılıklar `../comparison/player.js` içindeki `startComparison`, `../comparison/scene.js` içindeki `createPairViewer` ve `../comparison/model.css`. M33 ekranın düşey sürükleme koordinatını sahnenin yukarı yönlü Y eksenine çevirir.
- Aynı dizindeki `ovary.js` dosyasından `ovary(true)` çağrısı ovülasyonlu kesiti tek başına kurar. Dönen `group`, `targets` ve `update({view:{t},glass,mono})` ortak makro görünümle kullanılabilir. `cycleAt(t,true)` hareketi ve `selectedFollicle` duvar ile oosit kompleksini üretir. Parametre `t` 0 ile 1 arasındadır. `ovary(false)` vaka kesitini kurar.
- `?inline=1`, `?lang=en`, `?mode=ref`, `?mode=case`, `?structure=oocyte` ve `?mono=1` desteklenir. `?blind=1` ile arayüz kapanır ve kare başta bekler. Örnek çağrı `window.dispatchEvent(new CustomEvent('vitruvian-frame',{detail:{t:0.619}}))`. Kare durumu `.viewer` üzerindeki `data-t` ve `data-focus` ile okunur.

## 18 saniyelik anlatım

| Evre | Başlangıç | Referans | Seçilmiş vaka |
| --- | ---: | --- | --- |
| Kesit | 0,000 sn | Korteks, damarlı medulla ve bir grup gelişen folikül | Çok sayıda küçük antral folikül |
| Seçilim | 4,050 sn | Tek baskın folikül yüzeyi kabartır, komşu foliküller geriler | Küçük foliküller farklı hızlarda büyür ve duraklar |
| Ovülasyon | 9,468 sn | Duvar ve over yüzeyindeki açıklıktan oosit çevresindeki hücrelerle çıkar | Yüzey kapalı kalır |
| Sonuç | 13,644 sn | Boşalan duvar katlanır, sarı cisim belirginleşir | Küçük foliküller görülmeye devam eder, sarı cisim oluşmaz |

Yapı seçimi `ovary` için 0, `follicles` için 3,24, `dominant` için 8,874, `oocyte` için 12,474 ve `luteum` için 18 saniyeye gider. Oosit geçişi için 11,142 saniye uygundur. Seçilmiş vakada gelişmeyen yapının karşılığı aynı zamandaki küçük foliküllerdir. Son kare oynatma yeniden başlatılana veya zaman seçilene kadar sabit kalır.

## Anatomi ve sınırlar

Kesitte over yüzeyi ve tunika, korteks, medulla damarları, folikül duvarı, antrum, kümülüs, oosit ve onu çevreleyen hücreler görülür. Folikül duvarı boşaldıktan sonra kıvrılarak sarı cismin kalın duvarına dönüşür. Sıvı ve hücre hareketi, damarlanma, renkler ve geçen süre eğitim amacıyla temsilîdir. Oosit ve çevresindeki hücreler okunabilirlik için büyütüldü. Çıkıştan sonra oosit görüş alanında tutulur. Tuba uterinaya taşınma ve fertilizasyon kapsam dışındadır.

Küçük antral foliküllerin sayısı ve boyutları klinik bir eşik göstermez. Model bir hasta ölçümü veya ultrason kaydı içermez. Morfoloji tek başına PKOS tanısı koydurmaz. PKOS’ta ovülasyon bazı döngülerde gerçekleşebilir. Androjen ve insülin etkileri açıklama panelinde olası etkileşimler olarak ele alınır.

## Kaynaklar ve varlıklar

- Tanı sınırı, ovülasyon düzensizliği ve kist ayrımı için [DSÖ’nün PKOS bilgi notu](https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome) kullanıldı.
- Folikül seçilimi ve metabolik etkileşimler için [Dumesic ve Richards](https://pubmed.ncbi.nlm.nih.gov/23472949/), antral gelişimin değişkenliği için [boylamsal ultrason çalışması](https://pmc.ncbi.nlm.nih.gov/articles/PMC7473602/) incelendi.
- Korteks, damarlar, kümülüs ve luteal duvarın anatomisi için Leeds Üniversitesi’nin [over](https://histology.leeds.ac.uk/home/female/ovary/) ve [over folikülleri](https://histology.leeds.ac.uk/home/female/frs_ovarian_fol/) bölümleri ile [Endotext’in döngü ve ovülasyon bölümü](https://www.ncbi.nlm.nih.gov/books/NBK278951/) kullanıldı.
- Tüm ağlar, yüzey dokusu, gölgelendirme ve hareketler bu çalışma için kodla üretildi. Tıbbi kaynaklardan görsel veya model alınmadı. Three.js ve BufferGeometryUtils MIT lisanslıdır. Ortak oynatıcının kullandığı Space Grotesk ve JetBrains Mono yazı tipleri SIL OFL 1.1 lisanslıdır.

## Yerel doğrulama

Kanıtlar çalışma ağacındaki `.qa/m33/` dizinindedir ve model commit’ine dahil edilmedi. Testler `configFile:false` ile sadece M33 girişinde, 127.0.0.1 üzerinde Vite ve yerel Chrome 159 kullanılarak yapıldı. Telefon kontrolü dokunma emülasyonuyla gerçekleştirildi.

| Kanıt | Gözlem |
| --- | --- |
| `playback.json`, `desktop-final.png`, `mobile-final.png` | 1440 × 960 ve 390 × 844 ekranlarda dört evrenin her birinde duraklatma ve sürdürme, 0:18’de duruş, son odağın korunması ve yeniden başlatma geçti. |
| `controls.json`, `desktop-en.png`, `phone-tr.png` | Her boyutta üç görünümde beş seçimin tamamı, dil değişimi, mekanizma metinleri, evre seçimi, azaltılmış hareket, saydamlık, renk ve etiket anahtarları geçti. Küçük folikül ve serbest oosit telefonda yakınlaştırmadan seçildi. Fare tekerleği, iki parmakla yakınlaştırma, kaydırma ve sıfırlama geçti. |
| `geometry.json` | 1.001 zaman noktasında folikül yarıçapları ve merkez aralıkları kontrol edildi. 51 zamanda dış sınır 720 açıyla örneklendi. En küçük foliküller arası açıklık 0,0128 ve dış kontura açıklık 0,0207 model biriminden büyük. Çıkış açıklığından geçişte tüm oosit yarıçapı hesaba katıldı. 13 geometri örneğinde sonlu konumlar, normaller ve kadraj kontrol edildi. |
| `desktop-blind-493.png`, `desktop-blind-619.png`, `desktop-blind-693.png`, `desktop-blind-1000.png` | Aynı açıdan baskın folikül, yüzeyden çıkış, serbest oosit ve son durum. Telefonda aynı adların `phone-` önekli karşılıkları var. Geri sarılan 0,493 karesinde iki ekranda da en yüksek kanal farkı 255 üzerinden 1. |
| `phone-mono.png`, `desktop-mono.png` | Etiketsiz ve tek renkli görünümde oositin çıkışı kontrol edildi. |
| `inline.json`, `inline-390.png`, `inline-1280.png` | Yalnız modelin üretim derlemesi ve `/v2/` önizlemesi geçti. Three.js dahil tek JS çıktısı yaklaşık 528 kB olduğu için Vite boyut uyarısı verdi. |
| `hallmark.txt` | Hallmark statik denetiminde bulgu yok. Yerelde puppeteer-core olmadığı için kendi tarayıcı aşaması çalışmadı. Görüntü ve etkileşim kontrolleri yerel Chrome ile ayrıca yapıldı. |

Sessiz video üretimi ve ortak katalog işlemleri merkezi entegrasyon ekibindedir. Hastalık adını bilmeyen bir insanla kabul deneyi yapılmadı. Yukarıdaki bulgular teknik kontroller ve görsel incelemeyle sınırlıdır.
