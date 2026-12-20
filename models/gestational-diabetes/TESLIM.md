# M39 · Gestasyonel diyabet

[Model](./index.html) · `gestational-diabetes` · Gebelik ve yenidoğan · `placenta`, `pancreas` · UÇEP-2020 122 · [ICD-11 JA63.2](https://icd.who.int/browse/2026-01/mms/tr#1320503631)

Her iki panel aynı kesit, kamera ve zamanla çalışır. Üstte anne pankreası, ortada plasenta ve boyuna açılmış koryon villusu, altta göbek kordonu ile fetal baş ve gövde kesiti bulunur. Kordonda iki arter fetal pelvisten plasentaya, tek ven plasentadan karaciğere uzanır. Arka gövde konturu sadeleştirildi. Karın bölgesine uzanan kaburga dizisi yoktur.

| Süre | Evre ve seçilebilir odaklar |
| --- | --- |
| 0–4,50 sn | Plasenta `placenta` ve anne pankreası `mother`. Vakada insülin artan ihtiyacı karşılayamaz. |
| 4,50–10,08 sn | İntervillöz aralık `space`, koryon villusu `villus`, fetal kılcal damar `capillary`. Alyuvarlar ayrı yollarda ilerler. Glikoz bariyeri geçer. |
| 10,08–14,04 sn | Umbilikal ven `umbilical`. Kamera villustan kordonun fetüse girişine döner. |
| 14,04–18 sn | Fetüs pankreası `fetal`. İnsülin fetüsün kendi pankreasından salgılanır. Son kare bekler. |

**Okuma sınırları.** Altıgen glikozu, çift halka insülini gösterir. Anne insülini plasentayı geçmez. Her iki pankreasın yanındaki kısa damarlar ayrı yerel salgı alanlarıdır. Yerleşim öğretim amaçlı bileşik kesittir. Villus, organlar, simge boyutları, sayıları ve hızları klinik ölçek taşımaz. Tüm fetal dolaşım ve büyüme sonuçları modellenmedi.

**Entegrasyon.** `../comparison/` üzerinden `startComparison`, `createPairViewer` ve ortak CSS kullanılır. `?inline=1&lang=en`, `?structure=fetal`, `mode=ref|case|pair`, `mono=1` desteklenir. `?blind=1` ile yalnız `#plate` görünür. Kare için `window.dispatchEvent(new CustomEvent('vitruvian-frame',{detail:{t:0.418}}))` çağrılır. `t` aralığı 0–1. Atlas bağlantısı kadın referansında pankreas gövdesini açar (`HRAF0494`).

**Klinik dayanaklar.** [CDC](https://www.cdc.gov/diabetes/about/gestational-diabetes.html) gebelikte insülin ihtiyacını, [Guy’s and St Thomas’ NHS](https://www.guysandstthomas.nhs.uk/health-information/diabetes-and-pregnancy/how-your-diabetes-can-affect-your-baby) glikoz geçişi ile fetal insülin yanıtını açıklar. NCBI Bookshelf kaynakları [plasental dolaşımları](https://www.ncbi.nlm.nih.gov/books/NBK53254/) ve [kordon anatomisini](https://www.ncbi.nlm.nih.gov/books/NBK557389/) tarif eder. [Plasenta bariyeri çalışması](https://pmc.ncbi.nlm.nih.gov/articles/PMC4970951/) kolaylaştırılmış difüzyonu destekler.

**Üretim ve denetim.** Geometri, dokular ve simgeler özgündür. Dış görsel, model veya yeni bağımlılık yoktur. Three.js MIT, ortak oynatıcıdaki Space Grotesk ve JetBrains Mono SIL OFL 1.1 lisanslıdır.

- Yalnız bu giriş için Vite `configFile:false` derlemesi geçti. Three.js dahil JS 552,73 kB, gzip 148,33 kB. Vite boyut uyarısı verdi. Hallmark statik denetiminde hata ve uyarı yok.
- Yerel Chrome'da 1392 × 940 masaüstü ve 390 × 844 telefon emülasyonunda TR/EN, azaltılmış hareket, dört evrede duraklatma ve sürdürme, son kare, başa alma, klavye, renk ve saydamlık geçti. Üretim önizlemesinde `/v2/`, yedi odak, fare, dokunma, yakınlaştırma ve sıfırlama doğrulandı.
- `.qa/m39/` altında `result.json`, `interaction.json`, `blind.json` ve `geometry.json` bulunur. Örneklenen anne ve fetüs yolları ayrı kaldı. Kordon uçlarındaki merkez hattı farkı 10⁻¹² model biriminden küçüktü. Bu kontrol örneklemeyle sınırlıdır.
- Görseller `desktop-tr-final.png`, `mobile-en-final.png`, `canvas-1280-villus.png`, `canvas-1280-cord.png`, `canvas-390-profile.png`, `canvas-390-fetal.png` ve `mono-fetus.png`. Video merkez ekibinde. Bağımsız insan değerlendirmesi yapılmadı.
