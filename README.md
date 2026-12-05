# Vitruvian v2.4

Vitruvian, beş vücut sisteminin anatomisini ve 35 hastalık modelini aynı hologram alanında gösteren bir telemetri konsoludur. [v2 önizlemesi](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/) · [İlk Vitruvian sürümü](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/)

- **Canlı telemetri ve saat** dinlenme (68 BPM), yüksek efor (148 BPM) ve stres ve uykusuzluk profillerini sentetik ölçümlerle gösterir. Dosya modunda konsol kayıtlı kanalları ve ölçüm özetini gösterir. Kan basıncının iki bileşeni de kayıtlıysa nabız basıncı hesaplanır.
- **Organ haritası** atlasın girişidir. Hologramdaki organa tıklanınca ilişkili hastalıklar ve anatomik yapılar açılır. Sistem filtresi üst üste gelen organları ayırır. Kalp ve mevcut dolaşım vakalarına ek olarak solunum, sindirim, boşaltım ve sinir sistemleri seçilebilir. Bu dört sistemde 5 solunum, 6 sindirim, 5 boşaltım ve 4 sinir sistemi modeli bulunur. Hastalık seçildiğinde model hologram alanında açılır; ilişkili anatomik yapılar, klinik açıklamalar ve sessiz kayıt aynı ekrandan erişilebilir. Modellerin üretim tarifleri [SİSTEM MODELLERİ](SISTEM_MODELLERI.md) dosyasındadır.
- **Dolaşım modelleri** üç kategoride 15 vaka içerir. Vaka seçildiğinde etkileşimli model hologram alanında açılır. Aynı alanda sessiz kayda geçilebilir. Derin ven trombozunda yerel trombüs ve olası pulmoner emboli rotası ayrı ayrı izlenebilir. Her modelin altında nedenler, patofizyoloji, belirti ve muayene bulguları, tanısal yaklaşım, komplikasyonlar ve klinik kaynaklar bulunur.
- **Tarama modeli** fareyle veya dokunarak döner. Tekerlek, artı/eksi ve dikey yön tuşları ölçeği değiştirir. WebGL kullanılamadığında Canvas modeli ve şematik kesit açılır. Azaltılmış hareket tercihinde görünümler durağan açılır.

## Yerel kullanım

Node.js 22.12 veya üstü gerekir.

~~~sh
npm ci
npm run dev
~~~

Üretim denetimi için aşağıdaki komutları çalıştırın.

~~~sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
~~~

Tarayıcı testleri 1440 × 900 masaüstü ve 390 × 844 telefon profillerini kullanır. Kurulu Chrome ile çalıştırmak için yürütülebilir dosyanın yolunu `PLAYWRIGHT_CHROMIUM_EXECUTABLE` değişkenine verin.

Tarayıcı senaryoları profil seçimi, WebGL kamera ve termal katman, faz denetimi, CSV/JSON/XML yükleme, Canvas görünümü ve 15 vakanın Türkçe karşılaştırmalarıyla anatomik sözlüğünü kapsar. Masaüstü ve telefon profilleri aynı senaryoları çalıştırır.

`npm run deploy` üretim paketini `gh-pages` dalının `v2/` klasörüne yazar. `main` dalı ilk sürümün kaynak kodudur.

## Sağlık Asistanı

Sağ alt terminal genel tıbbi soruları ve atlasın açık vakasını yanıtlar. Meta Llama, mevcut klinik profillerdeki vaka bilgilerini kullanır. Kaynak bağlantıları sunucudaki atlas kaydından gelir. Dosya yüklerken izin verilirse ön değerlendirme başlar. Dosya, adı, zaman damgaları ve ham EKG tarayıcıda kalır. Cloudflare Workers AI’ya yalnızca kullanıcı paylaşmayı seçtiğinde seçili kanalların örnek sayısı, aralığı ve ortalaması gönderilir.

Parkinson ve aort darlığı için Llama, soruyla ilgili 3B görünümü önerebilir. Atlas, kullanıcı bağlantıya dokunduğunda doğrulanmış görünümü açar. Asistanın ürettiği metin veya komutlar tarayıcıda kod olarak çalıştırılmaz.

