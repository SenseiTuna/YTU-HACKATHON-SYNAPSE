# 03 · Kadın beyni, göz ve görme yolu

## Kapsam

HRA kadın v1.10 (Browne ve Schlehlein, HuBMAP, CC BY 4.0). Vitruvian'ın yerel `female/index.json` kataloğu ile `brain`, `sensory`, `nervous` ve `muscular` katmanlarından 142 benzersiz HRAF parçası (323.374 üçgen) kullanıldı. Atıf ve uyarlamalar `public/anatomy/credits.txt` içinde. Kaynak paketlerinde ek geometri, erkek referansı ve BOS yolu yok. Temsilî bağlantılar ayrı bir veri dosyasında.

| İnceleme | Kapsam | Hedef | Bayt |
|---|---|---:|---:|
| brain-female | İki yarımkürenin beyaz cevheri, oksipital kutuplar, korpus kallozum, ön komissür ve forniks | 7 | 535176 |
| frontal | Sol frontal kıvrımlar, motor şerit, postsantral kıvrım ve insula | 9 | 498898 |
| parietal | Sol parietal lob ve sınır komşuları | 9 | 543240 |
| temporal-occipital | Sol temporal ve oksipital kıvrımlar, hipokampus ve amigdala | 10 | 504013 |
| deep-nuclei | İki yanda bazal çekirdekler, talamus ve dört duyu çekirdeği | 11 | 329920 |
| eye-female | Sağ gözün optik ortamları, dışa akım, retina ve görme siniri | 18 | 540089 |
| visual-pathway | İki gözün dış kılıfları, retinalar, optik diskler, altı çift kas, görme sinirleri, kiyazma, traktlar ve talamik komşuluk | 19 | 514552 |

## Yön ve kaynak sınırları

