# Akut miyokart enfarktüsü

*Infarctus myocardii* · Vitruvian katalog kimliği `infarction`

[Etkileşimli modeli aç](model.html). HTML dosyası gerekli kodu, yazı tipini ve geometrileri içerir. WebGL 2 destekli bir tarayıcıda yerel dosyadan açılır. **Sağlıklı** ve **Hastalıklı** düğmeleri kamera açısını, yakınlaştırmayı ve zamanı korur. **Çekim sırası** göğüs kafesinden kalbin ön yüzüne, oradan damar kesitine yaklaşır ve aynı dalı izleyerek geri çekilir. **Kalp** veya **Damar kesiti** ile kamerayı bir görünümde tutabilirsiniz. Etiketler isteğe bağlıdır. Model sessizdir.

### Çekim ve karşılaştırma

[Sessiz tarayıcı kaydı](sessiz-onizleme.webm) 21,5 saniye sürer. Boyuna kesitte plak açıldıktan sonra örtü kenarlarını izlemek için kısa bir durak vardır. Tam kapanmadan erken evreye geri sarılır, sonra aynı damar geç dönemde ön duvarla birlikte gösterilir. [Kör inceleme kaydı](kor-inceleme.md)

- [Açılmış plak yüzeyi](01-acilmis-plak.png). Duvarın sol kesit kenarındaki sarı plağın açık renkli örtüsünde yarık vardır. Küçük pıhtı bu yüzeye tutunur.
- [Tam kapanma](02-tam-tikanma.png). Aynı açıdaki pıhtı kalan lümeni doldurur. İlerleyen parçacıklar engelin üstünde kalır.
- [Geç kas hasarı](03-gec-doku.png). Kalbin ucuna yakın ön duvarda doku deseni ve kasılma değişir. Tıkanmanın yukarısından ayrılan diyagonal dal açık kalır.
- [Sağlıklı ve hastalıklı örnekleri yan yana incele](karsilastirma.png). Her satırda iki örneğin kamerası, ölçeği, hastalık zamanı ve kalp atımı evresi eşleştirilmiştir.

### Anatomi ve zaman

Ön interventriküler dal, kalbin ön yüzündeki interventriküler olukta apekse doğru uzanır. Bu örnekte tıkanma ilk diyagonal dalın çıkışından sonradır. İki dalın aynı anda görülebildiği ön görünüm, iki beslenme alanını karşılaştırmaya olanak verir. [USC, Basic Coronary Angiography, LAD anatomisi](https://keck2.usc.edu/cardiovascular-medicine-division/wp-content/uploads/sites/140/2017/10/Basic-Coronary-Angiography_All-Slides.pdf#page=9)

Plak örtüsünün yırtılması kan ile plak içeriğini temas ettirir. Yerinde oluşan trombüs büyüyüp kalan lümeni kapattığında distal ileri akım kesilir. Geç kas hasarı ayrı bir evredir. Model reperfüzyonun gerçekleşmediğini ve kollateral akımın dokuyu korumaya yetmediğini varsayar. Bireysel damar dağılımı, kollateral dolaşım ve tıkanıklık süresi hasarın kapsamını değiştirir. [NHLBI, Heart Attack Causes and Risk Factors](https://www.nhlbi.nih.gov/health/heart-attack/causes)

Zaman sürgüsü bir öğretim dizisini yönetir. Kas hasarının dakikalar ve saatler içinde gelişmesi kısaltılmıştır. Ön duvardaki alan tehlikedeki distal bölgeyi ve geç doku değişimini şematik olarak gösterir. Parçacık sayısı, renk ve hareket büyüklüğü nitel göstergelerdir. Deneysel çalışmada uzayan tıkanmayla hücre ölümünün iç duvardan dışa doğru ilerlediği gösterilmiştir. Yüzey görünümü bu ilerlemenin geç sonucunu özetler. [Reimer ve ark., Circulation, 1977](https://doi.org/10.1161/01.CIR.56.5.786)

### React Three Fiber kullanımı

Tipli bileşen ve kamera yardımcısı [InfarctionModel.tsx](../../src/models/infarction/InfarctionModel.tsx) içindedir. Koordinatlar kalbe yereldir. +Z önden bakış, +X hastanın soludur. Görünür anatomi adları ve bağlama noktaları model grubunda bulunur. Kalpte `anchor.lad`, `anchor.myocardium` ve `anchor.lumen`, boyuna kesitte `lad-cutaway` altındaki `lumen` kullanılabilir. `anatomicalLabels` ilk görünüm için Türkçe karşılığıyla birlikte Latince adı verir.

~~~tsx
import { Canvas } from '@react-three/fiber';
import { InfarctionModel, infarctionFraming } from '../../src/models/infarction/InfarctionModel';

// Üst bileşen aynı phase ve beat değerlerini iki örneğe de verir.
function Example({ diseased, phase, beat }: { diseased: boolean; phase: number; beat: number }) {
  const { target, height } = infarctionFraming(phase, 'sequence');
  // Örnek görüntü alanı 480 x 480 piksel.
  return <div style={{ width: 480, height: 480 }}>
    <Canvas orthographic camera={{ position: [target[0], target[1], target[2] + 15], zoom: 480 / height }}>
      <ambientLight intensity={1.4} />
      <directionalLight position={[-3, 5, 6]} intensity={2.1} />
      <InfarctionModel diseased={diseased} phase={phase} beat={beat} view="sequence" />
    </Canvas>
  </div>;
}
~~~

`phase` ve `beat` ayrı ayrı 0–1 aralığındadır. Önerilen duraklar açılmış plak için 0,367, kapanma için 0,603 ve geç ön duvar için 0,952’dir. İleri ve geri arama aynı veriden aynı durumu üretir. [Çalışan önizleme](../../src/previews/infarction/Viewer.tsx) boyutu, kamera hedefini, serbest döndürmeyi ve etiket projeksiyonunu bağlar. Model bileşeninde sayfa metni veya ses bulunmaz.

### Üretim ve lisans

Depo kökünde `npm ci` işleminden sonra `npm run dev` komutuyla `/infarction.html` adresini açın. Çevrimdışı sürümü yeniden oluşturmak için `node src/previews/infarction/package.mjs` çalıştırın.

Kalp ve göğüs kafesi projenin parametrik anatomisinden, damar kesiti ve trombüs bu vaka için yazılmış geometriden üretilmiştir. Dokular ve akım izleri yereldir. Kaynak yayınlardan görüntü alınmamıştır. Depoda model kodu için ayrı bir yeniden kullanım lisansı belirtilmemiştir. [Space Grotesk lisansı](Space-Grotesk-LICENSE.txt) · [Paket bağımlılıklarının lisansları](bagimlilik-lisanslari.txt)
