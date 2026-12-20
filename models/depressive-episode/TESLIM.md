# M41 · Depresif dönem, işlevsellik ve zaman

**Katalog.** `depressive-episode` · Ruh sağlığı · UÇEP-2020 madde 68 · [ICD-11 6A70](https://icd.who.int/browse/2026-01/mms/tr#578635574) tek dönem varsayımı. Organ veya lezyon eşlemesi yoktur. Odak bir öğrencinin uyku günlüğü, kendi anlatımı ve günlük çizim teslimleridir.

| Süre | Evre | Odak |
| --- | --- | --- |
| 0–3,24 sn | İlk akşam | `evening` · İki örnekte de yorgunluk ve yatağa geçiş |
| 3,24–6,84 sn | Gece | `sleep` · Kesintisiz uyku ve gece uyanma |
| 6,84–12,24 sn | İlk hafta | `mood`, `interest`, `activity` · Duygu durumu, çizimden keyif alma ve günlük çalışma |
| 12,24–18 sn | Üç hafta | `activity`, `calendar` · İkinci ve üçüncü hafta ile 21. günde duran karşılaştırma |

**Okuma.** Aynı oda, öğrenci, kamera ve zaman kullanılır. Balondaki bulut çökkün hissetmeyi, boş kalp azalan ilgiyi simgeler. İkisi de öğrencinin bildirimidir. Her hücre bir gün, masaüstünde her satır ve telefonda yan takvimde her sütun bir haftadır. Üst çizgi uyku günlüğüdür. Kesik çizgi gece uyanmasını gösterir. Alttaki onay işareti bir teslimi, boş halka o gün teslim olmadığını gösterir. Yatağı, balonun iki yarısını, şövaleyi veya dolmuş bir günü seçerek kaynağı inceleyin. Örneğin 3. gün vakada ilgi azalmışken çizim teslim edilmiştir.

**Klinik sınır.** Günlükler, hareketler ve çizimler kurmacadır. Yüzden, duruştan veya teslim sayısından tanı çıkarılmaz. [DSÖ](https://www.who.int/news-room/fact-sheets/detail/depression) belirti süresini ve uyku değişikliklerini, [NIMH](https://www.nimh.nih.gov/health/topics/depression) günlük yaşama etkileri, [NICE NG222](https://www.nice.org.uk/guidance/ng222/chapter/Recommendations) öykü ve işlevin birlikte değerlendirilmesini destekler.

**Giriş.** `/v2/models/depressive-episode/?inline=1` ortak `../comparison/` oynatıcısını kullanır. `lang=en`, `mode=ref|case|pair`, `mono=1` ve `structure=interest` desteklenir. `?blind=1` ile oda, balon ve takvim tek `#plate` içinde görünür. `vitruvian-frame` olayının `detail.t` değeri 0–1 aralığındadır. Tüm geometri ve görseller özgün kodla üretilir. Three.js MIT, ortak yazı tipleri Space Grotesk ve JetBrains Mono SIL OFL 1.1 kapsamındadır.

**Yerel kanıt.** `.qa/m41/` altında `geometry.json` 1.001 zaman konumunu, `playback.json` 62 gözlemi ve 42 gün seçimini doğrular. Chrome 159'da 1440 × 900 ve dokunmatik 390 × 844 emülasyonu, dört evrede duraklatma ve sürdürme, otomatik durma, başa alma, TR/EN, azaltılmış hareket ve kör kareler geçti. `clean-255.png`, `clean-1000.png`, `blind-1000.png`, `auto-end.png`, `mobile-record.png` örneklerdir. Tek girişli Vite derlemesi geçti. Three.js dahil 538 kB JS için boyut uyarısı alındı. Hallmark statik kontrolü temiz. Puppeteer Core bulunmadığı için görsel inceleme yerel Chrome ve Playwright ile yapıldı. Video merkez ekipte hazırlanacak. Bağımsız insan değerlendirmesi yapılmadı.
