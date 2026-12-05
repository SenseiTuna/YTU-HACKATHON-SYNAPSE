# Disk hernisine bağlı radikülopati

Paket kimliği `radiculopathy`. Depo kökünde `npm ci` ve `npm run dev` sonrasında `radiculopathy.html` bağımsız görüntüleyiciyi, `radiculopathy.html?inline=1` aynı kaynaktaki gömülü modeli açar. `npm run build` göreli bağlantılarla üretim paketini oluşturur. Sessiz kayıt `./evidence/radiculopathy/silent.webm` yolundadır.

### İki örneğin anatomisi

Her iki örnek için hastanın sol tarafı seçilmiştir. Aksiyel görüntü ayak ucundan başa doğru okunur; hastanın solu ekranın sağındadır.

| Başlangıç seçeneği | Aksiyel kesitte aranan temas | Olası duyusal dağılım |
| --- | --- | --- |
| Bel, L4–L5 | Parasantral herni, lateral reseste aşağı seyreden L5 köküne ulaşır. Aynı düzeyin forameninden çıkan kök L4’tür. | Bacağın dış yanı ve ayak sırtı |
| Boyun, C5–C6 | Foraminal herni, omurlar arası delikten çıkan C6 köküne ulaşır. | Önkolun başparmak tarafı ve başparmak |

Her iki örnekte sagittal görünüm omur düzeyini ve kesit yerini gösterir. Sağlıklı ve hernili aksiyel örnekler aynı kemik referanslarını paylaşır. Deri üzerindeki alanlar temsili yakınma dağılımlarıdır. Kişiler ve komşu kökler arasında örtüşme olabilir. [AAOS, bel disk hernisi](https://orthoinfo.aaos.org/en/diseases--conditions/herniated-disk-in-the-lower-back/) · [AAOS, servikal radikülopati](https://orthoinfo.aaos.org/en/diseases--conditions/cervical-radiculopathy-pinched-nerve/) · [MSD, köklere göre bulgular](https://www.msdmanuals.com/professional/multimedia/table/symptoms-of-common-radiculopathies-by-dermatomal-level)

### R3F model girişi

Açılış, bel örneğinin duraklatılmış sagittal görünümüdür. **Bel (L4–L5)** ve **Boyun (C5–C6)** ayrı başlangıç seçenekleridir. Anlatım seçili bölgede 9 saniye sürer: sagittal yer bulma, aksiyel temas ve deri dağılımı üçer saniye gösterilir. Bunlar öğretim için seçilen gösterim süreleridir. **Oynat**, **Duraklat**, **Yeniden başlat** ve elle evre seçimi kullanılabilir. Son kare sabit kalır. Anatomik yapıların etiketleri açılabilir; sahne sürüklemeyle döner, tekerlekle yakınlaşır.

`Model` bileşeni bölgeyi `region="lumbar" | "cervical"`, görünümü `view="sagittal" | "axial" | "distribution"`, örneği `variant="healthy" | "affected"` ile seçer. `phase` görünüm içindeki 0–1 evresidir. `labels` anatomik yüzeylere bağlı etiketleri denetler. Görüntülerin karşılaştırılmasında aynı bölge, kamera, görünüm ve evre seçilmelidir.

### Tekrar edilebilir kabul

Bağımlılıkları kurduktan sonra Playwright Chromium’u `npx playwright install chromium` ile kurun veya yerel Chrome yolunu `PLAYWRIGHT_CHROMIUM_EXECUTABLE` ile belirtin. Aşağıdaki ikinci komut için VP9 destekli FFmpeg gerekir. PATH dışında ise `FFMPEG` ile yürütülebilir dosyanın yolunu verin.

```sh
node tests/radiculopathy/browser.mjs
node tests/radiculopathy/browser.mjs --capture
```

### Kaynak ve lisans

Modelin geometrileri ve temsili malzemeleri proje kodundan üretilir. PNG’ler ve kayıt tarayıcıdaki sahneden alınmıştır. Klinik kaynaklardan hasta görüntüsü kopyalanmamıştır. Model için depoda ayrıca bir dağıtım lisansı bildirilmemiştir. Yazılım bağımlılıklarının lisansları üretim paketinde `bagimlilik-lisanslari.txt` içindedir.
