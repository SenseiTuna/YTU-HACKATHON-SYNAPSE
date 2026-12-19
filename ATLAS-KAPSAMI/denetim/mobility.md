# Hareket sistemi denetimi

| Bölge | Tek referans | Parça | Seçilebilir yapı | Bayt |
| --- | --- | ---: | ---: | ---: |
| `knee` sağ diz | HuBMAP HRA kadın v1.10 | 28 | 14 | 91.991 |
| `elbow` sağ dirsek ve ön kol | BodyParts3D erkek 4.0 | 16 | 12 | 175.073 |

## Kaynak ve tutunmalar

- Sağ dizde HRAF0396–0397 ve HRAF0904–0929 kullanıldı. HRA’nın femur grubundaki oluk ve tutunma yüzeyleri kemikle, HRAF0914–0920 eklem kıkırdağı olarak birlikte seçilir. HRAF0910 iç ve dış menisküsü iki ayrı yüzey halinde tek kimlikte tutar. Kadın görünümündeki erkek kaynaklı BM kemikleri ve Andreassen vd. Visible Human Female VHF bacak kasları kullanılmadı.
- Kaynak üçgenlerinde çapraz bağların tibia ve ilgili femoral tutunma yüzeyleriyle (ön 0923, arka 0922), yan bağların epikondil yüzeyleriyle (iç 0926, dış 0925) ve sırasıyla tibia ve fibulayla kesiştiği kontrol edildi. Anterolateral bağın alt ucu tibiaya ulaşır. Rektus femoris, kuadriseps tendonu ve patella bağlantısı izlendi. [AAOS](https://www.orthoinfo.org/bodypart/kneelower-leg/common-knee-injuries/), [Knee](https://www.ncbi.nlm.nih.gov/books/NBK570163/) ve [anterolateral bağ derlemesi](https://pubmed.ncbi.nlm.nih.gov/37832743/) ile karşılaştırıldı.
- Sağ skapula, humerus, radius ve ulna sırasıyla FJ3384, FJ3368, FJ3349 ve FJ3391. Bisepsin iki, trisepsin üç ve pronator teresin iki başı kendi kasları içinde birlikte seçilir. Bisepsin kısa başı diğer başla birleşir. Distal bağlantı radiusa FJ1478 üzerinden ulaşır. Brakiyal kas ve triseps ulnaya, brakiyoradyal kas distal radiusa ulaşır. Diğer kasların yönü ve komşulukları [UAMS kas tablosu](https://medicine.uams.edu/neuroscience/education/medical-school-courses/human-structure-module/anatomy-tables/muscle-tables/muscles-of-the-upper-limb/) ve [dirsek anatomisi](https://www.ncbi.nlm.nih.gov/books/NBK570155/) ile karşılaştırıldı.

## Kontrol ve sınırlar

- Başlangıç `8e2d1a4`. Her iki modelde de tüm noktalar anatomik sağda (−X). Kaynak dönüşümü ve üçgenler korundu. `practicals.test.ts` 13/13 geçti. Bayt eşitliği, iki dilde soru benzersizliği, seçim alanları ve `tsc --noEmit` doğrulandı.
- Chromium kör turunda 1440×900 fare ve 390×844 dokunma ile ayrı ayrı 26/26 ilk seçim doğru. `.qa/anatomy-review/` içindeki `{knee,elbow}-{desktop,mobile}-{region,detail,overview}.png` kareleri incelendi. Model kırpılması, ters taraf veya erişilemeyen hedef görülmedi. Masaüstünde seçili her yapının etiketi çıktı. Telefonun ortak görünümü etiketleri kapatır. Uzun kemikler tam gösterildiğinde küçük hedefler için yakınlaştırma yararlı.
- Bazı yakın planlarda uzun kemikler gizlendiği için bağ uçları açıkta kalır. Tümünü göster seçeneği ilişkileri geri getirir. Kaynakta patellar bağ ile patella ve ankoneus ile humerus arasında çok küçük yüzey aralıkları bulunur. Eklem aralıkları kapatılmadı. Pelvis, vastuslar, diz kapsülü, tibia ve patella kıkırdakları, dirsek bağları ve el dahil edilmedi. Geometri ve lisanslar `public/anatomy/credits.txt` içinde.
- Renkler temsilidir. Yüzey teması lif düzeyinde tutunmayı kanıtlamaz. Anterolateral bağın değişken femoral tutunması, entez sınırları ve küçük yüzey aralıkları uzman incelemesi gerektirir. Bu çalışma mühendislik ve kaynak denetimidir, klinik onay içermez.
