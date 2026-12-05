# Bağırsak tıkanıklığı ve paralitik ileus

Katalog kimliği `bowel-obstruction`. Proje kökünde `npm ci` ve `npm run dev` çalıştırıp `bowel-obstruction.html` girişini açın. Aynı kaynaktan gömülecek giriş `bowel-obstruction.html?inline=1`, sessiz kayıt yolu `./evidence/bowel-obstruction/silent.webm` şeklindedir. `npm run build` göreli bağlantılarla üretim paketini oluşturur.

### Model varsayımları

Üç kesit aynı ince bağırsak ansını gösterir. Sağlıklı örnekte duvarın ilerleyen kasılması lümen içeriğini distal yöne taşır. Mekanik örnekte ameliyat sonrası dış yapışıklık bandı ansı sabit bir yerde büker. Bu örnek tam geçiş engelini temsil eder. Engelin proksimalinde sıvı ve gazın birikmesi ve ansın genişlemesi ayrı, hızlandırılmış bir zaman çizelgesindedir. Distal bağırsak daha dar kalır. Paralitik ileus örneğinde birden fazla bölgede düzenli ilerletici hareket azalır ve içerik belirgin bir geçiş noktası olmadan bekler. [NIDDK yapışıklıklar](https://www.niddk.nih.gov/health-information/digestive-diseases/abdominal-adhesions) · [MedlinePlus bağırsak tıkanıklığı ve ileus](https://medlineplus.gov/ency/article/000260.htm)

### Bileşen ve kabul

Açılış duraklatılmış karın görünümüdür. Sağlıklı, mekanik tıkanıklık ve paralitik ileus seçenekleri aynı düzlemdeki kesite geçer. **Geçiş evresi** 5 saniyelik taşıma deneyini, **Birikimi izle** mekanik örnekte gaz ve sıvı birikimini gösteren 6 saniyelik hızlandırılmış geçişi denetler. Bu süreler anlatıma aittir. Durdurulmuş karede birikim sürgüsünü ilerletmek için taşıma deneyini yeniden başlatmak gerekmez. **Oynat / Duraklat**, **Yeniden başlat**, **Etiketler**, sürükleyerek döndürme, tekerlekle yakınlaştırma ve kamera sıfırlama kullanılabilir.

React Three Fiber sahnesinde `Model` bileşenine `view` olarak `organ` veya `section`, `variant` olarak `healthy`, `mechanical` veya `ileus` verilir. `phase` kasılma ve geçişi, `accumulation` mekanik engelin öncesindeki birikimi bağımsız olarak 0–1 aralığında seçer. `labels` yüzeylere bağlı etiketleri açar. Karşılaştırmalarda kesit düzlemini, kamera açısını, ölçeği ve `phase` değerini eşleyin.

Depo kökünde Playwright Chromium’u `npx playwright install chromium` ile kurun veya yerel Chrome’un yolunu `PLAYWRIGHT_CHROMIUM_EXECUTABLE` ile belirtin. Aşağıdaki ikinci komut için VP9 destekli FFmpeg gerekir. PATH dışında ise `FFMPEG` ile dosya yolunu verin.

```sh
node tests/bowel-obstruction/browser.mjs
node tests/bowel-obstruction/browser.mjs --capture
```

### Görsel kaynaklar ve lisans

Organ, kesit, malzeme ve hareket geometrileri proje kodundan üretilmiştir. Karşılaştırmalar ve film gerçek tarayıcı çıktılarıdır. Klinik kaynaklardan hasta verisi veya çizim alınmamıştır. Model için depoda ayrıca bir yeniden dağıtım lisansı bildirilmemiştir. Kullanılan yazılım paketlerinin lisansları üretim derlemesinde `bagimlilik-lisanslari.txt` dosyasındadır.
