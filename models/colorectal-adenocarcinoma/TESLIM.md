# M44 · Kolorektal adenokarsinom

**Giriş** — `models/colorectal-adenocarcinoma/index.html`. Katalog kimliği `colorectal-adenocarcinoma`, organ `intestines`. UÇEP-2020 madde 188. [ICD-11 2B90.30](https://icd.who.int/browse/2026-01/mms/tr#104485936) sigmoid kolon adenokarsinomunu belirtir.

## Sahne ve zaman

İnen kolon önden bakışta sağdan girer. Sigmoid kolonun ön duvarı açılınca normal iç yüzey ile geniş tabanlı adenom aynı konumda karşılaştırılır. Mikroskobik alan, `sigmoid.js` içindeki beşinci istasyonda arka mukoza üzerindeki polip tabanından açılır. Kesitte lümen üstte, derin kas alttadır. İki görünüm aynı kamerayı ve zamanı kullanır.

| Oynatım | Evre | Kesitte izlenecek bulgu |
| --- | --- | --- |
| 0–5,36 sn | Sigmoid | İç yüzeydeki polip ve açık lümen |
| 5,36–9,16 sn | Kesit | Normal kriptler, mukoza, ince ve kalın kas katmanları |
| 9,16–12,51 sn | Adenom | Sık, düzensiz bezlerin altında kesintisiz mukoza kası |
| 12,51–18 sn | İnvazyon | İnce kası aşan bezler, submukozada lifli yanıt ve korunmuş derin kas |

İnvazyon düğmesi ilk geçişin belirgin olduğu 13,28. saniyeye götürür. Son karede oynatma durur. `narrative.js` içindeki `positions` anahtarları `sigmoid`, `polyp`, `crypt`, `mucosa`, `adenoma`, `muscularis` (lamina muscularis mucosae), `propria` (muscularis propria), `submucosa` ve `invasion`.

Ortak `../comparison/` oynatıcısı gereklidir. `?inline=1&lang=en`, `?mode=ref`, `?mode=case`, `?blind=1&mono=1` desteklenir. Etiketsiz çekim `#plate` üzerinden yapılabilir. `vitruvian-frame` olayının `detail.t` değeri 0 ile 1 arasındadır. TR/EN, duraklatma, sürdürme, başa alma, evre, yapı, renk, etiket, cam saydamlığı ve kamera denetimleri vardır.

## Dayanak ve sınırlar

- [NCI kolon kanseri PDQ](https://www.cancer.gov/types/colorectal/hp/colon-treatment-pdq) submukozaya ulaşan ve muscularis propria'yı koruyan T1 derinliğini açıklar. N ve M değerlendirilmez. [İngiltere tarama patolojisi kılavuzu](https://www.gov.uk/government/publications/bowel-cancer-screening-reporting-lesions/bowel-cancer-screening-guidance-on-reporting-lesions) invaziv bezler, desmoplazi ve epitel yer değiştirmesi ayrımı için kullanıldı.
- [Kolon histolojisi](https://pmc.ncbi.nlm.nih.gov/articles/PMC7271214/) ve [sigmoid anatomi](https://www.ncbi.nlm.nih.gov/books/NBK549824/) yapısal dayanaklardır. [DSÖ](https://www.who.int/news-room/fact-sheets/detail/colorectal-cancer) ve [NCI adenom tanımı](https://www.cancer.gov/publications/dictionaries/cancer-terms/def/colorectal-adenoma) klinik bağlamı destekler.
- Yıllara yayılan olası bir yolak hızlandırıldı. Her adenom ilerlemez. Başka kanser gelişim yolları da vardır. Bu örnek mekanik tıkanıklık, tam evreleme ya da gerçek hastaya ait histolojik ölçüm sunmaz. Geometri, renk ve kabartılar öğretim amaçlıdır. Dış görsel kullanılmadı. Three.js MIT, Space Grotesk ve JetBrains Mono SIL OFL 1.1 lisanslıdır.

## Yerel kabul

`.qa/m44/` altında `geometry.json` 1.001 zaman noktasını ve derin kasa göre 79 invazyon örneğini, `proof.json` oynatımı, `touch.json` dokuz hedefi ve iki parmakla yakınlaştırmayı kaydeder. İlk bez 12,85. saniyede submukozaya ulaştı. Referansın ince kas şeridi kesintisiz kaldı. İnvaziv geometri derin kasa temas etmedi.

Yerel Chrome'da 1440 × 950 masaüstü ve 390 × 844 telefon emülasyonu, iki dil, azaltılmış hareket, dört evre, son kare ve yeniden başlatma sınandı. Etiketsiz örnekler `1080-549.png`, `1080-738.png`, `1620-1000.png`, `390-mono-1000.png`. Kayıt tuvali 1080 × 432 ve 1620 × 648 boyutlarında doğrulandı.

Tek girişli Vite derlemesi geçti. Three.js dahil JS 531,62 kB, gzip ile 141,98 kB. Vite varsayılan 500 kB uyarısı verdi. Hallmark statik denetimi temiz. `puppeteer-core` bulunmadığı için görüntüler Playwright ve Chrome ile kontrol edildi. Video ve üst entegrasyon merkezde hazırlanacak. Kör insan değerlendirmesi ve klinisyen onayı yapılmadı.
