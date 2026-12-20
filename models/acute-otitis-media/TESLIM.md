# M37 · Akut orta kulak iltihabı

**Giriş** `models/acute-otitis-media/index.html` · **Katalog** `acute-otitis-media` · İşitme ve denge · `ears`, `pharynx` · AB00 · UÇEP 241

Eğik kesitte dış kulak yolu solda, iç duvar ve oval pencere sağdadır. İşitme tüpü öne, içe ve aşağıya, nazofarenkse uzanır. Ana odak kulak zarının çekiç sapıyla birleştiği bölgedir. İki panel aynı kamerayı ve ses uyaranını kullanır. Yaylar sesi, alt izler zarın kendi denge konumu çevresindeki titreşimini simgeler. Hareket izleri de `#plate` içinde çizilir.

| Aralık | Olay | Evre düğmesinin açtığı kare |
| --- | --- | --- |
| 0–4,50 sn | Yaklaşma, sağlıklı zar titreşimi, yutkunmayla tüpün kısa süreli açılması | 0 sn |
| 4,50–8,46 sn | Vaka tarafında tüpün iç yüzü şişer, açılma kısıtlanır | 7,20 sn |
| 8,46–12,78 sn | Akut inflamasyon gelişir, sağlam zarın arkasında sıvı yükselir | 12,24 sn |
| 12,78–18 sn | Zar dış kulak yoluna bombeleşir, titreşim azalır. Son karede referans tüpü açıktır | 17,64 sn |

**Seçimler** · `canal` dış kulak yolu, `drum` kulak zarı, `malleus` çekiç, `incus` örs, `stapes` üzengi, `pharynx` nazofarenks, `tube` işitme tüpü, `cavity` orta kulak boşluğu, `fluid` efüzyon, `bulge` bombeleşme, `motion` zar hareketi. Görünümler `pair`, `ref`, `case`. Ortak `../comparison/` oynatıcısı kullanılır. Gömülü İngilizce görünüm `?inline=1&lang=en`, etiketsiz çekim `?blind=1`. Kare seçimi için `window.dispatchEvent(new CustomEvent('vitruvian-frame',{detail:{t:1}}))` çağrısında `t` aralığı 0–1’dir.

**Klinik sınırlar** · Bu vakada zar delinmez. Efüzyon tek başına akut enfeksiyon tanısı koydurmaz. Çocuklarda tüp daha yatay olabilir. Kesit, doku boyutları ve sıvı seviyesi temsilidir. Titreşim yavaşlatılıp büyütüldü. İz ölçüm veya işitme testi amacı taşımaz. [NIDCD enfeksiyon ve efüzyon](https://www.nidcd.nih.gov/health/ear-infections-children), [CDC akut otitis media bulguları](https://www.cdc.gov/antibiotic-use/hcp/clinical-care/pediatric-outpatient.html), [NIDCD ses iletimi](https://www.nidcd.nih.gov/health/how-do-we-hear), [orta kulak anatomisi](https://www.ncbi.nlm.nih.gov/books/NBK482338/), [tüpün açılması](https://www.ncbi.nlm.nih.gov/books/NBK262265/) ve [insan temporal kemiğinde sıvı, basınç ve zar hareketi](https://pmc.ncbi.nlm.nih.gov/articles/PMC2346543/) temel alındı.

**Doğrulama** · Kanıtlar `.qa/acute-otitis-media/` altındadır. Chrome masaüstü ve 390 × 844 dokunmatik emülasyonunda 11 seçim, TR/EN, azaltılmış hareket, dört duraklatma ve sürdürme, başa alma ve son kare denendi. `geometry.json` 361 zaman noktasını, `canvas.json` iki boyutta doğrudan WebGL çıktısını kaydeder. Diğer kayıtlar `playback.json`, `controls.json`, `layouts.json`, `standalone.json`. Hallmark statik kontrolü temizdir. Puppeteer bulunmadığından görsel denetim Playwright ve yerel Chrome ile yapıldı. İnsanla kör değerlendirme yapılmadı. Videoyu merkez ekip hazırlıyor.

**Paket** · Özgün Three.js geometrisi ve işlemsel dokular kullanıldı. Harici görsel, model ya da yeni bağımlılık yok. Three.js MIT, ortak Space Grotesk ve JetBrains Mono SIL OFL 1.1 lisanslıdır. Vite tek girişli derlemede Three.js dahil JS parçası için 500 kB uyarısı verdi.
