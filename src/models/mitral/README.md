# Mitral kapak yetersizliği — *Insufficientia valvae mitralis*

Vitruvian katalog kimliği `mitral`. Bu sol kalp uzun eksen kesitinde önce diyastolü izleyin. Sonra sistolü seçip parçacıkları kapatın. Sağlıklı örnekteki temas hattını hastalıklı örnekte arka yaprakçığın serbest kenarıyla karşılaştırın. Parçacıkları açtığınızda aynı açıklıktan sol kulakçığa dönen kanı ve ayrı bir yoldan aorta çıkan ileri akımı izleyebilirsiniz.

## Çalıştırma

Proje kökünde `npm ci` ve `npm run dev` çalıştırın. Sunucuda `/mitral.html` adresini açın. Bağımsız önizleme derlemesi için `npx vite build --config vite.mitral.config.ts` komutunu kullanın. Çıktı `dist/mitral/` dizinine yazılır.

Hazır modeli çevrimdışı kullanmak için [mitral-model.html](../../../teslim/mitral/mitral-model.html) dosyasını doğrudan tarayıcıda açın. [Sessiz kayıt](../../../teslim/mitral/sessiz-onizleme.webm) göğüsteki konumdan başlar. [Karşılaştırma](../../../teslim/mitral/karsilastirma.png) ile [parçacıksız kare](../../../teslim/mitral/parcaciksiz-sistol.png) aynı sistol anını gösterir. [Kör inceleme kaydı](../../../teslim/mitral/inceleme.md) inceleyicinin özgün tarifini içerir.

## Bileşeni kullanma

`MitralModel.tsx` yalnızca sahne nesnelerini oluşturur. Örnekte iki durum arasında geçiş yapılırken aynı kamera ve zaman konumu korunur. Karşılaştırmalı önizleme iki örneğe aynı konumu verir.

```tsx
import { Suspense, lazy } from 'react';
import { Canvas } from '@react-three/fiber';
import { mitralTarget } from './MitralModel';
import { phaseMidpoint } from '../../atlas/cardiacCycle';

const MitralModel = lazy(() => import('./MitralModel'));

export function Section({ diseased, systole }: { diseased: boolean; systole: boolean }) {
  const variant = diseased ? 'diseased' : 'healthy';
  const position = phaseMidpoint(systole ? 'pumping' : 'filling');
  const [x, y, z] = mitralTarget;
  return (
    <Canvas orthographic camera={{ position: [x + 0.1, y + 0.25, z + 7], zoom: 90 }}
      onCreated={({ camera }) => camera.lookAt(x, y, z)}>
      <hemisphereLight intensity={1} />
      <directionalLight position={[-3, 4, 5]} intensity={2} />
      <directionalLight position={[3, 1, -1]} intensity={1.6} />
      <Suspense fallback={null}>
        <MitralModel variant={variant} position={position} particles />
      </Suspense>
    </Canvas>
  );
}
```

`position` bir atım içindeki normalize zamandır. Sistol 0 ile 0,42 arasındadır, ardından diyastol gelir. `mitralTarget` kapak kenarlarının birleştiği hattı hedefler. `mitralAnchors(variant, position)` aynı evreye ait etiket kimliğini, Türkçe karşılığıyla Latince adı ve bileşenin yerel koordinatını döndürür. Modeli başka bir grubun içine taşırsanız etiket noktalarına da grubun dünya dönüşümünü uygulayın.

## Anatomi, zaman ve lisans

- Alt tip olarak arka mitral yaprakçığın prolapsusu seçildi. Doluşta akım sol kulakçıktan sol karıncığa geçer. Kasılmada iki yaprakçığın temas kaybı, aorta ileri atım sürerken sol kulakçığa geri kaçışa izin verir. [American Heart Association](https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-heart-valve-regurgitation)
- Jet bu örnekte ön tarafa, aort köküne bakan kulakçık duvarına doğru yönelir. Wilcox ve arkadaşları arka yaprakçık prolapsusunda en sık ön-içe yönelen jetler gözlemledi. [Wilcox ve arkadaşları, European Heart Journal, 1989](https://pubmed.ncbi.nlm.nih.gov/2598943/)
- Sol ve sağ hastaya aittir. Etiketler için *atrium sinistrum*, *ventriculus sinister*, *valva mitralis* ve *cuspis posterior* terimleri kullanıldı. [Fribourg Üniversitesi, TA98](https://ifaa.unifr.ch/Public/TNAEntryPage/auto/TA98/LAEN/TAH3686%20A3%20EN.htm)
- Etkileşimli görünüm bir atımı 4,8 saniyeye yayar. Gerçekte doluş ve kasılma her atımda gerçekleşir ve süre kalp hızına bağlıdır. Sessiz kayıtta kapak kenarlarını incelemek için sistolde iki kısa duraklama bulunur. Parçacıkların sayısı, rengi ve iz uzunluğu akım yönünü okumaya yarar. Bunlardan kaçak hacmi, hızı veya basınç hesaplanamaz.
- Kesit, yaprakçıklar ve akım yolları bu proje için kodla oluşturuldu. Gövde Vitruvian'ın kendi geometrisidir. Kaynaklar anatomiye dayanak sağlar. Hasta görüntüsü veya üçüncü taraf model dosyası kullanılmadı. React, React Three Fiber ve Three.js MIT lisanslıdır. Derleme bağımlılıklarının lisansları Vite çıktısındaki `bagimlilik-lisanslari.txt` dosyasındadır. Kaynak deposunda proje koduna ilişkin ayrıca bir yeniden dağıtım lisansı belirtilmemiştir.
