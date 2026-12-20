# M38 · Arka kanal BPPV

**Atlas.** `posterior-canal-bppv` · kulak · sol vestibüler labirent · arka kanal kanalolitiazisi. Giriş `models/posterior-canal-bppv/index.html`. Atlas bağlantısı `male/FJ3281` sol temporal kemiği açar. Bu kemik, mevcut atlas dizininde iç kulağın konumuna referanstır. Kanal ve duyu organları ayrıca modellendi.

**Görünüm.** Sol iç kulağın saydam, oblik görünümü. Referans ve vaka aynı anda, aynı ölçekte ve aynı kamera ile çizilir. Baş ekseni labirentle birlikte döner. Uzun ok, dünya yerçekiminin kamera izdüşümüdür. Halkayla bağlanan büyütmeler önce utrikül makulasını, sonra ampullanın boyuna kesitini gösterir. Ok, baş, parçacıklar ve kesitler WebGL tuvalindedir.

| Evre | Süre | Olay |
| --- | --- | --- |
| Utrikül | 0–4,14 sn | Referansta otokoniler makulada. Vakada yedi kristal önceden ayrılmış ve arka kanalda serbest. |
| Baş hareketi | 4,14–7,02 sn | Baş yön değiştirir. Yerçekiminin kanal teğetindeki bileşeni kristal kümesini hareket ettirir. |
| Akım | 7,02–14,22 sn | Baş durduktan sonra küme ampulladan uzaklaşmaya devam eder. Akım izleri ve geçici kupula sapması görünür. |
| Sönme | 14,22–18 sn | Küme yeni alt noktada kalır. Akım ve sapma sıfıra döner. Son kare bekler. |

**Oynatıcı.** Ortak `startComparison` ve `createPairViewer` kullanılır. `#structure` odakları ve 0–1000 çizgisindeki konumları `utricle` 0, `posterior` 170, `otoconia` 310, `endolymph` 400, `ampulla` 487, `cupula` 550, `recovery` 1000. `?inline=1&lang=en` gömülü İngilizce, `?blind=1` etiketsiz, `&mono=1` renksiz. `vitruvian-frame` olayında `detail.t` 0–1. Önerilen eş açılı kareler 0,47 ve 1.

**Dayanaklar.** [NIH/NIDCD](https://www.nidcd.nih.gov/health/balance-disorders) otokoniler ve kupulanın görevini, [NCBI MeSH](https://www.ncbi.nlm.nih.gov/mesh/68012665) kanal düzlemlerini ve ortak bacağı açıklar. [Klinik derleme](https://pmc.ncbi.nlm.nih.gov/articles/PMC6542326/) serbest kristallerin arka kanaldaki yönünü, [biyomekanik çalışma](https://pubmed.ncbi.nlm.nih.gov/15212918/) çökelme ile geçici basınç farkını destekler. Sol kanal düzlemleri [Della Santina ve ark. BT çalışmasının](https://pmc.ncbi.nlm.nih.gov/articles/PMC2504595/) ortalama normallerine göre kuruldu. Ön ve arka kanalın ampullasız uçları ortak bacağa bağlanır. Yanal kanalın iki ucu ayrı açılır. Kristal boyutu, sayı, süre ve sapma temsili. Sönümlü hareket modeli klinik ölçüm veya manevra öğretimi sunmaz.

**Varlıklar.** Geometri, cam gölgelendiricisi ve hareket kodla üretildi. Dış görsel ve model yok. Mevcut Three.js MIT, Space Grotesk Variable ve JetBrains Mono Variable OFL-1.1. Ortak dosyalarda değişiklik yok.

**Güncel kontroller** `.qa/realism25/g03/canals.mjs` üç düzlemi, beş utrikül açıklığını, ortak bacak uçlarını, duvar aralıklarını ve 2.161 hareket örneğini denetler. Ortalama normaller arasındaki açılar ön–arka 93,95°, yatay–arka 90,35° ve ön–yatay 90,40°. Serbest kristaller lümende kalır. Sapma yaklaşık 8,68 saniyede en büyük değerine ulaşır. 1080 × 432 ve 390 × 844 örnekleri aynı klasörde `ear-*.png` dosyalarındadır.

**İlk sürümün arşiv kontrolleri** aşağıdaki `.qa/m38/` kayıtlarını kapsıyordu. Bu ölçümler önceki geometrinin sonuçlarıdır.

- `geometry.json` üç açıyı 90° ölçtü. 2.161 zaman örneğinde kristaller lümen içinde kaldı. Üç bakış açısından 303 kontrolde yerçekimi yönü sabitti ve baş ile labirent eşleşti. Kupula yanıtı yaklaşık 8,63 sn'de tepe yaptı.
- `desktop-checks.json`, `mobile-checks.json`, `interactions.json`, `autoplay.json` ve `widths.json` yerel Chrome sonuçlarıdır. 1440 × 900 ve 390 × 844 dokunma öykünmesinde yedi odak, dört evrede duraklat ve sürdür, başa al, azaltılmış hareket, TR/EN ve son kare geçti. Kesintisiz oynatma 18,176 sn ölçüldü. 320 pikselde de taşma bulunmadı.
- `frame-0.png`, `frame-470.png`, `frame-1000.png`, `grey-530.png`, `desktop-cupula.png`, `mobile-stones.png` ve `mobile-final.png` gerçek çıktılardır.
- Vite `configFile:false` ile model derlendi. Three.js dahil JS için 545,95 kB boyut uyarısı var, gzip 145,59 kB. Hallmark statik kontrolü temiz. Puppeteer bulunmadığından görünüm Playwright ile kontrol edildi. Fiziksel telefon ve bağımsız insan değerlendirmesi yapılmadı. Video ile genel entegrasyon merkezde.
