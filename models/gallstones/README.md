# Safra taşı — taşın durduğu yer değiştiğinde hangi yol açık kalır?

[Çevrimdışı modeli aç](./model.html) · [Sağlıklı ve taşlı örneği karşılaştır](./media/comparison.png) · [Sessiz kayıt](./media/silent.mp4) · [Kabul provası](./kabul.md)

## Kesiti okuma

Karaciğerden gelen dalları aşağıya, ortak hepatik kanala doğru izleyin. Safra kesesinin boynundan çıkan sistik kanal bu yola yandan katılır. Birleşmenin aşağısındaki ortak safra kanalı (koledok) duodenuma açılır. Kese boşalırken iki kaynaktan gelen safranın yolu bu birleşmede ortaktır. [UAMS karın organları anatomi tablosu](https://medicine.uams.edu/neuroscience/education/medical-school-courses/human-structure-module/anatomy-tables/viscera-tables/visceral-structures-of-the-abdomen/) · [NIDDK safra taşı ve kanallar](https://www.niddk.nih.gov/health-information/digestive-diseases/gallstones/definition-facts)

| Seçilen konum | Kesede ve kanallarda izlenecek hareket |
| --- | --- |
| Kesede | Serbest taş kese çıkışını örtmez. Keseden ve karaciğerden gelen izler bağırsağa ilerleyebilir. |
| Sistik kanalda | Kesenin boşalma yolu taşta kesilir. Karaciğerden gelen izler birleşmeyi geçip duodenuma ulaşır. |
| Koledokta | Taş birleşmenin aşağısındadır. Bu örnekte tam tıkanma seçilmiştir. Her iki kaynaktan bağırsağa geçiş kesilir, üstteki dallar kesitte görünür kalır. |

Üç seçim ayrı örneklerdir. Taş oluşumu, büyümesi veya bir kişide konumlar arasında göç süresi canlandırılmaz. Akış izleri yön ve yol açıklığını gösterir. Parçacık sayısından klinik basınç, hız veya tıkanıklık yüzdesi hesaplanamaz. İnce kanalların çapı ve taş, ekranda seçilebilmeleri için büyütülmüştür.

## Çalıştırma ve entegrasyon

Kimlik `gallstones`. Vite girişi [models/gallstones/index.html](./index.html), aynı kaynaktaki hologram alanı için yol `models/gallstones/index.html?inline=1`. Üretim yapısında kök `/v2/` altındaki göreli yollar kullanılır. [Tipli bileşen](../../src/models/gallstones/GallstonesModel.tsx) her örneğe aynı kamera, kesit ve dış saati veren görüntüleyiciyle kullanılır.

İlk görünüm organların yerini ve kesit düzlemini gösterir. **Genel görünüm / Kesit** ile kadrajı, **Kesede / Sistik kanalda / Koledokta** ile örneği seçin. Altı saniyelik gözlem aralığı **Oynat / Duraklat**, **Evre** ve **Yeniden başlat** ile denetlenir. **Etiketler** ve **Akış izleri** bağımsızdır. Sürükleme iki örneği birlikte döndürür; tekerlek büyütmeyi değiştirir.

## Kaynak ve dağıtım bilgisi

Modeli başka bir R3F sahnesinde kullanırken iki örneğe aynı `time` (saniye), `detail` (0 genel görünüm, 1 kesit) ve `site` değerlerini verin. `variant="healthy"` sağlıklı referansı, `variant="gallstones"` seçilen taşı gösterir. Örneğin:

```tsx
<GallstonesModel variant="gallstones" site="cystic" detail={1} time={4.2} particles />
```

`gallstonesFraming.section` ortak kamera hedefini ve kadraj yüksekliğini, `gallstonesLabels` ise Latince/Türkçe metinleri ve model uzayındaki bağlantı noktalarını sağlar.

Anatomik referanslar yukarıda verilmiştir. Organlar, kanallar, taş ve akış izleri yerel model kodundan üretilmiştir. Karşılaştırma ve video tarayıcıda oluşturulan sahnenin çıktılarıdır. Kaynaklardaki atlas çizimleri veya hasta görüntüleri kullanılmamıştır. Proje kökünde bu modele ayrıca atanmış bir dağıtım lisansı belirtilmemiştir. Yeniden yayın için proje hak sahibinin koşulları geçerlidir.
