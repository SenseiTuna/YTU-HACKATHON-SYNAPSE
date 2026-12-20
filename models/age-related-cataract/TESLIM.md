# M36 · Yaşa bağlı katarakt

**Atlas** — `age-related-cataract`, organ `eyes`, bölge `eye-female`, sağ mercek `HRAF0033`. UÇEP 178, ICD-11 9B10.0. Giriş `models/age-related-cataract/index.html`. Mevcut `../comparison/` oynatıcısı, sahne yöneticisi ve stilleri kullanılır.

**Kesit** — Aynı sağ gözün optik eksenden geçen yatay kesiti iki koşulda gösterilir. Kornea solda, retina sağda, nazal optik disk eksenden uzaktadır. Kameranın yönü, büyütme ve göz uzunluğu oynatma boyunca sabittir. Açılışta dikkati göze doğru ilerleyen ışık demeti yönlendirir. Alt pencereler aynı kıyı çizimini gösterir ve kesit döndürüldüğünde sabit kalır.

| Evre | Başlangıç | Odaklar |
| --- | ---: | --- |
| Işık yolu | 0 sn | `cornea` kornea, `iris` iris ve pupilla açıklığı |
| Mercek | 3,780 sn | `lens` doğal mercek, `capsule` mercek kapsülü |
| Saçılım | 8,532 sn | `nucleus` mercek çekirdeği, `retina` ağ tabaka |
| Kontrast | 14,364 sn | `vision` örnek görüş penceresi, 18. saniyede duruş |

`?inline=1`, `?lang=en`, `?mode=ref`, `?mode=case`, `?mono=1` ve `?structure=nucleus` desteklenir. `?blind=1` ile iki kesit, ışınlar ve manzaralar yalnızca `#plate` içinde görünür. Örnek kare çağrısı `window.dispatchEvent(new CustomEvent('vitruvian-frame',{detail:{t:1}}))`. `t` 0 ile 1 arasındadır.

## Klinik dayanak ve sınırlar

[NEI göz optiği](https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work) kornea, pupilla ve mercek yolunu açıklar. [NEI katarakt bilgi notu](https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/cataracts) ve [NCBI MedGen](https://www.ncbi.nlm.nih.gov/medgen/140274) temelinde zamanla sararan, kısmen geçirgen bir çekirdek gösterilir. [İleri saçılım ve kontrast çalışması](https://pubmed.ncbi.nlm.nih.gov/1544787/) görüş penceresinin dayanağıdır.

Paraksiyal modelde doğrudan ışınların odağı, saçılmanın etkisini ayırmak için sabit tutuldu. Gerçek nükleer kataraktta [kırma gücü de değişebilir](https://pubmed.ncbi.nlm.nih.gov/17765431/). Saçılan ışınların dağılımı, ışığın hızı ve yılların 18 saniyeye sıkıştırılması temsilîdir. Manzara bireysel görme düzeyini veya klinik evreyi ölçmez. Üç boyutlu ağlar, dokular ve manzara kodla üretildi. Harici görsel yoktur. Three.js MIT, ortak Space Grotesk ve JetBrains Mono fontları SIL OFL 1.1 lisanslıdır.

## Yerel doğrulama

Kanıtlar çalışma ağacında `.qa/m36/` altındadır. Vite yalnız M36 için `configFile:false` ile 127.0.0.1 üzerinde 54636 ve 54637 portlarında çalıştırıldı.

- `geometry.json` — 7 doğrudan ışın iris açıklığından geçip aynı retina noktasında birleşti. 26 saçılma yolu çekirdeğin içindeki gelen ışınlardan ayrılıp retinada sonlandı. 1.001 zamanda opasite ve çekirdeğin mercek içinde kalması, dört kadrajda iki gözün aynı sınırlar içinde bulunması denetlendi.
- `contrast.json` — Beş etiketsiz karede manzaranın parlaklık standart sapması ortalamasına bölündü. Referans sabit kaldı. Vaka penceresinde bu görüntü ölçütü masaüstünde 0,533’ten 0,198’e, telefonda 0,527’den 0,197’ye indi.
- `controls.json`, `playback.json`, `inline.json` — Yerel Chrome 159 ile 1440 × 960 ve dokunma emülasyonlu 390 × 844 boyutlarında yedi hedef, üç görünüm, iki dil, yakınlaştırma, kaydırma, sıfırlama, renk, saydamlık, azaltılmış hareket, dört duraklatma ve sürdürme, son kare ve başa alma geçti. Geri sarılınca kanal farkı en fazla 2/255 oldu. `/v2/` önizlemesi 390 ve 1280 pikselde geçti.
- `desktop-blind-250.png`, `desktop-blind-1000.png`, `phone-blind-1000.png`, `phone-mono.png`, `desktop-final.png`, `mobile-final.png` görsel kanıtlardır.
- Hallmark statik denetiminde bulgu yok. Puppeteer kurulu olmadığından tarayıcı kontrolleri Playwright ve yerel Chrome ile yapıldı. Tek girişli derlemede Three.js dahil JS çıktısı 526 kB olduğu için Vite boyut uyarısı verdi. Video ve genel entegrasyon merkezde yapılacak. Bağımsız insan değerlendirmesi yapılmadı.
