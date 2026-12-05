# Epilepsi · temporal kortekste fokal nöbet örneği

[Atlas modeli](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/#atlas/organ/brain/epilepsy) · [Karşılaştırma](../../public/evidence/epilepsy/karsilastirma.png) · [Etiketsiz sessiz kayıt](../../public/evidence/epilepsy/sessiz.webm) · [Kabul kaydı](kabul.md)

**Kimlik ve giriş.** `epilepsy` · `epilepsy.html` · aynı kaynaklı hologram alanında `./epilepsy.html?inline=1`. Üretim derlemesinde karşılaştırma ve kayıt `./evidence/epilepsy/karsilastirma.png` ve `./evidence/epilepsy/sessiz.webm` yollarında bulunur.

**Çekim.** Geniş açı iki hemisferi ve sulkusları gösterir. Kamera hastanın sol temporal korteksine yaklaşır. Sağlıklı örnekte küçük topluluklar farklı zamanlarda etkinleşir. Hastalıklı örnekte önce sınırlı bir topluluk eşzamanlı etkinleşir; bağlantılı komşu topluluk onu izler. Fokal kalış seçiminde olay yerel ağda kalır. Daha geniş ağa yayılım seçiminde aynı başlangıcı daha uzak bir kortikal topluluğun katılımı izler. Karşılaştırmada her sütundaki kamera, ölçek ve zaman üç örnekte de eşleşir.

**Zaman ve kontroller.** 14 saniyelik sonlu anlatım başlangıç, odak ve yayılımı yavaşlatılmış olarak gösterir. Sağlıklı/Hastalıklı ve iki yayılım seçimi zamanı korur. Oynat/Duraklat, Başa sar, evre düğmeleri ve zaman sürgüsü hareketi denetler. Etiketler açılıp kapatılabilir. Sürükleyerek döndürme, tekerlekle yakınlaştırma ve kamera sıfırlama vardır. Hareket azaltma tercihinde sabit açılış ve elle ilerletme kullanılabilir.

**Yorum sınırı.** Tek bir nöbet örneği epilepsi tanısı koydurmaz. Sol temporal yerleşim ve gösterilen bağlantılar bu vaka için seçilmiştir. Yüzey izleri nöron topluluklarının etkinliğini temsil eder. Model EEG kaydı, hasta ölçümü veya her nöbet için geçerli bir yayılım rotası sunmaz. [NINDS · Epilepsy and Seizures](https://www.ninds.nih.gov/health-information/disorders/epilepsy-and-seizures) · [ILAE · Updated Classification of Epileptic Seizures](https://www.ilae.org/guidelines/definition-and-classification/updated-classification-of-epileptic-seizures-2025)

**Kaynak ve lisans.** Geometri, malzeme ve hareketler proje kodunda oluşturulmuştur. PNG ve WebM dosyaları gerçek tarayıcı çıktılarından üretilmiştir. Kaynak yayınlardan görsel alınmamıştır. Model kodu için ayrı bir yeniden dağıtım lisansı belirtilmemiştir. [Paket bağımlılıklarının lisansları](bagimlilik-lisanslari.txt) · [Space Grotesk lisansı](Space-Grotesk-LICENSE.txt)

### Tekrar üretme

Depo kökünde `npm ci` ile bağımlılıkları kurun. `npm run dev` geliştirme girişini açar.

1. `node src/previews/epilepsy/package.mjs` ile çevrimdışı HTML'yi oluşturun.
2. `npx playwright install chromium` çalıştırın veya `PLAYWRIGHT_CHROMIUM_EXECUTABLE` ile Chrome’un yolunu verin.
3. `node tests/epilepsy/accept.cjs` ile eşleşen örnekleri ve etiketsiz video karelerini alın.
4. OpenCV ve Pillow kurulu Python ortamında `python tests/epilepsy/export.py` ile kaydı, karşılaştırmayı ve Pages medya dosyalarını üretin.
5. `node tests/epilepsy/controls.cjs` ile masaüstü ve telefon kabulünü çalıştırın.
6. `npm run build` ve ardından `node tests/epilepsy/pages.cjs` ile aynı kaynaklı iframe ve medya yollarını doğrulayın.
