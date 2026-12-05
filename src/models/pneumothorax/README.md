# Pnömotoraks modeli

**Sahnenin sorusu** — Hava akciğerin hangi tarafında birikiyor?

Kimlik `pneumothorax`. Seçilen örnek hastanın sağ hemitoraksında basit pnömotorakstır. Önden bakışta hastanın sağı ekranın solundadır. Pariyetal plevra göğüs duvarının iç yüzünü izler, visseral plevra akciğer yüzeyini örter. Normal solunumda yakın duran bu iki yüzey birbirinin üzerinde kayar. Plevral aralığa hava girdiğinde akciğerin elastik geri çekilmesiyle visseral yüzey içeri hareket eder. Karşı akciğer, göğüs duvarı ve diyafram yer ve ölçek karşılaştırmasını sağlar. Bu örnekte mediasten yer değiştirmez. [NHLBI, plevral hastalıklar](https://www.nhlbi.nih.gov/health/pleural-disorders/types)

## Entegrasyon

Depo kökünde `npm ci` ardından `npm run dev` çalıştırın. Hologram alanındaki `pneumothorax.html?inline=1` girişinde on iki saniyelik karşılaştırma başlar. Azaltılmış hareket tercihinde olgun pnömotoraks kesiti sabit kalır. Oynat düğmesi tüm evreleri baştan gösterir. `npm run build` göreli varlık yollarıyla Pages derlemesini üretir. Derlemeden sonra `node scripts/package-pneumothorax.mjs` çevrimdışı HTML üretir.

```tsx
import { Model, anchorsFor } from './Model';

const frame = { variant: 'diseased' as const, breath: 0.4, progress: 1, cut: 1 };
const anchors = anchorsFor(frame);
// Aydınlatılmış bir React Three Fiber Canvas içinde, kamera +Z yönünden orijine bakar.
const specimen = <Model {...frame} />;
```

`healthy` ve `diseased` örneklerine aynı solunum ve kesit değerleri verilir. `breath` solukla genişlemeyi, `progress` plevral ayrışmayı, `cut` koronal kesite geçişi 0–1 aralığında belirler. Etiket koordinatlarını modelin güncel evresiyle alın. On iki saniyelik gösterim eğitim için düzenlenmiştir. Hava işaretleri ve renkler şematiktir.

## Kabulü tekrar çalıştırma

Depo kökünde Node bağımlılıklarını kurduktan sonra aşağıdaki komutları sırayla çalıştırın. Yakalama Playwright Chromium veya `PLAYWRIGHT_CHROMIUM_EXECUTABLE` ile seçilen Chrome'u kullanır. Kodlama için Python, OpenCV ve Pillow gerekir.

```sh
npm test
npm run build
node scripts/package-pneumothorax.mjs
node scripts/capture-pneumothorax.cjs --controls
node scripts/capture-pneumothorax.cjs --controls --pages
node scripts/capture-pneumothorax.cjs
```

Başlangıç önden göğüs kafesi görünümüdür. Normal soluk ilk 3,84 saniye sürer. Sonraki 4,56 saniyede sağdaki plevral yüzeyler ayrılır. Son 3,60 saniyede bir soluk daha gösterilir ve son kare tutulur. **Oynat**, **Duraklat**, **Baştan başlat**, **Olay evresi** ve **Etiketler** kontrolleri her iki görünümü birlikte yönetir. Sürükleme ile döndürme, tekerlekle yakınlaştırma yapılır.

## Kaynak ve lisans

Geometri, malzemeler ve tarayıcıdan alınan görüntüler bu proje için üretildi. Klinik fotoğraf veya hasta verisi kullanılmadı. Tıbbi referans yukarıdaki NHLBI sayfasıdır. Üçüncü taraf yazılım ve yazı tipi bildirimleri derleme paketinde korunur. Proje modeli ve görüntüleri için bu teslimle ayrıca bir yeniden dağıtım lisansı verilmedi.
