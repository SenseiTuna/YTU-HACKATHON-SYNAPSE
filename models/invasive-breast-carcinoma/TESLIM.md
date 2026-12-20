# M43 · İnvaziv meme karsinomu

[Model](./index.html) · `invasive-breast-carcinoma` · Onkoloji · `breast`, `lymphatics` · UÇEP-2020 213 · [ICD-11 2C61.0](https://icd.who.int/browse/2026-01/mms/tr#175963120)

Önden arkaya uzanan bez kesitinde meme başı solda, göğüs duvarı sağdadır. Seçili kanaldan enine kesite yaklaşılır. İki panel aynı kamera ve ölçektedir. Sağlıklı referans sabit kalır. Vaka panelinde iki bağımsız örnek yer değiştirir. Her in situ odağın ilerleyeceği veya stromal invazyonun lenf düğümü tutulumu anlamına geldiği çıkarılmamalıdır.

| Süre | Seçilebilir odaklar ve görünüm |
| --- | --- |
| 0–4,50 sn | Meme bezi `gland`, lobül `lobule`, süt kanalı `duct` |
| 4,50–7,83 sn | Lüminal epitel `epithelium`, ince dış sıra `myo`, bazal membran `membrane` |
| 7,83–12,69 sn | İn situ odak `dcis`. Atipik hücreler kanal içinde kalır. Son bölümde kesit değişir. |
| 12,69–18 sn | Stroma `stroma`, boş lenf damarı `lymph`, invaziv odak `invasion`. Sağ alttaki açıklıktan dışarı uzanan kümeler son karede görünür. |

**Entegrasyon.** Ortak `../comparison/` oynatıcısı, sahnesi ve CSS dosyası kullanılır. Gömülü giriş `?inline=1&lang=en`. `structure`, `mode=pair|ref|case`, `mono=1` desteklenir. `?blind=1` ile tüm görüntü `#plate` üzerindedir. `window.dispatchEvent(new CustomEvent('vitruvian-frame',{detail:{t:0.621}}))` in situ kesiti, `t:1` son kareyi açar. Atlas bağlantısı kadın referansında sol ana süt kanallarına gider (`HRAF0009`).

**Klinik dayanaklar.** [DSÖ](https://www.who.int/news-room/fact-sheets/detail/breast-cancer) genel hastalık bağlamını, [NCI](https://www.cancer.gov/types/breast/breast-cancer-types/dcis) kanal içinde sınırlı odağı ve [invaziv duktal karsinomu](https://www.cancer.gov/publications/dictionaries/cancer-terms/def/invasive-ductal-carcinoma) açıklar. [Normal bez mikromimarisi](https://pmc.ncbi.nlm.nih.gov/articles/PMC2548304/), [miyoepitel ve bazal membran](https://www.ncbi.nlm.nih.gov/books/NBK567766/) ve [lenf drenajı](https://www.ncbi.nlm.nih.gov/books/NBK519575/) kesitlere temel alındı.

**Sınırlar.** Özgün parametrik öğretim kesitinde hücre sayıları, sınır kalınlığı ve hareketler temsilîdir. Lenfatik invazyon ve metastaz senaryosu yoktur. Dış varlık alınmadı. Three.js MIT, ortak yazı tipleri Space Grotesk ve JetBrains Mono SIL OFL 1.1 lisanslıdır.

**Yerel kanıtlar** `.qa/m43/` altında tutulur.

- `geometry.json` içinde 720 açıdan kontrol edilen membran sağlıklı ve in situ kesitlerde 720, invaziv kesitte 631 yönde saptandı. İn situ örnekte hiçbir tümör hücresi dışarı taşmadı. İnvaziv kesitte sınırı geçen hücreler açıklıkla sınırlı kaldı ve lenf damarına ulaşmadı.
- `result.json` ve `interaction.json` masaüstü ve 390 × 844 Chrome emülasyonunda TR/EN, dört evrede duraklatma ve sürdürme, son kare, başa alma, azaltılmış hareket, klavye, fare, dokunma ve on odak seçimini kapsar. `blind.json` ile 1080 × 432, 1620 × 648 ve 390 × 844 yazısız kareler doğrulandı. Görseller `canvas-1080-dcis.png`, `canvas-1620-invasion.png`, `mobile-tr-final.png` ve `mono-invasive.png`.
- Hallmark statik denetimi temiz. Yalnız bu giriş için Vite derlemesi geçti. Three.js dahil JS 548,28 kB, gzip 147,11 kB. Vite boyut uyarısı verdi. Video merkez ekibindedir. Bağımsız insan değerlendirmesi yapılmadı.
