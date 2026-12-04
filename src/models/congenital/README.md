# Ventriküler septal defekt (VSD)

**Katalog kimliği** `congenital`. Önden bakıldığında hastanın solu ekranın sağındadır. İki modelde aynı dört boşluk, dış damarlar ve kamera kullanılır. Sağlıklı kalpte alt boşlukların ortak duvarı süreklidir. Vaka tek bir müsküler açıklık ve sistolde sol karıncıktan sağ karıncığa basınç farkı varsayar. Akımın bir bölümü açıklıktan sağ karıncığa, oradan pulmoner çıkışa ilerler. Sol karıncıktan aorta ileri akım eşzamanlı sürer. Üst boşluklar arasındaki bölme her iki örnekte bütündür. [CDC, VSD tipleri ve akım yönü](https://www.cdc.gov/heart-defects/about/ventricular-septal-defect.html) · [AHA, dört boşluk ve dolaşım](https://www.heart.org/en/health-topics/congenital-heart-defects/about-congenital-heart-defects/ventricular-septal-defect-vsd)

## Uygulamaya ekleme

Proje kökünde `npm install` ve `npm run dev` ile önizlemeyi başlatıp `/congenital.html` adresini açın. Üretim derlemesi için `npm run build` kullanılır.

```tsx
import { Canvas } from '@react-three/fiber';
import CongenitalModel, { anchors } from './Model';

export function Section({ diseased, phase }: { diseased: boolean; phase: number }) {
  return (
    <Canvas camera={{ position: [2.2, 0.4, 7], fov: 34 }}
      onCreated={({ camera }) => camera.lookAt(...anchors.septum)}>
      <ambientLight intensity={1.1} />
      <directionalLight position={[3, 4, 5]} intensity={2} />
      <CongenitalModel diseased={diseased} phase={phase} particles />
    </Canvas>
  );
}
```

Evre, projenin normalize atım saatinden gelir. `0 ≤ phase < 0.42` sistol, kalan bölüm diyastoldür. İki örneğe aynı evreyi verin. Sistol ortası için `0.21`, açıklığı çıplak geometriyle incelemek için `particles={false}` kullanın. Okunabilirlik için tek kalp atımı yavaşlatılmıştır. Parçacıkların sayısı, hızı ve renkleri şematiktir. Şant miktarı gerçek hastada açıklığın boyutuna ve iki dolaşım arasındaki basınç farkına bağlıdır.

| Bağlantı noktası | Görünen etiket |
| --- | --- |
| `anchors.septum` | Septum interventriculare (karıncıklar arası bölme) |
| `anchors.leftVentricle` | Ventriculus sinister (sol karıncık) |
| `anchors.rightVentricle` | Ventriculus dexter (sağ karıncık) |
| `anchors.pulmonaryTrunk` | Truncus pulmonalis (akciğer atardamarı ana gövdesi) |

## Malzeme ve lisans

Geometri, malzemeler ve akım yolları proje koduyla üretilir. Kurum bağlantıları anatomik referanstır. Görsel dosyalar yerel modelin tarayıcı çekimleridir. Projenin bu sürümünde model kodu için ayrı bir yeniden dağıtım lisansı belirtilmemiştir. Space Grotesk için SIL Open Font License metni `public/Space-Grotesk-LICENSE.txt` dosyasındadır. Derleme bağımlılıklarının lisansları `dist/bagimlilik-lisanslari.txt` içinde toplanır.
