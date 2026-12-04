# Vitruvian

Vitruvian, dolaşımı öğrenmek için Türkçe bir öğrenci laboratuvarıdır. T-pozundaki tam boy hologramda başlıca damar yollarını inceleyebilir, kalbi seçip saydam duvarın içindeki odacıkları ve kapakları görebilirsin.

[Vitruvian’ı aç](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/) · [Dolaşım derslerine git](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/#atlas)

| Ders | Tahminden sonra 3B kalpte ve şematik kesitte görülen mekanizma |
| --- | --- |
| Normal dolaşım | Dolumda kan sol kulakçıktan sol karıncığa, pompalamada sol karıncıktan aortaya ilerler. |
| Aort darlığı | Pompalamada ileri akış daha dar bir aort kapağı açıklığından geçer. |
| Mitral yetersizliği | Pompalamada ileri akışa ek olarak sol kulakçığa geri kaçış görülür. |

**Sınıfta kullanım.** Bir vaka ve evre seçip soruyu yanıtla. Kalbi döndürerek akışın yolunu incele. Parçacıkları duraklattığında sabit yön işaretleri görünür. **Şematik kesit** düğmesi aynı evrede normal ve seçili vakayı karşılaştırır. Telefonda iki kesit arasında geçiş yapabilirsin. Modelin renkleri anatomik yapıları ve öğretim akışlarını ayırt etmek için kullanılır.

3B modelin üzerinde fare tekerleğini yukarı çevirerek yaklaş, aşağı çevirerek uzaklaş. Dokunmatik yüzeyde iki parmakla dikey kaydırabilirsin. Modelin köşesindeki yüzde ölçeği gösterir. Telefonda **+** ve **−** düğmelerini kullan. **Ön görünüme dön** düğmesi açıyı ve ölçeği sıfırlar.

## Çalıştırma

Node.js 22.12 veya üstü ve npm gerekir. İlk kurulum ve geliştirme sunucusu için proje klasöründe çalıştır.

```sh
npm ci
npm run dev
```

Bilgisayarda Vite’ın yazdırdığı **Local**, aynı Wi-Fi üzerindeki telefonda **Network** adresini aç. Üretim paketini yerelde denemek için aşağıdaki komutları kullan.

```sh
npm run build
npm run preview
```

Veri ve ders kurallarını `npm test` ile çalıştır. Tarayıcı testleri üretim paketi üzerinden yürür.

```sh
npm run build
npx playwright install chromium
npm run test:e2e
```

Kurulu bir Chrome kullanılacaksa `PLAYWRIGHT_CHROMIUM_EXECUTABLE` değişkenine yürütülebilir dosyanın tam yolunu ver. Testler 1440 × 900 masaüstü ve 390 × 844 dokunmatik telefon profillerini açar. GitHub Pages yayını için depo yazma yetkisiyle `npm run deploy` son üretim paketini `gh-pages` dalına gönderir.

GitHub’dan alınan temiz kopyada üretim derlemesi, 11 birim testi ve 14 tarayıcı senaryosu geçti. Kontroller nabız dosyalarını, tekerlekle yakınlaştırmayı, üç vaka × iki evreyi, tahminden sonra açılan akışları, mobil etiket yerleşimini ve WebGL kullanılamadığında Canvas görünümünü kapsar.

## Nabız dosyası

**Benim Nabzım** ilk açılışta 12 dakikalık **Örnek kayıt · sentetik** ile gelir. Dinlenme, yürüyüş ve toparlanma düğmeleri kayıt üzerinde ilgili zamana gider. Grafik, seçili BPM ve üç boyutlu kalp aynı ölçümü izler. Kayıt oynatıcısı zamanı, modelin **Atım** düğmesi kalp hareketini duraklatır.

```csv
timestamp,bpm
2026-12-04T12:00:00Z,78
2026-12-04T12:00:05Z,81
```

```json
[
  { "timestamp": "2026-12-04T12:00:00Z", "bpm": 78 },
  { "timestamp": "2026-12-04T12:00:05Z", "bpm": 81 }
]
```

Zaman damgası saat dilimi içermeli. BPM sayısal olmalı. Dosya doğrulayıcı 1–300 aralığını kabul eder. Ölçümler zamana göre sıralanır. Aynı anda çelişen değer veya hatalı satır varsa önceki kayıt korunur. Ölçüm aralıklarının alt medyanının üç katı, 10 ile 60 saniye arasında sınırlanarak boşluk eşiğini verir. Eşiği aşan aralıkta çizgi kesilir, BPM alanı boş kalır ve kalp hareketi durur. Dosya tarayıcı belleğinde kalır. Mod değiştirince korunur, sayfa yenilenince örnek kayıt açılır.

## Kaynaklar ve görseller

- Kapaklar ve kalp döngüsü. [NHLBI, kalpte kan akışı](https://www.nhlbi.nih.gov/health/heart/blood-flow) · [OpenStax, kalp döngüsü](https://openstax.org/books/anatomy-and-physiology-2e/pages/19-3-cardiac-cycle) · [AHA, aort darlığı](https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-aortic-valve-stenosis) · [AHA, mitral yetersizliği](https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-mitral-valve-regurgitation)
- T-pozu gövdesi, damar ağı, cam kalp, iç odacıklar, akışlar ve kesitler Vitruvian için kodla üretildi. [OpenStax, kalp anatomisi](https://openstax.org/books/anatomy-and-physiology-2e/pages/19-1-heart-anatomy) · [OpenStax, dolaşım yolları](https://openstax.org/books/anatomy-and-physiology-2e/pages/20-5-circulatory-pathways)
- Three.js ve React Three Fiber MIT, Lucide ISC, DM Sans SIL Open Font License ile dağıtılır. Üretim paketindeki `bagimlilik-lisanslari.txt` ve `DM-Sans-LICENSE.txt` lisans metinlerini içerir.

## Dersleri genişletme ve gerçek bağlantılar

Dolaşım derslerinin evreleri, akışları ve mekanizma açıklamaları `src/atlas/data.ts` içindedir. Üç boyutlu model ve şematik kesit aynı vaka ve evre verisini kullanır. İç odacıkların ve akış yollarının geometrisi `src/anatomy/heartInteriorGeometry.ts` içindedir.

Muse Glimmer kartı **Hazır ders açıklaması** ile çalışır. Canlı servis için organizatörün doğruladığı uç nokta ve sunucuda saklanan anahtar gerekir. `LessonRequest` yalnız vaka, evre, yapı, soru ve kaynaklı ders özeti taşır. Saat için `LivePulseSource` arayüzü ayrı tutulur. Bir cihaz bağdaştırıcısı kesildiğinde arayüz son ölçümü zamanı ile korur.

Gerçek Muse çağrısı, fiziksel saat bağlantısı, fiziksel iOS/Android cihazlar ve bağımsız bir alan uzmanının ders incelemesi ilk sürümün doğrulamasına dahil edilmedi.
