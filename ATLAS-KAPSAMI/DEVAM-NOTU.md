# Vitruvian · Çalışmaya dönüş notu

Güncel çalışma sırası ve açık işler [görev panosunda](GOREVLER.md). `npm run gorev` durumları listeler. [İlk altı vaka](denetim/ILK-ALTI.md), [M07–M12](denetim/IKINCI-GRUP.md), [M13–M18](denetim/UCUNCU-GRUP.md) ve [M19–M24](denetim/DORDUNCU-GRUP.md) önizlemeye eklendi. [M25 obezite](denetim/M25.md) ile beşinci grup başladı. [P12 paketleme](denetim/MOBIL.md) ve [M26 Hashimoto](denetim/M26.md) tamamlandı. [M27 B12 eksikliği](denetim/M27.md) tamamlandı. Sırada M28 alerjik rinit var. Çevrimdışı paketin 110 MB sınırına ulaşmasına yaklaşık 2 MB kaldı. Aşağıdaki kayıt ilk planlama dönemini anlatır.

**9 Aralık 2026.** Atlas genişletme planı ve üretim promptları hazır. Önceki oturumda kaydedilen 43 taslak kontrol edildi. Yaygınlık ve anatomik kapsam gözden geçirilirken primer hiperkolesterolemi, soğuk algınlığı ve primer dismenore eklendi. Toplam 46 vakanın her biri için yeni bir model sohbetine verilebilecek ayrı dosya var.

## Nereden devam edilir?

1. [Üretim listesinden](URETIM-SIRASI.txt) bir sonraki adı kopyala. İlk vaka [tip 2 diabetes mellitus](promptlar/endokrin/type-2-diabetes.md).
2. Projeye erişen ayrı bir sohbette [ortak promptun](README.md#ortak-prompt) ilk satırına bu adı koy. Model dosyasında tanımlanan karşılaştırmayı, mobil oynatmayı, son olayı ve sessiz kaydı kontrol et.
3. 46 vakanın Türkçe ve İngilizce klinik bilgileri, sistemleri ve organ hedefleri `codex/atlas-kapsami` dalında kayıtlı. Teslim edilen paketin girişini aynı kimlikle birleştirip derle. Organ bağlantısından paketi açarak odağı ve animasyonu kontrol et, ardından [model envanterini](MEVCUT-ATLAS.md) güncelle.

## Kaydedilen kapsam

| İçerik | Dosya |
| --- | --- |
| 16 anatomik çalışma grubu ve dört kesişen klinik alan | [Sistemler ve yapılar](SISTEMLER-VE-ANATOMI.md) |
| Türkiye’de mezuniyet öncesi eğitimdeki 342 başlık | [UÇEP-2020](UCEP-2020.md) |
| ICD-11, ORPHA ve anatomik terim araması | [Hastalık dizini](HASTALIK-DIZINI.md) · [Anatomi dizini](referans/anatomi.tsv) |
| Sürümler, birleştirme yöntemleri ve kaynaklar | [Kaynaklar](KAYNAKLAR.md) |
| Vaka kayıtları ve önceki çalışma taslakları | [Taslak verileri](taslaklar/) |

Model envanteri için karşılaştırma noktası `main` dalındaki `6a3c433` sürümüdür. Genişletme dalında 40 anatomik hedef ve 81 klinik vaka bulunur. Mevcut 35 animasyonun ardından yeni model paketleri aynı atlas içinde açılır. [Başlangıç rehberi](README.md)
