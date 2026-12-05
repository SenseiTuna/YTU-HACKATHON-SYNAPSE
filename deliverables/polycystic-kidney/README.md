# Otozomal dominant polikistik böbrek hastalığı

[Etkileşimli model](model.html) · [Sağlıklı ve hastalıklı böbrek](karsilastirma.png) · [Sessiz kayıt](sessiz.webm) · [Kabul sonucu](kabul.md)

**Giriş.** Kimlik `polycystic-kidney`, model girişi `polycystic-kidney.html`, aynı kaynaklı hologram girişi `./polycystic-kidney.html?inline=1`. Çevrimdışı HTML kodu ve materyalleri içerir. Üretim derlemesinde video ve karşılaştırma aynı girişe göre `./evidence/polycystic-kidney/sessiz.webm` ve `./evidence/polycystic-kidney/karsilastirma.png` yollarındadır.

**İnceleme.** Sol böbrek önce dıştan görülür. Koronal düzlem açıldığında kistlerin farklı derinliklerdeki sınırlarını ve aralarında kalan dokuyu izleyin. Erken ve ileri evredeki kesitleri hilusu referans alarak karşılaştırın. Kesit derinliği aynı evrede elle değiştirilebilir. İki örnek ortak dünya koordinatlarını ve kamera ölçeğini kullanır.

**Zaman.** 14 saniyelik anlatım, yıllar içinde gelişebilen değişimi kısaltır. Böbrek büyüklüğü, kist çapı ve aradaki doku kalınlığı şematiktir. Bu modelden GFR veya hastaya özgü bir işlev yüzdesi hesaplanmaz. [NIDDK · Autosomal Dominant Polycystic Kidney Disease](https://www.niddk.nih.gov/health-information/kidney-disease/polycystic-kidney-disease/autosomal-dominant-pkd)

**Kontroller.** Sağlıklı/Hastalıklı seçimi kamera konumunu ve evreyi korur. Oynat/Duraklat ve Başa sar anlatımı yönetir. Evre sürgüsü değişimin zamanını, Koronal kesit derinliği sürgüsü ise o andaki kesme düzlemini değiştirir. Çekim sırası düğmesi otomatik kesit hareketine döner. Etiketler açılıp kapatılabilir. Sürükleme döndürür; tekerlek ve yakınlaştırma düğmeleri ölçeği değiştirir.

**Anatomi.** Fibröz kapsül böbreği dıştan çevreler. Parankim korteks ve medullayı içerir. Kaliksler böbrek havuzcuğuna açılır ve havuzcuk üreterle devam eder. Modelde kist duvarları ile bu açık drenaj yolunun seyri ayrı izlenebilir. [NCI · Anatomy of the Kidney and Ureter](https://training.seer.cancer.gov/kidney/anatomy/)

**Kaynak ve lisans.** Anatomik yüzeyler ve materyaller proje koduyla üretilmiştir. Karşılaştırma ve video gerçek tarayıcı çıktılarıdır. Kaynak yayınlardan görüntü alınmamıştır. Model kodu için ayrı bir yeniden dağıtım lisansı belirtilmemiştir. [Bağımlılık lisansları](bagimlilik-lisanslari.txt) · [Space Grotesk lisansı](Space-Grotesk-LICENSE.txt)

### Tekrar üretme

Depo kökünde `npm ci` ile bağımlılıkları kurun. `npm run dev` sonrası model girişini açabilirsiniz.

1. `node src/previews/polycystic-kidney/package.mjs` ile taşınabilir HTML'yi oluşturun.
2. `npx playwright install chromium` çalıştırın veya `PLAYWRIGHT_CHROMIUM_EXECUTABLE` ile Chrome yolunu verin.
3. `node tests/polycystic-kidney/accept.cjs` ile eşleşen PNG’leri ve etiketsiz video karelerini üretin.
4. OpenCV ve Pillow kurulu Python ortamında `python tests/polycystic-kidney/export.py` çalıştırın.
5. `node tests/polycystic-kidney/controls.cjs` ile masaüstü ve telefon kabulünü tekrarlayın.
6. `npm run build` ardından `node tests/polycystic-kidney/pages.cjs` ile üretim derlemesinin `/v2/` altında aynı kaynaklı iframe içinde çalıştığını doğrulayın.

[R3F bileşeni](../../src/models/polycystic-kidney/PolycysticKidneyModel.tsx) · [Kamera ve etiketlerin çalışan örneği](../../src/previews/polycystic-kidney/Viewer.tsx)
