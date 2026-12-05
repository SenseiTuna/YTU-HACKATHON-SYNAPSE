# Vitruvian

Vitruvian, Synapse ekibinin YTU Startup House & Meta Student Hackathon için geliştirdiği Türkçe anatomi ve hastalık atlasıdır. Beş vücut sistemini, 35 etkileşimli hastalık modelini, klinik kaynakları ve Meta Llama destekli sağlık asistanını aynı uygulamada bir araya getirir.

[Vitruvian v2’yi aç](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/#atlas) · [English](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/en/#atlas) · [Canlı Telemetri](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/#telemetri) · [İlk sürüm](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/)

## Uygulamada neler var?

Üst çubuktaki **EN / TR** bağlantısı açık organı veya vakayı koruyarak dili değiştirir. İngilizce sürüm atlası, model kontrollerini, klinik açıklamaları, telemetriyi ve hesap ekranlarını kapsar. Kullanıcıların yazdığı kayıtlı sohbetler kendi dillerinde gösterilir. [English README](README.en.md)

| Bölüm | Kullanım |
| --- | --- |
| Organ haritası | Hologramda bir organa tıkla. Organın görevi, Latince yapı adları ve ilgili hastalıklar açılır. Sistem filtresi üst üste gelen organları ayırır. |
| Hastalık atlası | Dolaşımda 15, solunumda 5, sindirimde 6, boşaltımda 5 ve sinir sisteminde 4 vaka var. Model, sağlıklı ve hastalıklı karşılaştırmalarla birlikte ilgili vakaya ait klinik açıklamaları gösterir. |
| Atlas araması | **Atlas'ta ara** düğmesi organ, yapı veya hastalık adıyla çalışır. Latince anatomi terimleri ve kataloğun tanıdığı yazım farklılıkları da eşleşir. |
| 3B gezinme | Yatay sürükle veya görünüm düğmelerini kullan. Tekerlek ya da artı/eksiyle yakınlaş. Yakın görünümde dikey sürükleme, yukarı/aşağı düğmeleri ve `Page Up` / `Page Down` kamerayı kaydırır. |
| Canlı Telemetri | Sentetik profilleri veya içe aktarılan CSV, JSON, Apple Sağlık XML ve Garmin TCX kayıtlarını gösterir. Hologramda organ seçimi telemetri içinde kalır. |
| Sağlık Asistanı | Genel anatomi sorularını ve açık vakayı yanıtlar. Atlasla eşleşen sorularda klinik kaynaklar gösterilir. Bir vakayı modelde görmek istediğini yazarsan asistan ilgili 3B görünümü açabilir. |
| Ölçüm açıklaması | Onay verirsen asistan dosya özetini anlaşılır biçimde açıklar ve ilgili organı hologramda gösterir. Ayrı onayla aynı özet sohbete de eklenebilir. |

Hastalık sayfalarında nedenler, patofizyoloji, belirtiler, tanısal yaklaşım, komplikasyonlar ve kaynaklar bulunur. Her modelin oynatma ve karşılaştırma kontrolleri vaka içinde yer alır. Tam vücut taramasında WebGL yoksa Canvas görünümü, vaka modellerinde mevcutsa sessiz kayıt açılır. Azaltılmış hareket tercihi animasyonların ilk açılış davranışını etkiler.

## İki dakikalık demo

1. Atlası ve sağ alttaki **Sağlık Asistanı** panelini aç. “Parkinson’da dopamin neden azalır? Modelde nigrostriatal yolu göster.” diye sor.
2. Sağlıklı ve Parkinson görünümleri aynı sahnede açılır. “Peki bu hücreler azaldığında hareket nasıl etkilenir?” sorusu açık vakayı ve konuşma bağlamını kullanır.
3. “Aort darlığında kapak neden daha az açılır? Kapak kesitini göster.” diye sor. Asistan doğrudan eğik kapak kesitini açar.
4. Standart model açılışını görmek için “Astımda bronşlar neden daralır? Astım modelini göster.” diye sor. Astım modeli kendi yerleşik kamera ve animasyon kontrolleriyle açılır.

Asistan, 35 vakada [tanımlı anatomik odaklardan](src/v2/modelFocus.ts) ilgili olanı açar ve sahnenin kendi animasyonunu başlatır. Örneğin sistit mesane kesitini, piyelonefrit böbrek odağını, aort darlığı kapak kesitini açar. Bir modelde birden fazla görünüm varsa desteklenen terimler soruya uygun görünümü seçer. Sahne başlığında izlenen yapı belirtilir. Azaltılmış hareket tercihinde odak açık gelir ve oynatma düğmesi kullanılabilir.

Parkinson, aort darlığı veya astım modeli açıkken sohbetten “Biraz daha yakınlaştır”, “Animasyonu duraklat” ya da “Sağlıklı olanla hastalıklı olanı karşılaştır” diyebilirsin. Komutlar açık 3B sahnede uygulanır ve sonuç sohbette gösterilir.

Sohbette **Anlatım seviyesi** menüsünden Sade, Standart veya Akademik anlatımı seçebilirsin. Oturum açtıysan profil ekranında yeni sohbetler için varsayılan seviyeyi kaydedebilirsin. Misafir tercihi tarayıcıda saklanır.

Asistan, yanıt içinde atıf yapılan bağlantıları **Atıf yapılan kaynaklar** altında, diğer ilgili bağlantıları **Ek okuma** altında gösterir. Yeni bir konuya geçildiğinde eski vakanın klinik bilgileri yanıt bağlamından çıkarılır.

Yanıt beklenirken sohbet **Düşünüyor…** durumunu gösterir. Yanıt ekranda göründükten sonra atlas eşleşen modeli açar ve sahne animasyonunu başlatır. Llama yalnızca metin döndürdüğünde model yerel vaka kataloğundan seçilir. Yanıt beklenirken başka bir sayfaya geçersen uygulama bulunduğun sayfada kalır. Üst çubuktaki tema düğmesi açık ve koyu görünüm arasında geçiş yapar. Tercih tarayıcıda saklanır ve hologram koyu bir sahnede gösterilir.

Asistan ekranın sağ alt köşesinde, içeriğin üzerinde açılır. Sol kenarını sürükleyerek veya kenara odaklanıp ok tuşlarına basarak genişliğini değiştir. Dar ekranda asistan altta açılır ve okuma alanını büyüten bir düğme sunar. Yanıtta, atlasla eşleşen organlara doğrudan bağlantı gösterilebilir.

Uygulama hastalık adını kendi atlas kataloğunda eşleştirir. `Amfizem`, `KOAH nedir?` ve `anfizem nedir?` aynı vaka görünümünü açar. `multiple scleroz nedir` sorusu Multipl Skleroz’a eşleşir. Asistan vaka bilgilerini ve klinik kaynaklarını yanıta ekler. Katalog, yeni vakaların ekrandaki adlarını otomatik olarak aramaya dahil eder. Yazım farkı tek bir vakaya karşılık geldiğinde düzeltilir. Birden fazla vaka anıldığında asistan tek bir modeli kendiliğinden seçmez. Alternatif adlar ve kısaltmalar [vaka eşleştirme kaydında](src/v2/caseMatching.ts) tanımlanır.

## Model, veri ve kaynaklar

Sunucu **Meta Llama 3.3 70B Instruct FP8 Fast** modelini Cloudflare Workers AI üzerinden çağırır. Tam kimlik `@cf/meta/llama-3.3-70b-instruct-fp8-fast` olarak [sunucu kodunda](server/llama.ts) tanımlıdır. Asistanın verdiği yanıtta model adı, API’nin döndürdüğü model kimliğinden gösterilir. [Cloudflare model kaydı](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/)

- Sunucu soru metninde vaka adını veya bilinen diğer adlarını arar. Doğrudan eşleşme yoksa açık vakayı kullanır. Genel sorularda Llama eğitim amaçlı açıklama verir ve uygun olduğunda genel sağlık kaynağı gösterilir.
- Klinik bağlantılar atlasın yapılandırılmış kayıtlarından gelir. Model yalnızca kayıtlı kaynak numaralarına atıf yapabilir. Etkin sohbetin son üç tamamlanmış soru-cevap çifti yeni istekle gönderilir. Hesaba kaydedilen geçmiş ayrıca görüntülenir.
- Model görünümü açıkça istendiğinde sunucu Llama’ya ilgili vaka için izin verilen araç seçeneğini iletir. Dönen kimlik sunucuda ve tarayıcıda katalogla doğrulanır. Bağlantının hedefi uygulamanın kendi rotasından üretilir.
- Ham dosya, dosya adı, zaman damgaları ve EKG dalgası tarayıcıda kalır. İzin verilen paylaşım, desteklenen kanallarda örnek sayısı, en düşük ve en yüksek değer ile ortalamadan oluşur. Yazılan soru metni ve ilgili bağlam Cloudflare Workers AI’ya gider.
- Worker istek boyutunu, istek sıklığını ve izinli tarayıcı kökenini sınırlar. Ücretsiz planın günlük Workers AI kotası hesabın tamamı için geçerlidir. [Cloudflare kota bilgisi](https://developers.cloudflare.com/workers-ai/platform/pricing/)

Vitruvian eğitim ve görselleştirme amacı taşır. Model görüntüleri şematiktir. Kişiye tanı, ilaç dozu, risk puanı veya klinik karar üretmek için kullanılmaz. Asistanın yanıtı ve kaynak eşlemesi hata içerebilir. Sentetik profiller ve kayıtlı CSV/JSON/XML verileri gerçek zamanlı cihaz bağlantısı olarak sunulmaz.

## Yerelde çalıştırma

Node.js **22.12 veya üstü** ve npm gerekir.

~~~sh
npm ci
npm run dev
~~~

Vite varsayılan olarak `http://localhost:5173` adresini kullanır. Atlas, hasta modelleri ve yerel ölçüm özeti API kurulumu olmadan açılır.

Gerçek Llama ile geliştirme için ücretsiz Cloudflare hesabına Wrangler üzerinden giriş yap. İki ayrı terminal kullan.

~~~sh
npx wrangler login
npx wrangler dev --port 8787 --var "APP_ORIGINS:http://localhost:5173,http://127.0.0.1:5173"
~~~

~~~sh
npm run dev
~~~

Vite, geliştirmede `/api/assistant` isteklerini 8787 numaralı porta iletir. Yerel Worker’ın `AI` bağlantısı Cloudflare hesabındaki gerçek modeli çağırır ve hesabın kotasını kullanır. Anahtar ve giriş bilgilerini depoya ekleme. Wrangler bağlantısı için Cloudflare OAuth oturumu yeterlidir.

## Yayım

`main` güncel ürünün kaynak dalıdır. Workers AI, API çağrısını Cloudflare’da çalıştırır. GitHub Pages statik arayüzü `/v2/` altında sunar.

1. Cloudflare hesabında `npx wrangler deploy` komutunu çalıştır. Wrangler çıktısındaki HTTPS adresine `/api/assistant` ekle.
2. `VITE_ASSISTANT_URL` değerini arayüz derlenmeden önce ayarla. Bu değer API adresidir ve tarayıcıda görünür. Gizli bilgi için kullanılmaz.
3. GitHub Pages’e gönder. Bu komut `gh-pages` dalının `v2/` dizinine yazar.

~~~powershell
$env:VITE_ASSISTANT_URL = 'https://vitruvian-assistant.vitruvian.workers.dev/api/assistant'
npm run deploy
~~~

Başka bir web adresinden yayın yapıyorsan Worker’ın `APP_ORIGINS` ayarına o kökeni ekleyip Worker’ı yeniden yayımla. Örnek ortam değişkeni [.env.example](.env.example) dosyasında yer alır.

## Hesap ve profil altyapısı

Vitruvian hesaplar için Supabase Auth ve PostgreSQL kullanır. Oturum açan kullanıcı kendi profilini Supabase üzerinden okuyup günceller. [Profil migrasyonu](supabase/migrations/20261205090000_create_profiles.sql) veritabanında satır düzeyi güvenlik (RLS) uygular. Bir kullanıcı yalnızca kendi profil satırını oluşturabilir, okuyabilir ve düzenleyebilir. Profil ekranı ad, kullanıcı adı ve tema tercihini düzenler. E-posta kimlik sağlayıcısında tutulur. Sağlık ölçümleri ve sohbet bu tabloya yazılmaz. [Supabase kullanıcı verileri](https://supabase.com/docs/guides/auth/managing-user-data) · [RLS belgeleri](https://supabase.com/docs/guides/database/postgres/row-level-security)

Kurulumda Supabase SQL Editor’dan profil migrasyonunu çalıştır. Authentication → URL Configuration ekranında canlı adresi (`https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/`) Site URL ve Redirect URLs olarak ekle. Yerelde e-posta bağlantısı test edeceksen kullandığın Vite adresini de yönlendirme listesine ekle. E-posta sağlayıcısında doğrulamayı etkinleştir. Bağlantıyı isteğin gönderildiği tarayıcı profiliyle aç. Varsayılan Supabase e-posta servisi ekip adresleriyle sınırlıdır. [Yönlendirme ayarları](https://supabase.com/docs/guides/auth/redirect-urls) · [E-posta teslimi](https://supabase.com/docs/guides/auth/auth-smtp)

Derlemede `VITE_SUPABASE_URL` ve `VITE_SUPABASE_PUBLISHABLE_KEY` değerlerini ayarla. Üst çubuktaki hesap düğmesi e-posta ile kayıt, giriş ve şifre sıfırlamayı açar. Giriş yaptıktan sonra profil adını, kullanıcı adını ve temayı düzenleyebilir veya mevcut oturumdan çıkabilirsin. [Ortam değişkenleri](.env.example)

[Favori ve geçmiş migrasyonunu](supabase/migrations/20261205100000_create_account_library.sql) SQL Editor’da bir kez çalıştır. Hologramda veya hastalık atlasında yıldız düğmesi açık organı ya da modeli hesaba kaydeder. Kaydedilenler **Profilim → Favoriler** altında açılır veya kaldırılır.

[Üyelik migrasyonu](supabase/migrations/20261205110000_create_memberships.sql) üyelik dönemini ve ileride kullanılabilecek özellik yetkilerini tutar. Kullanıcılar kendi üyelik kayıtlarını okuyabilir. Yetkilerin yönetimi sunucu tarafına ayrılmıştır. **Profilim → Üyelik** bölümünde açık erişim veya mevcut üyelik durumu görünür. Bu aşamada Vitruvian’ın mevcut özellikleri ücretsiz erişime açıktır.

Asistanın **Yeni sohbetleri hesabıma kaydet** seçeneği başlangıçta kapalıdır. Açtığında tamamlanan yeni soru ve yanıtlar hesabına kaydedilir. **Sohbet geçmişi** kayıtları, kaynakları ve varsa model bağlantısını gösterir. Buradan bir kaydı ya da tüm geçmişi silebilirsin. Ölçüm özeti kullanılan sohbetler ve o konuşmadaki takip soruları geçmişe eklenmez. **Yeni sohbet** etkin konuşma bağlamını temizler.

## Mimari ve yeni vaka ekleme

| Katman | Kod |
| --- | --- |
| Konsol, organ haritası ve rota yönetimi | [src/v2/Console.tsx](src/v2/Console.tsx), [src/v2/OrganExplorer.tsx](src/v2/OrganExplorer.tsx) |
| Three.js hologramı ve vaka görüntüleyici | [src/v2/ScannerScene.tsx](src/v2/ScannerScene.tsx), [src/v2/InlineModel.tsx](src/v2/InlineModel.tsx), `src/models/` |
| Klinik katalog ve model bağlantıları | [src/v2/clinicalProfiles.ts](src/v2/clinicalProfiles.ts), [src/v2/organCatalog.ts](src/v2/organCatalog.ts), [src/v2/scenePresets.ts](src/v2/scenePresets.ts) |
| Telemetri ve dosya ayrıştırma | [src/v2/telemetry.ts](src/v2/telemetry.ts), [src/v2/assistantClient.ts](src/v2/assistantClient.ts) |
| Worker, klinik bilgi getirme ve Llama | [server/assistant.ts](server/assistant.ts), [server/retrieval.ts](server/retrieval.ts), [server/llama.ts](server/llama.ts), [wrangler.toml](wrangler.toml) |

Kataloğa vaka kimliği ve klinik profilini ekle. Model için proje kökünde `<kimlik>.html` veya `models/<kimlik>/index.html` girişi kullan. Vite üretim derlemesinde kayıtlı model girişlerini bulur. Dağıtım alt dizininde çalışması için varlık yollarını göreli kullan. Hastalık içeriğinin üretim tarifleri [dolaşım](HASTALIKLAR.md) ve [diğer dört sistem](SISTEM_MODELLERI.md) belgelerinde açıklanır.

## Yerel Muse Glimmer pilotu

Aort darlığı sahnesindeki **Muse Glimmer ile görseli karşılaştır ve duraklat** düğmesi modeli kapakların eşzamanlı karşılaştırma karesinde durdurur. Worker yalnızca repodaki temsili [kapak görselini](server/pilot-assets/aortic-comparison.jpg) NVIDIA’ya gönderir. Glimmer görsel açıklamayı üretir, duraklatma işlemini Vitruvian doğrular.

NVIDIA kataloğu Muse Glimmer'ın ücretsiz uç noktasını **Deprecated** olarak işaretliyor. Bu pilot, NVIDIA hesabının Muse Glimmer için mevcut uç noktaya erişimi varsa çalışır. [NVIDIA model sayfası](https://build.nvidia.com/meta/muse-glimmer-30b/build)

1. Uç noktaya erişimi olan [NVIDIA geliştirici anahtarını](https://docs.api.nvidia.com/nim/docs/api-quickstart) repo kökündeki, Git tarafından yok sayılan `.dev.vars` dosyasına `NVIDIA_API_KEY=...` olarak yaz.
2. Bir terminalde `npx wrangler dev --config wrangler.glimmer.toml --local --ip 127.0.0.1 --port 8787` çalıştır.
3. İkinci PowerShell terminalinde `$env:VITE_GLIMMER_PILOT='1'` ve `$env:VITE_ASSISTANT_URL='http://127.0.0.1:8787/api/assistant'` komutlarını çalıştır. Ardından `npm run dev` ile siteyi aç ve `http://localhost:5173/#atlas/aortic` adresine git.
4. Sağlık Asistanı’nı açıp pilot düğmesine bas. Bu yapılandırma yerel Glimmer testi içindir. Normal sohbet için mevcut Llama Worker yapılandırmasını kullan.

## Telemetri dosyaları

Canlı demo için [sentetik ölçüm dosyasını](public/demo-olcumleri.json) indir. **Veri bağla** panelinde otomatik asistan açıklamasını aç ve dosyayı yükle. Dosyada 10 zaman damgalı nabız ve SpO₂ ölçümü bulunur. Asistan yanıt verince hologram kalbe odaklanır. **Akciğerler · Hologramda göster** ile oksijenlenme görünümüne geçebilirsin.

**Veri bağla** düğmesinden cihazdan dışa aktardığın dosyayı seç. **Yükleyince asistan ölçümleri açıklasın** seçeneğini açabilir veya yükleme sonrası **Ölçüm özetini açıkla** düğmesine basabilirsin. Yanıt geldiğinde hologram nabız, tansiyon veya HRV için kalbe, SpO₂ için akciğerlere odaklanır. Birden fazla organ ilgiliyse ölçüm açıklamasındaki düğmelerle görünümü değiştirebilirsin. Hologramdaki organ odağı temsili anatomi gösterir.

- **Apple Watch.** iPhone Sağlık → Özet → profil simgesi → tüm sağlık verilerini dışa aktar. Arşivi aç ve `export.xml` dosyasını seç. [Apple Sağlık dışa aktarma](https://support.apple.com/tr-tr/guide/iphone/iph5ede58c3d/ios)
- **Garmin.** Garmin Connect web sitesinde etkinliği aç ve dişli menüsünden TCX dışa aktar. TCX içindeki zaman damgalı nabız örnekleri okunur. Etkinlik listesinden alınan CSV dosyasında `Date` ve `Avg HR` desteklenir. Saat dilimsiz Garmin CSV tarihleri tarayıcının yerel saat diliminde yorumlanır. [Garmin dışa aktarma](https://support.garmin.com/in-ID/?faq=W1TvTPW8JZ6LfJSfK512Q8)
- **Samsung Health, Fitbit ve diğer kaynaklar.** Dışa aktarılan ölçümleri aşağıdaki alan adlarıyla CSV veya JSON’a dönüştür. Her kayıt saat dilimi bilgisiyle birlikte `timestamp` ve en az bir ölçüm içermeli. [Samsung Health verilerini indirme](https://www.samsung.com/us/support/answer/ANS10001379/) · [Fitbit verilerini dışa aktarma](https://support.google.com/googlehealth/answer/14236615)

Dosya aktarımı kayıtlı ölçümler içindir. Asistana izin verildiğinde Cloudflare Worker’a örnek sayısı, ölçüm aralığı ve ortalama gönderilir. Worker sayıları doğrudan özetten yazar; Llama ölçüm türünü ve ilgili organı açıklar. TCX rotası, konum, ham dosya ve tekil zaman damgaları tarayıcıda kalır.

~~~csv
timestamp,bpm,systolic,diastolic,spo2,hrv,resistance,ecg
2026-12-04T12:00:00Z,78,122,78,98,54,1010,
2026-12-04T12:00:05Z,81,,,98,,,
~~~

| Alan | Birim |
| --- | --- |
| `bpm` | Atım/dakika |
| `systolic`, `diastolic` | mmHg |
| `spo2` | Yüzde |
| `hrv` | ms |
| `resistance` | dyn·s/cm⁵ |
| `ecg` | mV |

## Doğrulama

~~~sh
npm test
npm run build:site
npx playwright install chromium
npm run test:e2e
~~~

Birim testleri veri ayrıştırma, klinik eşleşme, kaynak ve araç doğrulama ile anatomiye odaklanır. Playwright masaüstü ve telefon profillerinde organ seçimini, kamera ve animasyon kontrollerini, canlı veri yükleme akışını ve model rotalarını sınar. Yerel Chrome için `PLAYWRIGHT_CHROMIUM_EXECUTABLE` kullanılabilir.

Hesap tarayıcı testleri için yerel derlemede `VITE_SUPABASE_URL=https://vitruvian-test.supabase.co` ve `VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_vitruvian_browser_test` kullan. Ardından `VITRUVIAN_TEST_SUPABASE=1` ile `npm run test:e2e -- tests/browser/account.spec.ts tests/browser/accountLibrary.spec.ts` çalıştır. Playwright Supabase ve asistan isteklerini test içinde yanıtlar.

Gerçek model provası için yukarıdaki demo sorularını yayımlanan API’ye bağlı uygulamadan yönelt. Yanıtın model etiketini, kaynak listesini, model bağlantısının açtığı sahneyi ve takip sorusunun gereksiz bir sahne geçişi üretmediğini kontrol et. Yerel otomatik testlerdeki örnek model yanıtları Cloudflare kotasını kullanmaz.

## Geliştirme kapsamı ve lisans notları

Hesap silme ve veri dışa aktarma, donanımdan gerçek zamanlı cihaz verisi ve asistan üzerinden her modelde kamera ya da oynatma kontrolü sonraki çalışmalardır. Kaynak ve lisans bilgileri model paketlerine ait belgelerde yer alır. Space Grotesk ve JetBrains Mono, SIL Open Font License kapsamındadır. Üretim derlemesi bağımlılık lisanslarını paketler.
