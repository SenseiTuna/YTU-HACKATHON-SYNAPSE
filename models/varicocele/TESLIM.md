# M35 · Varikosel

[Bağımsız giriş](./index.html) · `varicocele` · Erkek üreme · `testes`, `vessels` · UÇEP-2020 318 · [ICD-11 BD75.1](https://icd.who.int/browse/2026-01/mms/tr#315302008)

Katalog anahtarları merkezdeki `src/v2/expansionCases.ts` ile uyumludur. Bu paketin kapsamı yalnızca `models/varicocele/` dizinidir. Ana sahne `../comparison/player.js` içindeki `startComparison` ile `../comparison/scene.js` içindeki `createPairViewer` işlevlerini ve ortak CSS dosyasını kullanır. Yerel kontrolde aynı üç dosyanın çalışma kopyaları kullanıldı. Bu kopyalar teslim commit'ine dahil edilmedi.

## Kadraj ve seçim

Her iki panel aynı **sol** anatomiyi önden gösterir. Hastanın solu ekranda sağa, baş yönü yukarı, ön yüz izleyiciye doğrudur. Sol testiküler ven, sol renal vene alttan katılır. Sol renal ven aortun önünden alt ana toplardamara gider. Testiküler arter abdominal aorttan testise iner. Kaynaklar aşağıda listelenmiştir.

Kamera aynı model üzerinde renal düzeyden sol spermatik kordona yaklaşır. Kılıfta önden boyuna bir pencere açılır. Spermatik kordonun içindeki pleksus ve ince arter birlikte görünür. Testis, epididim ve ductus deferens aynı konumda kalır. Dış örtülerin saydamlığı ayarlanabilir. Küçük figür duruşu, yanındaki ok yerçekimini, damarlar üstündeki oklar akım yönünü ve halka seçili yapıyı gösterir. Yatış ve ayakta duruş arasında diseksiyon ekseni değişmez.

| Seçim | Anatomik odak | Zaman şeridi |
| --- | --- | ---: |
| `renal` | Vena renalis sinistra (sol renal ven) | 0 |
| `vein` | Vena testicularis sinistra (sol testiküler ven) | 103 |
| `cord` | Funiculus spermaticus (spermatik kordon) | 270 |
| `testis` | Testis sinister (sol testis) | 361 |
| `artery` | Arteria testicularis (testiküler arter) | 446 |
| `plexus` | Plexus pampiniformis (pampiniform ven ağı), nihai odak | 1000 |

Atlasın sol testis bağlantısı `male/FJ3138`. Seçim menüsü, model üzerine dokunma ve klavye kullanılabilir. Örnek giriş `models/varicocele/?inline=1&lang=en&structure=plexus`. `mode=pair|ref|case` ve `mono=1` desteklenir. `?blind=1` durumunda `window` üzerinde `vitruvian-frame` olayıyla `detail.t` için 0–1 arasında bir değer gönderilir. `.viewer` üzerinde `data-t` ve `data-focus` okunabilir.

## Zaman akışı

| Evre | Süre | Olay |
| --- | --- | --- |
| Drenaj | 0–4,5 sn | Böbrek düzeyindeki birleşimden kordona kesintisiz yaklaşma |
| Yatış | 4,5–9 sn | Az dolgun ağ, testis üst kutbu ve testise doğru ilerleyen arteriyel akım. Son bölümde figür doğrulmaya başlar. |
| Ayağa kalkış | 9–13,5 sn | Vaka panelinde venöz oklar yön değiştirir. Venlerin çapı ve kıvrımları artar. |
| Ayakta | 13,5–18 sn | Testisin üstünde dolgun pleksus, korunmuş testis konturu ve her iki panelde devam eden arteriyel akım. Son karede durur. |

## Klinik kaynaklar ve sınırlar

- [Johns Hopkins Medicine · Varicocele](https://www.hopkinsmedicine.org/health/conditions-and-diseases/varicocele) venöz göllenmeyi, yerçekimi etkisini ve yatışta dolgunluğun azalmasını açıklar.
- [Varicocele: A Review](https://pmc.ncbi.nlm.nih.gov/articles/PMC5005088/) sol testiküler venin sol renal vene tipik katılımını ve anatomik varyasyonları ele alır.
- [NCBI Bookshelf · Renal Veins](https://www.ncbi.nlm.nih.gov/books/NBK538298/) renal venlerin anatomisini ve aortla ilişkilerini açıklar.
- [Normal Penile, Scrotal, and Perineal Anatomy with Reconstructive Considerations](https://pmc.ncbi.nlm.nih.gov/articles/PMC3312188/) testiküler arterlerin aorttan çıkışını ve kordonda ilerleyişini tarif eder. [Endotext · Testis](https://www.ncbi.nlm.nih.gov/books/NBK279031/) üst kutuptaki pleksusun arteri sarmasını açıklar.
- [Varicoceles: Overview of Treatment from a Radiologic and Surgical Perspective](https://pmc.ncbi.nlm.nih.gov/articles/PMC9767781/) sol gonadal vende hidrostatik basıncın rolünü ele alır.

Özgün, parametrik 3B eğitim modeli tek bir reflü örneğini gösterir. Hasta görüntüsü, ölçüm veya Doppler verisi kullanılmadı. Damar sayısı, genişleme miktarı, süre, akım hızı ve duruş simgesi temsilîdir. Altı ana venöz yol ve on bir kısa bağlantı örgüyü görünür kılar. Anatomik varyantlar, kapak hareketleri, karşı testis ve tüm pelvik dallar kapsam dışıdır. Testiküler arterde tıkanma, testis içinde kitle veya zorunlu infertilite gösterilmez.

**Varlıklar.** Yüzeyler, doku ayrıntıları, simge ve ok geometrileri bu model için kodla üretildi. Dışarıdan görsel veya ağ modeli alınmadı. Three.js MIT lisanslıdır. Ortak oynatıcıdaki Space Grotesk ve JetBrains Mono, SIL Open Font License 1.1 ile dağıtılır.

## Kontrol kaydı

Çalışma ağacındaki `.qa/m35/` altında ayrı tutulan kanıtlar ve yeniden çalıştırma betikleri şu sonuçları verdi.

- `test.mjs`, `test.log`, `result.json` · Yalnız bu giriş için Vite 7.3.8, `configFile:false`, göreli taban, yerel Chrome. Derleme geçti. Three.js dahil sıkıştırılmamış JS paketi 540,75 kB olduğundan Vite boyut uyarısı verdi. Gzip 144,10 kB. Konsol ve sayfa hatası yok.
- 1392 × 940 ve 390 × 844 görünümde TR/EN, dört evrede ayrı ayrı duraklatma ve sürdürme, evrelerin klavyeyle seçimi, referans/vaka geçişi, yapı seçimi, saydamlık, renk, etiket, döndürme, kaydırma, sıfırlama ve azaltılmış hareket kontrol edildi. Her iki oynatım da `t=1`, `focus=plexus`, `0:18 / 0:18` durumunda durdu. Başa alma ve yeniden oynatma geçti.
- `interaction.mjs`, `interaction.json` · Üretim çıktısı yerel `/v2/models/varicocele/?inline=1&lang=en` yolunda çalıştı. Altı yapı fare ve dokunma ile seçildi. Tekerlek ve iki parmakla yakınlaştırma sonrası sıfırlama geçti. Telefon kontrolü Chrome emülasyonuyla yapıldı.
- `geometry.mjs`, `geometry.json` · Altı venin ve arterin testis uçları yüzeyin içine ulaştı. Renal ven birleşimi ve arter sürekliliğinde merkez hatları arası fark 10⁻¹² model biriminin altında kaldı. Akım yönleri 101 örnekte doğrulandı. Kordon içinde on bir dolgunluk düzeyinde örneklenen arter ile ven kesitleri arasında pozitif açıklık bulundu. Bu örnekleme tüm üçgen çiftlerinin kesişim testi değildir. Altı venin tümünde yol uzunluğu ve ortalama yarıçap arttı. Arterin yolu ve çapı sabit kaldı.
- `hallmark-static.txt` · Hallmark statik arayüz denetimi 0 hata ve 0 uyarı verdi. Hallmark'ın kendi tarayıcı aşaması için Puppeteer bulunamadı. Görsel kontroller yerel Chrome üzerinde Playwright ile yapıldı.
- Görseller arasında `desktop-tr-overview.png`, `desktop-tr-final.png`, `desktop-en-final.png`, `mobile-tr-final.png`, `mobile-en-final.png`, `blind-pair-lying.png`, `blind-pair-upright.png`, `blind-ref-upright.png`, `blind-case-upright.png` ve `mono-upright.png` bulunur.

Sessiz video üretimi ve genel entegrasyon merkez ekibine ayrıldı. Bağımsız insan değerlendirmesi yapılmadı. Yazısız ve tek renkli karelerin teknik incelemesi insan kabulü yerine geçmez.