- Kadın beyninde X yansıması, normal ve üçgen sırası düzeltmesi `pack-anatomy.mjs` içinde zaten yapılmış. İkinci dönüşüm uygulanmadı. Taraf etiketi olan tüm kullanılan parçaların sınır kutusu merkezleri +X solda, −X sağda. Önden ve üstten anatomik sol ekran sağında. Arkadan sol ekran solunda. İki optik disk de burun tarafında. Sol optik trakt sağ görme alanıyla eşleştirildi.
- Ana görünüm tüm korteksi içermez. Yalnızca iki oksipital kutup kortikal yüzey olarak ekli. Seçilmiş lob kıvrımları boyut sınırı nedeniyle sol yarımkürede üç ayrı incelemede. HRAF0118 ve HRAF0251 sekizer bağlı bileşenden oluşuyor. Alttaki ayrık adacıklar kaynak beyaz cevher segmentasyonunun parçası. Forniks yarıları da ikişer bileşen. Konumu etiketiyle uyuşmayan frontal kutuplar (0200, 0336) dışarıda.
- Üçgen kesişimi kontrolünde her iki retina kendi diskiyle, disk kendi görme siniriyle, 12 göz kası ilgili sklerayla, sağ optik sinir ve iki trakt kiyazmayla temas ediyor. Kaynakta sol optik sinir ile kiyazma (0069–0070) ve iki trakt ile lateral genikulat çekirdekler (0123–0108, 0256–0243) arasında küçük boşluklar var. Kaynak paketlerinde aralıklar korundu. Temsilî bağlantılar ayrı bir katmanda sunuluyor. 0194 ve 0330 oksipital kortekse ulaşmadığı için optik radyasyon eklenmedi. Kiyazmadaki tek tek lif çaprazları, tam orbital çevre, siliyer çıkıntılar ve sol gözde retina ile optik disk dışındaki iç yapılar gösterilmiyor. Birleştirme sonrasında sağ gözün genel görünümünde kornea saydamlaştırıldı. İris deseni temsilidir. Yapı seçimi ve sınama sırasında saydam yüzeyler de opak gösterilir. Pupil yüzeyi açıklığı temsil ediyor.
- [Johns Hopkins](https://www.hopkinsmedicine.org/health/conditions-and-diseases/anatomy-of-the-brain) ve [korteks anatomisi](https://www.ncbi.nlm.nih.gov/books/NBK575742/) lob ve kıvrımları, [bazal çekirdekler](https://www.ncbi.nlm.nih.gov/books/NBK537141/) ile [talamus](https://www.ncbi.nlm.nih.gov/books/NBK542184/) derin ilişkileri, [NEI](https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work) ve [görme yolu](https://www.ncbi.nlm.nih.gov/books/NBK553189/) göz ve çaprazlaşmayı destekliyor. Ayrıntılı kaynaklar her incelemede. Segment sınırları, ayrık bileşenler ve görme yolu uçları uzman değerlendirmesi gerektirir. Klinik onay yok.

## Görme yolunda üç yerel bağlantı

`src/systems/connections/neural.ts` kapatılabilir katmanın yol verisini içerir. Kaynak yüzeyleri değiştirilmedi. [Optik sinirlerin kiyazmada buluşması](https://www.ncbi.nlm.nih.gov/books/NBK507907/) ve [traktların aynı taraftaki lateral genikulat çekirdeğe uzanması](https://www.ncbi.nlm.nih.gov/books/NBK549840/) anatomik dayanaklardır. Noktalar ve yarıçaplar bu modele özgü tahminlerdir. Aşağıdaki değerler okunabilirlik için 1000 ile çarpılmış dünya koordinatlarıdır. Klinik ölçüm değildir.

| HRAF uçları | Tür | En kısa yüzey aralığı | Eksende açık aralık | Kapaklar arası uzunluk | Başlangıç ve bitiş yarıçapı |
|---|---|---:|---:|---:|---:|
| Sol sinir 0069 → kiyazma 0070 | surface | 0,7010 | 0,9738 | 1,5200 | 0,90 → 0,82 |
| Sol trakt 0123 → sol çekirdek 0108 | guide | 1,3936 | 1,5204 | 2,0537 | 0,39 → 0,38 |
| Sağ trakt 0256 → sağ çekirdek 0243 | guide | 1,3939 | 1,5211 | 2,0542 | 0,39 → 0,38 |

- `unpack()` sonrasında üçgen yüzleri, kenarları ve köşeleri arasındaki en kısa aralığı ölçtüm. Bu doğrultuya dik uç kesitlerini sinirde 0,05, traktlarda 0,32 içeriden aldım. Kesitlerin alanlarına eşdeğer daire yarıçapları sırasıyla 1,174, 0,525 ve 0,525. Kesit merkezinden karşı yüzeye yönelen eksenlerde daha küçük yarıçaplar kullandım. Sinir eksenini kiyazma içinde kalacak şekilde hafifçe orta hatta yönelttim. Kapaklar uç yüzeylerin hemen içine girer.
- Sol optik sinirin belirgin uç kesiti kısa bir yüzey tahminine izin veriyor. Traktların uçları daralıyor. İki kılavuz yalnızca çekirdekle ilişkiyi anlatır. Demetlerin gerçek uç biçimi ve tek tek lifler bilinmiyor. Sağ sinir–kiyazma ve kiyazma–trakt temasları zaten var. Bu üç temasa ek yapılmadı. X ekseni ikinci kez yansıtılmadı.
- Yerel test `.qa/check-neural.mjs` her uç çevresinde 256 noktanın hedefin içinde kaldığını doğruladı. 6, 8, 12, 16, 24, 32 ve 48 kenarlı kapalı örneklerde yan yüzeyler `visual-pathway` içindeki yalnızca iki hedefi kesiyor. Tüm katmanlar birlikte tarandığında iki kılavuz aynı taraftaki ön beyin beyaz cevherinden de geçiyor (0118 ve 0251). Bu hacimler görme yolu paketinde yok. Başka yüzey kesişimi bulunmadı. Ortak görüntüleyicide üç bağlantı da [ayrı katmanda](README.md) açılıp kapatılabilir.

## Kaynak paketlerinin doğrulaması

`practicals.test.ts` 18/18 geçti. Tüm paketler 550.000 baytın altında. Kaynak baytları ve kimlikler eşit, iki dilde sorular benzersiz. `tsc --noEmit` temiz. `.qa/anatomy-review` altında 1440×900 ve 390×844 için Türkçe ve İngilizce toplam 56 bölge ve ayrıntı karesi incelendi. Model kırpılması, taşma, yanlış taraf veya erişilemeyen hedef görülmedi. Dar ekranda etiketleri ortak sahne gizliyor, açıklamalar aşağı kaydırılabiliyor.

Ek Playwright sınamasında 83/83 fare tıklaması ve 83/83 mobil emülasyon dokunuşu ilk denemede doğru yanıt verdi. Görünür yüzeyin içinden hesaplanan noktalara, yakınlaştırma yapmadan basıldı. Kayıt `.qa/anatomy-review/selections.json` içinde. Mobilde en dar hedefler Schlemm kanalı ve trabeküler ağ (seçim yarıçapları 2 ve 4 CSS piksel). Fiziksel telefonda parmakla kullanım için yakınlaştırma yararlı olabilir.
