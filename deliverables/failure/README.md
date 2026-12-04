# Sol karıncığın atımı

**Düşük ejeksiyon fraksiyonlu kalp yetersizliği (HFrEF)** · Katalog kimliği `failure`

[Çevrimdışı modeli aç](model.html) · [Eşit başlangıç dolumu](diyastol-sonu.png) · [Sistol sonunda karşılaştır](karsilastirma.png) · [Sessiz provayı izle](sessiz-onizleme.webm)

`model.html` dosyasını WebGL 2 destekleyen bir tarayıcıda açın. İlk görünüm önden vücudu gösterir. Kamera göğse yaklaşır, aynı yönlü iki uzun eksen kesiti açılır ve atım sistol sonunda durur. Sol panel sağlıklı örneği, sağ panel HFrEF örneğini gösterir. Karıncığın iç duvarı ilerlerken ince çizgi ilk dolum sınırında kalır. Aynı açıda alınan tekil kareler de [sağlıklı](saglikli.png) ve [HFrEF](hastalikli.png) olarak kullanılabilir.

## Modeli inceleme

- **Atımı başlat / Duraklat** hareketi kontrol eder. Zaman sürgüsü tam bir döngüyü, dolum dahil, elle incelemeye açar. İki evre düğmesi tam olarak aynı andaki iki kesiti seçer.
- İki kesit birlikte döner ve yakınlaşır. Sürükleyin veya kesit alanına odaklanıp yön tuşlarını kullanın. Tekerleği veya büyütme düğmelerini kullanarak yaklaşın. Ortadaki kadraj düğmesi ilk açıyı geri getirir.
- **Etiketler** sağdaki kesitteki bağlantı noktalarını açar. Numaraların karşılıkları *Ventriculus sinister* (sol karıncık), *Myocardium* (kalp kası) ve *Valva aortae* (aort kapağı) olarak görünür.
- **Akış izleri** açıkken kanın atımda aorta çıkışı ve dolumda mitral kapaktan girişi izlenebilir. **Gri tonlar** renk ipucunu kaldırır. `?prova&evre=0.45` görünümü tüm metni ve parçacıkları kaldırır. Önizleme ses üretmez. Hareket azaltma tercihi etkinse uygulama sabit sistol sonu karesinde açılır.

## Karşılaştırmanın varsayımları

Her iki örnek aynı karıncık geometrisinden ve aynı başlangıç dolumundan başlar. Eşit başlangıç hacmi, kasılma farkını tek başına incelemek için yapılmış bir karşılaştırma tercihidir. Atım hızı, kapak zamanlaması, kamera ve ölçek ortaktır. Sistol sonunda zayıf kasılan sol karıncığın iç yüzü daha az ilerler. Geriye daha geniş bir kan hacmi kalır. Yarı saydam kesit yüzeyi bu hacmin karıncık içindeki bölümünü görünür kılar.

Sabit dış sınır ve apeks görsel referanstır. Bu örnek genel kasılma zayıflığını temsil eder. Boyutlar, parçacık sayısı ve iz uzunlukları şematiktir. Bir tam döngü inceleme için yaklaşık 6,4 saniyeye yayılır. Doğal bir dinlenme atımı yaklaşık bir saniye sürer.

## Sessiz ve etiketsiz prova

Görüntüler, yerel HTML dosyasını çalıştıran Chrome’un gerçek WebGL çıktısından alındı. İnceleyiciler tanı adını, dosya adını, senaryoyu ve uygulama yazılarını görmedi. Her provada iki örnek aynı açıdaydı. Ses, etiketler, renkler ve akış parçacıkları kapalıydı. İnceleyiciler bağımsız yapay zekâ ajanlarıydı.

1. İlk inceleyici, “Soldaki örnekte son karede koyu bölüm yukarı çekilmiş gibi görünüyor ve alt-sol tarafta açık renkli, dokulu bir alan daha fazla açığa çıkıyor” dedi. İnce ayrıntıları ayırt edemedi. Bunun üzerine aort çıkışını, kulakçığı ve kapakların karıncıkla birleşimini yeniden modelledik.
2. İkinci inceleyici, “Sağdaki örnek sabit görünüyor; son anda solda daha çok açık renkli doku kalmış, çünkü koyu alan küçülmüş” dedi. Kalan kan ile açığa çıkan kas dokusunu ayırmak için hareketli iç sınıra bağlı, kesintisiz bir kan yüzeyi ekledik. Zayıf kasılan duvarın küçük hareketini de belirginleştirdik.
3. Son inceleyiciye son kaydın başlangıç, ara ve bitiş kareleri gösterildi. Önce gördüğü hareketi tarif etmesi, ardından başlangıçtaki kanın hangi örnekte daha büyük oranda kaldığını belirtmesi istendi. Kendi sözleri aşağıdadır.

