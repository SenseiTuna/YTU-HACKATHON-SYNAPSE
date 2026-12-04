# Arrhythmia modelini kullanma

[Çevrimdışı önizleme](../../../public/models/arrhythmia/index.html) doğrudan tarayıcıda açılır. Atlas içinden `#atlas/arrhythmia` aynı modele gider. Çekim sırasını izle düğmesi sağlıklı bir atımı önce elektrikle, ardından yalnız duvar hareketiyle aynı açıdan tekrarlar. Sonra atriyal fibrilasyon dizisini iki katman seçeneğinde gösterir.

## React Three Fiber

`ArrhythmiaModel.tsx`, `heartSection.ts` ve `rhythm.ts` birlikte çalışır. Geometri, malzemeler ve hareket yolları yereldir. Üst bileşen, sunum zamanını saniye cinsinden verir. Aynı saat ve kamera iki modeli karşılaştırmaya, sabit bir zaman ise bir evreyi dışarıdan seçmeye yarar.

```tsx
import { Canvas, useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { ArrhythmiaModel, cameraTarget, anchors } from './ArrhythmiaModel';
import { LOOP_SECONDS, type RhythmVariant } from './rhythm';

type Props = { variant: RhythmVariant; phase: 'playing' | 'pumping' | 'filling'; electrical: boolean };

function Specimen({ variant, phase, electrical }: Props) {
  const time = useRef(0);
  useFrame((_, delta) => {
    if (phase === 'playing') time.current = (time.current + delta) % LOOP_SECONDS;
    else time.current = phase === 'pumping' ? .83 : 1.24;
  }, -2);
  return <ArrhythmiaModel variant={variant} time={time} electrical={electrical} />;
}

export function RhythmExample(props: Props) {
  return <Canvas orthographic camera={{ position: [0, 0, 8], zoom: 120 }}
    onCreated={({ camera }) => camera.lookAt(...cameraTarget)}>
    <ambientLight intensity={1} />
    <directionalLight position={[-3, 5, 5]} intensity={2.5} />
    <Specimen {...props} />
  </Canvas>;
}

// Her kayıtta model koordinatları, kalıcı kimlik ve Latince–Türkçe ad bulunur.
export const labelBindings = anchors;
```

`healthy` ve `affected` aynı koordinat sistemini kullanır. Kamera önde, pozitif Z eksenindedir. Modelin adlandırılmış gruplarına sahnedeki diğer Three.js nesneleri gibi erişilebilir. Duvarın ve uyarıların tek zaman kaynağı `time.current` değeridir. Kısa–uzun çiftinin sınırları `REPLAY_RANGE` ile dışa aktarılır.

## Önizleme çıktıları

`node scripts/package-arrhythmia.mjs` taşınabilir HTML'yi oluşturur. Yerel Chrome ve FFmpeg konumlarını sırasıyla `CHROME_PATH` ve `FFMPEG_PATH` ortam değişkenlerine verip `node scripts/capture-arrhythmia.cjs` çalıştırmak iki PNG ve iki sessiz MP4 üretir. Kayıt betiği her karede tarayıcının zaman denetimini ilerletir, çizim tamamlandığında iki gerçek WebGL yüzeyini yan yana okur. Önizleme arayüzü, anatomi etiketleri ve ses kayda girmez.

İki PNG aynı ön kamera, aynı ölçek ve aynı sunum zamanında (0,32 sn) alınır. Bu anda iki model de karıncık diyastolündedir. Birinde sinüs uyarısı kulakçıklara yayılırken diğerinde yerel uyarılar farklı bölgelerde ilerler. Video boyunca solda sinüs ritmi, sağda atriyal fibrilasyon vardır. [Anatomi, varsayımlar ve kaynaklar](./NOTES.md).
