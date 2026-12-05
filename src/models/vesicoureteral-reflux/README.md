# Vezikoüreteral reflü

**Sahnenin sorusu** — Mesane basıncı artınca aynı birleşme yeri idrarı ne zaman geriye kaçırır?

Katalog kimliği `vesicoureteral-reflux`. Her iki paneldeki mesanede iki üreter ağzı ve bir üretra bulunur. Sağlıklı üreterin mesane duvarı içinde eğik ilerleyen bölümü mesane kasılırken basıyla yassılaşır. Primer reflü örneğinde hastanın sol üreterinin duvar içi tüneli kısadır. İşeme sırasında idrarın bir bölümü mesaneden bu tünele geri girerken üretradan ileri akım sürer. Önden görünümde hastanın solu ekranın sağındadır. [NIDDK, vezikoüreteral reflü](https://www.niddk.nih.gov/health-information/urologic-diseases/hydronephrosis-newborns/vesicoureteral-reflux)

## Model girişi ve kullanım

[Bağımsız model](../../../artifacts/vesicoureteral-reflux/model.html) WebGL 2 destekleyen tarayıcıda yerel diskten açılır. Gömülü giriş `vesicoureteral-reflux.html?inline=1` yoludur. `scene=mild` üreterde biten örneği, `scene=upper` böbrek pelvisine ulaşan örneği seçer. Açılış üriner sistemin genel görünümüdür. Her çekim 12 saniye sürer ve son olay kadrajda kalır. Gösterim süresi, parçacık adedi ve iz uzunluğu hasta ölçümü değildir.

**Üreterle sınırlı** ve **Üst sisteme ulaşan** iki bağımsız seçimdir. **Oynat**, **Duraklat**, **Olay evresi**, **Baştan başlat** ve **Etiketler** iki örneği birlikte yönetir. Sürükleme ile kameralar döner, tekerlekle yakınlaştırma yapılır. Hareketi azaltma tercihinde inceleme durağan kareden başlatılır.

```tsx
import { Model, anchorsFor } from './Model';

const frame = { variant: 'diseased' as const, extent: 'mild' as const, progress: .65 };
const specimen = <Model {...frame} />; // Işıklandırılmış R3F Canvas içinde
const anchors = anchorsFor(frame);
```

Eş görünüm için diğer bileşene `variant="healthy"` ile aynı evreyi ve kamera ayarlarını verin. Etiket bağlantılarını seçilen evre için yeniden alın.

**Dolum**, **Duvar içi tünel** ve **İşeme** düğmeleri seçili durumun üç ayrı anına gider. [Hafif örneğin kaydı](../../../artifacts/vesicoureteral-reflux/mild/sessiz.webm) ve [üst sisteme ulaşan örneğin kaydı](../../../artifacts/vesicoureteral-reflux/upper/sessiz.webm) aynı zaman çizelgesini izler.

## Kabulü tekrarlama

Kabulü tekrarlamak için Node, Chrome veya Playwright Chromium ve Python'da OpenCV ile Pillow gerekir. Özel Chrome yolunu `PLAYWRIGHT_CHROMIUM_EXECUTABLE` ile verebilirsiniz. Depo kökünde PowerShell ile:

```powershell
npm ci
npm test
npm run build
node scripts/package-vesicoureteral-reflux.mjs
foreach ($extent in 'mild', 'upper') {
  $modeArgs = @()
  if ($extent -eq 'upper') { $modeArgs = @('--upper') }
  node scripts/capture-vesicoureteral-reflux.cjs --controls @modeArgs
  node scripts/capture-vesicoureteral-reflux.cjs --controls --pages @modeArgs
  node scripts/capture-vesicoureteral-reflux.cjs @modeArgs
}
```

## Kaynak ve lisans

Geometri, malzemeler ve gerçek tarayıcıdan alınan kayıtlar bu proje için üretildi. Klinik tarama veya hasta verisi kullanılmadı. Bağımlılık lisansları bağımsız pakette korunur. Model ve kayıtlar için depoda ayrıca bir kamusal yeniden dağıtım lisansı belirtilmiyor.
