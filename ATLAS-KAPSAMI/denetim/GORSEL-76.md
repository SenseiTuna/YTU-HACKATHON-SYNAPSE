# 76 hastalığın görsel kontrolü

[Önizleme](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas) · [81 modelin bağlantıları ve kaynakları](MEKANIZMA-81.md)

Önceki turda reflü, bağırsak tıkanması, apandisit, tip 2 diyabet ve primer hiperkolesterolemi güncellendi. Bu turun başlangıç sürümü [725d151](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/commit/725d151).

| Sohbet | İncelenen | Düzeltilen | Örnek |
|---|---:|---:|---|
| Vitruvian 01 | 16 | 15 | Kasılma sırasında koroner akım izleri, plak kesiti ve aort odağı |
| Vitruvian 02 | 12 | 12 | Hava akışı, siller, embolinin konumu ve diş eti sınırları |
| Vitruvian 03 | 12 | 9 | İnme sonrası akım, gözlükte ışınların sürekliliği ve sinir uçları |
| Vitruvian 04 | 8 | 6 | Safra kanalları, duyu lifleri, villuslar ve sıvı hareketi |
| Vitruvian 05 | 14 | 10 | Kaliksler, kist ve folikül çakışmaları, üretra desteği |
| Vitruvian 06 | 14 | 12 | Kemik kesitleri, B12 emilim odağı ve eritrositler |
| **Toplam** | **76** | **64** | **380 aşama** |

## Kontrol yöntemi

- Eşit aralıklı 41 poz ve araya düşen aşama zamanları örneklendi. 3.145 pozun her biri 360 × 360, 510 × 600 ve 900 × 600 görünümüne izdüşürüldü. 9.435 ölçümde kadraj dışına taşma görülmedi. En dar kenar payı yaklaşık 13,7 pikseldi.
- İlk ölçümde on işaretin merkezinden geçen ışın bir üçgenle kesişmiyordu. Son ölçümde 379 işaret geometriye denk geldi. Alerjik rinitin ilk işareti açık hava geçidini gösterdiği için iki yana da ışın gönderilerek burun duvarları doğrulandı.
- [Otomatik test](../../tests/pathologyMechanisms.test.ts) aynı odak denetimini yeni modellerin beş aşamasına da uygular. `npm test` ayrıca geri sarınca aynı pozun üretildiğini, komşu karelerin farklılığını ve iki dildeki açıklamaların varlığını denetler.
- Merkez ışınının dokuya ulaşması tek başına doğru yapıyı seçtiğini göstermez. Bu nedenle 380 aşamanın tarayıcı görüntüleri işaret konumlarıyla birlikte incelendi.

Ölçümler ilk kamera yönü ve örneklenmiş zamanlar içindir. Serbest dönüşün tüm açılarını veya her cihazın performansını kapsamaz. Klinik uzman incelemesi ayrı bir adımdır.
