# M31 · Primer dismenore

## Atlas bağlantısı

- Katalog kimliği `primary-dysmenorrhea`, sistem `kadin-ureme`, organ `uterus`. Kadın atlasında `HRA:uterus` grubunun rahim gövdesi `HRAF0435`. Bağlantı `../../#anatomi?model=female&part=HRAF0435`. Katalog ve üst sayfa entegrasyonu merkezde yapılacak.
- Giriş `models/primary-dysmenorrhea/index.html`. Gömülü Türkçe görünüm `/v2/models/primary-dysmenorrhea/?inline=1`, İngilizce için `&lang=en`. Bağımsız görünümde dil düğmesi var. Görünüm değerleri `pair`, `ref`, `case`.
- Ortak `../comparison/player.js` içinden `startComparison`, `../comparison/scene.js` içinden `createPairViewer` ve `../comparison/model.css` kullanılır. Bu daldaki üç ortak dosya yalnız yerel test kopyalarıdır. İçerikleri merkezle karşılaştırıldı ve teslim commitine alınmadı.
- Oynatıcı `#timeline` için 0–1000, `.viewer[data-t]` için 0–1 kullanır. Etkin odak `.viewer[data-focus]` üzerinde. Etiketsiz yakalama için `?blind=1`, renkleri kaldırmak için ayrıca `&mono=1`. İlk kare hazır olduktan sonra örneğin `window.dispatchEvent(new CustomEvent('vitruvian-frame',{detail:{t:0.747}}))` iki paneli aynı ana getirir.

## Kesit ve olaylar

Ön taraf solda, baş yönü yukarıda. Mesane ve üretra önde, öne kıvrılmış uterus ve serviks ortada, rektum ve sakrum arkada. İki örnek aynı adet evresinden başlar. Kamera, ölçek, yön ve zaman ortaktır. Masaüstünde referans solda, telefonda üstte. Üst eğride referans düz, vaka kesikli çizgidir. Alt şerit örnek bir üç günlük ağrı öyküsüdür. Kasılma eğrisinden türetilmez.

| Evre | Süre | Zaman çubuğu başlangıcı | Görülen olay |
| --- | --- | --- | --- |
| Dökülme | 0–4,5 sn | 0 | İki kesitten uterusa yaklaşılır. İşlevsel tabakadan ayrılan parçalar servikal kanaldan geçer. Bazal tabaka ve servikal mukoza korunur. |
| Kasılma | 4,5–9 sn | 250 | Fundustan servikse ilerleyen dalgada kas duvarı kısalıp kalınlaşır. Vakada lümen daha fazla daralır. Altın boş halkalar prostaglandin sinyalini, beyaz halka büyütülecek arka duvarı gösterir. |
| Kan akımı | 9–15,3 sn | 500 | Miyometriyumda iğsi düz kas hücreleri, uzun çekirdekler, arteriyol ve eritrositler görünür. Her iki örnekte gevşeme izlenir. Vakada kasılma sırasında yerel daralma ve akımın yavaşlaması belirgindir. |
| Kramp | 15,3–18 sn | 850 | Sagittal görünüme dönülür. Sağdaki veya alttaki vakanın yanında, doku dışında bir konuşma balonunda alt karın yakınması gösterilir. Son kare 1000 değerinde sabit kalır. |

`#structure` seçimi aynı zaman çizgisini kullanır. Odaklar `pelvis` (0), `uterus` (85), `endometrium` (180), `myometrium` (265), `vessel` (742) ve `report` (1000). Sonuncusu kişinin bildirimidir. Geometrik odak arka miyometriyumda, serviksten fundusa giden eksenin 0,614 ve lümenden dışa duvarın 0,47 bağıl konumundadır. Büyütme penceresi hareket eden bu noktadan açılır.

## Klinik yorum ve kaynaklar

