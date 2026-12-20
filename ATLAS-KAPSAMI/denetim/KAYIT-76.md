# İlk 76 vakanın sessiz kayıt denetimi

[Anatomi önizlemesi](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas) · [Önceki kayıtlar](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/tree/83c1c6a21e00202b24617e7034e9c9d4262c48d4) · [Taşınabilir paket](MOBIL.md) · [Son beş vaka](M42-M46.md)

76 vakada 79 kayıt ve 18.916 kare incelendi. Derin ven trombozu, gastrit ve ülser, vezikoüreteral reflü için ikinci kayıtlar da sayıldı. 26 vakadaki 27 kayıt özgün modellerden yeniden üretildi. Bunların sekizinde VP9 RGB 46, on dokuzunda VP9 RGB 40 kullanıldı. Kalan 52 kayıt ile sonraki beş vakanın kayıtları aynı kaldı.

## Ne değişti?

- Mitral kapak kaydında 6,25 ile 7,25 saniye arasında 16 kare boştu. Sağlıklı ve hasta örneklerinin hareket evreleri yeniden zamanlandı. Yeni çekimde yakınlaşırken arka plandaki ince çizgilerde hafif yumuşama kalıyor.
- Variste ilk kareye ikinci bacak, polikistik böbrekte ilk kareye böbrek geri geldi. Astımda ilk karedeki bronşların ve sindirim sistemi karşılaştırmalarında gölgelerin görünümü güncel modelden alındı.
- Diz osteoartritinde eski kayıt korundu. Kemik ağının ince çizgileri her iki yeni adayda daha silikti. VMAF önceki sürümde 94,79, RGB 46'da 92,92, RGB 40'ta 94,59 çıktı. Karaciğer yağlanmasında yeni kamera açısı midenin bir kısmını kadraj dışında bıraktığı için eski kayıt korundu.
- Etkileşimli 3B sahneler değişmedi. Bu çalışma video kalitesini ve oynatmayı değerlendirir. Kaynak modellerdeki anatomik ayrıntıların tıbbi doğrulamasını kapsamaz.

## Ölçüm

Bütün videolar kare kare çözüldü. Zaman damgaları, kontrast ve hareket tarandı. İlk ve son kareler ayrıca incelendi. Durağan kesitler ile düşük kontrastlı açılışlar görsel örneklerle kontrol edildi. Korunan kayıtların incelemesinde seçilmiş kareler, mevcut kaynaklar ve eski denetimlerden yararlanıldı. Her eski klip için tam süreli özgün karşılaştırma bulunmuyor.

Yenilenen 7.259 kare, projenin model sayfalarından kayıpsız PNG olarak tekrar çizildi. Her aday doğrudan bu karelerden üretildi. FFmpeg ve libvpx-vp9 ile `-b:v 0 -crf 46 -pix_fmt gbrp -colorspace rgb -color_range pc` kullanıldı. İnce çizgi, doku, renk veya akış işaretlerinde kayıp görüldüğünde CRF 40 da karşılaştırıldı. Her iki ayar kayıplıdır. Yenilenen tüm videolarda çözünürlük, kare sayısı ve sunum zamanları korundu.

SSIM sütunları tüm video boyunca RGB kanallarında özgün çekime ortalama benzerliği gösterir. Eski ve yeni çekimlerin kamera, renk, gölge ve hareket evrelerindeki farklar da puanı etkiler. Örneğin M05, M07 ve M24'te kamera zamanlaması eski kayıttan geriye dönük eşleştirildi. Mitral ve variste doğrudan kıyaslanabilir eski puan yok. RGB 46 yeterliyse son SSIM değeri RGB 46 ölçümüyle aynıdır.

