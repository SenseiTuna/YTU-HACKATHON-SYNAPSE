# Vitruvian · Çalışmaya dönüş notu

**Güncel durum** · [76 modelin kontrolü](denetim/GORSEL-76.md), [M47–M48](denetim/M47-M48.md), [M49–M54](denetim/M49-M54.md), [M55–M60](denetim/M55-M60.md), [M61–M66](denetim/M61-M66.md), [M67–M72](denetim/M67-M72.md) ve [M73–M78](denetim/M73-M78.md) tamamlandı. 113 vaka ve 565 aşama var. Sıradaki üretim kimliği M79.

## Önceki üretim turları

[Görev panosu](GOREVLER.md) ile `npm run gorev` aynı kayıtları gösterir. Planlanan 46 vaka tamamlandı. [Önizlemede](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=8e6d0f5#atlas) ilk 35 modelle birlikte 81 etkileşimli vaka var. [M42–M46 teknik raporu](denetim/M42-M46.md) son beş sahnenin bağlantılarını, sorumlu sohbetleri ve denetimlerini içeriyor. Tam çevrimdışı pakette 110 MB sınırı kaldırıldı. [Boyutlar ve kayıt bütünlüğü](denetim/MOBIL.md) izleniyor. Fiziksel mobil cihazlar, klinik değerlendirme ve ticari dağıtım başlıkları ayrı ele alınmalı. Aşağıdaki kayıt ilk planlama dönemini anlatır.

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
