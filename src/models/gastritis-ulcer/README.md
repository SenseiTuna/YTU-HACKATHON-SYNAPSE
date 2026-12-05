# Gastrit ve peptik ülser

**Sahnenin sorusu** — Yüzeydeki inflamasyonla derine inen ülserin sınırı nerede?

Paket kimliği `gastritis-ulcer`. Her iki inceleme için mide antrumu seçildi. Açılışta mide, pilor ve komşu duodenum odaklanılacak bölgenin yerini gösterir. Mukoza yüzeyinden başlayan kesit duvar tabakalarını açar. Gastrit örneğinde inflamatuvar hücreler mukozada görülür ve alttaki ince kas tabakası kesintisizdir. Gastrik ülser örneğinde krater bu tabakayı keser ve submukozaya uzanır. Derinlik ve renkler şematiktir. [NIDDK, gastrit](https://www.niddk.nih.gov/health-information/digestive-diseases/gastritis-gastropathy/definition-facts) · [NIDDK, peptik ülser](https://www.niddk.nih.gov/health-information/digestive-diseases/peptic-ulcers-stomach-ulcers/definition-facts) · [NCBI MedGen, ülserin derinliği](https://www.ncbi.nlm.nih.gov/medgen/45384)

## Kullanım

[Tek dosyalık görüntüleyici](../../../artifacts/gastritis-ulcer/model.html) WebGL 2 destekleyen tarayıcıda yerel diskten açılır. Gömülü giriş `gastritis-ulcer.html?inline=1` yoludur. Belirli incelemeyi açmak için `scene=gastritis` veya `scene=ulcer` parametresi eklenebilir. Her inceleme 12 saniye sürer. Süre, organ görünümünden döndürülmüş kesite geçen çekime aittir. Doku değişikliğinin biyolojik gelişim süresini temsil etmez.

**Gastrit** ve **Peptik ülser** seçimleri birbirinden bağımsızdır. **Oynat**, **Duraklat**, **Baştan başlat**, **Olay evresi** ve **Etiketler** denetimleri iki paneli birlikte yönetir. Sürükleme kamerayı döndürür, tekerlek büyütmeyi değiştirir. Son kare tutulur. Eşleştirilmiş kameralar sağlıklı ve hastalıklı dokuyu aynı evre ve büyütmede gösterir.

```tsx
import { Model, anchorsFor } from './Model';

const frame = { mode: 'ulcer' as const, variant: 'diseased' as const, progress: 1 };
const specimen = <Model {...frame} />; // Işıklandırılmış bir R3F Canvas içinde
const anchors = anchorsFor(frame);
```

## Kabulü tekrarlama

Tekrar üretmek için proje kökünde Node bağımlılıklarını kurun. Yakalama betiği Playwright Chromium veya kurulu Chrome kullanır. Tarayıcı yolunu `PLAYWRIGHT_CHROMIUM_EXECUTABLE` ile seçebilirsiniz. Kodlama için Python, `opencv-python` ve `Pillow` gerekir. PowerShell komutları:

```powershell
npm ci
npm run build
node scripts/package-gastritis-ulcer.mjs
foreach ($sceneArgs in 'gastritis', 'ulcer') {
  $modeArgs = @()
  if ($sceneArgs -eq 'ulcer') { $modeArgs = @('--ulcer') }
  node scripts/capture-gastritis-ulcer.cjs --controls @modeArgs
  node scripts/capture-gastritis-ulcer.cjs --controls --pages @modeArgs
  node scripts/capture-gastritis-ulcer.cjs @modeArgs
}
```

## Kaynaklar ve lisans

Geometri, malzemeler, karşılaştırma görüntüleri ve sessiz kayıtlar proje için oluşturuldu. Tıbbi referanslar yukarıda verilmiştir. Görseller hasta verisi içermez. Bağımlılıkların lisans bildirimleri bağımsız pakette korunur. Depoda bu özgün model ve kayıtlar için ayrıca bir kamusal yeniden dağıtım lisansı belirtilmemiştir.
