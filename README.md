# Vitruvian

[Görevler ve sorumlular](ATLAS-KAPSAMI/GOREVLER.md) · [Model kaynakları ve ticari kullanım](ATLAS-KAPSAMI/LISANSLAR.md) · [İlk altı modelin kabul raporu](ATLAS-KAPSAMI/denetim/ILK-ALTI.md) · [İkinci grubun altı modeli](ATLAS-KAPSAMI/denetim/IKINCI-GRUP.md) · [Üçüncü grubun altı modeli](ATLAS-KAPSAMI/denetim/UCUNCU-GRUP.md) · [Dördüncü grubun altı modeli](ATLAS-KAPSAMI/denetim/DORDUNCU-GRUP.md) · [Yağ dokusu ve enerji dengesi](ATLAS-KAPSAMI/denetim/M25.md) · [Hashimoto tiroiditi](ATLAS-KAPSAMI/denetim/M26.md) · [B12 emilimi ve megaloblastik anemi](ATLAS-KAPSAMI/denetim/M27.md)

[113 modelli anatomi önizlemesini aç](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/?v=atlas113#atlas) · [M73–M78 · Altı yeni model](ATLAS-KAPSAMI/denetim/M73-M78.md) · [M67–M72](ATLAS-KAPSAMI/denetim/M67-M72.md) · [M61–M66](ATLAS-KAPSAMI/denetim/M61-M66.md) · [M55–M60](ATLAS-KAPSAMI/denetim/M55-M60.md) · [M49–M54](ATLAS-KAPSAMI/denetim/M49-M54.md) · [Akciğer ödemi ve akut ürtiker](ATLAS-KAPSAMI/denetim/M47-M48.md) · [M42–M46 ve kayıt kalitesi](ATLAS-KAPSAMI/denetim/M42-M46.md) · [M36–M41](ATLAS-KAPSAMI/denetim/M36-M41.md) · [M28–M35](ATLAS-KAPSAMI/denetim/M28-M35.md)

[Vitruvian’ı aç](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/) · [Canlı atlas](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/#atlas) · [Telemetri](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/#telemetri) · [English](README.en.md)

Vitruvian, Synapse ekibinin YTU Startup House & Meta Student Hackathon için geliştirdiği etkileşimli anatomi ve hastalık atlasıdır. Bu geliştirme dalında 16 anatomik sistem ve dört klinik alan üzerinden 40 organ, doku veya bölge ve 113 klinik vaka incelenebilir. Her vaka için beş aşamalı 3B model ve klinik açıklama bulunur. İlk 81 vakada ayrıca sessiz kayıt seçilebilir. Atlas, ölçüm görselleştirmesi ve Meta Llama destekli sağlık asistanı Türkçe ve İngilizce kullanılabilir. [Yeni modellerin üretim sırası](ATLAS-KAPSAMI/URETIM-SIRASI.txt)

## Hastalık Atlası’nda anatomiyi karşılaştır

[Aort darlığını incele](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/aortic) · [Akımın görüldüğü kesiti aç](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/aortic?sahne=aortic-valve)

**Aort darlığı** örneğinde en geniş sistolik açıklığı karşılaştır. **Odağı bul** ile daralmış kapaktaki bir kalsiyum birikimine dokun. **Akım** ve **Atımı oynat** ile sol karıncıktan çıkan kanın yolunu izle. 3B model ile sağdaki şema aynı evreyi izler. İkisinden de duraklatabilir veya evreyi değiştirebilirsin.

[49 vakayı](src/systems/caseReferences.ts) ilgili normal anatomiye bağladık. [Pnömonide](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/lungs/pneumonia) sağ alt lobu, [böbrek taşında](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/kidneys/kidney-stone) böbrek havuzcuğunu incele. **Normal anatomi** görünümünde üstteki dokuları kaldırabilir ve kesit alabilirsin. Animasyonlu bir vakada **Hastalık modeli** ile canlandırmaya dönebilirsin.

**3B karşılaştır** ile [aort darlığını](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?compare=aortic), [mitral yetersizliğini](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?compare=mitral) veya [kalp krizini](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?compare=infarction) aynı kalbin iki görünümünde incele. İki taraf birlikte döner. Hareketi duraklatıp iki görünümde aynı evreye bakabilirsin.

Yeni hareketli model üç yaprakçıklı kapaktaki kalsifik darlığı temsil eder. [Anatomik dayanak ve sınırlamalar](src/models/aortic/README.md) model notlarında açıklanır. Hasta verisi içermez ve ölçüm amacıyla kullanılamaz. Diğer vakalardaki animasyonlar ile sessiz kayıtlar önceki sürümlerini korur.

## Anatomi üzerinde 113 hastalık

[M73–M78 modellerini](ATLAS-KAPSAMI/denetim/M73-M78.md), [M67–M72 grubunu](ATLAS-KAPSAMI/denetim/M67-M72.md), [M61–M66 grubunu](ATLAS-KAPSAMI/denetim/M61-M66.md), [M55–M60 grubunu](ATLAS-KAPSAMI/denetim/M55-M60.md), [M49–M54 grubunu](ATLAS-KAPSAMI/denetim/M49-M54.md), [akciğer ödemi ve ürtikeri](ATLAS-KAPSAMI/denetim/M47-M48.md) veya [ilk 81 olgunun beşer aşamasını ve kaynaklarını inceleyin](ATLAS-KAPSAMI/denetim/MEKANIZMA-81.md). Örneğin [astım atağında](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/airways/asthma?sahne=asthma&atlas3d=1) bronş kesitini açıp **Odaklan** düğmesine dokunun. Aşamaları seçtiğinizde kamera ilgili yapıyı izler. **Nasıl gelişir?** görünümünde hareketi yavaşlatabilir, duraklatabilir ve başa sarabilirsiniz. **Anatomik konum** ile çevre dokulara dönebilirsiniz.

[İnmeyi aç](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/stroke?sahne=stroke&atlas3d=1) · [81 model ve tıbbi kaynaklar](ATLAS-KAPSAMI/denetim/REFERANS-81.md)

Hastalık Atlası’nda **Anatomik model** düğmesiyle bölgeyi döndürün, kesit alın veya dokunarak tek bir yapıyı inceleyin. Karşılaştırmayı oynatıp duraklatabilir ya da kaydırıcıyla doğrudan bir aşamaya geçebilirsiniz. **Hastalık modeli** düğmesi mekanizma animasyonuna döner.

63 vaka Human Reference Atlas, 18 vaka BodyParts3D yüzeylerini kullanır. Her sahne, yapısal değişim, işlevsel ilişki veya anatomik konum gösterdiğini belirtir. Renk, akış ve bölgesel değişimler temsilidir.

## 3B anatomi denemesi

[3B anatomi önizlemesini aç](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi) · [İç organları incele](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?model=female&view=organs)

Bu bağlantılar deneme sürümünü doğrudan tarayıcıda açar. Yerelde çalıştırıyorsan karşılama ekranında **3B Anatomi** bağlantısını seç veya adresin sonuna `#anatomi` ekle.

- **Gövde**, **Tüm vücut**, **İç organlar** veya **Baş** görünümünü seç. Erkek gövdesinin sağ yarısında kasları, sol yarısında alttaki yapıları görebilirsin.
- Bir sistemin adına basarak onu tek başına incele. Göz düğmeleriyle katmanları birleştir. Modeli sürükleyerek döndür, tekerlekle yakınlaş ve el aracıyla kaydır.
- Modelde bir parçaya bas veya **kalp**, **aort kapağı**, **beyin**, **sol böbrek** ya da **FMA7088** ara. İlgili atlas kaydı varsa açıklamasını ve bağlantılı vakalarını açabilirsin. Birçok küçük dal ve alt yapı özgün İngilizce adıyla aranabilir.

[Human-Atlas](https://github.com/slorksmo/Human-Atlas/tree/5bb5713aab18d7fe9380c3339eb09f173491ea06) üzerinden hazırlanmış erkek referansı 15 katmanda 2.234, kadın referansı 18 katmanda 1.220 seçilebilir parça içerir. Bir organ birden çok parçadan oluşabilir. Referanslar farklı kapsam ve anatomik ayrıntıya sahiptir. Örneğin erkek modelinde akciğerlerin bronş ve damar ağaçları, kadın modelinde lobların yüzeyleri de gösterilir. Kadın görünümündeki ek kemikler erkek modelinden, ek bacak kasları başka bir kadın referansından uyarlanmıştır. Bu deneme klinik olarak doğrulanmış bir tanı veya ameliyat planlama aracı değildir.

Geometriler [kaynakları ve atıfları](public/anatomy/credits.txt) ile depoda bulunur. Uygulama çalışırken harici model sunucusu gerekmez. İsteğe bağlı olarak `npm run pack:anatomy` ile [sabitlenmiş sürümü](scripts/anatomy-source.json) yeniden paketleyebilirsin. İlk çalıştırmada betik kaynak dosyalarını indirip doğrular. Testler için `npm test`, ardından `npm run build:site` ve `npx playwright test tests/browser/anatomySystems.spec.ts tests/browser/anatomyPractice.spec.ts` çalıştır.

### Telefon ve tablet

Genel görünüm iki küçük model dosyasıyla açılır. Tek sistem seçildiğinde o sistemin özgün geometrisi yüklenir. **Tam ayrıntı** düğmesi açık katmanların boyutunu gösterir. Anatomi pratiği tam çözünürlükte başlar.

`npm run build:portable` gelecekteki iOS ve Android uygulamaları için `dist-app/` dizininde iki dilli, 30,07 MB boyutunda bir web paketi hazırlar. Ayrıntılı vücut katmanları ve sessiz kayıtlar istek üzerine indirilir. `npm run build:portable:offline` tüm modelleri ve kayıtları aynı dizinde paketler (152,14 MB). Tam çevrimdışı pakette boyut sınırı yoktur. [İlk 76 vakanın denetiminde](ATLAS-KAPSAMI/denetim/KAYIT-76.md) 27 kayıt özgün modellerden yeniden üretildi. [81 vakalık anatomik incelemede](ATLAS-KAPSAMI/denetim/ANATOMI-81.md) 29 sahne düzeltildi ve 28 kayıt yenilendi. [Şematik kalan 25 modelde](ATLAS-KAPSAMI/denetim/GERCEKLIK-25.md) doku, anatomik bağlantılar ve hareket yeniden işlendi. 84 video toplam 93,73 MB tutuyor. [M42–M46 kalite raporu](ATLAS-KAPSAMI/denetim/M42-M46.md) anatomik düzeltmelerden önceki kayıtları ve kayıpsız kaynakları belgeler. İstediğin sürümü derledikten sonra `npm run test:portable` ile sınayabilirsin. [Boyutlar, önbellek, ağ gereksinimleri ve cihaz testleri](ATLAS-KAPSAMI/denetim/MOBIL.md).

### Anatomi pratiği

**27 bölge incelemesi** içinde [koroner damarları](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?study=coronary-male), [sağ gözü](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?study=eye-female), [karaciğeri](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?study=liver-female) ve [sağ diz bağlarını](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?study=knee) keşfet. [Tüm bölgeler, kaynaklar ve denetim raporları](ATLAS-KAPSAMI/denetim/README.md)

[Kalp ve kapaklar](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?study=heart) / [Aort ve büyük damarlar](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?study=aorta) / [Akciğerler ve bronşlar](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?study=lungs) / [Üst karın](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?study=abdomen) / [Sağ böbrek](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?study=kidney) / [Beyin ve BOS yolları](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?study=brain) / [Sağ omuz](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?study=shoulder)

Her bölge ayrı yüklenir. **İncele** modunda bir yapıyı seçerek Latince adını, komşuluklarını ve işlevini gör. Göz simgeleriyle üstteki dokuları kaldır. Önden, arkadan, iki yandan ve üstten bak. Koronal, sagital veya aksiyel düzlemde kesit derinliğini değiştir. **Öne çıkar** seçilen yapıyı görünür kılar. Gerçek derinlik ilişkisini incelemek için bu seçeneği kapat. Kesit çizgileri modelin açık yüzeyleridir. Malzemeler ve kas lifi desenleri temsilidir.

**Kendini sına** modunda 27 incelemeye dağılmış 395 soru var. Etiketsiz modelde doğru yapıyı seç. Yanlış seçimin hangi yapıya ait olduğunu görüp yeniden deneyebilirsin. İlk seferde bulamadığın, ipucu aldığın veya yanıtını açtığın yapılarla tekrar turu başlatabilirsin. Sonuçlar o tur boyunca tutulur.

Bölge paketleri atlasın özgün ayrıntı düzeyini korur. Genel vücut yüklenirken daha küçük bir önizleme gösterilir. Kadın modelinde beyin katmanının X ekseni, kaynaktaki yarım küre adlarını gövde yönüyle eşleştirmek için çevrildi. Modelin kökeni ve okuma kaynakları her bölgede yer alır. İçerik henüz bağımsız bir tıbbi değerlendirmeden geçmedi.

### Anatomik bağlantıları yakından incele

[Sağ koroner arter](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?study=coronary-male), [görme yolu](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?study=visual-pathway), [karaciğer](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?study=liver-female) veya [idrar yolları](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#anatomi?study=urinary) görünümünde **Bağlantılar** bölümünden bir ad seç. Yakın planda **Kılavuz** ya da **Ek yüzey** düğmesiyle kaynağı aynı açıdan karşılaştır. Beş turkuaz kılavuz yalnızca yönü gösterir. Sol görme sinirinin uç kesitinden oluşturulan kısa yüzey turkuaz bantla işaretlidir. Sınamada bu katman gizlenir. [Ölçümler ve sınırlar](ATLAS-KAPSAMI/denetim/README.md)

## Atlası keşfet

- **Hologramda organa tıkla.** Organın görevini, anatomik yapılarını ve ilişkili hastalıkları gör. Sürükleyerek döndür, tekerlekle yakınlaş ve yakın görünümde kamerayı dikey kaydır.
- **Atlas’ta ara.** Organ, hastalık veya anatomik yapı adıyla ara. `Valva aortae`, `alveoler gaz değişimi` ve `glomerüler filtrasyon` ilgili yapıları açar.
- **Bir vaka seç.** İlgili organı veya teslim edilmiş animasyonu aç. Nedenleri, patofizyolojiyi, belirtileri, tanısal yaklaşımı ve komplikasyonları kaynaklarıyla incele.

## Sağlık asistanı

**“Valva aortae ne işe yarar?”** diye sorarak atlas bağlamında bir anatomi yanıtı al. **“Aort darlığında kapak neden daha az açılır? Kapak kesitini göster.”** sorusuyla ilgili modeli ve odağı aynı ekranda aç. Parkinson, aort darlığı ve astım sahnelerinde sohbetten yakınlaştırabilir, oynatmayı duraklatabilir veya sağlıklı ve hastalıklı görünümleri karşılaştırabilirsin.

Asistan yanıtta kullanılan atıfları ek okuma bağlantılarından ayrı gösterir. **Anlatım seviyesi** menüsünden Sade, Standart veya Akademik anlatımı seçebilirsin.

**Yeni sohbet** ile ayrı bir oturum aç. Giriş yapıp **Yeni sohbetleri hesabıma kaydet** seçeneğini etkinleştirdiğinde tamamlanan yanıtlar ilgili sohbete eklenir. **Sohbet geçmişi** üzerinden konuşmaya devam edebilir, adını değiştirebilir veya silebilirsin. Kaydettiğin organları ve vakaları profilindeki **Favoriler** bölümünden açabilirsin.

## Ölçüm demosu

[Sentetik ölçüm dosyasını](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/demo-olcumleri.json) indir. **Canlı Telemetri → Veri bağla** ekranından yükle ve **Ölçüm özetini açıkla** düğmesini kullan. Örnek nabız ve SpO₂ ölçümlerini içerir. Yanıt geldiğinde kalp hologramda öne çıkar. Açıklamadaki akciğer düğmesiyle oksijenlenme görünümüne geçebilirsin.

CSV, JSON, Apple Sağlık XML ve zaman damgalı nabız örnekleri içeren Garmin TCX dosyaları desteklenir. Ham dosya tarayıcıda işlenir. Onay verirsen ölçüm türü, örnek sayısı, aralık ve ortalama açıklama için Cloudflare’a gönderilir. Ölçüm özeti kullanılan sohbetler hesap geçmişine kaydedilmez.

## Geliştirme

Node.js **22.12 veya üstü** gerekir.

```sh
npm ci
npm run dev
npm test
npm run build:site
```

Geliştirme sunucusu varsayılan olarak `http://localhost:5173` adresini kullanır. Türkçe üretim çıktısı `dist/`, İngilizce çıktı `dist/en/` dizinindedir.

| Bileşen | Kaynak |
| --- | --- |
| React ve Three.js atlası | [Konsol](src/v2/Console.tsx), [hologram](src/v2/ScannerScene.tsx), [vaka modelleri](src/models) |
| Sağlık asistanı | [Cloudflare Worker](server/assistant.ts), [atlas bilgisi](server/retrieval.ts), [Meta Llama 3.3 70B](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/) |
| Hesap, favoriler ve sohbetler | Supabase Auth ve [PostgreSQL migrasyonları](supabase/migrations) |
| Tarayıcı testleri | [Playwright](tests/browser) |

### Yayın

1. [Supabase migrasyonlarını](supabase/migrations) tarih sırasıyla uygula. Supabase Auth yönlendirme listesine Türkçe ve İngilizce uygulama adreslerini ekle.
2. `npx wrangler login` ile Cloudflare’a bağlan ve `npx wrangler deploy` çalıştır. Frontend kökeni [Worker yapılandırmasındaki](wrangler.toml) `APP_ORIGINS` değerinde yer almalı.
3. [Ortam örneğindeki](.env.example) `VITE_ASSISTANT_URL`, `VITE_SUPABASE_URL` ve `VITE_SUPABASE_PUBLISHABLE_KEY` değerlerini ayarla. Asistan adresi `/api/assistant` ile bitmeli. `npm run deploy` her iki dili GitHub Pages’in `/v2/` dizinine yayımlar.

Vitruvian anatomi ve hastalık mekanizmalarını görselleştirir. Model ve asistan açıklamaları tıbbi tanı veya klinik karar amacıyla kullanılmamalıdır.
