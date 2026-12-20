# Vitruvian · Çalışmaya dönüş notu

Güncel çalışma sırası ve açık işler [görev panosunda](GOREVLER.md). `npm run gorev` durumları listeler. [İlk altı vaka](denetim/ILK-ALTI.md), [M07–M12](denetim/IKINCI-GRUP.md), [M13–M18](denetim/UCUNCU-GRUP.md) ve [M19–M24](denetim/DORDUNCU-GRUP.md) önizlemeye eklendi. [M25 obezite](denetim/M25.md) ile beşinci grup başladı. [P12 paketleme](denetim/MOBIL.md) ve [M26 Hashimoto](denetim/M26.md) tamamlandı. [M27 B12 eksikliği](denetim/M27.md) tamamlandı. [M28–M35](denetim/M28-M35.md) ve [M36–M41](denetim/M36-M41.md) ile önizlemede 76 model var. Sırada M42 panik bozukluğu, ardından iki onkoloji ve iki enfeksiyon sahnesi bulunuyor. Son beş vaka için Vitruvian 01–06 proje sohbetlerini kullan. Önce [taşınabilir paket ölçümlerini](denetim/MOBIL.md) incele. Çevrimdışı paketin 110 MB sınırına 49.023 bayt kaldı. Aşağıdaki kayıt ilk planlama dönemini anlatır.

**9 Aralık 2026.** Atlas genişletme planı ve üretim promptları hazır. Önceki oturumda kaydedilen 43 taslak kontrol edildi. Yaygınlık ve anatomik kapsam gözden geçirilirken primer hiperkolesterolemi, soğuk algınlığı ve primer dismenore eklendi. Toplam 46 vakanın her biri için yeni bir model sohbetine verilebilecek ayrı dosya var.

## Nereden devam edilir?

1. `codex/anatomi-kutuphanesi` dalındaki [görev panosundan](GOREVLER.md) devam et. İlk açık model [yaşa bağlı katarakt](promptlar/goz/age-related-cataract.md).
2. **Vitruvian 01–06** adlı mevcut altı Codex sohbetini birlikte kullan. Her birine ayrı bir vaka, kendi model klasörü, [ortak prompt](README.md#ortak-prompt) ve güncel ortak oynatıcıyı ver. Her sohbette iki dil, anatomik bağlantılar, mobil yerleşim, son kare ve geri sarma kontrolü yapılır. Sorunları aynı sohbete geri ilet.
3. Yalnızca ilgili vaka klasörlerini birleştir. Teslim notlarını ve görselleri incele, sessiz kaydı son koddan üret. Atlası ve asistanı merkezden bağla. İki dilde web ve taşınabilir sürümleri sınayıp [model envanterini](MEVCUT-ATLAS.md) güncelle. Önizlemeyi `anatomi-onizleme/` altında tut.

## Kaydedilen kapsam

| İçerik | Dosya |
| --- | --- |
| 16 anatomik çalışma grubu ve dört kesişen klinik alan | [Sistemler ve yapılar](SISTEMLER-VE-ANATOMI.md) |
| Türkiye’de mezuniyet öncesi eğitimdeki 342 başlık | [UÇEP-2020](UCEP-2020.md) |
| ICD-11, ORPHA ve anatomik terim araması | [Hastalık dizini](HASTALIK-DIZINI.md) · [Anatomi dizini](referans/anatomi.tsv) |
| Sürümler, birleştirme yöntemleri ve kaynaklar | [Kaynaklar](KAYNAKLAR.md) |
| Vaka kayıtları ve önceki çalışma taslakları | [Taslak verileri](taslaklar/) |

Model envanteri için karşılaştırma noktası `main` dalındaki `6a3c433` sürümüdür. Genişletme dalında 40 anatomik hedef ve 81 klinik vaka bulunur. Mevcut 35 animasyonun ardından yeni model paketleri aynı atlas içinde açılır. [Başlangıç rehberi](README.md)
