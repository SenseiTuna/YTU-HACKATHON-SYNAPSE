# İlk altı modelin teknik kabulü

[Görev panosu](../GOREVLER.md) · [Yayımlanan önizleme](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/commit/600a99c6ff2a17e211f7fbb7bc3b731f5510c617) · [Tarayıcı testleri](../../tests/browser/firstSixModels.spec.ts) · [Kaynaklar ve haklar](../LISANSLAR.md)

Üretim sırasının ilk altı modeli 3B atlas önizlemesinde açılıyor. Toplam 81 vakanın 41’inde etkileşimli hastalık modeli bulunuyor. Aşağıdaki süreler etkileşimli sahnenin kendi zaman çizgisini gösterir. Sessiz kayıtlar karşılaştırmalı görünümleri de içerdiği için bazı kayıtlarda süre farklıdır.

| Görev | Canlı model | Görsel kontrol | Süre |
|---|---|---|---:|
| M01 | [Tip 2 diabetes mellitus](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=600a99c#atlas/organ/pancreas/type-2-diabetes) | Pankreas adacığı ve kas hücresinde glikoz alımı | 15 sn |
| M02 | [Diz osteoartriti](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=600a99c#atlas/organ/knee/knee-osteoarthritis) | Medial bölmenin kesiti ve radyografik izdüşüm | 12,6 sn |
| M03 | [Diş çürüğü](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=600a99c#atlas/organ/teeth/dental-caries) | Azı dişinde mine ve dentin kesiti | 24 sn |
| M04 | [Demir eksikliği anemisi](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=600a99c#atlas/organ/bone-marrow/iron-deficiency-anemia) | Kemik iliği ile periferik yayma | 16 sn |
| M05 | [Miyopi · aksiyel örnek](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=600a99c#atlas/organ/eyes/axial-myopia) | Sağlıklı göz, aksiyel miyopi ve düzeltici mercek | 8 sn |
| M06 | [Primer hiperkolesterolemi · LDL temizlenmesi](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=600a99c#atlas/organ/liver/primary-hypercholesterolemia) | Karaciğer hücresinde LDL alımı | 16 sn |

### Sonuçlar

- Altı model yerel üretim derlemesinde telefon ve masaüstü boyutlarında sınandı. 12 senaryo geçti. Önceki denemede test, kayıtlı İngilizce tercihini hesaba katmıyordu. Artık dil düğmesini kullanıyor.
- Testler kendi kendine başlamayı, duraklatmayı, zaman çizgisinde ileri gitmeyi, kalan bölümün doğal hızında son kareye ulaşmasını, sessiz kaydı ve diğer dilde hareket azaltmayı kontrol eder. Hazırlık sırasında her sahnenin kendi zaman çizgisi de baştan sona oynatıldı.
- Canlı önizlemede mobil Chrome emülasyonuyla altı sahnenin de açıldığı, animasyon saatinin ilerlediği, beş klinik bilgi alanının bulunduğu ve videonun başladığı doğrulandı. Lisans bağlantısı ve içerdiği ek MIT bildirimi kontrol edildi.
- 111 birim testi geçti. Seçilen tarayıcı testlerinde düzeltmeden sonra toplam 62 farklı senaryo geçti. İki hesap testi özel Supabase test derlemesi gerektirdiğinden çalıştırılmadı.
- Çevrimdışı pakette 27 bölge ve 44 normal anatomi bağlantısı açıldı. Bu grupta diyabet için pankreas, LDL için karaciğer, osteoartrit için diz ve miyopi için göz bağlantısı var. Diş ve kemik iliğinde karşılaştırma sahnenin içinde yer alıyor.
- Yeni altı sessiz kaydın toplamı 7,93 MB’tan 3,75 MB’a düştü. Diz, anemi ve LDL kayıtları aynı süre ve kare sayısında yeniden kodlandı. SSIM en az 0,995 ve VMAF en az 95,98 ölçüldü. Kayıplı sıkıştırma ince tonlarda fark yaratabilir. Üç kayıt özgün haliyle tutuldu.
- İki dilli web çıktısı 109.309.969 bayt, tam çevrimdışı çıktı 109.310.001 bayt, hafif paket 31.510.116 bayt. Bir sonraki gruptan önce [P08](../GOREVLER.md) kapsamında kalan alanı incele.

### Sınırlar

Diz modelinin dar ekranında alt kontrollere dikey kaydırmayla erişiliyor. Bu kabul yalnızca teknik davranışı kapsar. Fiziksel cihaz, uzman, bağımsız etiketsiz prova ve ticari hak kontrolleri için [yayın görevleri](../GOREVLER.md) açık.