| Kayıt | Kare | Önce (bayt) | Sonra (bayt) | Eski SSIM | RGB 46 SSIM | Seçilen CRF | Son SSIM | Görsel kontrol |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| Mitral kapak yetersizliği | 162 | 739.791 | 984.047 | — | 0,9807 | 40 | 0,9871 | 6,25 ile 7,25 sn arasındaki boşluk giderildi. İki panelin hareket evreleri yeniden zamanlandı. |
| Varis | 121 | 270.405 | 188.297 | — | 0,9908 | 40 | 0,9931 | Açılışta eksik olan sağ panel geri geldi. |
| Astım | 120 | 304.166 | 200.986 | 0,9237 | 0,9926 | 46 | 0,9926 | Bronşlar ilk kareden itibaren görünüyor. |
| Pnömotoraks | 145 | 650.417 | 487.716 | 0,9229 | 0,9900 | 46 | 0,9900 | Plevra sınırı ve hava işaretleri daha net. |
| Gastrit | 145 | 495.165 | 269.487 | 0,8943 | 0,9860 | 46 | 0,9860 | Yüzeydeki hücre kümeleri ve katmanlar daha iyi ayrılıyor. |
| Polikistik böbrek | 168 | 600.718 | 465.638 | 0,9721 | 0,9845 | 40 | 0,9886 | Açılıştaki boş karede böbrek artık görünüyor. |
| Peptik ülser | 145 | 400.764 | 227.171 | 0,8950 | 0,9867 | 46 | 0,9867 | Ülser krateri ile katman sınırları daha net. |
| M05 · Aksiyel miyopi | 143 | 570.248 | 105.353 | 0,9576 | 0,9968 | 40 | 0,9978 | İnce ışınların kenarları ve mercek geçişleri kontrol edildi. |
| M07 · Ortostatik hipotansiyon | 173 | 1.040.776 | 1.564.115 | 0,9215 | 0,9937 | 40 | 0,9959 | Ayağa kalkışta ince damar sınırları ve hareketli işaretler daha net. |
| M24 · Atopik dermatit | 231 | 1.304.236 | 1.670.845 | 0,9170 | 0,9913 | 40 | 0,9948 | Deri katmanlarında kenar bulanıklığı ve renk saçılması azaldı. |
| M25 · Obezite | 270 | 1.338.773 | 2.580.041 | 0,9570 | 0,9682 | 40 | 0,9791 | Yağ hücreleri arasındaki sınırlar ve küçük damarlar daha belirgin. |
| M26 · Hashimoto tiroiditi | 306 | 619.043 | 1.129.991 | 0,9655 | 0,9795 | 40 | 0,9875 | Tiroid üzerindeki küçük damar dalları daha kesintisiz. |
| M27 · B12 eksikliği anemisi | 342 | 667.108 | 1.099.093 | 0,9733 | 0,9820 | 40 | 0,9886 | Çekirdek dokusu ve sitoplazma sınırı daha belirgin. |
| M28 · Alerjik rinit | 342 | 510.421 | 1.036.119 | 0,9636 | 0,9819 | 40 | 0,9877 | Kirpikler ve epitel hücreleri daha iyi ayrılıyor. |
| M29 · İkincil lenfödem | 342 | 758.077 | 1.099.292 | 0,9643 | 0,9905 | 46 | 0,9905 | İnce damarlar ve ödem bölgesindeki lifler daha belirgin. |
| M30 · Periodontitis | 342 | 549.701 | 733.114 | 0,9643 | 0,9855 | 46 | 0,9855 | Diş çevresindeki lifler ve kemik gözenekleri daha net. |
| M31 · Primer dismenore | 342 | 1.250.833 | 2.553.271 | 0,9513 | 0,9633 | 40 | 0,9757 | Kas lifleri ve ince damarlar daha net. |
| M32 · Endometriozis | 342 | 967.101 | 1.864.142 | 0,9405 | 0,9458 | 40 | 0,9621 | Lezyon sınırı ve yumurtalık damarları daha iyi seçiliyor. |
| M33 · Polikistik over sendromu | 342 | 826.329 | 1.769.802 | 0,9521 | 0,9691 | 40 | 0,9811 | Folikül sınırları ve kılcal damarlar daha belirgin. |
| M34 · İyi huylu prostat hiperplazisi | 342 | 697.141 | 1.412.803 | 0,9598 | 0,9767 | 40 | 0,9845 | Nodül dokusu ve daralan lümen daha net. |
| M35 · Varikosel | 342 | 840.407 | 1.284.702 | 0,9673 | 0,9906 | 46 | 0,9906 | Kıvrımlı damarlar ve akış okları daha iyi ayrılıyor. |
| M36 · Yaşa bağlı katarakt | 342 | 283.156 | 587.367 | 0,9651 | 0,9905 | 40 | 0,9945 | Mercekten geçen ışınlar ve ince damarlar daha net. |
| M37 · Akut orta kulak iltihabı | 342 | 851.700 | 1.747.859 | 0,9642 | 0,9870 | 40 | 0,9914 | Kulak zarı, kemikçikler ve hareket çizgileri daha iyi seçiliyor. |
| M38 · Pozisyonel vertigo (BPPV) | 342 | 684.367 | 1.427.282 | 0,9646 | 0,9864 | 40 | 0,9910 | İç kulaktaki küçük parçacıklar ve duyu tüyleri daha iyi ayrılıyor. |
| M39 · Gestasyonel diyabet | 342 | 2.243.468 | 4.874.041 | 0,9339 | 0,9637 | 40 | 0,9738 | Plasenta yüzeyi ve eritrositlerin kenarları daha net. |
| M40 · Yenidoğan sarılığı | 342 | 1.780.954 | 3.718.219 | 0,9299 | 0,9411 | 40 | 0,9563 | Hücre çekirdeği, mikrovilluslar ve retikulum çizgileri daha belirgin. |
| M41 · Depresif epizot | 342 | 625.793 | 795.060 | 0,9614 | 0,9842 | 46 | 0,9842 | Gece sahnesindeki göstergeler ve ince çizgiler daha net. |

