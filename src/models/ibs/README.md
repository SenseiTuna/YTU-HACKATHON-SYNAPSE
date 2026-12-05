# İrritabl bağırsak sendromu

Model kimliği `ibs`. Depo kökünde `npm ci` ve `npm run dev` komutlarıyla başlatılan sunucuda `ibs.html` açılır. Atlas girişi `ibs.html?inline=1`, üretim derlemesi `npm run build`, sessiz kayıt yolu `./evidence/ibs/silent.webm` şeklindedir.

### Seçilen örnek

Model kabızlığın baskın olduğu İBS’de görülebilecek yavaş ilerlemeyi örnekler. İki eşit içerik paketi de açık inen kolondan geçebilir. Ayrı duyu deneyinde duvara eş gerilme uygulanır. Duvardan merkeze yayılan şematik uyarılar aynı uyaranın daha belirgin hissedilebilmesini anlatır. Anatomik geometri bütünlüğünü korur. Bu karşılaştırma bireysel ağrı düzeyi veya tanı üretmez. [NIDDK tanım ve alt tipler](https://www.niddk.nih.gov/health-information/digestive-diseases/irritable-bowel-syndrome/definition-facts) · [NIDDK hareket ve duyarlılık](https://www.niddk.nih.gov/health-information/digestive-diseases/irritable-bowel-syndrome/symptoms-causes)

### R3F bileşeni

`Model` bileşenine `view` olarak `organ`, `motion` veya `sensation` verilir. `phase` seçili deneydeki 0–1 konumudur. `variant` ile `pair`, `healthy` veya `affected` seçilir. `labels` yüzeylere bağlı etiketleri açar. Eşli görünüm iki örnek için aynı kamerayı, kesit düzlemini ve evreyi kullanır.

### Oynatma ve kabul

Açılışta kolon ve seçilen kesit düzlemi sabit görünür. Hareket deneyinin anlatım süresi 5 saniye, duyu deneyinin 4 saniyedir. İki deneyin evreleri ayrı tutulur. Son olayda sahne durur. **Oynat**, **Duraklat**, **Yeniden başlat** ve evre sürgüsüyle olay elle incelenebilir. **Etiketler**, **Yakınlaştır**, **Uzaklaştır** ve **Kamerayı sıfırla** görüntüyü denetler. Sürükleme döndürür, tekerlek ölçeği değiştirir. Azaltılmış harekette başlangıç karesi sabittir.

### Tekrar edilebilir tarayıcı provası

Depo kökünde bağımlılıkları kurup `npx playwright install chromium` çalıştırın veya yerel Chrome yolunu `PLAYWRIGHT_CHROMIUM_EXECUTABLE` ile belirtin.

```sh
node tests/ibs/browser.mjs
node tests/ibs/browser.mjs --capture
```

İlk komut masaüstü ve telefon kontrollerini çalıştırır. İkinci komut eş kameralı karşılaştırmaları ve sessiz VP9 kaydını üretir. Çekim için FFmpeg gerekir. PATH üzerinde değilse yürütülebilir dosyanın yolunu `FFMPEG` ile verin. [Kabul betiği](../../../tests/ibs/browser.mjs)

### Kaynak ve lisans

Geometri ve temsili malzemeler yerel kodla üretilmiştir. PNG’ler ve WebM bu sahnenin tarayıcı çıktısıdır. Klinik kaynaklardan hasta verisi veya çizim alınmamıştır. Model depo kaynaklarıyla teslim edilir. Depo, model için ayrı bir dağıtım lisansı belirtmiyor. Kullanılan paketlerin lisansları üretim derlemesinde `bagimlilik-lisanslari.txt` içindedir.