> İki örnekte de karıncığın dış çizgisi sabit kalıyor. Açık gri boşluğun yan sınırları içeri çekiliyor, alt ucu yukarı çıkıyor. Bu hareket solda daha belirgin.
>
> Atım sonunda başlangıçtaki kanın daha büyük kısmı **sağdaki örnekte** kalmış görünüyor. İlk karede iki boşluk aynı büyüklükte. Son karede sağdaki boşluk daha geniş ve alt ucu başlangıç sınırına daha yakın.

Teslim edilen WebM, başlangıcı ve bitişi incelemek için kısa beklemeler içeren 960 × 480 piksellik, yaklaşık 6 saniyelik bir kayıttır. Yalnızca video izi içerir. 1440 × 900 masaüstü ve 390 × 844 telefon görünümünde duraklatma, evre seçimi, elle ilerletme, döndürme, yakınlaştırma, etiketler, konum görünümü ve otomatik sistol sonu durağı denendi. Hallmark tarayıcı denetimi beş ek kadrajda tamamlandı.

## Entegrasyon

Tipli React Three Fiber bileşeni [FailureModel.tsx](../../src/models/failure/FailureModel.tsx) içindedir. Katalog anahtarı `failure` ile çağrılır. Geometri, malzeme ve etiket bağlantıları yereldir. Bileşeni tuval içine yerleştirip dışarıdan aynı `position` değerini iki örneğe verin. Aşağıdaki örnekte kamera +Z yönünden ortak merkezdeki uzun eksen kesitine bakar.

~~~tsx
import { Canvas } from '@react-three/fiber'
import { FailureModel, type FailureModelProps } from '../../src/models/failure/FailureModel'

export function Kesit({ variant, position }: Pick<FailureModelProps, 'variant' | 'position'>) {
  return <Canvas orthographic camera={{ position: [0, 0, 14], zoom: 95 }}
    onCreated={({camera}) => camera.lookAt(0, 0, 0)}>
    <ambientLight intensity={1.2} />
    <directionalLight position={[-3, 5, 7]} intensity={2} />
    <FailureModel variant={variant} position={position} particles monochrome={false} />
  </Canvas>
}

// İki ayrı tuval aynı boyuttaysa ölçekleri de eşleşir.
<Kesit variant="healthy" position={0.45} />
<Kesit variant="failure" position={0.45} />
~~~

`position` için 0 diyastol sonunu, 0,45 sistol sonunu, 1 sonraki dolumun sonunu seçer. Canlı örnekte iki model tek ortografik kamerayı paylaşır. [Önizleme sahnesi](../../src/models/failure/preview/Stage.tsx) kadrajı pencereye uyarlar ve `failureAnchors` noktalarını ekrana yansıtır. Temel sahne adları arasında `ventriculus-sinister`, `ventricular-blood-pool`, `myocardium-septal`, `myocardium-lateral`, `valva-aortae` ve `end-diastolic-contour` bulunur.

Proje kökünde `npm run dev` sonrası `/failure.html` girişini açın. `npm run build` uygulamayı ve bu ayrı girişi derler. `npm run build:failure` tek dosyalık çevrimdışı modeli yeniden üretir.

## Anatomi kaynakları ve lisans

- Sol karıncığın sistolik işlevi ve HFrEF mekanizması. [American Heart Association](https://www.heart.org/en/health-topics/heart-failure/what-is-heart-failure/types-of-heart-failure)
- Sol kulakçık, mitral kapak, sol karıncık, aort kapağı ve aort arasındaki akış sırası. [NHLBI](https://www.nhlbi.nih.gov/health/heart/blood-flow)
- Sol karıncık, aort kapağı ve kalp kasının Latince adları. [Fribourg Üniversitesi, Terminologia Anatomica](https://ifaa.unifr.ch/Public/TNAEntryPage/auto/TA98/LAEN/TAH3686%20A3%20EN.htm)
- Kasılma, ejeksiyon ve gevşeme aralıkları için zamanlama referansı. [Alhakak ve arkadaşları, Copenhagen City Heart Study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11946970/)

Karıncık kesiti, damarlar, kapaklar ve dokular bu vaka için programla üretildi. Konum görünümü Vitruvian’ın mevcut vücut geometrisini kullanır. Chrome görüntüleri bu modelden alınmıştır. Depoda proje kodunun tamamı için ayrı bir lisans beyanı bulunmuyor. Üçüncü taraf bağımlılıkların bildirimleri ve Space Grotesk yazı tipinin SIL Open Font License metni çevrimdışı HTML dosyasındaki `bagimlilik-lisanslari` bölümüne gömülüdür.
