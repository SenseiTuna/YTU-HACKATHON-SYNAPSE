# Aort kapağı darlığı (*Stenosis valvae aortae*)

Katalog kimliği `aortic`. Bu paket, yetişkinde üç yaprakçıklı kapağın kalsifik darlığını canlandırır. Model kök halkasını iki örnekte aynı tutar. Diyastolde üç serbest kenar merkezde buluşur. Sistolde sağlıklı yaprakçıklar aort duvarına yaklaşırken kireçli yaprakçıkların ortası daha az yer değiştirir. Kan sol karıncıktan bu dar açıklığı geçerek çıkan aorta ulaşır. Sol karıncığın bu engeli aşması için gereken basınç artar. [AHA](https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-aortic-valve-stenosis) · [EAE/ASE, aort darlığının anatomik değerlendirmesi, s. 2](https://www.escardio.org/static-file/Escardio/Subspecialty/EACVI/position-papers/EAE-recommendations-valve-stenosis.pdf#page=2)

## Modeli açma

[Hastalık Atlası’nda aç](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/aortic) · [English](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/en/#atlas/aortic)

**Odağı bul** seçildiğinde iki kapak en geniş açıklıkta durur. Solda sağlıklı, sağda kalsifik kapak bulunur. Dar ekranlarda modeller alt alta gelir. Kalsifik nodüller yaprakçığın aort yüzünde, taban ve gövdede yoğunlaşır. Serbest kenar ve komissürler bu örnekte korunur. **Yanıtı göster** bir örneği işaretler. Üç yaprakçıktaki belirgin odaklar da yanıt olarak kabul edilir. [BSE kılavuzu](https://pmc.ncbi.nlm.nih.gov/articles/PMC8115410/) · [Kapak histopatolojisi ve morfolojisi](https://pmc.ncbi.nlm.nih.gov/articles/PMC12059746/)

Bu sahne izole kalsifik darlığı anlatır. Eşlik eden kaçak, biküspit morfoloji ve romatizmal komissür füzyonu modellenmedi. İki evreli yavaşlatılmış döngü, kalp kasılmasının tüm alt evrelerini ayırmaz. Eğik kesit yalnızca çıkış yolunu göstermek için sadeleştirildi. Akım okları ve büyütülmüş parçacıklar temsildir. Hesaplamalı akışkanlar dinamiği, Doppler kaydı veya klinik darlık ölçümü sunmaz. Kısa eksendeki koyu alan açıklığın arkasını görünür kılan bir fon yüzeyidir.

**Normal anatomi** görünümü, atlasın ayrı HuBMAP HRA referans kalbinde aort kapağını gösterir. Bu statik anatomik referans ile hareketli kapak farklı kaynaklardan gelir ve hasta bazında eşleştirilmez. İçerik bağımsız uzman değerlendirmesinden geçmedi.

[Bağımsız model](../../../artifacts/aortic/model.html) yerel diskte WebGL 2 destekleyen bir tarayıcıda açılabilir. Geliştirme girişini çalıştırmak için depo kökünde `npm ci` ve `npm run dev` komutlarını kullanıp `/aortic.html` yolunu açın. Üretim derlemesini `npm run build`, indirilebilir tek dosyayı `node scripts/package-aortic.mjs` hazırlar.

Kılavuzlu çekim göğüsteki konumu gösterir, aynı eksen üzerinde kapalı kapağa yaklaşır, sistolde açılmayı gösterir ve en geniş açıklıkta zamanı kilitleyerek eğik kesite geçer. Karşıdan iki açıklığı karşılaştırmak için **En geniş açıklık** düğmesini kullanın ve **Akım** katmanını kapatın. **Eğik kesit** görünümünde **Akım** açıkken aynı boğazdan geçen parçacıkları izleyin. Sürükleme, tekerlek ve iki parmakla yakınlaştırma iki kameraya birlikte uygulanır. Döngü sürgüsü ve yön tuşları iki modeli aynı evrede tutar.

Kireçlenme önceden oluşmuş kabul edilir. Atım boyunca hareket eden kabartılar yaprakçık yüzeyine bağlıdır. Tek bir atımın açılma ve kapanma evreleri öğretim amacıyla yavaşlatılmıştır. Model boyutları göreli, parçacık izleri şematiktir. Parçacık sayısı, rengi ve animasyon süresi klinik hız, debi veya basınç ölçümü vermez.

## React Three Fiber entegrasyonu

Aşağıdaki örnekte çağıran ekran evreyi ve örneği seçer. Orijin kapak merkezidir. Yerel +Y ekseni kanın aorta çıkış yönüdür. Dış sahne kamerayı ve ışıkları sağlar. `section` sıfırken aort köküne karşıdan, birken önden açılmış eğik kesite bakılır. Ara değerler iki kesit arasında sürekli geçiş sağlar.

```tsx
import { Suspense, lazy } from 'react';
import { Canvas } from '@react-three/fiber';
import { AORTIC_TARGET, type AorticVariant } from './aorticGeometry';

const Valve = lazy(() => import('./AorticModel'));

export function Specimen({ variant, phase }: { variant: AorticVariant; phase: number }) {
  return (
    <Canvas orthographic camera={{ position: [0, 4, 0.01], zoom: 100 }}
      onCreated={({ camera }) => camera.lookAt(...AORTIC_TARGET)}>
      <hemisphereLight intensity={1.2} />
      <directionalLight position={[-3, 6, 4]} intensity={2} />
      <Suspense fallback={null}>
        <Valve variant={variant} phase={phase} section={0} flow={false} />
      </Suspense>
    </Canvas>
  );
}
```

`variant` için `healthy` veya `diseased` seçilir. `phase` 0–1 aralığındadır. 0 diyastolde kapalı kareyi, 0.5 en geniş sistolik açıklığı, 1 yeniden kapanmış kapağı verir. `AORTIC_ANCHORS` yerel koordinatları ve Latince/Türkçe etiketleri dışarı açar. [Sol karıncık ve aort kapağı terimleri](https://ifaa.unifr.ch/Public/TNAEntryPage/auto/TA98/LAEN/TAH3686%20A3%20EN.htm) · [Çıkan aort terimi](https://ifaa.unifr.ch/Public/TNAEntryPage/auto/TA98/LAEN/TAH3770%20A3F%20EN.htm)

## Kaynak ve lisans

Hareketli kapağın geometrisi, yaprakçık kabartıları ve malzemeleri yerel kodla üretilir. Gövde ve kalp konumlandırması Vitruvian V2’nin mevcut anatomi geometrisini kullanır. Ayrı açılan normal anatomi görünümünün [veri kaynakları ve lisansları](../../../public/anatomy/credits.txt) depoda bulunur. Bağımlılık lisansları üretim çıktısında ve bağımsız HTML içinde yer alır. Space Grotesk yazı tipi SIL Open Font License 1.1 kapsamındadır. [Yazı tipi lisansı](../../../public/Space-Grotesk-LICENSE.txt)
