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

## Koroner damarlar

`coronary-male` içinde 91 parça, 25 seçim ve 450.504 bayt var. Sol ana gövde için sol kulakçık duvarı ve pulmoner gövde kaldırılır. Septal dallar seçildiğinde yalnızca koroner arterler görünür. Ön ve arka karıncıklar arası oluklardaki arter–ven komşulukları ve arka yüzde koroner sinüs incelenebilir. [Arter dağılımı](https://ncbi.nlm.nih.gov/books/NBK470522/?report=printable), [koroner varyasyonlar](https://pmc.ncbi.nlm.nih.gov/articles/PMC4919754/) ve [venöz dönüş](https://www.ncbi.nlm.nih.gov/books/NBK549786/) kontrol edildi. Arka inen dalın sağ koronerden çıkması bu örneğe aittir.

**Sağ koroner kökü eksik.** Erkek kataloğunda 2.234 parça ve 1.926 grup tekrar tarandı. Kök çevresindeki üçgenler arasında FMA50039 grubundan yalnız FJ2723, FMA3734 grubundan yalnız FJ3413 var. En yakın yüzeyler arasında boşluk doğrulandı. Tamamlayıcı parça yok. Ek geometri üretilmedi. İki incelemede de FJ2723 seçildiğinde TR/EN açıklamanın başında bu sınırlama yer alır.

Küçük kalp veninin koroner sinüse doğrudan açılışı gösterilemiyor. Ana damarla devamlılığı izlenemeyen FJ2638–2640 ve FJ2650–2654 dışarıda bırakıldı. Her iki pakette damarlar seçili bölümlerle sınırlı. Alt ana toplardamar, aort yayının dalları ve inen aort dahil değil.

## Denetim

`pack-practicals.mjs` ve `review-studies.mjs` yalnızca iki yeni kimlikle çalıştırıldı. `tests/practicals.test.ts` (13/13) ve `tsc --noEmit` geçti. Kaynak baytları ve TR/EN soruların benzersizliği doğrulandı. Chrome sınama turunda her iki incelemede de masaüstü tıklaması 25/25, dokunmatik emülasyon 25/25. İnce damarlar telefonda yakınlaştırma gerektirebilir.

1440×900 ve 390×844 karelerde model kırpılması, ters taraf, etiket taşması veya erişilemeyen hedef görülmedi. Telefonda sahne etiketleri ortak arayüz gereği gizli, Latince ad panelde. Görseller `.qa/anatomy-review/` altında. `*-region.png` genel görünümü, `*-FJ*.png` ayrıntıları, `*-score.png` sonuçları ve `*-rca-tr.png` ile `*-rca-en.png` doğrudan damar seçimi sonrası uyarıyı gösterir.

Mühendislik ve kaynak denetimi tamamlandı. Kapak tutunmaları, kirişler, papiller kas grupları ve koroner kökler uzman değerlendirmesi gerektirir. Klinik onay yok.
