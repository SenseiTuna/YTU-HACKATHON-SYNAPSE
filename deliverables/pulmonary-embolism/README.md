# Pulmoner emboli

**Model kimliği** `pulmonary-embolism`. [Model girişi](../../pulmonary-embolism.html) · [Sağlıklı/hastalıklı karşılaştırma](../../public/evidence/pulmonary-embolism/karsilastirma.png) · [Sessiz tarayıcı kaydı](../../public/evidence/pulmonary-embolism/sessiz.webm) · [Kabul sonucu](kabul.md)

**Giriş** `pulmonary-embolism.html`. Atlasın aynı kaynaklı hologram alanında `./pulmonary-embolism.html?inline=1` kullanılır. Vite bu kimliği organ kataloğundan keşfeder. Açılışta önden bakılan iki akciğer ve sağ karıncık görünür. Hastanın sağ akciğeri izleyicinin solundadır.

**Çekim** 12 saniyelik sonlu bir anlatımdır. Pıhtı sağ karıncıktan pulmoner gövdeye taşınır. İlk 4,8 saniye içinde sağ akciğerde seçilen dalın çatalına takılır. Kamera aynı alana yaklaşır. Yakın kesitte kırmızı diskler kanın, açık renkli halkalar havanın hareketini gösterir. Son karede tıkaç yerinde kalır. Karşılaştırmanın her satırında kamera ve evre eşleşir. Kayıt kare kare örneklenerek 12 kare/sn hızında kodlanmıştır.

**Kontroller** Sağlıklı/Hastalıklı, Oynat/Duraklat, Başa sar, evre sürgüsü, evre düğmeleri, etiketler, sürükleyerek döndürme ve tekerlekle yakınlaştırma. Hareket azaltma tercihinde evre elle ilerletilebilir.

### Model kapsamı ve kaynak

Bu örnekte segmental arterin bir dalı tamamen kapanır. Komşu dalda kan akımı, eşlik eden hava yolunda ise alveollere hava girişi sürer. Parçacık yoğunlukları ve zamanlar şematiktir. Klinik ölçüm veya infarkt alanı üretilmez. [NHLBI, Pulmonary Embolism](https://www.nhlbi.nih.gov/health/pulmonary-embolism)

Geometri, malzemeler ve hareketler proje kodunda üretilmiştir. Görüntüler bu modelin Chrome çıktısıdır. Kaynak yayından görsel alınmamıştır. Model kodunun yeniden yayımı için ayrı bir lisans tanımlanmamıştır. [Bağımlılık lisansları](bagimlilik-lisanslari.txt) · [Space Grotesk](Space-Grotesk-LICENSE.txt)

### Tekrar üretim

Pages derlemesinde sessiz kayıt ve karşılaştırma giriş sayfasına göre `./evidence/pulmonary-embolism/sessiz.webm` ve `./evidence/pulmonary-embolism/karsilastirma.png` yollarındadır.

Depo kökünde Node bağımlılıklarını `npm ci` ile kurun. `npm run dev` model girişini açar. `npm run build` Pages için göreli yolları kullanan üretim derlemesini oluşturur. Taşınabilir HTML için `node src/previews/pulmonary-embolism/package.mjs` çalıştırın.

1. `npx playwright install chromium` çalıştırın veya `PLAYWRIGHT_CHROMIUM_EXECUTABLE` ile kurulu Chrome’u seçin.
2. `node tests/pulmonary-embolism/controls.cjs` ile masaüstü ve telefon kabulünü çalıştırın.
3. `node tests/pulmonary-embolism/accept.cjs` ile eşleşen PNG’leri ve etiketsiz kayıt karelerini üretin.
4. Python ortamında `opencv-python` ve `Pillow>=10.1` ile `python tests/pulmonary-embolism/export.py` çalıştırın. Çıktılar bu klasöre yazılır.

[Tipli R3F bileşeni ve kamera hedefi](../../src/models/pulmonary-embolism/PulmonaryEmbolismModel.tsx) · [Çalışan kullanım örneği](../../src/previews/pulmonary-embolism/Viewer.tsx)
