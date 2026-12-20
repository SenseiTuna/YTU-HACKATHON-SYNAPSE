# M34 · Benign prostat hiperplazisi

## Katalog ve giriş

- Kimlik `benign-prostatic-hyperplasia`, sistem `erkek-ureme`. UÇEP-2020 madde 43, [ICD-11 GA90 · Prostat hiperplazisi](https://icd.who.int/browse/2026-01/mms/tr#978159279).
- Erkek pelvisindeki ana eşleme `region: 'pelvis-male'`, `mesh: 'FJ3139'` (prostat). Aynı istasyondaki komşular `FJ3149` (mesane) ve `FJ3148` (erkek üretrası). Bunlar atlas bağlantısı içindir. Animasyonun kendi kesit geometrisi vardır.
- Giriş [index.html](index.html). Atlas yolu `/v2/models/benign-prostatic-hyperplasia/?inline=1`. İngilizce için `lang=en` eklenir. Ortak `../comparison/player.js` içindeki `startComparison`, `../comparison/scene.js` içindeki `createPairViewer` ve `../comparison/model.css` kullanılır. Ortak dosyalar ile katalog bu teslimin dışında.
- `mode=pair` varsayılandır. `mode=ref` ve `mode=case` tek paneli açar. `mono=1` gri tonları gösterir. `residual=0` vakada gecikmiş tam boşalmayı seçer. Varsayılan örnek olası artık idrarı gösterir. Seçenek sonuç karesinde de değiştirilebilir.
- `structure=transition` doğrudan ilk aksiyel kesite, `structure=nodules` büyüme sonuna ve `structure=outcome` sonuca gider. Bunlar duraklatılmış açılır. Azaltılmış hareket tercihi ve kör gösterim elle başlar. Normal açılışta oynatıcı otomatik ilerler ve 18. saniyede durur.

## Kamera ve yapılar

Eğitim sorusu prostatın hangi bölgesindeki büyümenin idrar çıkış direncini artırabileceğidir. Her iki örnekte mesane boynundan aşağı tek bir üretrayı izleyin. İki yandan doku artışının lümeni önce aksiyel sonra boyuna kesitte nasıl değiştirdiğine bakın.

| Zaman | Evre | Odak ve hareket |
| --- | --- | --- |
| 0–4,50 sn | Çıkış yolu | `bladder` Vesica urinaria (mesane), `neck` Cervix vesicae (mesane boynu), `prostate` Prostata (prostat). Önden bakışta açık yol, akış yönü, kesit çizgisi ve yukarıdan bakışa dönüş. |
| 4,50–10,80 sn | Büyüme | `transition` Zona transitionis (geçiş zonu), `nodules` iki yanda nodüler büyüme. Aylar ve yıllar 5,17–9,34 sn aralığında temsil edilir. Ardından aynı bez boyuna kesite döner. |
| 10,80–15,84 sn | İşeme | `urethra` Pars prostatica urethrae (prostatik üretra). Büyüme tamamlanmıştır. İki örnek aynı anda işemeye başlar. Vaka lümeni daha dar kalır, yön izleri daha yavaş ilerler ve mesane daha geç küçülür. |
| 15,84–18 sn | Sonuç | `outcome` işeme sonrasında mesane. Hareket biter. Artık idrar seçimine göre iki olası son karşılaştırılır. |

[anatomy.js](anatomy.js) içindeki ortak halkalar dış yüzeyi, iç duvarı, boyuna kesiti ve lümenin içindeki akış izlerini belirler. Boyuna yüzey üretra merkezinin kıvrımını izler. Aksiyel yüzey prostatın üst yarısında `y = 0.115` düzleminden geçer. Kesit içte lümenin kenarına, dışta bezin yüzeyine bağlanır. Modelde +X hastanın soluna, +Y başa, +Z öne gider. Üstten bakarken ön yüz ekranın altındadır. İki panel aynı dönüşü ve büyütmeyi kullanır.

[tissue.js](tissue.js) iki kesitte aynı üç boyutlu konumlardan geçiş zonu ve nodül sınırlarını hesaplar. Nodüller dokunun içindeki alanlar olarak görünür. Üretra içine taş veya serbest parça yerleştirilmedi. [scene.js](scene.js) kamera, doku deformasyonu, yüzeye dokunarak seçim ve boşalmayı yönetir. [narrative.js](narrative.js) evreleri, odakları ve TR/EN metinleri, [player.js](player.js) yerel kontrolleri içerir.

**Sınırlar.** Özgün ve parametrik bir eğitim örneğidir. Hasta taraması kullanılmadı. Geçiş zonunun iki yandaki büyümesi seçildi. Orta lobun mesane içine uzandığı örnekler, üreterler ve mikroskobik hücre süreçleri sahnede yoktur. Lümen görünürlük için genişletildi. Doku renkleri, akış izleri, kasılma, sıvı miktarları ve geçen süre temsilîdir. Oklar akış yönünü gösterir. Debi, basınç veya klinik rezidü hacmi hesaplanmaz.

## Klinik kaynaklar ve varlıklar

- [McNeal, Origin and evolution of benign prostatic enlargement](https://pubmed.ncbi.nlm.nih.gov/75197/) ve [Foo, Solving the benign prostatic hyperplasia puzzle](https://pmc.ncbi.nlm.nih.gov/articles/PMC5730809/) geçiş zonu, periüretral komşuluk ve yan lobların nodüler büyümesini açıklar.
- [Bhavsar ve Verma, Anatomic Imaging of the Prostate](https://pmc.ncbi.nlm.nih.gov/articles/PMC4160650/) taban, apeks ve zonların kesitsel yerleşimi için kullanıldı.
- [NIDDK, Enlarged Prostate](https://www.niddk.nih.gov/health-information/urologic-diseases/prostate-problems/enlarged-prostate-benign-prostatic-hyperplasia) üretranın sıkışmasını ve yakınmaların şiddetinin tek başına prostat boyutundan çıkarılamayacağını açıklar. [NCI, Benign prostatic hyperplasia](https://www.cancer.gov/publications/dictionaries/cancer-terms/def/benign-prostatic-hyperplasia) iyi huylu büyüme ile kanser arasındaki ayrımı destekler.
- [EAU, Diagnostic Evaluation, bölüm 4.8](https://uroweb.org/guidelines/management-of-non-neurogenic-male-luts/chapter/diagnostic-evaluation) artık idrarın çıkışta direnç artışı veya zayıf kasılma ile ilişkili olabileceğini belirtir. Tek başına tıkanıklığı kanıtlamaz.
- Kaynaklardan model, görüntü veya doku alınmadı. Yüzeyler, malzeme hesapları, sabit tohumlu doku, simgeler ve hareket kodla üretilir. Three.js MIT, ortak oynatıcının Space Grotesk ve JetBrains Mono yazı tipleri SIL OFL 1.1 lisanslıdır. Yeni paket eklenmedi.

## Yerel doğrulama

Kanıtlar bu çalışma ağacında `.qa/m34/` klasöründe tutulur. Bu klasör commit kapsamı dışındadır.

- `geometry.json` içinde örnek başına 28 ağ, 68.023 köşe ve 130.676 üçgen kontrol edildi. Başlangıç ve bitişte 2.820 birleşim eşleşmesinin en büyük sapması model biriminde 1 × 10⁻¹⁸ altında kaldı. Kesitte 21 büyüme düzeyinde en ve alan azaldı, lümen açık kaldı. 1.001 zaman konumunda kamera eşliği ve olay sırası geçti.
- `playback.json` yerel Chrome 159 üzerinde 61 gözlem ve sıfır tarayıcı hatası kaydeder. Masaüstünde otomatik oynatma, her evrede duraklatıp sürdürme, 18. saniyede durma, başa alma, azaltılmış hareket, yapı ve evre seçimleri, TR/EN, tek ve çift görünüm, etiket, renk, saydamlık ve iki son sınandı. 390 × 844 dokunmatik Chrome emülasyonunda dört evre, iki parmakla yakınlaştırma, kaydırma ve sıfırlama geçti.
- `clean-267.png` ve `clean-520.png` aynı açı ve ölçekte büyüme öncesi ile sonrasını gösterir. `clean-690.png` işemeyi, `clean-1000.png` sonucu gösterir. `?blind=1` altında `window.dispatchEvent(new CustomEvent('vitruvian-frame',{detail:{t:0.52}}))` gibi bir çağrıyla 0–1 aralığında kare seçilir. Oynatıcı `.viewer` üzerinde `data-t` ve `data-focus` verir. Gri örnekler `blind-520.png` ve `blind-690.png` dosyalarındadır.
- 1440 × 900 örnekleri `desktop-520.png`, `desktop-690.png`, `auto-end.png`, `desktop-en-empty.png`. Telefon örnekleri `mobile-520.png`, `mobile-690.png`, `mobile-1000.png`, `mobile-en-1000.png`.
- `build.json` ve `build-en.png` yalnız bu HTML girişinin Vite ile `configFile:false` kullanılarak derlenip göreli yoldan açıldığını doğrular. Three.js dahil tek JS çıktısı 514,40 kB, gzip ile 136,42 kB. Vite 500 kB eşiği için boyut uyarısı verdi. Hallmark statik denetimi temiz. Puppeteer Core bulunmadığı için Hallmark'ın kendi tarayıcı aşaması çalışmadı. Görsel kontroller Playwright üzerinden yerel Chrome'da yapıldı.
- Sessiz video ve ortak paketleme merkez ekibin iş bölümündedir. Hastalık adını bilmeyen bir insanla değerlendirme yapılmadı. Etiketsiz ve renksiz kareler teknik kontrol içindir.
