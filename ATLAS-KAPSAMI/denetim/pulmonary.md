# 02 — Solunum yolları ve bronkopulmoner segmentler

Başlangıç `8e2d1a4`. [Vitruvian kaynakları ve lisansları](../../public/anatomy/credits.txt) doğrultusunda her sahnede tek referans kullanıldı. Tam çözünürlük depodaki sistem katmanlarına aittir. Önizleme, ek sadeleştirme veya yeni geometri yoktur.

| Bölge | Kaynak | Parça | Üçgen | Hedef | Bayt |
|---|---|---:|---:|---:|---:|
| airways-male | BodyParts3D 4.0 | 121 | 57.032 | 37 | 541.653 |
| pharynx-male | BodyParts3D 4.0 | 30 | 56.848 | 14 | 548.439 |
| segments-right | HuBMAP HRA v1.10 | 28 | 49.575 | 27 | 411.990 |
| segments-left | HuBMAP HRA v1.10 | 27 | 40.175 | 26 | 330.084 |

## Erkek modelinde kapsam ve dar hedefler

- `airways-male` burundan bronşlara kadar uzanır. Yutak daraltıcılarının yalnız sol yarısı gösterilir. `pharynx-male` iki tarafı, etmoidi, maksillaları, yumuşak damak kaldırıcılarını ve tirohiyoid zarı da içerir. [Burun](https://www.ncbi.nlm.nih.gov/books/NBK544232/), [damak](https://www.ncbi.nlm.nih.gov/books/NBK557817/), [yutak](https://www.ncbi.nlm.nih.gov/books/NBK549913/), [gırtlak](https://www.ncbi.nlm.nih.gov/books/NBK538202/) ve [trakea](https://www.ncbi.nlm.nih.gov/books/NBK448070/) ilişkileri kontrol edildi.
- FJ2441–2541 eksiksizdir. FMA26662 toplu sol ağaç kaydında bulunmayan FJ2444 ve FJ2460–2464, FMA68223 üyeliği, adları ve +X konumlarıyla sol B1’e alındı. FJ2769 ve FJ2772 ile baytları aynı olan FJ2440 ve FJ3201 ikinci kez eklenmedi.
- Listeden veya sınavda bir B hedefi açılınca burun, yutak, gırtlak çevresi, trakea, karşı bronş ağacı ve aynı taraftaki diğer lobların segmental dalları gizlenir. İlgili lobun dalları ve tek parça merkezi gövdesi kalır. Sağ B8’de 96 parça gizlenir. FJ2539 ve sağ B6–10’un 24 parçası kalır. Üstten bakışta FJ2452/2493/2494 için test yarıçapı mobilde 10, masaüstünde 27 pikseldir. Aynı görünümde sağ B7 için 7 ve 19 pikseldir.
- Erkek B1–10 bakışları sağda sırasıyla **ön, üst, ön, ön, sağ, arka, üst, üst, üst, arka**, solda **üst, üst, sol, sol, sol, arka, üst, üst, üst, arka**. En dar dal hedefleri sağ B10 ve sol B5’tir. İkisi de mobilde 6, masaüstünde 14 piksel yarıçapla seçildi.

## Kadın referansında HRA eşlemesi

Her satırda S yüzeyi ve B bronşu ayrı hedeflerdir. Bakışlar sağ ve sol B için verilmiştir. [Segment numaraları](https://www.ncbi.nlm.nih.gov/books/NBK567722/) ve [sol taraftaki birleşik adlar](https://www.kenhub.com/en/library/anatomy/bronchopulmonary-segments) kontrol edildi. HRA solda S1 ve S2’yi, S7 ve S8’i ayrı kaydeder. Bunlar sırasıyla apikoposterior ve anteromedial bazal olarak da sınıflandırılır.

| No | Alan | Sağ S / B | Sol S / B | B bakışı sağ / sol |
|---:|---|---|---|---|
| 1 | Apikal | HRAF0763 / HRAF0807 | HRAF0743 / HRAF0786 | Ön / Üst |
| 2 | Posterior | HRAF0764 / HRAF0805 | HRAF0744 / HRAF0791 | Arka / Arka |
| 3 | Anterior | HRAF0762 / HRAF0799 | HRAF0742 / HRAF0790 | Ön / Sol |
| 4 | Sağ lateral, sol üst lingular | HRAF0760 / HRAF0801 | HRAF0741 / HRAF0785 | Ön / Sol |
| 5 | Sağ medial, sol alt lingular | HRAF0759 / HRAF0802 | HRAF0745 / HRAF0793 | Sağ / Sol |
| 6 | Süperior | HRAF0757 / HRAF0806 | HRAF0746 / HRAF0789 | Arka / Arka |
| 7 | Medial bazal | HRAF0753 / HRAF0803 | HRAF0750 / HRAF0788 | Ön / Ön |
| 8 | Anterior bazal | HRAF0755 / HRAF0808 | HRAF0748 / HRAF0784 | Ön / Arka |
| 9 | Lateral bazal | HRAF0756 / HRAF0800 | HRAF0749 / HRAF0792 | Arka / Arka |
| 10 | Posterior bazal | HRAF0754 / HRAF0804 | HRAF0747 / HRAF0787 | Arka / Arka |

HRA’da ana, lobar ve segmental bronş hedeflerinde o taraftaki on yüzey, hilus (sağ HRAF0752, sol HRAF0739) ve iki kıkırdak grubu (sağ HRAF0794–0795, sol HRAF0780–0781) gizlenir. Bronş ağacı ve ana bronş kıkırdağı kalır. Sağ B8 önden 8/20, sol B8 arkadan 7/16 piksel yarıçapla seçildi. S hedeflerinde katman kaldırılmaz. Her iki S10 arkadan, medial S7’ler karşı yandan açılır.

## Doğrulama ve sınırlar

- `tests/practicals.test.ts` 15/15 ve `tsc --noEmit` geçti. Kaynak baytları, iki dilde soru benzersizliği, yön ve 390×410 ile 1044×762 seçim alanları kontrol edildi. Ek Playwright sınavında Türkçe ve İngilizce için ayrı ayrı 1440×900 fare ve 390×844 dokunma emülasyonunda 104/104 ilk seçim doğru. Konsol veya sayfa hatası yoktu.
- Üçgen kesişim kontrolünde 101 erkek trakeobronşiyal parçası tek bağlantılı grup oluşturdu. Beş lob görünümünün her biri ve HRA’nın sağ ve sol bronş ağaçları da kendi içinde bağlantılıydı. Bu kontrol lümen sürekliliğini kanıtlamaz. Erkekte karina ve merkezi lob dalları ayrılamaz. Sürekli mukoza, mikroanatomi ve damarlar eklenmedi. Yandan bakışta burun ile yutak arasında boşluk ve dal uçlarında kesilmiş yüzeyler görülebilir.
- 20 HRA segmenti açık kenarlı yüzeylerdir. İzole edildiğinde tam hacim vermezler. Aynı lobda seçim öncesi sınırlar zor ayırt edilir. Sol B5’in kaynak adı “bronchi” ile bittiğinden ortak sahnede tonu farklıdır. Masaüstünde sağ B8’in etiketi ince bir dalın önüne gelebilir. Telefonda sabit etiketler gizlidir. Kırpılma, ters taraf, yatay taşma veya erişilemeyen hedef görülmedi. Ortak sahneye dokunulmadı.
- Görseller `.qa/anatomy-review/` altında. Özellikle `airways-male-*-right-b8.png`, `pharynx-male-*-detail.png` ve `segments-{right,left}-*-s10.png` incelenebilir. Segment sınırları, dal birleşimleri ve varyasyonlar için uzman doğrulaması gerekir. Bu denetim klinik onay sağlamaz.
