# Vitruvian

Vitruvian, dolaşım anatomisini ve kalp kapak hastalıklarını görüntüleyen Türkçe bir web uygulamasıdır. Tam vücut modelinde damarları izleyebilir, saydam kalpte odacıkları, kapakları ve akış yönlerini inceleyebilirsin.

[Vitruvian’ı aç](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/) · [Hastalık Atlası](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/#atlas)

| Vaka | 3B kalpte ve şematik kesitte görülen mekanizma |
| --- | --- |
| Normal dolaşım | Dolumda kan sol kulakçıktan sol karıncığa, pompalamada sol karıncıktan aortaya ilerler. |
| Aort darlığı | Pompalamada ileri akış daha dar bir aort kapağı açıklığından geçer. |
| Mitral yetersizliği | Pompalamada ileri akışa ek olarak sol kulakçığa geri kaçış görülür. |

Vaka açıldığında kasılma, gevşeme, kapak hareketleri ve kan akışı ortak bir döngüde oynar. Ayrıntıların görülebilmesi için referans döngü 4,8 saniyeye yavaşlatılmıştır. **Dolum** veya **Pompalama** düğmesi seçili evreyi sabitler. **Şematik kesit** ile aynı evredeki normal kalbi ve seçili vakayı karşılaştırabilirsin. Azaltılmış hareket tercihinde model durağan açılır, oynatma düğmesiyle başlatılabilir.

**Akış yönünü tahmin et** seçeneği döngüyü durdurur ve bir yön seçilene kadar okları ve bulguları gizler.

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

Veri, akış ve animasyon kontrollerini `npm test` ile çalıştır. Tarayıcı testleri üretim paketini kullanır.

```sh
npm run build
npx playwright install chromium
npm run test:e2e
```

Kurulu bir Chrome kullanılacaksa `PLAYWRIGHT_CHROMIUM_EXECUTABLE` değişkenine yürütülebilir dosyanın tam yolunu ver. Testler 1440 × 900 masaüstü ve 390 × 844 dokunmatik telefon profillerini açar. GitHub Pages yayını için depo yazma yetkisiyle `npm run deploy` son üretim paketini `gh-pages` dalına gönderir.

11 birim testi ve 18 tarayıcı senaryosu geçti. Tarayıcı testleri üç vakanın iki evresini, kalp hareketini durdurup sürdürmeyi, WebGL ve Canvas görünümlerini, mobil kamera kontrollerini ve nabız dosyalarını kapsar. Animasyon, çizilen kareler ve karıncığın konumu karşılaştırılarak doğrulanır.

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

## Vaka verileri ve saat bağlantısı

Vakalardaki evreler, akış yolları ve kapak durumları `src/atlas/data.ts` içindedir. 3B model ve şematik kesit aynı vaka verisini ve animasyon saatini kullanır. İç odacıklar ve akışların geometrisi `src/anatomy/heartInteriorGeometry.ts` içindedir.

Kişisel nabız kaydı yalnızca **Benim Nabzım** ekranındaki kalp temposunu belirler. Saat bağlantısı için `LivePulseSource` arayüzü vardır. Bir bağdaştırıcı kesildiğinde arayüz son ölçümü zamanı ile korur.

Tarayıcı doğrulaması masaüstü Chrome ve dokunmatik telefon emülasyonunda yapılmıştır. Fiziksel saat entegrasyonu ve bağımsız klinik doğrulama açık işlerdir.
