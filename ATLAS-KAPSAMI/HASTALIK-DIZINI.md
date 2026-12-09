# Hastalıkların kapsamı ve sınıflamalarda arama

Vitruvian’da bir eğitim başlığı, bir klinik tanı, bir anatomik yapı ve bir 3B paket farklı kimlikler taşır. Bir örnek üzerinden aramaya aşağıdan başlanabilir.

| Aranan bilgi | Nerede bulunur? | Örnek |
| --- | --- | --- |
| Türkiye’de bir mezunun öğrenme düzeyi | [UÇEP-2020 · 342 başlık](UCEP-2020.md) | 76 numaralı başlık diyabet ve komplikasyonlarını bir arada kapsar. |
| Hastalığın tam sınıflama başlığı ve yakın tanılar | [ICD-11 Türkçe çalışma kitabı](referans/SimpleTabulation-ICD-11-MMS-tr.xlsx) | 5A11 tip 2 diabetes mellitus. |
| Nadir hastalık, alt tip veya grup | [ORPHA dizini](referans/orphanet.tsv) | ORPHAcode ile ara, düzey ve kaynak bayraklarını kontrol et. |
| Anatomik hedef | [TA2 numaralı terimler](referans/anatomi.tsv) | Pankreas, pankreas kanalı ve damar farklı model hedefleridir. |
| Üretim durumu | [Mevcut paketler](MEVCUT-ATLAS.md) · [Sıradaki modeller](SIRADAKI-MODELLER.md) | Tip 2 diyabet için tasarlanan yeni paketin kimliği `type-2-diabetes`. |

## ICD-11 MMS · 2026-01 Türkçe

