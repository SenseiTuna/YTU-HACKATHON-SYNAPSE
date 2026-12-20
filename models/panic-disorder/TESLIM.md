# M42 · Panik bozukluğu

**Ruh sağlığı** · `panic-disorder` · [ICD-11 6B01](https://icd.who.int/browse/2026-01/mms/tr#56162827) · UÇEP-2020 245

Katalogda tek organ lezyonu eşlemesi yok. İki görünümde kamera, büyütme ve zaman ortak. Önden saydam göğüs kesitinde Cor (kalp), Diaphragma (diyafram) ve Systema nervosum autonomicum (otonom sinir sistemi) seçilebilir. Kalbin ucu kişinin soluna, öne ve aşağı yönelir. Sağ kubbe daha yüksektir. Soluk alırken iki kubbe de alçalır.

| Saniye | Evre | Odaklar |
| --- | --- | --- |
| 0–3,96 | Bedensel yanıt | `heart`, `diaphragm` |
| 3,96–9 | Dakikalar | `autonomic`, `fear`, `settling` |
| 9–13,50 | Haftalar | `single`, `recurring` |
| 13,50–18 | Günlük yaşam | `worry`, `trip` |

İlk karşılaştırmada hafif eforla dinlenirken başlayan atak benzer bedensel yanıt verir. Ardından iki ayrı altı haftalık örnek aynı beklenmedik atakla başlar. Sağda 9. ve 18. günlerde yeni ataklar bildirilir. Balonlar, tepeler ve dalgalı kaygı izi kişinin anlatımıyla birlikte kapanır. Otobüse binme veya geri dönme gözlenebilir. Davranışın nedeni ancak kişinin anlatımıyla öğrenilir.

**Klinik sınır** · [NHS](https://www.nhs.uk/mental-health/conditions/panic-disorder/) ve [NIMH](https://www.nimh.nih.gov/health/publications/panic-disorder-when-fear-overwhelms) tek atakla yineleyen beklenmedik atakları ayırır. NIMH sonrasında en az bir ay süren kaygı veya davranış değişikliğini belirtir. Kurmaca takvim, hareketler, sinir dalları ve eğriler temsilîdir. Klinik ölçüm veya tanı sunulmaz.

[Kalp döngüsü](https://www.nhlbi.nih.gov/health/heart/heart-beats) · [Ventrikül hareketi](https://pmc.ncbi.nlm.nih.gov/articles/PMC2929230/) · [Solunum](https://www.nhlbi.nih.gov/health/lungs/breathing-benefits) · [Frenik sinir](https://www.ncbi.nlm.nih.gov/books/NBK513325/)

**Entegrasyon** · `index.html` ortak `../comparison/` oynatıcısını kullanır. `?inline=1`, `lang=en`, `mode=pair|ref|case`, `reports=0`, `mono=1`, `?blind=1` desteklenir. `vitruvian-frame` olayında `detail.t` 0–1 aralığındadır. Tüm grafikler `#plate` içindedir. Geometri ve çizimler özgündür. Three.js MIT, ortak Space Grotesk ve JetBrains Mono SIL OFL 1.1 lisanslıdır.

**Denetim** · Yerel Vite derlemesi geçti. Three.js dahil JS parçası 500 kB eşiğini aştı. Chrome'da 75 kontrol ve 1001 zaman örneği geçti. TR/EN, dokunma, klavye, azaltılmış hareket, son kare ve yeniden başlatma denendi. Hallmark statik denetimi temizdi. Puppeteer eksik olduğundan görüntüler Playwright ile alındı. Yerel kanıtlar `.qa/m42/` altında (`geometry.json`, `playback.json`, `sm-343.png`, `hd-1000.png`, `mobile-1000.png`). İnsanla kör değerlendirme yapılmadı. WebM ve katalog entegrasyonu merkez ekibinde.
