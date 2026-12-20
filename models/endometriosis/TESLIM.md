# M32 · Endometriozis

**Sahne sorusu** — Rahim boşluğunu döşeyen normal endometrium ve arka periton yüzeyinde bulunan örnek bir odak aynı kesitte nasıl ayırt edilir?

## Entegrasyon

- Katalog kimliği `endometriosis`. Önerilen organ eşlemesi birincil `uterus`, ilişkili `ovaries`. Üretim briefindeki sınıflama UÇEP-2020 madde 98 ve [ICD-11 GA10](https://icd.who.int/browse/2026-01/mms/tr#1838213761).
- Giriş `models/endometriosis/index.html`. Atlas içi Türkçe görünüm için `?inline=1`, İngilizce için `?inline=1&lang=en` kullanılır. Tekli görünümler `?mode=ref` ve `?mode=case`. Başlangıç odağı örneği `?structure=lesion`. Uzun vadeli bantları kaldırmak için `?adhesions=0`.
- Ortak bağımlılıklar `../comparison/player.js` içindeki `startComparison`, `../comparison/scene.js` içindeki `createPairViewer` ve `../comparison/model.css`. Bu dalda ortak dosyaların yalnız yerel test kopyası var. Katalog ve üst sayfa entegrasyonu merkezde yapılacak.
- Sol yandan sagittal kesit. Ön solda, arka sağda, kraniyal yön yukarıda. Orta düzlemin gerisinde kalan sağ adneks, komşuluğu göstermek için korunur. Karşılaştırma aynı kesit, kamera yönü, yakınlık ve zamana kilitlenir. Etiketsiz çekimde de kesit ve periton sınırı korunur. Mikroskobik sahne yok.
- `pelvis.js` içindeki `makePelvis()` yalnız `tissue.js` ve Three.js kullanır. Dönen `group` sahneye eklenir ve `update({mono:false,glass:0.6})` çağrılır. `targets` yerel koordinatlardaki hedefleri, `kit.selectable` seçilebilir yüzeyleri verir. Uterus, serviks, vajina, mesane, rektum, periton, sınırlı kemik ve pelvik taban bağlamını içerir. `makeAdnexa(pelvis)` sağ over, tüp, fimbrialar ve over bağını ekler. Odak ve yapışıklıklar ayrı `peritoneal.js` modülündedir.
- Odak düğümü `Superficial peritoneal focus`, yüzeyi `serosa(u,z)` ile tanımlanır. `scene.js` içindeki `makeSpecimen(0)` referansı, `makeSpecimen(1)` vakayı hazırlar. İşaretçi `macro.targets.selected` konumunu izler. `.viewer` üzerindeki `data-t` normalize zamanı, `data-focus` etkin seçimi verir.

## Oynatım ve seçim

| Zaman (sn) | Zaman şeridi | Evre | İzlenecek değişim |
| --- | --- | --- | --- |
| 0–4,50 | 0–249 | Kesit | Uterus boşluğunu ve içerideki endometriumu bul. |
| 4,50–8,10 | 250–449 | Odak | Arka periton yüzeyindeki düzensiz kabarıklığı referanstaki aynı bölgeyle karşılaştır. |
| 8,10–12,60 | 450–699 | Döngü | Olası yerel şişliği ve küçük damarların belirginleşmesini izle. |
| 12,60–18,00 | 700–1000 | Uzun vade | Ayrı zaman ölçeğinde üç ince bant görünür. Aynı temsili itmede vaka overi daha az hareket eder. Son kare sabit kalır. |

**Yapı listesi ve duraklar** — Uterus (rahim) `uterus/0`, endometrium (rahim iç tabakası) `endometrium/140`, rectum (rektum) `rectum/212`, peritoneum pelvis (pelvis peritonu) `peritoneum/269`, excavatio rectouterina (rektouterin çukur, Douglas çukuru) `pouch/303`, yüzeyel odak `lesion/382`, yerel değişim `flare/585`, ovarium (yumurtalık) `ovary/701`, yapışıklık `adhesion/1000`. Odak, yerel değişim ve yapışıklık seçimleri anatomik yapı adlarından ayrı tutulur.

Bant anahtarı bağ dokusunu ve hareket kısıtını birlikte kaldırır. Yalnız odak görünür kalır. Dokuya dokunarak veya listeden seçim yapılabilir. Sürükleme döndürür, yakınlaşınca kaydırır. Tekerlek, iki parmak, yakınlaştırma düğmeleri, ok tuşları, artı, eksi ve Home kullanılabilir. Azaltılmış hareket tercihinde model duraklatılmış açılır. Dil, renk, etiket, cam saydamlığı ve tekli görünüm ortak zamanı korur.

Etiketsiz kare için `?blind=1`, gri tonlu çekim için `?blind=1&mono=1` kullanılır. Örnek çağrı aşağıdadır.

```js
window.dispatchEvent(new CustomEvent('vitruvian-frame', {detail:{t:0.55}}))
```

## Klinik dayanak ve sınırlar

- [DSÖ, Endometriosis](https://www.who.int/news-room/fact-sheets/detail/endometriosis) rahim dışındaki endometrium benzeri dokuyu, inflamasyonu ve skar dokusunu açıklar. Odak en baştan yüzeydedir. Kökeni hakkında yönlü bir taşınma animasyonu yoktur.
- [MSD Manual Professional](https://www.msdmanuals.com/professional/gynecology-and-obstetrics/endometriosis/endometriosis) hormonal yanıt ve klinik değişkenlik için kullanıldı. Ağrı, odak boyutundan veya görünümünden çıkarılamaz.
- [Yüzeyel endometriozis bulguları](https://pmc.ncbi.nlm.nih.gov/articles/PMC10252330/) ve [IDEA değerlendirmesi](https://pmc.ncbi.nlm.nih.gov/articles/PMC12488204/) yüzeyel odak biçimi ve ince yapışıklıklar için dayanak oluşturdu. [Over hareketliliği çalışması](https://pubmed.ncbi.nlm.nih.gov/24738122/) hareket kısıtını destekleyici bulgu olarak değerlendirir. Tek başına tanı koydurmaz.
- [İç genital anatomi](https://www.ncbi.nlm.nih.gov/books/NBK554601/) ve [pelvik periton dönüşü](https://pmc.ncbi.nlm.nih.gov/articles/PMC6590000/) sagittal komşulukları ve rektouterin çukuru destekler.

Model tek bir olası yüzeyel peritoneal tutulum örneğidir. Derin infiltrasyon, over endometrioması ve histoloji kapsam dışındadır. Yapışıklık her olguda gelişmez. Döngüsel değişim ile sonraki hareket karşılaştırması farklı zaman ölçeklerindedir. Sağ overin yer değiştirmesi, bantların sayısı, renkler ve doku kabartısı anlaşılabilirlik için seçildi. Model bir hastanın ölçümlerine dayanmaz. Kuvvet, süre ve mesafe klinik ölçüm olarak yorumlanamaz.

Yüzeyler, eğriler, dokular, ışıklandırma ve hareketler özgün kodla oluşturuldu. Dışarıdan model, görüntü veya klinik kesit alınmadı. Three.js MIT lisanslıdır. Mevcut oynatıcının Space Grotesk ve JetBrains Mono yazı tipleri SIL OFL 1.1 lisanslıdır.

## Yerel doğrulama

- `.qa/m32/geometry.mjs` ve `geometry.json` iki örnekte 181 poz ve 5.610 bant ucu örneğini kapsar. Her örnekte 118 ağ ve görünürlük öncesi 191.984 üçgen var. Konumlar, normaller, UV değerleri ve ortak dönüşümler denetlendi. Overin rektum ve rahimden ayrımı ayırıcı düzlemlerle sınandı. Üç bant boyunca uçların hedef eğrilerine göre en büyük sapması 0,000000042 model biriminden az. Üçgen yüzeylere uzaklık peritonda en çok 0,000076 ve overde 0,00128 model birimi. Bantlar kapalıyken iki son yer değiştirme eşit.
- `.qa/m32/acceptance.mjs` ve `proof.json` yerel Chrome ile 1440 × 950 ve 390 × 844 görünüm alanlarında çalışır. Dört evreye klavyeyle atlama, her evrede oynatma ve duraklatma, başa alma, tam oynatım, 18. saniyede sabit son kare, dil, dokuz seçim, katman anahtarı, renk, saydamlık, etiket, kaydırma, referans ve vaka modları, azaltılmış hareket, gömülü görünüm ve etiketsiz kare olayı sınandı. Mobil ölçüler Chrome emülasyonudur.
- `.qa/m32/touch.mjs` ve `touch.json` iki parmakla yakınlaştırma, görünümü sıfırlama ve dokuz farklı işaretçi merkezinden dokunarak seçim sonuçlarını içerir.
- `.qa/m32/build.mjs` yalnız bu giriş için Vite ile `configFile:false` ve göreli taban kullanır. Derleme geçti. Three.js dahil tek JavaScript parçası 515,34 kB, gzip ile 137,10 kB. Vite 500 kB eşiği için uyarı verdi. Hallmark statik denetiminde hata ve uyarı yok. Yerel `puppeteer-core` bulunmadığı için Hallmark'ın görüntüleme adımı çalışmadı. Görsel denetim Playwright üzerinden yerel Chrome ile yapıldı.
- Kanıtlar `.qa/m32/` altında. `desktop-0.png`, `desktop-380.png`, `desktop-550.png`, `desktop-final.png` ve aynı adların `mobile-` karşılıkları evreleri gösterir. Aynı açıdan `desktop-ref.png` ile `desktop-case.png` ve anahtar kapalıyken `mobile-free.png` karşılaştırılabilir. `desktop-blind-adhesion.png` ve `mobile-blind-flare.png` etiketsiz örneklerdir.
- Sessiz video merkezde üretilecek. Bu teslimde bağımsız kör izleyici değerlendirmesi ve klinisyen onayı bulunmuyor. Teknik testler yalnız model davranışını doğrular.