## Boyut değişimi

| İçerik | Önce (bayt) | Sonra (bayt) |
|---|---:|---:|
| Yenilenen 27 kayıt | 21.871.058 | 35.875.853 |
| İlk 76 vakadaki 79 kayıt | 57.832.514 | 71.837.309 |
| 81 vakadaki 84 kayıt | 71.535.460 | 85.540.255 |
| Web derlemesi | 152.006.148 | 166.010.943 |
| Hafif paket | 26.627.012 | 26.627.012 |
| Tam çevrimdışı paket | 123.920.526 | 137.925.321 |

Artış 14.004.795 bayt. Hafif pakette videolar gerektiğinde yüklenir. Güncel kayıt adresleri için hafif sürümü de yeniden derle. Önceki sürümlerde adı değişen videoların adresleri eski pakette kalabilir.

## Oynatma sonucu

Chrome'da 84 videonun tamamı başından sonuna kadar oynatıldı. Yenilenen videolar 2×, kalanlar 3× hızda sınandı. Tarayıcı 27 yeni kayıtta 7.259 kare bildirdi. Bu koşuda hiçbir kayıtta atlanan kare bildirmedi. İleri sarma ve bitiş olayı ayrı bir turda doğrulandı. Web ve tam çevrimdışı paketlerde 84 dosyanın SHA-256 özetleri eşleşti. Telefon ve tablet kontrolleri tarayıcı emülasyonunda yapıldı.

## Tekrar kontrol

- `npm run build:site` ve `npm run test:recordings` web derlemesindeki videoların açılışını, son bölüme ilerlemeyi ve bitiş olayını kontrol eder.
- `npm run build:portable` ardından `npm run test:portable` hafif sürümü sınar. Tam paket için `npm run build:portable:offline` ardından aynı testi çalıştır.
- Tam paketteki `portable.json` dosyasının `recordings` bölümünde kayıt yolu ile SHA-256 özeti bulunur. Web ve tam paket aynı içerikteki 84 videoyu kullanır.
