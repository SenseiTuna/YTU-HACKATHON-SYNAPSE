# 02 — Solunum yolları ve bronkopulmoner segmentler

Başlangıç `8e2d1a4`. Kaynak kimlikleri, yönler ve paketlenmiş üçgenler [Vitruvian atıfları](../../public/anatomy/credits.txt) ile aynı referansa ait. Tam çözünürlük, depodaki sistem katmanlarının çözünürlüğüdür. Önizleme kullanılmadı.

## Erkek referansı

`airways-male` BodyParts3D 4.0’dan 121 parça, 37 hedef ve 541.653 bayt içerir. FJ2441–2541 dizisinde trakea, sağ ve sol merkezi bronşlar ve 20 segmental dal grubu yer alır. FMA26662 toplu listesinde eksik olan sol apikal FJ2444 ve FJ2460–2464, tekil adları, FMA68223 üyelikleri ve +X konumlarıyla eşleştirildi. FJ2769 ve FJ2772 için aynı baytları içeren FJ2440 ve FJ3201 ikinci kez alınmadı.

Burun iskeleti seçilidir. Etmoid, maksilla ve sürekli mukoza yüzeyi yoktur. Sağdan bakışta gırtlak girişini açık bırakmak için yutak daraltıcılarının yalnız sol yarısı gösterilir. Karina, ana bronşların lober devamları ve mikroyapılar ayrı seçimler değildir. Kaynakta olmayan bağlantı veya alveol eklenmedi. Küçük dal uçları ve birleşim yüzeyleri uzman değerlendirmesi gerektirir.

[Burun](https://www.ncbi.nlm.nih.gov/books/NBK544232/), [damak](https://www.ncbi.nlm.nih.gov/books/NBK557817/), [yutak](https://www.ncbi.nlm.nih.gov/books/NBK549913/), [gırtlak](https://www.ncbi.nlm.nih.gov/books/NBK538202/), [trakea](https://www.ncbi.nlm.nih.gov/books/NBK448070/) ve [bronşlar](https://www.ncbi.nlm.nih.gov/books/NBK537353/) için NCBI Bookshelf kaynakları kontrol edildi.

## İlk doğrulama

`tests/practicals.test.ts` ve `tsc --noEmit` geçti. 1440×900 ve 390×844 genel görünüm ve trakea kareleri `.qa/anatomy-review/airways-male-*.png` altında incelendi. Önde anatomik sağ ekranın solunda. Kırpılma veya yatay taşma görülmedi. Telefonda sabit Latince etiketler gizli, ince dallarda yakınlaştırma yararlı. Bu bir mühendislik ve kaynak denetimidir. Klinik onay ayrıca gerekir.