DSÖ çalışma dosyası 28 bölüm, 1.360 blok ve 35.664 kodlu kategori içeriyor. Kategoriler hastalıkların yanı sıra belirtileri, dış nedenleri ve uzatma kodlarını da içerir. Bu nedenle satır toplamından hastalık sayısı çıkarılamaz. Dosyayı açıp `ChapterNo` ile bölümü, `ClassKind` ile `category` satırlarını seç. Ad, kod veya terimle ara. Grupları ve alt tipleri görmek için resmî çevrimiçi ağaçtan yararlan. [DSÖ Türkçe tarayıcı](https://icd.who.int/browse/2026-01/mms/tr) · [Resmî dosya arşivi](referans/ICD-11-MMS-2026-01-tr.zip)

| Bölüm | DSÖ Türkçe bölümü | Kodlu kategori sayısı |
| --- | --- | --- |
| 01 | [Belirli enfeksiyöz veya paraziter hastalıklar](https://icd.who.int/browse/2026-01/mms/tr#1435254666) | 1.025 |
| 02 | [Neoplaziler](https://icd.who.int/browse/2026-01/mms/tr#1630407678) | 1.247 |
| 03 | [Kan veya kan yapıcı organ hastalıkları](https://icd.who.int/browse/2026-01/mms/tr#1766440644) | 262 |
| 04 | [İmmün sistem hastalıkları](https://icd.who.int/browse/2026-01/mms/tr#1954798891) | 257 |
| 05 | [Endokrin, beslenme veya metabolik hastalıklar](https://icd.who.int/browse/2026-01/mms/tr#21500692) | 637 |
| 06 | [Ruhsal, davranışsal veya nörogelişimsel bozukluklar](https://icd.who.int/browse/2026-01/mms/tr#334423054) | 858 |
| 07 | [Uyku-uyanıklık bozuklukları](https://icd.who.int/browse/2026-01/mms/tr#274880002) | 79 |
| 08 | [Sinir sistemi hastalıkları](https://icd.who.int/browse/2026-01/mms/tr#1296093776) | 842 |
| 09 | [Görme Sistemi Hastalıkları](https://icd.who.int/browse/2026-01/mms/tr#868865918) | 703 |
| 10 | [Kulak veya mastoid proses hastalıkları](https://icd.who.int/browse/2026-01/mms/tr#1218729044) | 151 |
| 11 | [Dolaşım Sistemi Hastalıkları](https://icd.who.int/browse/2026-01/mms/tr#426429380) | 583 |
| 12 | [Solunum sistemi hastalıkları](https://icd.who.int/browse/2026-01/mms/tr#197934298) | 344 |
| 13 | [Sindirim sistemi hastalıkları](https://icd.who.int/browse/2026-01/mms/tr#1256772020) | 970 |
| 14 | [Deri hastalıkları](https://icd.who.int/browse/2026-01/mms/tr#1639304259) | 785 |
| 15 | [Musküloskeletal sistem veya bağ dokusu hastalıkları](https://icd.who.int/browse/2026-01/mms/tr#1473673350) | 426 |
| 16 | [Genitoüriner sistem hastalıkları](https://icd.who.int/browse/2026-01/mms/tr#30659757) | 545 |
| 17 | [Cinsel sağlıkla ilgili durumlar](https://icd.who.int/browse/2026-01/mms/tr#577470983) | 68 |
| 18 | [Gebelik, doğum veya lohusalık](https://icd.who.int/browse/2026-01/mms/tr#714000734) | 522 |
| 19 | [Perinatal dönemden kaynaklanan bazı durumlar](https://icd.who.int/browse/2026-01/mms/tr#1306203631) | 625 |
| 20 | [Gelişimsel anomaliler](https://icd.who.int/browse/2026-01/mms/tr#223744320) | 1.323 |
| 21 | [Semptomlar, belirtiler veya klinik bulgular, başka yerde sınıflandırılmamış](https://icd.who.int/browse/2026-01/mms/tr#1843895818) | 1.241 |
| 22 | [Yaralanma, zehirlenme veya dış nedenlerin belirli diğer sonuçları](https://icd.who.int/browse/2026-01/mms/tr#435227771) | 1.982 |
| 23 | [Morbidite veya mortalitenin eksternal sebepleri](https://icd.who.int/browse/2026-01/mms/tr#850137482) | 909 |
| 24 | [Sağlık durumunu veya sağlık hizmetleriyle teması etkileyen etmenler](https://icd.who.int/browse/2026-01/mms/tr#1249056269) | 851 |
| 25 | [Özel amaçlar için kodlar](https://icd.who.int/browse/2026-01/mms/tr#1596590595) | 20 |
| 26 | [Ek Bölüm Geleneksel Tıp Sağlık Durumları](https://icd.who.int/browse/2026-01/mms/tr#718687701) | 1.120 |
| V | [İşlevsellik değerlendirilmesi için ek bölüm](https://icd.who.int/browse/2026-01/mms/tr#231358748) | 130 |
| X | [Uzatma Kodları](https://icd.who.int/browse/2026-01/mms/tr#979408586) | 17.159 |

## Nadir hastalıklar ve alt tipleri

Orphanet Temmuz 2026 sürümündeki 11.645 kimlik düzeylerine göre 7.515 bozukluk, 2.673 grup ve 1.457 alt tip olarak yer alıyor. Düzeyler arşivdeki pasif ve tarihsel kayıtları da içerir. `Inactive bayrağı var mı?` sütununda `Hayır`, kaynakta bu bayrağın bulunmadığını gösterir. Avrupa’da nadir sayılmayan kayıtlar ve sınıflama başları da kaynak bayraklarıyla görülebilir. [ORPHA dizini](referans/orphanet.tsv) · [Orphadata · veri sürümleri](https://www.orphadata.com/alignments/)

İngilizce ana dosya 23 Haziran 2026 tarihli. Türkçe dosya 1 Eylül 2021 tarihli ve ORPHAcode ile eşlendi. 10.571 satırda eski Türkçe dosyadan bir ad bulundu. Bazı eski adlar İngilizce olabilir. Boş hücre geçerli bir eksik değerdir. Aynı adla arama sonuç vermediğinde güncel İngilizce adı veya ORPHA kodunu kullan.

Orphanet’in ICD-11 bağlantıları özgün ilişki türü ve doğrulama durumuyla verilir. E eşdeğer, NTBT daha dar bir ORPHA kavramından daha geniş bir hedefe, BTNT daha geniş bir ORPHA kavramından daha dar bir hedefe eşlemeyi anlatır. Aynı hedef kodu birden çok hastalıkta görülebilir. ICD ve ORPHA kayıtları toplanarak tek bir sayı üretilemez.

## Tüm sistemleri tararken

Kalıtsal, konjenital, neoplastik, enfeksiyöz, multisistem, travmatik ve iyatrojenik durumlar bir organ sınırını aşabilir. Sistem başına hazırlanmış kılavuz ilgili ICD bölümlerine bağlanır. Ek hastalık ararken ayrıca gelişimsel anomaliler, perinatal durumlar, yaralanmalar, dış nedenler ve multisistem UÇEP başlıklarını kontrol et. [Sistemler ve yapılar](SISTEMLER-VE-ANATOMI.md)