GitHub Pages arayüzü sunar. Worker içindeki `AI` binding’i Meta Llama 3.3 çağrısını yapar. Cloudflare hesabının Workers Free planı günlük Workers AI kotası sağlar. Ücretli plana geçiş gerekmeden kota dolana kadar deneme yapılabilir. [Workers AI fiyatlandırması](https://developers.cloudflare.com/workers-ai/platform/pricing/)

1. Ücretsiz bir Cloudflare hesabıyla Wrangler’a giriş yapın ve Worker’ı yayımlayın.
   ~~~sh
   npx wrangler login
   npx wrangler deploy
   ~~~
2. Arayüzü derlemeden önce `VITE_ASSISTANT_URL` değişkenine dağıtılan Worker’ın tam `https://…/api/assistant` adresini verin. Windows PowerShell’de örnek kullanım aşağıdadır.
   ~~~powershell
   $env:VITE_ASSISTANT_URL = 'https://vitruvian-assistant.<hesap>.workers.dev/api/assistant'
   npm run build
   ~~~
3. Yerelde bir terminalde `npx wrangler dev --var APP_ORIGINS:http://localhost:5173,http://127.0.0.1:5173`, diğerinde `npm run dev` çalıştırın. Vite asistan isteklerini yerel Worker’a iletir. AI binding çağrısı Cloudflare hesabının kotasını kullanır.

API adresi ayarlanmadan yapılan GitHub Pages derlemesinde arayüz bağlantı durumunu gösterir ve ölçüm özetini yerelde sunar.

## Dosya girişleri

CSV başlığı veya JSON nesneleri `timestamp` ve ölçüm alanları kullanır. Kanallar birbirinden bağımsızdır.

~~~csv
timestamp,bpm,systolic,diastolic,spo2,hrv,resistance,ecg
2026-12-04T12:00:00Z,78,122,78,98,54,1010,
2026-12-04T12:00:05Z,81,,,98,,,
~~~

| Alan | Birim |
| --- | --- |
| `bpm` | Atım/dakika |
| `systolic`, `diastolic` | mmHg |
| `spo2` | Yüzde |
| `hrv` | ms. Cihazın bildirdiği yöntemle saklanan değer |
| `resistance` | dyn·s/cm⁵ |
| `ecg` | Zaman damgalı mV örneği |

Normalleştirilmiş CSV ve JSON kayıtlarında ISO 8601 zaman damgasına saat dilimini ekleyin. Garmin Connect etkinlik özetlerinde `Date` ve `Avg HR` başlıkları desteklenir. Saat dilimi yoksa tarayıcının yerel saati kullanılır. Ortalama nabız ayrı etiketlenir. Apple Sağlık’ın dışa aktardığı arşivden çıkarılan `export.xml` ve eşdeğer `records` JSON dizisi nabız, sistolik/diyastolik basınç, SpO₂ ve SDNN HRV kayıtlarını içe alabilir. [Garmin dışa aktarma](https://support.garmin.com/en-US/?faq=W1TvTPW8JZ6LfJSfK512Q8) · [Apple Sağlık dışa aktarma](https://support.apple.com/guide/iphone/share-your-data-in-health-iph5ede58c3d/ios)

Dosyalar tarayıcı belleğinde işlenir. Canlı saat bağlantısı için cihaz entegrasyonu gerekir. Nabız hızı tek başına EKG, SpO₂, kan basıncı veya kişisel hastalık sonucu üretmez. Ekrandaki termal renkler seçilen simülasyonu işaretler.

## Kaynaklar ve lisanslar

Dolaşım vakalarının sağlıklı–hastalıklı karşılaştırmaları ve Latince–Türkçe yapı adları `src/v2/caseGuides.ts` içinde yer alır. Organ haritasındaki 20 yeni vaka dahil 35 klinik profil `src/v2/clinicalProfiles.ts` üzerinden sunulur. Vaka seçildiğinde nedenler, mekanizma, muayene bulguları, tanısal yaklaşım, komplikasyonlar ve başvurulan klinik kaynaklar birlikte açılır.

Bir model paketi proje kökünde `<kimlik>.html` veya `models/<kimlik>/index.html` girişi sunabilir. Vite mevcut girişleri geliştirme sunucusu başlarken ve üretim derlemesinde bulur. Her giriş kendi kontrollerini yükler. GitHub Pages üzerindeki V2 alt dizini için varlık yollarını göreli kullanın.

Kalp yetersizliğinde tek atım, sistol sonundan geçerek dolumu tamamlar. Enfarktüsün ilk oynatımı dört evreyi baştan gösterir. Aort darlığı, atriyal fibrilasyon ve hipertansiyondaki kılavuzlu çekimlerin kendi zaman çizelgeleri vardır. Sürekli atım görünümleri bir döngü tamamlandığında bir sonrakine geçer.

Patoloji tanımları ve başvuru adresleri `src/v2/pathologies.ts` içindedir. Anatomik model, termal shader ve şematik kesitler proje kodundan üretilir.

Space Grotesk ve JetBrains Mono SIL Open Font License kapsamındadır. Yazı tipi lisansları ve bağımlılık lisansları üretim paketinde yer alır.
