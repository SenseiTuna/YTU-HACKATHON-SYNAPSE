# Vitruvian

[Vitruvian’ı aç](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/) · [Canlı atlas](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/#atlas) · [Telemetri](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/#telemetri) · [English](README.en.md)

Vitruvian, Synapse ekibinin YTU Startup House & Meta Student Hackathon için geliştirdiği etkileşimli anatomi ve hastalık atlasıdır. Bu geliştirme dalında 16 anatomik sistem ve dört klinik alan üzerinden 40 organ, doku veya bölge ve 81 klinik vaka incelenebilir. 35 vakanın animasyonlu modeli vardır. Diğer 46 vakanın klinik açıklamaları ilgili organla birlikte açılır. Atlas, ölçüm görselleştirmesi ve Meta Llama destekli sağlık asistanı Türkçe ve İngilizce kullanılabilir. [Yeni modellerin üretim sırası](ATLAS-KAPSAMI/URETIM-SIRASI.txt)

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
