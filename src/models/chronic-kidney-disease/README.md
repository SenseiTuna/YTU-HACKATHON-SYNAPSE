# Kronik böbrek hastalığı ve nefron kaybı

**Sahnenin sorusu** — Bir nefronda süzüntünün oluştuğu yer ile böbreğin toplam süzme kapasitesi nasıl ilişkilidir?

Katalog kimliği `chronic-kidney-disease`. Bu örnekte korteksteki glomerüllerin bir bölümü ileri derecede skarlaşmıştır. Sağlam glomerülde kan, getirici arteriyolden kılcal yumağa ve oradan götürücü arteriyole akar. Kan hücreleri damar içinde kalır. Suyun ve küçük çözünenlerin bir bölümü süzülerek Bowman kapsülünün boşluğuna, ardından proksimal tübüle geçer. Tübül çevresindeki kılcal damarlar kan yolunun devamıdır. [NIDDK, böbreğin işleyişi](https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work)

Skarlaşmış yumakta açık kapiller yüzey azalır. Geniş görünümde, aynı korteks alanındaki komşu işlevsel nefronlar süzmeyi sürdürür. Kronik değişimin seçimi aylar veya yıllara yayılan süreci özetler. Organ boyutu bazı kronik böbrek hastalıklarında korunabilir. Parçacıklar yolu ve yönü gösterir. GFR sayısı için klinik hesap gerekir; görüntüden hasta GFR’si okunamaz. [NIDDK, kronik böbrek hastalığı](https://www.niddk.nih.gov/health-information/kidney-disease/chronic-kidney-disease-ckd/what-is-chronic-kidney-disease)

## Entegrasyon

[Bağımsız model](../../../artifacts/chronic-kidney-disease/model.html) WebGL 2 destekleyen bir tarayıcıda yerel diskten açılır. Aynı kaynakta gömülü giriş `chronic-kidney-disease.html?inline=1` yoludur. Vite, GitHub Pages derlemesini göreli varlık yollarıyla üretir. Açılış organ kesitidir. 12 saniyelik çekim korteksteki odağa yaklaşır, kan ve süzüntü geçişini gösterir ve korteks alanına geri çıkarak son karede durur.

```tsx
import { Model, anchorsFor } from './Model';

const frame = { variant: 'diseased' as const, progress: 0.5, stage: 1 };
const specimen = <Model {...frame} />; // Işıklandırılmış bir R3F Canvas içinde
const anchors = anchorsFor(frame);
```

`progress` inceleme evresini, `stage` kronik skarlaşmanın seçilen düzeyini 0–1 aralığında belirler. Eşleştirilmiş panellere aynı kamera ve evre verilir. Etiketlerin yerel bağlantı noktalarını geçerli evreyle alın.

## Kabulü tekrarlama

**Böbrek**, **Süzülme** ve **Korteks alanı** düğmeleri doğrudan ilgili çekime gider. **Oynat**, **Duraklat**, **Olay evresi** ve **Baştan başlat** kısa çekimi yönetir. **Başlangıç** ve **İleri skarlaşma** uzun dönem durumunu aynı çekim evresinde değiştirir. **Etiketler** bağlantı noktalarını gösterir. Kameralar birlikte döner ve yakınlaşır.

Node bağımlılıkları ile Python, Pillow ve OpenCV gerekir. Chrome yolu `PLAYWRIGHT_CHROMIUM_EXECUTABLE` ile seçilebilir. Proje kökünde sırasıyla çalıştırın.

```sh
npm ci
npm test
npm run build
node scripts/package-chronic-kidney-disease.mjs
node scripts/capture-chronic-kidney-disease.cjs --controls
node scripts/capture-chronic-kidney-disease.cjs --controls --pages
node scripts/capture-chronic-kidney-disease.cjs
```

## Kaynak ve lisans

Geometri, malzemeler, karşılaştırma kareleri ve sessiz tarayıcı kaydı proje için üretildi. Klinik görüntü veya hasta verisi kullanılmadı. Renkler ve boyutlar şematiktir. Üçüncü taraf bağımlılıkların bildirimleri bağımsız pakette yer alır. Proje model ve kayıt için bu teslimle ayrıca bir kamusal yeniden dağıtım lisansı belirtmiyor.
