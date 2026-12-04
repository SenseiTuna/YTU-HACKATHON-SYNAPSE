# Arteriyel hipertansiyon (*Hypertensio arterialis*)

Katalog kimliği `hypertension`. Yerel önizleme için depo kökünde `npm ci` ve `npm run dev` çalıştırıp `/hypertension.html` sayfasını açın. Üretim girişi aynı adla derlenir.

Kurulum gerektirmeyen [çevrimdışı paketi](../../../teslim/hipertansiyon-modeli.zip) açıp içindeki HTML dosyasını tarayıcıda çalıştırabilirsiniz. Model, fontlar ve sessiz video bu dosyaya gömülüdür. Karşılaştırma görselleri ve inceleyicinin gözlemi [teslim kaydında](../../../public/evidence/hypertension/inceleme.md) yer alır.

## Ne gösteriliyor?

İlk açı kalbi göğüs kafesi içinde konumlandırır. Genel planda sol karıncığın açık yüzünden aort kökü ve kavsi izlenebilir. Üç yaprakçıklı aort kapağı sistolde açılır. Kılavuz, kısa eksen kesitinin seviyesini gösterir. Kısa eksende sol karıncığın dış sınırı, boşluğa bakan iç yüzü, iki papiller kas ve komşu sağ karıncığın hilal biçimli boşluğu seçilir. Hasta solu, önden bakıldığında görüntünün sağındadır. [Fribourg Üniversitesi anatomi terimleri](https://ifaa.unifr.ch/Public/TNAEntryPage/auto/TA98/LAEN/TAH3686%20A3%20EN.htm) · [ASE orta karıncık kısa eksen kesiti, Şekil 2.12](https://www.asecho.org/wp-content/uploads/2025/04/2019_Comprehensive-TTE.pdf#page=21)

Bu örnekte uzun süreli sistemik basınç yükü altında konsantrik sol karıncık hipertrofisi gelişir. Sağlıklı ve kronik örnekte kapak hareketi aynı kalır. Karşılaştırma, basınç yükünün olası bir sonucunu gösterir. Duvardan kişinin tansiyonu, hastalık süresi veya klinik şiddeti hesaplanamaz. [Mayo Clinic, sol karıncık hipertrofisi](https://www.mayoclinic.org/diseases-conditions/left-ventricular-hypertrophy/symptoms-causes/syc-20374314) · [NHLBI, sistemik hipertansiyon](https://www.nhlbi.nih.gov/health/high-blood-pressure)

## İki bağımsız zaman denetimi

“Kesit turunu oynat” genel plandan orta kısa eksene geçer. Aynı seviyedeki kesitler önce sağlıklı geometriyle tek bir atımı tamamlar. İkisi de diyastol sonuna döndükten sonra sağdaki örnekte kasın kalınlaşması başlar. İki panelin kamera açısı ve büyütmesi birlikte değişir. Telefonda sağlıklı örnek üsttedir.

- **Tek kalp atımı** bir referans atımını inceleme için yavaşlatır. Sürgüyle bir evre seçilebilir. Diyastol sonuna dönüş düğmesi uzun dönem durumunu korur.
- **Uzun dönem** yıllar içinde gelişebilen duvar değişimini hızlandırır. Bu sürgü veya oynatma düğmesi iki örneği aynı diyastol sonunda tutar. Sürgünün ara konumları şematik geçiştir.
- **Kesit kılavuzu** kısa eksende aynı açıda iç ve dış kas yüzleri arasına bir çizgi koyar. Hareket azaltma tercihiyle model iki son-diyastol kesitinde duraklatılmış açılır. Sürükleme döndürür, tekerlek yakınlaştırır. Klavyede ok tuşları döndürür, +/− yakınlaştırır ve Home kamerayı sıfırlar.

## R3F içinde kullanım

`Model.tsx` ve `tissue.ts`, V2’deki ortak `src/atlas/cardiacCycle.ts` zamanlamasını kullanır. React, React Three Fiber ve Three.js sürümleri deponun kilit dosyasında sabittir. Doku tarayıcıda yerel olarak üretilir. İki örneği karşılaştırırken aynı ortografik projeksiyonu, bakış hedefini ve fazı paylaşın.

```tsx
import { Canvas } from '@react-three/fiber';
import {
  HypertensionModel, hypertensionCameraTargets, type HypertensionModelProps,
} from './Model';

export function Ornek({ variant, phase, remodeling }: Pick<HypertensionModelProps,
  'variant' | 'phase' | 'remodeling'>) {
  const target = hypertensionCameraTargets.section;
  return (
    <Canvas orthographic camera={{ position: [0, 0, 8], zoom: 100 }}
      onCreated={({ camera }) => camera.lookAt(...target)}>
      <ambientLight intensity={1.3} />
      <directionalLight position={[-3, 4, 5]} intensity={2.1} />
      <HypertensionModel view="section" variant={variant}
        phase={phase} remodeling={remodeling} guides />
    </Canvas>
  );
}
// <Ornek variant="healthy"  phase={0} remodeling={1} />
// <Ornek variant="affected" phase={0} remodeling={1} />
```

| Girdi | Anlamı |
| --- | --- |
| `view` | `overview` sol karıncık–aort yolu, `section` orta kısa eksen |
| `variant` | `healthy` referansı korur, `affected` kronik değişim girdisini kullanır |
| `phase` | 0 ve 1 diyastol sonu. Aradaki değerler aynı atımda ilerler |
| `remodeling` | 0 başlangıç, 1 seçilen kronik örnek |
| `guides`, `flow` | Kesit kılavuzunu ve genel plandaki ileri akım izlerini bağımsız seçer |

`hypertensionLabels` Latince ad, Türkçe karşılık, geçerli görünüm ve bağlantı noktası adını verir. Model grubunda `getObjectByName(name).getWorldPosition(...)` ile alınan nokta, kamerayla ekran koordinatlarına taşınabilir. *Ventriculus sinister* (sol karıncık) ve *myocardium* (kalp kası) her iki görünümde bulunur. *Aorta* (ana atardamar) genel planda bulunur. Dışarıdaki bir etiket katmanı modelle dönebilir ve tümüyle kapatılabilir.

## Kaynak ve lisans

Kalp geometrisi, doku deseni, parçacık izleri ve önizleme görüntüleri proje kodundan üretilmiştir. Vücut konumlandırması deponun `src/anatomy/geometry.ts` dosyasını kullanır. Klinik kaynaklardan görsel alınmamıştır. Depo model kaynakları için ayrı bir dağıtım lisansı belirtmiyor. Space Grotesk, SIL Open Font License kapsamındadır. Yazı tipi lisansı `public/Space-Grotesk-LICENSE.txt`, derlemede kullanılan paketlerin lisansları `dist/bagimlilik-lisanslari.txt` içindedir.
