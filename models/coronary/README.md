# Koroner arter hastalığı — sabit koroner darlık

[Etkileşimli modeli aç](./model.html) · [Sağlıklı kesit](./media/healthy.png) · [Darlıklı kesit](./media/stenosed.png) · [Aynı evrede karşılaştır](./media/comparison.png) · [Sessiz önizlemeyi izle](./media/silent.mp4)

[Kör inceleyicinin kaydı ve tarayıcı kontrolü](./inceleme.md)

**Önce ön yüzdeki damarı bulun.** Sol koroner arterden ayrılan ön interventriküler dal (LAD), kalbin önündeki oluk boyunca apekse iner. Göğüs kafesinin küçük ön görünümü kalbin yerini gösterir. Anatomik sol, önden bakıldığında izleyicinin sağına düşer. [Minnesota Üniversitesi İnsan Kalbi Anatomisi Atlası](https://www.vhlab.umn.edu/atlas/coronary-arteries/lad-left-anterior-descending-artery/index.shtml)

**Boyuna kesiti açın.** Bir tarafta plağın tabanı duvara tutunur. Yüzeyi lümene çıkıntı yapar ve karşı duvar boyunca akışa açık bir geçit bırakır. Plağın hemen ötesinde izleyicinin sağına ayrılan diyagonal dal iki örnekte de aynı kalp kası bölgesine gider. Sol örnek sağlıklı, sağ örnek darlıklıdır. Dar ekranda sağlıklı örnek üsttedir. [NHLBI, koroner kalp hastalığı](https://www.nhlbi.nih.gov/health/coronary-heart-disease)

**Dinlenme ve eforu karşılaştırın.** Dinlenmede benzer sayıda iz iki örnekte de yan dala ulaşır. Eforda sağlıklı damarda bu geçişler sıklaşır. Sabit darlıkta açık kanaldan akış sürer, ancak artış sınırlıdır. Bu davranış tek odaklı, sabit epikardiyal darlık ve sınırlı kollateral katkı varsayımına dayanır. [Efor hemodinamiği üzerine insan çalışması](https://pmc.ncbi.nlm.nih.gov/articles/PMC6580361/)

## Görüntünün zaman ve ölçek seçimi

Sessiz kayıtta ilk yakınlaşmadan sonra kamera sabittir. 2,5–7,3 saniye arası dinlenme, 7,3–12,1 saniye arası efordur. Bu eşit pencereler iki yerleşik aktivite durumunu karşılaştırır. Her iki PNG, eforda model saatinin 2,9. saniyesinden alınmıştır.

Kalp döngüsü 4,8 model saniyesine yayılır. Her iki panel aynı sistol veya diyastol anını gösterir. İleri akım erken diyastolde belirginleşir. Duraklatıp zaman çubuğunu elle kaydırabilir, iki örneği birlikte döndürebilir ve yakınlaştırabilirsiniz. Hareket azaltma açıkken başlangıç karesi darlığı ve efor farkını sabit gösterir. [LAD’de faza göre akım ölçümü](https://pubmed.ncbi.nlm.nih.gov/10433289/)

Yıllar içinde gelişebilen plak bu çekim boyunca aynı geometridedir. Damar ve parçacıklar küçük ekranda görülebilmeleri için büyütülmüştür. İz sayısı göreli beslenmeyi, izlerin yönü kanın yolunu temsil eder. Görüntüden hastaya özgü hız, basınç, darlık yüzdesi veya doku hasarı ölçülemez.

## Entegrasyon

Katalog kimliği `coronary`. Tipli React Three Fiber bileşeni [CoronaryModel.tsx](../../src/models/coronary/CoronaryModel.tsx) içinde bulunur. `time` dış saatten gelen model saniyesi, `section` dış yüzeyden boyuna kesite geçişin 0–1 konumu, `particles` akış izlerinin görünürlüğüdür. Eşleştirilmiş iki örneğe aynı saati ve aynı kamera ayarını verin. Aşağıdaki örnek bir R3F `Canvas` içinde kullanılır.

```tsx
import { useLayoutEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { OrthographicCamera } from 'three';
import { CoronaryModel, coronaryFraming, type CoronaryModelProps } from './CoronaryModel';
import { cycleDurationMs, phaseMidpoint } from '../../atlas/cardiacCycle';

function Section({ variant, effort, phase }: Pick<CoronaryModelProps, 'variant' | 'effort'> &
  { phase: 'filling' | 'pumping' }) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    const lens = camera as OrthographicCamera; // Canvas orthographic
    const { target, height } = coronaryFraming.section;
    lens.position.set(target[0], target[1], target[2] + 8);
    lens.lookAt(...target);
    lens.zoom = size.height / Math.max(height, .82 * size.height / size.width);
    lens.updateProjectionMatrix();
    invalidate();
  }, [camera, size, invalidate]);
  return <>
    <ambientLight intensity={1.4} />
    <directionalLight position={[-3, 4, 5]} intensity={2.4} />
    <CoronaryModel variant={variant} effort={effort} section={1}
      time={phaseMidpoint(phase) * cycleDurationMs / 1000} particles />
  </>;
}
```

`coronaryLabels` her etiket için bir kimlik, Latince ad ve Türkçe karşılığını içeren metin ve kalbin yerel koordinatlarında bir bağlantı noktası verir. Sahnede aynı noktalar `anchor:left-main`, `anchor:lad` ve `anchor:myocardium` olarak adlandırılır. LAD ve diyagonal dalın kesitleri, plak ve miyokart ayrı nesnelerdir.

## Çalıştırma ve malzeme

Hazır `model.html` dosyası WebGL 2 destekli tarayıcıda çift tıklanarak çevrimdışı çalışır. Geliştirme için proje kökünde `npm install` ve `npm run dev` komutlarından sonra `/models/coronary/` yolunu açın. `node scripts/package-coronary.mjs` tek dosyalık sürümü yeniden üretir.

Kalp ve göğüs geometrisi projenin mevcut anatomi kodundan türetilmiştir. Damar kesitleri, plak, parçacıklar ve kas yüzeyi bu model için işlemsel üretilmiştir. Önizleme ve görüntüler bu geometrinin tarayıcı çıktılarıdır. Anatomi kaynakları referans amaçlıdır. Harici atlas fotoğrafı veya hasta verisi kullanılmamıştır. Proje için ayrıca bir dağıtım lisansı belirtilmemiştir. Bağımlılıkların lisans bildirimleri ve Space Grotesk yazı tipi lisansı çevrimdışı HTML içindeki `licenses` alanında bulunur.
