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

İlk ölçümde iki dilli web dizini 291,5 MB, taşınabilir dizin 179,9 MB tuttu. Bunlar dosya boyutlarının toplamıdır. İndirme boyutu, cihazın anlık bellek tüketimi ve imzalı uygulamanın kapladığı alan farklı olabilir. Geometri çözünürlüğü iki derlemede de aynıdır.

- Türkçe ve İngilizce arayüzler kökteki aynı `anatomy/` dizinini kullanır. Aynı içeriğe sahip içe aktarılmış video dosyaları tek kopyadan sunulur.
- Bir bölge açıldığında yalnızca gerekli geometri paketi istenir. Dokunmatik cihazlarda tam bedenin ayrıntılı katmanları sırayla çözülür. Kullanıcı katman kapattığında görüntüleyici o katmanın çizim kaynaklarını serbest bırakır.
- Yerleşik [gzip akışı](https://developer.mozilla.org/en-US/docs/Web/API/DecompressionStream) yoksa uygulama paketindeki çözücü kullanılır. 3B görünüm için WebGL 2 gerekir. Donanım desteği ve bellek kullanımı fiziksel cihazda kontrol edilmelidir.
- Test sunucusu uygulama dosyalarını cihaz içindeki yerel adresi taklit ederek sunar. Dış ağ erişimi engellenir. Bu kontrol, internet sitesinin daha önce ziyaret edilmiş olmasını veya tarayıcı önbelleğini gerektirmez.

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
