# Gastroözofageal reflü hastalığı · GÖRH

[Çevrimdışı modeli aç](model.html) · [Eşlenmiş karşılaştırma](karsilastirma.png) · [Etiketsiz, sessiz kayıt](sessiz.webm) · [Kabul kaydı](kabul.md)

**Entegrasyon.** Katalog kimliği `gerd`, tarayıcı girişi `gerd.html`, aynı kaynaklı hologram girişi `./gerd.html?inline=1`. Üretim derlemesinde kayıt ve karşılaştırma `./evidence/gerd/sessiz.webm` ve `./evidence/gerd/karsilastirma.png` yollarından yüklenir.

**Çekim.** Eğik uzun eksende distal özofagus, diyafram geçişi ve mide girişinin ilişkisi görülür. İlk harekette lokmanın arkasından ilerleyen kasılmayı ve lokmanın sfinkterden mideye geçişini izleyin. Ardından bariyer tonusunu geri kazanır. GÖRH örneğinde daha sonraki geçici gevşeme sırasında mide içeriğinin bir bölümü yukarı çıkar. Temizleyici kasılma bu içeriği mide yönüne taşır. Sağlıklı örnek aynı kamera ve evrede karşılaştırma sağlar. Ayrı mukoza görünümü olası yüzey etkisini incelemeye yarar.

**Model varsayımı.** Anatomi ve hareketler şematiktir. Alt özofagus sfinkteri çevresel kas tonusuyla, diyafram krusları çevresindeki anatomik yapılarla gösterilir. Geçici gevşeme yutma sırasında fizyolojik açılmadan ayrı gösterilir. Tek bir olay tanısal değildir. Erozyon her reflü olgusunda görülmez. [NIDDK, reflü mekanizması](https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/symptoms-causes) · [Mittal ve Fisher, yutma ve geçici gevşemede diyafram kruslarının etkinliği](https://pubmed.ncbi.nlm.nih.gov/2210234/)

**Kaynak ve lisans.** Model yüzeyleri, malzemeleri ve hareketleri proje kodunda oluşturulmuştur. PNG ve WebM dosyaları gerçek tarayıcı çıktılarıdır. Kaynak yayından görsel alınmamıştır. Model kodu için ayrı bir yeniden dağıtım lisansı belirtilmemiştir. [Bağımlılık lisansları](bagimlilik-lisanslari.txt) · [Space Grotesk lisansı](Space-Grotesk-LICENSE.txt)

### Tekrar üretim

Anlatım 14 saniyedir. Açılış genel anatomiyi gösterir; yaklaşma bittikten sonra kamera yutma, reflü ve temizlenme boyunca aynı kalır. Oynat/Duraklat, Başa sar, evre düğmeleri ve sürgü zamanı denetler. Kamera sürüklenerek döner, tekerlek veya yakınlaştırma düğmeleriyle ölçeklenir. Mukoza, Etiketler ve Gri tonlar ayrı ayrı açılabilir. Son olay kadrajda kalır.

[Tipli React Three Fiber bileşeni](../../src/models/gerd/GerdModel.tsx) · [Kamera ve işaret çizgileri](../../src/previews/gerd/Viewer.tsx)

Depo kökünde Node bağımlılıklarını `npm ci` ile kurun. `npm run dev` model girişini, `npm run build` Pages derlemesini hazırlar.

1. `node src/previews/gerd/package.mjs` ile indirilebilir HTML dosyasını oluşturun.
2. `npx playwright install chromium` çalıştırın veya `PLAYWRIGHT_CHROMIUM_EXECUTABLE` ile Chrome yolunu verin.
3. `node tests/gerd/controls.cjs` ile masaüstü ve telefon kabulünü çalıştırın.
4. `node tests/gerd/accept.cjs` ile iki örneği aynı evrelerde ve aynı kameradan kaydedin.
5. Python ortamında OpenCV ve Pillow kurulu iken `python tests/gerd/export.py` çalıştırın. Betik 168 karelik sessiz videoyu ve karşılaştırmayı oluşturup Pages dosyalarını da günceller.
6. `npm run build` ardından `node tests/gerd/pages.cjs` ile üretim dosyalarının aynı kaynaklı iframe içinde ve `/v2/` altında açıldığını denetleyin.