- [Ferries-Rowe ve ark., Obstetrics & Gynecology](https://pubmed.ncbi.nlm.nih.gov/33030880/) primer dismenorenin tanımını ve prostaglandinlerle ilişkili kasılma mekanizmasını açıklar. Pelvik lezyon eklenmedi. Görünür lezyon olmaması ve kasılma kuvveti tek başına tanı koydurmaz.
- [StatPearls, uterus anatomisi](https://www.ncbi.nlm.nih.gov/books/NBK470297/), [SIU, uterus histolojisi](https://histology.siu.edu/erg/uterus.htm) ve [Indiana University, serviks ve vajina](https://vmicro.iusm.iu.edu/hs_vm/docs/lab15_5.html) komşuluklar, duvar katmanları ve servikal mukozanın korunması için kullanıldı.
- [Sine MR ile uterus anatomisi ve işlevi](https://pmc.ncbi.nlm.nih.gov/articles/PMC5715863/) adet sırasında baskın olabilen fundus–serviks yönünü destekler. Dört dalga ve bunların 18 saniyeye sıkıştırılması eğitim amaçlıdır.
- [Ultrason ve MR ile perfüzyon ve oksijen çalışması](https://pmc.ncbi.nlm.nih.gov/articles/PMC11070298/) kanlanma ve ağrı ilişkisindeki belirsizliği gösterir. Tek bir küçük damarda geçici yavaşlama, önerilen mekanizmalardan birinin örneğidir. Her kramp sırasında genel uterus perfüzyonunun düştüğü varsayılmaz.
- [AAFP, Dysmenorrhea](https://www.aafp.org/afp/2021/0800/p164) ağrının yeri ve ilk günlerdeki seyri için dayanak sağlar. Öykü örneğinde hasta verisi kullanılmadı.

Kesit ve büyütme özgün, eğitsel 3B yorumlardır. Doku boyutları, hareket genliği, halka sayısı, damar çapı ve hücre akımı klinik ölçüm veya hemodinamik çözüm değildir. Hastaya ait görüntü, dış model, hazır doku ya da kopyalanmış şekil yok. Eğriler, lifler, hücreler, zarlar ve bildirim simgesi kodla oluşturuldu. Mevcut bağımlılıklar Three.js 0.180.0 (MIT), Space Grotesk Variable ve JetBrains Mono Variable 5.3.0 (OFL-1.1).

## Yerel doğrulama

Kanıt dizini çalışma ağacının kökünde `.qa/m31/`. Kayıtlar ve test betikleri commit dışında tutuldu.

| Denetim | Sonuç ve kayıt |
| --- | --- |
| Vite | `configFile:false`, yalnız bu HTML girişi, göreli taban ve `publicDir:false` ile derleme geçti. Three.js dahil JS 548,23 kB, gzip 147,20 kB. Vite 500 kB uyarısı verdi. `build.log` |
| Chrome | Yerel sunucuda `/v2/` ve derlenmiş kök yol denendi. 1440 × 900 ve dokunma öykünmeli 390 × 844 ekranlarda TR/EN, altı seçim, dört evrede duraklatma ve sürdürme, üç görünüm, etiket, renk, saydamlık, son kare ve başa alma geçti. Azaltılmış harekette elle başlar. `desktop-checks.json`, `mobile-checks.json` |
| Kesintisiz oynatma | 960 × 800 Chrome ölçümünde 18,076 saniye, 872 zaman güncellemesi. Son değerler `t=1`, `focus=report`, `0:18 / 0:18`, `Oynat`. `autoplay.json` |
| Girdi | Derlenmiş çıktıda tekerlek ve iki parmakla yakınlaştırma, düşey sürükleme, başlangıç konumuna dönüş, doğrudan kas seçimi ve klavyeyle evre ve yapı seçimi geçti. `interactions.json` |
| Geometri | Her panelde 81 zamanda taranan gövde kesimlerinde duvarlar arasında pozitif boşluk kaldı. Ön duvar ve mesane üst kenarının örneklenen noktalarında çakışma görülmedi. İndeksli yüzeylerin sınırları sonlu. Tam hacimsel çakışma denetimi yapılmadı. `geometry.json` |
| Yazı ve yerleşim | Hallmark statik kontrolü 0 FAIL, 0 REFLEX, 0 WARN. Yerelde `puppeteer-core` bulunmadığı için Hallmark render katmanı çalışmadı. Playwright ve yerel Chrome'da 320, 390 ve 1440 piksel genişliklerde TR/EN metinlerinde taşma saptanmadı. `.traces small` 12 px, en küçük görünür yazı 12 px. `hallmark.log`, `widths.json` |

Örnek ekranlar `desktop-tr.png`, `desktop-en.png`, `desktop-oblique.png`, `desktop-final.png`, `mobile-tr.png`, `mobile-en.png`, `mobile-wall.png`, `mobile-final.png`, `width-320-en.png`. Eş açıdaki etiketsiz kesitler için `frame-257.png`, `frame-469.png`, `frame-638.png`, `frame-747.png`, `frame-1000.png` ve renksiz karşılıklar için `grey-257.png`, `grey-747.png`, `grey-1000.png` kullanılabilir.

Fiziksel telefonda veya bağımsız, tanıyı bilmeyen bir insanla kabul testi yapılmadı. Sessiz video ve genel atlas testleri merkezde yürütülecek.
