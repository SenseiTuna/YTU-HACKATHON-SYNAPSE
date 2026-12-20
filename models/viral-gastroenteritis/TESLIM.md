# M46 · Akut viral gastroenterit

Norovirüs örneği. Giriş `models/viral-gastroenteritis/index.html`, katalog kimliği `viral-gastroenteritis`, organ `intestines`, atlas bağlantısı kadın jejunumu `HRAF0512`. UÇEP 108, ICD-11 1A23. Ortak `../comparison/` oynatıcısını ve görünümünü kullanır.

| Evre | Otomatik başlangıç | Düğmenin götürdüğü kare | Odak |
| --- | ---: | ---: | --- |
| Kesit | 0 sn | 0 sn | `bowel` boyuna açık ince bağırsak, soldan sağa geçiş |
| Emilim | 3,168 sn | 4,392 sn | `villi`, `enterocyte`, `capillary` |
| Geçiş | 8,172 sn | 10,026 sn | `lumen`, `transit` |
| Sıvı kaybı | 14,040 sn | 14,652 sn | `losses`, ardından `dehydration` |

Dördüncü düğme `t=0.814` anında kayıplar sahnesini açar. Oynat düğmesi buradan 18. saniyeye ilerler. Dehidrasyon seçimi son kareyi doğrudan açar. Büyütülmüş kesitte villus ucundaki fırçamsı kenar üzerinden kapillere ve kript epitelinden lümene ilerleyen kısa akış izleri net sıvı hareketini gösterir. İzler, ayrı bir anatomik kanal tanımlamaz. Villus kısalırken kapiller, epitel ve doku işaretleri aynı yüzey dönüşümünü izler. Başlangıçtaki tek hafif kasılmanın ardından saat simgesi, sulu dışkı ve kusma kayıplarının saatler içindeki toplam etkisini belirtir. Gövdenin yanındaki damla vücut sıvı durumunun nitel göstergesidir. Hareket, hız ve seviye klinik ölçüm içermez.

**Kayıt.** `?blind=1` ile kesit, villuslar, gövde, saat ve damla aynı `#plate` tuvalindedir. Örnek çağrı `window.dispatchEvent(new CustomEvent('vitruvian-frame',{detail:{t:.573}}))`. `?inline=1`, `?lang=en`, `?mode=case`, `?mode=ref`, `?mono=1` ve `?structure=dehydration` desteklenir.

**Klinik kapsam.** [CDC](https://www.cdc.gov/norovirus/about/) ve [NIDDK](https://www.niddk.nih.gov/health-information/digestive-diseases/viral-gastroenteritis/symptoms-causes) kusma, sulu ishal ve karşılanmayan sıvı kaybının sonuçlarını açıklar. [Leeds Üniversitesi](https://histology.leeds.ac.uk/home/digestive/small_intestine/) villus, enterosit ve kapiller anatomisine, [Troeger ve arkadaşları](https://pubmed.ncbi.nlm.nih.gov/19036950/) kısmi yüzey azalması ve değişen sıvı geçişine dayanak sağlar. Seçilen klinik örnekte lümen açık kalır. Sıvı geçişi hızlanır ve epitelin sürekliliği korunur. Etkenin kendisi modellenmedi.

**Varlıklar.** Tüm ağlar ve dokular kodla üretildi. Three.js ve BufferGeometryUtils MIT, ortak yazı tipleri Space Grotesk ile JetBrains Mono SIL OFL 1.1 lisanslıdır.

**Doğrulama.** Kanıtlar çalışma ağacında `.qa/m46/` altındadır.

- `frames.json` ve `blind-{1080,1620}-{0,247,573,733,814,897,1000}.png` dahil her kayıt boyutunda 11 kare. Boyutlar 1080 × 432 ve 1620 × 648.
- `playback.json`, `controls.json`, `inline.json` ile masaüstü ve 390 × 844 Chrome dokunma emülasyonunda dört duraklatma, sürdürme, son evreden oynatma, son karede durma, başa alma, sekiz hedef, TR/EN, büyütme, renksiz görünüm ve azaltılmış hareket kontrol edildi. Yerel Vite yalnızca bu girişte `configFile:false` ile 54646 ve 54647 portlarını kullandı.
- `geometry.json` ile 1.001 zamanda durum değişimleri ve her örnekte 13 karede ağların kadrajı denetlendi. `arrows.json` son kayıp işaretlerinin görünürlüğünü ayrıca sınar.
- Hallmark statik kontrolü temiz. Puppeteer bulunmadığından görsel denetim Playwright ve yerel Chrome ile yapıldı. Tek giriş derlemesinde Three.js dahil yaklaşık 551 kB JS için Vite uyarı verdi. Video üretimi ve ortak entegrasyon merkezi ekipte. Bağımsız insan değerlendirmesi yapılmadı.
