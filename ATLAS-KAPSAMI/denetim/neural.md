# 03 · Kadın beyni, göz ve görme yolu

## Kapsam

HRA kadın v1.10 (Browne ve Schlehlein, HuBMAP, CC BY 4.0). Vitruvian'ın yerel `female/index.json` kataloğu ile `brain`, `sensory`, `nervous` ve `muscular` katmanlarından 140 benzersiz HRAF parçası kullanıldı. Atıf ve uyarlamalar `public/anatomy/credits.txt` içinde. Ek geometri, erkek referansı ve BOS yolu yok.

| İnceleme | Kapsam | Hedef | Bayt |
|---|---|---:|---:|
| brain-female | İki yarımkürenin beyaz cevheri, oksipital kutuplar, korpus kallozum, ön komissür ve forniks | 7 | 535176 |
| frontal | Sol frontal kıvrımlar, motor şerit, postsantral kıvrım ve insula | 9 | 498898 |
| parietal | Sol parietal lob ve sınır komşuları | 9 | 543240 |
| temporal-occipital | Sol temporal ve oksipital kıvrımlar, hipokampus ve amigdala | 10 | 504013 |
| deep-nuclei | İki yanda bazal çekirdekler, talamus ve dört duyu çekirdeği | 11 | 329920 |
| eye-female | Sağ gözün optik ortamları, dışa akım, retina ve görme siniri | 18 | 540089 |
| visual-pathway | İki gözün dış kılıfları, altı çift kas, görme sinirleri, kiyazma, traktlar ve talamik komşuluk | 15 | 404849 |

## Yön ve kaynak sınırları

- Kadın beyninde X yansıması, normal ve üçgen sırası düzeltmesi `pack-anatomy.mjs` içinde zaten yapılmış. İkinci dönüşüm uygulanmadı. Taraf etiketi olan tüm kullanılan parçaların sınır kutusu merkezleri +X solda, −X sağda. Önden ve üstten anatomik sol ekran sağında. Arkadan sol ekran solunda. Sağ optik disk makulanın burun tarafında. Sol optik trakt sağ görme alanıyla eşleştirildi.
- Ana görünüm tüm korteksi içermez. Yalnızca iki oksipital kutup kortikal yüzey olarak ekli. Seçilmiş lob kıvrımları boyut sınırı nedeniyle sol yarımkürede üç ayrı incelemede. HRAF0118 ve HRAF0251 sekizer bağlı bileşenden oluşuyor. Alttaki ayrık adacıklar kaynak beyaz cevher segmentasyonunun parçası. Forniks yarıları da ikişer bileşen. Konumu etiketiyle uyuşmayan frontal kutuplar (0200, 0336) dışarıda.
- Traktlar ile lateral genikulat çekirdekler arasında küçük boşluklar var. 0194 ve 0330 oksipital kortekse ulaşmadığı için optik radyasyon eklenmedi. Kiyazmadaki tek tek lif çaprazları, tam orbital çevre, siliyer çıkıntılar ve sol gözün iç katmanları gösterilmiyor. Saydam ortamlar ortak sahnede opak. Pupil yüzeyi açıklığı temsil ediyor.
- [Johns Hopkins](https://www.hopkinsmedicine.org/health/conditions-and-diseases/anatomy-of-the-brain) ve [korteks anatomisi](https://www.ncbi.nlm.nih.gov/books/NBK575742/) lob ve kıvrımları, [bazal çekirdekler](https://www.ncbi.nlm.nih.gov/books/NBK537141/) ile [talamus](https://www.ncbi.nlm.nih.gov/books/NBK542184/) derin ilişkileri, [NEI](https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work) ve [görme yolu](https://www.ncbi.nlm.nih.gov/books/NBK553189/) göz ve çaprazlaşmayı destekliyor. Ayrıntılı kaynaklar her incelemede. Segment sınırları, ayrık bileşenler ve görme yolu uçları uzman değerlendirmesi gerektirir. Klinik onay yok.

## Doğrulama

`practicals.test.ts` 18/18 geçti. Tüm paketler 550.000 baytın altında. Kaynak baytları ve kimlikler eşit, iki dilde sorular benzersiz. `tsc --noEmit` temiz. `.qa/anatomy-review` altında 1440×900 ve 390×844 için 28 bölge ve ayrıntı karesi incelendi. Model kırpılması, taşma, yanlış taraf veya erişilemeyen hedef görülmedi. Dar ekranda etiketleri ortak sahne gizliyor, açıklamalar aşağı kaydırılabiliyor.

Ek Playwright sınamasında 79/79 fare tıklaması ve 79/79 mobil emülasyon dokunuşu ilk denemede doğru yanıt verdi. Görünür yüzeyin içinden hesaplanan noktalara, yakınlaştırma yapmadan basıldı. Kayıt `.qa/anatomy-review/selections.json` içinde. Mobilde en dar hedefler Schlemm kanalı ve trabeküler ağ (seçim yarıçapları 2 ve 4 CSS piksel). Fiziksel telefonda parmakla kullanım için yakınlaştırma yararlı olabilir.
