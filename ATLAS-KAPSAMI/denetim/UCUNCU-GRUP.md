# Üçüncü gruptaki altı hastalık modeli

[Görev panosu](../GOREVLER.md) · [Önizleme sürümü](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/commit/fa753b4146d90130525686864660891cbc867e23) · [Önceki grup](IKINCI-GRUP.md) · [Mobil paket](MOBIL.md)

Atlasın 81 vakasından 53’ünün etkileşimli hastalık modeli var. Bu grupta karşılaştırmayı doğrudan atlasın içinde izleyebilir, duraklatabilir ve zaman çizgisinde bir anı seçebilirsin. Hareketi azaltma ayarı açıksa sahne ilk karede bekler. Süreler animasyonun oynatma süresini gösterir.

| Sahne | Süre | Görüntüde izlenecek ayrıntı | Konu kaynağı |
|---|---:|---|---|
| M13 · [Akut apandisit](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=fa753b4#atlas/organ/intestines/acute-appendicitis) | 20 sn | Tıkalı örnekte apendiks içinde birikim, genişleme ve duvar kalınlaşmasını sırayla izle. İleumdan geçen içeriğin hareketi iki örnekte de sürer. | [NIDDK](https://www.niddk.nih.gov/health-information/digestive-diseases/appendicitis/symptoms-causes) |
| M14 · [Stres tipi idrar kaçırma](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=fa753b4#atlas/organ/pelvic-floor/stress-urinary-incontinence) | 10 sn | Öksürük anında mesane boynu ve üretranın konumunu karşılaştır. İki örneği aynı anda görmek için karşılaştırma görünümünü kullan. | [MedlinePlus](https://medlineplus.gov/ency/article/000891.htm) |
| M15 · [Akut böbrek hasarı](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=fa753b4#atlas/organ/kidneys/acute-kidney-injury) | 16 sn | Böbreğe gelen kan akımını ve glomerülden kapsüle geçen parçacıkları karşılaştır. Bu örnek perfüzyon azalmasını ele alır. | [MSD Manual](https://www.msdmanuals.com/professional/genitourinary-disorders/acute-kidney-injury/acute-kidney-injury-aki) |
| M16 · [Gerilim tipi baş ağrısı](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=fa753b4#atlas/organ/brain/tension-type-headache) | 16 sn | Baş çevresindeki gölgeli bant, kişinin tarif ettiği baskının yerini gösterir. Banttan hasar, ağrının şiddeti veya kesin nedeni çıkarılamaz. | [ICHD-3](https://ichd-3.org/2-tension-type-headache/) |
| M17 · [Migren ve tipik görsel aura](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=fa753b4#atlas/organ/brain/migraine-with-aura) | 10 sn | Sağ oksipital bölgedeki hareketi ve iki gözün sol görme alanındaki değişikliği birlikte izle. Her gözü tek tek açarak aynı taraftaki örüntüyü karşılaştır. | [ICHD-3](https://ichd-3.org/1-migraine/1-2-migraine-with-aura/) |
| M18 · [Karpal tünel sendromu](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=fa753b4#atlas/organ/wrist/carpal-tunnel-syndrome) | 20 sn | Kesitte median sinirin şeklini ve tünel dışındaki ulnar siniri izle. Ardından eldeki duyu alanına geç. | [AAOS](https://orthoinfo.aaos.org/en/diseases--conditions/carpal-tunnel-syndrome/) |

**Normal anatomi** görünümü M13’te apendiksi, M14’te mesane boynunu, M15’te böbrek bölgesini ve M17’de sağ oksipital kutbu açar. M16 için beyinde bir lezyon işaretlenmez. M18 kendi bilek kesiti ve el görünümünü kullanır. Atlas genelinde 49 vaka, ayrı normal anatomi görünümüne bağlıdır.

## Kontroller

- GitHub Pages üzerinde altı bağlantı 390 × 844 piksel telefon emülasyonunda Türkçe ve İngilizce dönüşümlü açıldı. Her vakada beş klinik bilgi alanı, hareket eden sahne ve oynayan sessiz kayıt doğrulandı. Hafif paket kalp katmanını canlı sunucudan indirip çevrimdışı aynı dosya özetiyle yeniden açtı.

- [Oynatma testleri](../../tests/browser/thirdSixModels.spec.ts) her sahneyi zaman çizgisinde ileri atlamadan telefon ve masaüstü görünümünde son kareye kadar çalıştırır. Duraklatma, kaldığı yerden sürdürme, sessiz kayıt, dil değişimi ve hareket azaltma ayarı da kontrol edilir.
- [Apandisit testleri](../../tests/acute-appendicitis.test.ts) kesit açıklığını, duvardaki kalınlaşmayı ve ileumdaki akışı ölçer. [Karpal tünel testleri](../../tests/carpal-tunnel-syndrome.test.ts) median sinirin şekil değişimini, tünel çevresindeki yapıları ve eldeki duyu işaretini sınar.
- 121 birim testi ve 42 tarayıcı testi geçti. İngilizce hesap ekranına ait iki test atlandı. Dış erişim kapalıyken tam pakette 33 vücut katmanı, 27 bölge ve 49 normal anatomi bağlantısı açıldı.
- M15 ve M16 etiketleri görüntünün altına alındı. M16’da baskı alanının kontrastı artırıldı. M13 ve M18 aynı görüntüleyici kodunu kullanıyor. Dar ekranlarda seçim kutusu uzun anatomik adları kısaltabilir. Tam ad görüntünün altında gösterilir.

## Boyut ve görüntü kalitesi

| İki dilli derleme | İkinci grup | Üçüncü grup |
|---|---:|---:|
| Web dizininin toplamı | 116,9 MB | 120,9 MB |
| Ayrıntıları gerektiğinde indiren paket | 31,1 MB | 31,4 MB |
| Tüm kayıtlar ve katmanlarla çevrimdışı paket | 108,1 MB | 109,3 MB |

Web dizininin toplamı sayfa açılışında indirilen miktarı göstermez. Altı kayıt 10.720.135 bayttan 3.696.591 bayta indi. M13 özgün kaldı. M15 ve M16 güncel sahnelerden 16 saniyelik, 192 kareli sessiz kayıtlar olarak yeniden üretildi. M14, M17 ve M18 kayıtlarında 762 karenin zamanlaması korundu. Bu üç kayıtta ölçülen en düşük VMAF 95,84 ve SSIM 0,9962. Kayıplı video sıkıştırması renk ve kenarlarda küçük farklar yaratabilir.

Tam çevrimdışı pakette 52 geometri dosyası daha iyi sıkıştı. [Doğrulama testi](../../tests/offlineLayers.test.ts) açılan veriyi kaynakla bayt bayt karşılaştırır. Bu adım 2.835.753 bayt, önceki grupla birlikte toplam 10.919.233 bayt kazandırdı. 110 MB sınırına yaklaşık 0,7 MB kaldı.

Bu modeller şematik gösterimlerdir. Kaynaklar konu hakkında ek okuma sağlar. Klinik uzman incelemesi ile gerçek iOS ve Android cihaz testleri bekliyor.
