# Kolorektal adenokarsinom · Kayıt karşılaştırması

[Karşılaştırmayı aç](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/karsilastirma/kolorektal-kanser/) veya bu dizindeki [index.html](./index.html) dosyasını doğrudan tarayıcıda çalıştır. Güncel Chrome ile masaüstü ve telefon boyutlarında sınandı. İki video da sessizdir ve VP9 oynatabilen bir tarayıcı gerektirir.

İki tarafta aynı 456 kare, 1080 × 432 çözünürlük ve saniyede 24 kare kullanılır. Ortak çizelgede sürükleyerek durdurabilir, sağ ve sol oklarla tek kare ilerleyebilirsin. **Doku ayrıntısını karşılaştır** iki kaydı 15. saniyede durdurur ve aynı bölgeyi dört kat büyütür. Sürüklediğinde iki görüntü birlikte hareket eder.

| Kayıt | Biçim | Bayt |
|---|---|---:|
| [Kayıplı](vp9-crf36.webm) | VP9, CRF 36, YUV 4:2:0 | 1.767.776 |
| [Kayıpsız](../../models/colorectal-adenocarcinoma/media/silent.webm) | VP9, RGB | 79.209.049 |

Fark 77.441.273 bayttır. MB değerleri 1.000.000 bayt üzerinden yazıldı. Yüzde fark dosya boyutunu belirtir. Bu karşılaştırma için kayıplı kopya önceki kayıt betiğinin varsayılan sıkıştırma ayarıyla yeniden üretildi. Önceki serinin 18 FPS ayarını kullanmak hareketi de değiştireceğinden iki tarafta 24 FPS korundu.

## Yeniden üretme

FFmpeg 7.1 ve libvpx-vp9 1.14.1 ile proje kökünde aşağıdaki komut kullanıldı. Çıkışı farklı bir dosyaya yazar.

```sh
ffmpeg -n -i models/colorectal-adenocarcinoma/media/silent.webm -map 0:v:0 -an -map_metadata -1 -c:v libvpx-vp9 -b:v 0 -crf 36 -threads 3 -g 144 -row-mt 1 -speed 2 -pix_fmt yuv420p -color_range tv -fps_mode passthrough comparison-test.webm
```

Bu bağımsız inceleme sayfası mobil paketlere dahil edilmez. Pages'te `anatomi-onizleme/karsilastirma/kolorektal-kanser/` altında bu dizindeki HTML, CSS, JS ve kayıplı WebM yer alır. HTML içindeki kayıpsız kaydın göreli adresi yayımlanırken aynı içerikteki `../../assets/silent-B3XmJTfB.webm` dosyasına yönlendirildi. Gelecek sürümlerde dosya adı değişirse iki kaydın boyutunu ve kaynağını kontrol ederek bu adresi güncelle.
