# M40 · Yenidoğan sarılığı

**Giriş** — `models/neonatal-jaundice/index.html`. Katalog kimliği `neonatal-jaundice`, organ `liver`, UÇEP-2020 madde 331. [ICD-11 KA87](https://icd.who.int/browse/2026-01/mms/tr#628615515) geniş kategoridir. Örnek zamanında doğmuş bir bebekte fizyolojik konjuge olmayan bilirubin artışını ele alır.

## Görünüm ve zaman

Olgun işleme kapasitesi ile yenidoğan aynı açı ve anda karşılaştırılır. Önden görülen karaciğerin hastaya göre sağ lobundan hücre kesitine yaklaşılır. Üstte sinüzoid, altında pencereli endotel ve Disse aralığı bulunur. Safra iki hepatositin karşılıklı apikal zarları arasındaki açık kanalikülde kanın ters yönünde akar.

| Oynatım | Temsil edilen dönem | İzlenecek olay |
| --- | --- | --- |
| 0–5,49 sn | 2. gün | Kupffer hücresi eritrositi alır. Hem, biliverdin üzerinden bilirubine dönüşür. |
| 5,49–9,792 sn | 2–3. günler | Bilirubin üç loblu albüminden ayrılıp hepatosite girer. |
| 9,792–14,40 sn | 3–5. günler | Üretim geçici olarak konjugasyonu aşar. UGT1A1 ile eklenen glukuronik asit kalıntıları altıgenlerle gösterilir. |
| 14,40–18 sn | Sonraki günler | Konjuge bilirubin safraya geçer. Kandaki simge yoğunluğu azalır. Son kare sabit kalır. |

`narrative.js` içindeki `frameAt(t)` normalize zaman, evre ve odak verir. `positions` anahtarları `liver`, `erythrocyte`, `heme`, `sinusoid`, `albumin`, `bilirubin`, `hepatocyte`, `enzyme` ve `canal`. Kısa iz yalnız seçilen bilirubinin geçmiş konumlarını gösterir. Süreler, simge sayısı ve ölçekler öğretim amaçlıdır. Her molekülün işlenmesi günler sürmez.

Ortak `../comparison/` oynatıcısı gerekir. `?inline=1&lang=en`, `?mode=ref`, `?mode=case` ve `?blind=1&mono=1` desteklenir. Etiketsiz kayıtta yalnız `#plate` yeterlidir. `vitruvian-frame` olayında `detail.t` için 0,61, 0,709 ve 1 karşılaştırılabilir. Türkçe ve İngilizce oynatma, duraklatma, başa alma, evre, yapı, saydamlık, renk, etiket ve kamera kontrolleri vardır.

## Klinik sınır ve kaynaklar

- [NICE CG98](https://www.nice.org.uk/guidance/CG98/chapter/recommendations) ilk 24 saatte sarılığın acil değerlendirilmesini ve görsel tahminle yetinilmemesini destekler. Cilt, tedavi eşiği veya hasta ölçümü gösterilmez.
- [Oxford University Hospitals NHS](https://www.ouh.nhs.uk/media/so3hkpus/97137care.pdf#page=5) ve [Neonatal Jaundice](https://www.ncbi.nlm.nih.gov/books/NBK532930/) zamanlamayı, eritrosit yükünü ve konjugasyon kapasitesini destekler. Diğer nedenler ve enterohepatik dolaşım kapsam dışındadır.
- [Mikroskobik karaciğer anatomisi](https://pmc.ncbi.nlm.nih.gov/articles/PMC6448667/), [bilirubin işlenmesi](https://pmc.ncbi.nlm.nih.gov/articles/PMC4821713/) ve [safra sekresyonu](https://pmc.ncbi.nlm.nih.gov/articles/PMC2748197/) hücre kutupları, albüminden ayrılma ve kanaliküler atılım için kullanıldı.
- Geometri, malzemeler ve simgeler özgün kodla üretildi. Harici model veya görüntü yok. Three.js MIT, Space Grotesk ve JetBrains Mono SIL OFL 1.1 lisanslıdır.

## Yerel kabul

`.qa/m40/` içinde `geometry.json` 1.001 zaman noktasında ortak kamera, albüminin dışarıda kalması, konjugasyon sırası, açık kanalikül ve yük azalmasını kaydeder. `proof.json` ve `touch.json` yerel Chrome’da 1440 × 950 ve 390 × 844 emülasyonunu, iki dili, evrelerden devamı, azaltılmış hareketi, dokuz seçimi, iki parmakla yakınlaştırmayı ve finali kapsar. Etiketsiz kanıtlar `mobile-blind-peak.png`, `mobile-blind-enzyme.png`, `mobile-blind-end.png` ve masaüstü karşılıklarıdır.

Tek girişli Vite derlemesi geçti. Three.js dahil tek JS çıktısı 532,68 kB ve gzip ile 142 kB. Vite 500 kB uyarısı verdi. Hallmark statik denetimi temiz. Yerel `puppeteer-core` eksik olduğundan görseller Playwright ve Chrome ile denetlendi. Video ve üst katalog merkezde hazırlanacak. Bağımsız kör inceleme ve klinisyen doğrulaması yapılmadı.
