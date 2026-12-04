# Vitruvian

Vitruvian, fizyoloji ve hastalık mekanizmaları için Türkçe bir öğrenci laboratuvarıdır. Modelde bir organa dokunarak dersine geçebilir, Hastalık Atlası’nda hastalık veya yapı adıyla arama yapabilirsin. İlk sürüm beş sistemi kapsar.

[Vitruvian’ı aç](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/) · [Doğrudan Hastalık Atlası’na git](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/#atlas)

| Sistem | Derste incelenen mekanizma |
| --- | --- |
| Solunum | Astımda bronş açıklığı ve hava geçişi |
| Sinir | Multipl sklerozda miyelin ve sinir iletimi |
| Üriner | Üreterdeki taşın idrar akışına etkisi |
| Sindirim | Gastroözofageal reflüde mide içeriğinin hareketi |
| Dolaşım | Normal dolaşım, aort darlığı ve mitral yetersizliğinde dolum ve pompalama |

**Sınıfta kullanım.** Öğrenci cevabını seçince normal yapı ve vaka şemaları mekanizmayı gösterir. Kapak derslerinde döngüyü oynatabilir, istediğin evrede durdurabilirsin. Telefonda karşılaştırma düğmesi, seçili evreyi koruyarak iki kesit arasında geçer.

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

İlk sürüm GitHub’dan temiz kopyaya kuruldu. Üretim derlemesi, 11 birim testi ve 12 tarayıcı senaryosu geçti. Canlı adreste her iki ekran boyutunda örnek nabız kaydı açıldı, modelden beyin seçilerek multipl skleroz sorusu yanıtlandı ve mitral yetersizliği dersinde geri akış görüntülendi.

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
- Diğer sistemlerin mekanizmaları. [NHLBI, astım](https://www.nhlbi.nih.gov/health/asthma/attacks) · [NINDS, multipl skleroz](https://www.ninds.nih.gov/sites/default/files/2025-05/multiple-sclerosis-hope-through-research.pdf) · [NIDDK, böbrek taşları](https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-stones/definition-facts) · [NIDDK, reflü](https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults)
- Vücut, organlar, kart çizimleri ve şematik kesitler Vitruvian için kodla üretilmiş özgün öğretim modelleridir. Anatomik yerleşim için OpenStax *Anatomy and Physiology 2e* kullanıldı. [Kalp](https://openstax.org/books/anatomy-and-physiology-2e/pages/19-1-heart-anatomy) · [Akciğerler](https://openstax.org/books/anatomy-and-physiology-2e/pages/22-2-the-lungs) · [Merkezi sinir sistemi](https://openstax.org/books/anatomy-and-physiology-2e/pages/13-2-the-central-nervous-system) · [Böbrek](https://openstax.org/books/anatomy-and-physiology-2e/pages/25-3-gross-anatomy-of-the-kidney) · [Mide](https://openstax.org/books/anatomy-and-physiology-2e/pages/23-4-the-stomach)
- Three.js ve React Three Fiber MIT, Lucide ISC, DM Sans SIL Open Font License ile dağıtılır. Üretim paketindeki `bagimlilik-lisanslari.txt` ve `DM-Sans-LICENSE.txt` lisans metinlerini içerir.

## Dersleri genişletme ve gerçek bağlantılar

Sistemler ve genel ders verileri `src/lessons/systems.ts`, kapak vakaları ve iki evreye ait akışlar `src/atlas/data.ts` içindedir. Katalog bunları birleştirir. Yeni bir hastalık için hedef, odak yapı, soru, seçenekler, mekanizma ve kaynak tanımlanır. Gereken yeni kesit ilgili şema bileşenine eklenir.

Muse Glimmer kartı **Hazır ders açıklaması** ile çalışır. Canlı servis için organizatörün doğruladığı uç nokta ve sunucuda saklanan anahtar gerekir. `LessonRequest` yalnız vaka, evre, yapı, soru ve kaynaklı ders özeti taşır. Saat için `LivePulseSource` arayüzü ayrı tutulur. Bir cihaz bağdaştırıcısı kesildiğinde arayüz son ölçümü zamanı ile korur.

Gerçek Muse çağrısı, fiziksel saat bağlantısı, fiziksel iOS/Android cihazlar ve bağımsız bir alan uzmanının ders incelemesi ilk sürümün doğrulamasına dahil edilmedi.
