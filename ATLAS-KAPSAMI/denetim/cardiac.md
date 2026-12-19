# 01 — Erkek kalbi

## Kaynak ve kapsam

BodyParts3D 4.0 erkek referansı, © The Database Center for Life Science, CC BY 4.0. [Künye ve dönüşümler](../../public/anatomy/credits.txt) ve [parça kataloğu](../../public/anatomy/male/index.json). Paketler mevcut katmanların köşe ve üçgenlerini aynen kullanır. +X anatomik sol, +Y üst, +Z ön. Koordinatlar klinik ölçü değildir.

`heart-male` içinde 48 parça, 25 seçim ve 486.955 bayt var. Kapaklar için karıncık duvarı FJ2428 yerinde kalır. İki karıncık ve aralarındaki bölme ayrı duvar parçalarına bölünemez. Sağ ve sol kulakçık duvarları FJ2439 ve FJ2438 bağımsızdır. Kapakları örtecek boşluk kalıpları FJ2422–2425 dışarıda bırakıldı.

| Kapak | Bakış ve kaynak eşleştirmesi |
| --- | --- |
| Mitral | Arkadan, sol kulakçık duvarı kaldırılır. Ön FJ2420, arka FJ2432. FMA7235 grubu iki aort parçasını da içerdiğinden yaprakçıklar FMA7241 ile doğrulandı. |
| Triküspit | Sağdan, sağ kulakçık duvarı kaldırılır. Ön FJ2421, arka FJ2433, septal FJ2436. |
| Pulmoner | Üstten, ön taraf ekranda aşağıda. Sağ FJ2434 (sağ ön), sol FJ2427 (arka), ön FJ2417 (sol ön). |
| Aort | Üstten. Sağ koroner FJ2435 (ön), sol koroner FJ2426 (sol arka), koroner olmayan FJ2431 (sağ arka). |

Erişkin yönleri ve geleneksel adlar [TA98, 12. bölüm, A12.1.02.011–013 ve A12.1.04.013–015 notlarına](https://ifaa.unifr.ch/Public/EntryPage/PDF/TA98%20Chapter%2012.pdf) göre eşlendi. [Atriyoventriküler yaprakçıkların tutunma yerleri](https://pmc.ncbi.nlm.nih.gov/articles/PMC6033960/), [aort kökü komşulukları](https://pmc.ncbi.nlm.nih.gov/articles/PMC8147821/) ve [kan akışının yönü](https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/about-heart-valves/) kontrol edildi.

Papiller kaslarda karıncık duvarı kaldırılır. Sağda ön, arka ve septal kaslar ayrı. Solda FJ2418 ve FJ2429, FMA7264 altında tek hedef. İkinci bir sol papiller grup çıkarımı yapılmadı. Kirişler yaprakçık geometrisine dahil, bağımsız seçilemez. “Öne çıkar” kirişleri duvarın önünde gösterebilir. Kapatıldığında gerçek derinlik görünür. Açıklıkların biçimi ve yaprakçıkların teması bir kalp döngüsü evresi veya patoloji kanıtı değildir.

## Denetim

Sağ koroner gövde FJ2723 ile çıkan aort FJ3413 arasında kaynakta boşluk var. Başlangıç ağzı türetilmedi. Damarlar kalbe yakın seçili bölümlerle sınırlı. Alt ana toplardamar, aort yayının dalları ve inen aort dahil değil.

`pack-practicals.mjs heart-male`, `tests/practicals.test.ts` (12/12), `tsc --noEmit` ve `review-studies.mjs heart-male` geçti. Kaynak baytları, TR/EN soru benzersizliği, iki boyutta seçilebilirlik ve Chrome sınama turu (masaüstü 25/25, dokunmatik emülasyon 25/25) doğrulandı. 1440×900 ve 390×844 karelerde model kırpılması, ters taraf, etiket taşması veya erişilemeyen hedef görülmedi. Telefonda sahne etiketleri ortak arayüz gereği gizli, Latince ad panelde. Görseller `.qa/anatomy-review/heart-male-*.png` altında.

Mühendislik ve kaynak denetimi tamamlandı. Kapak tutunmaları, kirişler, papiller kas grupları ve koroner kökler uzman değerlendirmesi gerektirir. Klinik onay yok.
