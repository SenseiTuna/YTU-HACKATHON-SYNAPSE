# Telefon ve tablet için Vitruvian

[Anatomi denetimi](README.md) · [Derleme betiği](../../scripts/build-portable.mjs) · [Dokunmatik denetim](../../scripts/review-portable.mjs)

## Yerel paket

Node.js 24 ve Chrome veya Playwright Chromium kurulu bir geliştirme ortamında proje kökünden çalıştır.

```sh
npm ci
npm run build:portable
npm run test:portable
```

Çıktı `dist-app/` dizinidir. Bu dizin gelecekteki uygulamanın web içeriğidir. Telefonun kurulum dosyası ayrı üretilir. Betik sadece derlenmiş ön yüz kaynaklarını hazırlar. Bir mağaza hesabı, imzalama anahtarı veya mobil SDK kullanmaz.

Önizlemeler eklendiğinde iki dilli web dizini 293,1 MB, taşınabilir dizin 180,8 MB tuttu. Bunlar dosya boyutlarının toplamıdır. İndirme boyutu, cihazın anlık bellek tüketimi ve imzalı uygulamanın kapladığı alan farklı olabilir. Geometri çözünürlüğü iki derlemede de aynıdır.

- Türkçe ve İngilizce arayüzler kökteki aynı `anatomy/` dizinini kullanır. Aynı içeriğe sahip içe aktarılmış video dosyaları tek kopyadan sunulur.
- Doğrudan bağlantıda tarayıcı yalnızca seçilen bölge için veri ister. 22 büyük pakette özgün veriyle birlikte küçük bir önizleme istenir. Önizlemenin boyutu özgün paketin en fazla dörtte biridir. Önizleme döndürülebilir ve büyütülebilir. Yapıya dokunarak seçim ve sınama tam çözünürlüğü bekler. Önizleme yüklenemezse özgün dosya kullanılmaya devam eder.
- En son kullanılan doğrulanmış bölge paketleri açık sekmede en çok 4 MiB yer kaplayan bir önbellekte tutulur. Üç kalp karşılaştırması tek paketi paylaşır. Dokunmatik cihazlarda tam bedenin ayrıntılı katmanları sırayla çözülür. Kullanıcı katman kapattığında görüntüleyici o katmanın çizim kaynaklarını serbest bırakır.
- Telefonda ve dokunmatik tablette kapalı **Sağlık Asistanı** düğmesi atlas aramasının yanındadır. Açılan panel sayfanın üzerine gelir. Kapatıldığında modelin alt araç çubuğuna erişilebilir. Sınamak için `tests/browser/anatomyFixes.spec.ts` dosyasını iki dilde çalıştıran tarayıcı testini kullan.
- Yerleşik [gzip akışı](https://developer.mozilla.org/en-US/docs/Web/API/DecompressionStream) yoksa uygulama paketindeki çözücü kullanılır. 3B görünüm için WebGL 2 gerekir. Donanım desteği ve bellek kullanımı fiziksel cihazda kontrol edilmelidir.
- Test sunucusu uygulama dosyalarını cihaz içindeki yerel adresi taklit ederek sunar. Dış ağ erişimi engellenir. Bu kontrol, internet sitesinin daha önce ziyaret edilmiş olmasını veya tarayıcı önbelleğini gerektirmez.

## İlk görüntü ve tam çözünürlük

Yerel üretim derlemesi, Chrome telefon emülasyonu, 390 × 844 piksel, 120 ms gecikme ve saniyede 400.000 bayt indirme sınırı kullanıldı. Her ölçüm yeni tarayıcı bağlamında iki kez çalıştırıldı. Tablo, sayfa başlangıcından görüntüleyicinin önizlemeyi kabul etmesine ve sınamanın etkinleşmesine kadar geçen sürelerin ortalamasını verir. Önceki sürüm `1534cb5` ilk kare için tam paketi bekliyordu.

| Doğrudan açılan bölge | Eski sürüm | İlk görüntü | Tam çözünürlük |
|---|---:|---:|---:|
| Sağ göz ve retina | 3,48 sn | 2,67 sn | 3,32 sn |
| Koroner damarlar | 3,20 sn | 2,61 sn | 3,25 sn |

Bu kısa deneme ilk görüntüyü sınar. Önizleme de veri aktarır. Koroner damarların tam paketi bu denemede ortalama 0,05 saniye daha geç hazır oldu. 22 önizlemenin toplamı 787.232 bayt, karşılık gelen tam paketler 9.097.522 bayt. Bir bölge seçildiğinde yalnızca o bölgenin dosyaları istenir. Gerçek ağda gecikme, tarayıcı önbelleği ve cihaz performansı süreleri değiştirir.

## Kapsam

| Akış | Doğrulama |
|---|---|
| Tablet | 820 × 1180 ve 1180 × 820. Korneayı gösterme, iki parmakla büyütme, tek parmakla döndürme, cihaz yönünü değiştirme, sınama moduna geçiş ve mitral karşılaştırma. |
| Telefon | 844 × 390 ve 390 × 844. İngilizce diz incelemesi, kalp katmanı, vaka içinde normal kapak ve yerel sessiz kayıt. Yerleşik gzip akışı kapatılarak ikinci yol da denendi. |
| İnternet gerektiren işlemler | Buluttaki sağlık asistanı, giriş, hesap eşitleme ve harici kaynak bağlantıları. Bu hizmetler yerel içerik testinin dışında. |

Görüntüler `.qa/portable/` altında üretilir. Tarayıcı emülasyonu gerçek bir iPad, iPhone veya Android cihazının grafik sürücüsünü, ısınmasını ya da bellek sınırını ölçmez.

## Uygulamaya geçiş

1. [Capacitor kurulumunda](https://capacitorjs.com/docs/getting-started) web içeriği için [webDir](https://capacitorjs.com/docs/config) değerini `dist-app` seç. Yerel uygulama sunucusu iki dilin alt dizinlerini, göreli model yollarını ve medya isteklerini sunabilmeli. HTML dosyasını doğrudan dosya yöneticisinden açmak bu ortamı sağlamaz.
2. iOS ve Android için uygulama kimliği, imza, yetki ve kimlik doğrulama dönüş bağlantılarını ayrı yapılandır. API tarafında izin verilen uygulama kökenlerini denetle. Gizli anahtarları uygulama paketine ekleme.
3. Cihazlarda uçak modunda soğuk başlatmayı, en ağır katmanları arka arkaya açıp kapatmayı, ekran yönünü, çentik ve sistem çubuklarını, videoları ve uygulama arka plandan döndüğünde 3B görünümün korunmasını sına. Ağa yeniden bağlanınca oturum ve senkronizasyon akışlarını ayrıca kontrol et.
