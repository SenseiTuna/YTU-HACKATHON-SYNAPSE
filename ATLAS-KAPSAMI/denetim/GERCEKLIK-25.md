# Hastalık Atlası · Yenilenen 25 model

[Atlası aç](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas) · [Önceki 81 vaka incelemesi](ANATOMI-81.md) · [Mobil paket](MOBIL.md)

Önceki incelemede şematik kalan 25 vakada hangi ayrıntının değiştiğini ve hangi öğelerin hâlâ temsili olduğunu aşağıda bulabilirsin. Vaka adına tıklayınca ilgili animasyon açılır. Her sahne bir örneği anlatıyor. Renk, hız, hücre sayısı ve yakınlaştırma oranları klinik ölçüm olarak kullanılamaz. Bu çalışma bağımsız hekim veya anatomist onayı içermiyor.

## Modeli nasıl kontrol ettik?

- İnme, epilepsi, Parkinson, auralı migren ve anemide [HuBMAP Human Reference Atlas](https://humanatlas.io/3d-reference-library) yüzeylerini kullandık. [Referans testi](../../tests/atlasReferenceMeshes.test.ts) 167 farklı beyin parçasının seçili yüzeylerini ve sağ femurun 16 bileşenini yerel atlasla karşılaştırıyor. Beyin verisini yeniden paketlerken eksen başına en fazla 0,005 mm yuvarlama farkına izin veriliyor. Bu değer yalnızca veri dönüşümünü ölçüyor.
- Diğer modellerde doku, hareket ve bağlantıları ilgili kaynaklara göre yeniden çizdik. Her vaka için altı eş zamanlı önce ve sonra karesini hazırladık. İnmede pıhtının görünürlüğünü, Parkinson’da numaralı işaretlerin ayrılmasını ve atlas aramasından açılan İBS ile ileus evrelerini ayrıca sınadık.
- 25 kaydın 6.372 karesinde çözünürlük, kare sayısı ve gösterim zamanı korundu. Kayıtların toplamı 29,87 MB’tan 30,57 MB’a çıktı. Diğer 59 kayıt aynı kaldı. SSIM, yeni kayıtla onu üreten sıkıştırılmamış karelerin benzerliğini gösterir. Anatomik doğruluğu ölçmez. En büyük fark endometrioziste ince doku ayrıntılarında görüldü.

## Vaka dizini

| Ekip | Vaka | Görüntü | Kare | Kodlama | SSIM | Önce (MB) | Sonra (MB) |
|---|---|---|---:|---|---:|---:|---:|
| 01 | [Akut miyokart enfarktüsü](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/infarction?sahne=infarction) | 864 × 640 | 258 | VP9 RGB 40 | 0,9881 | 0,79 | 1,04 |
| 01 | [Arteriyel hipertansiyon](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/hypertension?sahne=hypertension) | 1040 × 536 | 141 | VP9 RGB 40 | 0,9771 | 0,55 | 0,57 |
| 01 | [Primer hiperkolesterolemi · LDL temizlenmesi](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/liver/primary-hypercholesterolemia?sahne=primary-hypercholesterolemia) | 840 × 680 | 192 | VP9 RGB 46 | 0,9936 | 0,27 | 0,24 |
| 01 | [Biküspit aort kapağı](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/heart/bicuspid-aortic-valve?sahne=bicuspid-aortic-valve) | 1160 × 660 | 210 | H.264 17 | 0,9879 | 0,71 | 0,83 |
| 02 | [Pnömotoraks](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/pleura/pneumothorax?sahne=pneumothorax) | 1280 × 720 | 145 | VP9 RGB 46 | 0,9869 | 0,49 | 0,61 |
| 02 | [Obstrüktif uyku apnesi](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/pharynx/obstructive-sleep-apnea?sahne=obstructive-sleep-apnea) | 1200 × 680 | 256 | VP9 RGB 46 | 0,9919 | 1,41 | 1,08 |
| 02 | [Akut bronşit](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/airways/acute-bronchitis?sahne=acute-bronchitis) | 1200 × 680 | 256 | VP9 RGB 46 | 0,9940 | 1,23 | 1,43 |
| 02 | [Akut orta kulak iltihabı](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/ears/acute-otitis-media?sahne=acute-otitis-media) | 1080 × 432 | 342 | VP9 RGB 46 | 0,9869 | 1,75 | 0,97 |
| 03 | [Akut iskemik inme](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/stroke?sahne=stroke) | 896 × 672 | 150 | H.264 17 | 0,9808 | 0,54 | 1,20 |
| 03 | [Epilepsi · Fokal başlangıçlı nöbet](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/brain/epilepsy?sahne=epilepsy) | 820 × 640 | 168 | VP9 RGB 40 | 0,9825 | 0,47 | 0,80 |
| 03 | [Parkinson hastalığı](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/brain/parkinson?sahne=parkinson-pathway) | 1200 × 720 | 180 | VP9 RGB 40 | 0,9708 | 0,89 | 1,47 |
| 03 | [Migren · tipik görsel aura](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/brain/migraine-with-aura?sahne=migraine-with-aura) | 1920 × 600 | 231 | VP9 RGB 40 | 0,9896 | 0,45 | 0,80 |
| 03 | [Benign paroksismal pozisyonel vertigo · arka kanal](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/ears/posterior-canal-bppv?sahne=posterior-canal-bppv) | 1080 × 432 | 342 | VP9 RGB 46 | 0,9884 | 1,43 | 0,79 |
| 04 | [İrritabl bağırsak sendromu (İBS)](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/intestines/ibs?sahne=ibs) | 1000 × 620 | 214 | VP9 RGB 40 | 0,9873 | 0,24 | 0,42 |
| 04 | [Bağırsak tıkanıklığı ve paralitik ileus](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/intestines/bowel-obstruction?sahne=bowel-obstruction) | 1000 × 620 | 449 | VP9 RGB 46 | 0,9873 | 0,68 | 0,55 |
| 04 | [Akut viral gastroenterit · norovirüs örneği](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/intestines/viral-gastroenteritis?sahne=viral-gastroenteritis) | 1080 × 432 | 456 | VP9 RGB 40 | 0,9767 | 3,83 | 4,02 |
| 05 | [Stres tipi idrar kaçırma](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/pelvic-floor/stress-urinary-incontinence?sahne=stress-urinary-incontinence) | 1920 × 600 | 231 | VP9 RGB 46 | 0,9943 | 0,37 | 0,38 |
| 05 | [Primer dismenore](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/uterus/primary-dysmenorrhea?sahne=primary-dysmenorrhea) | 1080 × 432 | 342 | VP9 RGB 40 | 0,9757 | 2,55 | 3,03 |
| 05 | [Endometriozis](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/uterus/endometriosis?sahne=endometriosis) | 1080 × 432 | 342 | VP9 RGB 40 | 0,9594 | 1,86 | 1,61 |
| 05 | [Polikistik over sendromu](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/ovaries/polycystic-ovary-syndrome?sahne=polycystic-ovary-syndrome) | 1080 × 432 | 342 | VP9 RGB 40 | 0,9839 | 1,77 | 1,94 |
| 05 | [Gestasyonel diyabet](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/placenta/gestational-diabetes?sahne=gestational-diabetes) | 1080 × 432 | 342 | VP9 RGB 40 | 0,9712 | 4,87 | 3,58 |
| 06 | [Demir eksikliği anemisi](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/bone-marrow/iron-deficiency-anemia?sahne=iron-deficiency-anemia) | 840 × 680 | 192 | VP9 RGB 40 | 0,9908 | 0,24 | 0,36 |
| 06 | [Osteoporoz](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/lumbar-spine/osteoporosis?sahne=osteoporosis) | 1200 × 720 | 180 | VP9 RGB 40 | 0,9932 | 0,44 | 0,57 |
| 06 | [Lateral dirsek tendinopatisi](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/elbow/lateral-elbow-tendinopathy?sahne=lateral-elbow-tendinopathy) | 1200 × 720 | 180 | VP9 RGB 46 | 0,9921 | 0,37 | 0,36 |
| 06 | [Atopik dermatit](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/skin/atopic-dermatitis?sahne=atopic-dermatitis) | 1920 × 600 | 231 | VP9 RGB 40 | 0,9935 | 1,67 | 1,92 |

## Anatomik ayrıntılar ve sınırlar

### 01 · [Akut miyokart enfarktüsü](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/infarction?sahne=infarction)

Kalbin ön yüzünde LAD’yi ve yan dallarını izle. Tıkacın öncesinde açık kalan dal ile aşağıda akımı azalan dalları karşılaştır. Kas dokusundaki renk ve hareket farkı bu dağılımı izliyor.

**Modelin sınırı** · Örnek bir orta LAD lezyonu ve ön yüz dağılımıdır. Koroner dominans, arka yüz ağının tamamı ve transmural hasar derinliği gösterilmez. Perfüzyon sınırı ve hareket miktarı nicel hasta verisi değildir.

**Kaynaklar** · [Coronary Artery Anomalies: A Computed Tomography Angiography Pictorial Review](<https://pmc.ncbi.nlm.nih.gov/articles/PMC11242126/>) · [Evolving Myocardial Infarction with ST Elevation: Anatomic Considerations Regarding the Correlation between the Site of Occlusion and Injured Segments of the Heart](<https://pmc.ncbi.nlm.nih.gov/articles/PMC6932179/>)

### 02 · [Arteriyel hipertansiyon](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/hypertension?sahne=hypertension)

Sol karıncıkta iç yüzey kabartıları, papiller kaslar ve sağ karıncığa bakan septum ayrıldı. Aynı kalp evresinde iki duvarı karşılaştır. Tek bir atımdaki kasılma ile uzun dönemde gelişen kalınlaşma ayrı gösteriliyor.

**Modelin sınırı** · Örnek papiller kas varyasyonudur. Ölçek, kalınlaşma ve dönme dereceleri nitel eğitim içindir. Mitral kordonlar ve mikroskobik lif mimarisinin tümü gösterilmez.

**Kaynaklar** · [Left Ventricular Papillary Muscle: Anatomy, Pathophysiology, and Multimodal Evaluation](<https://pmc.ncbi.nlm.nih.gov/articles/PMC11202998/>) · [Role of Cardiac Computed Tomography in the Diagnosis of Left Ventricular Myocardial Diseases](<https://pmc.ncbi.nlm.nih.gov/articles/PMC6470070/>) · [American Heart Association — Left Ventricular Hypertrophy](<https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/what-is-left-ventricular-hypertrophy-lvh>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC7040881/>)

### 03 · [Primer hiperkolesterolemi · LDL temizlenmesi](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/liver/primary-hypercholesterolemia?sahne=primary-hypercholesterolemia)

Karaciğerden sinüzoid duvarına yaklaş. LDL parçacığının hepatosit yüzeyinde reseptöre bağlanmasını, zarın içe çökmesini ve reseptörün tekrar yüzeye çıkmasını izle. Son damar kesitinde birikim intima içinde.

**Modelin sınırı** · Molekül, hücre ve damar ölçekleri ayrı. LDLR işlevinin azaldığı bir örnek gösteriliyor. Sayılar öğretim amaçlıdır, klinik değer veya bire bir molekül oranı belirtmez. Lizozomal işleme kısaltılmıştır.

**Kaynaklar** · [The Role of Liver Sinusoidal Cells in Hepatocyte-Directed Gene Transfer](<https://pmc.ncbi.nlm.nih.gov/articles/PMC2797863/>) · [Mechanism of LDL binding and release probed by structure-based mutagenesis of the LDL receptor](<https://pmc.ncbi.nlm.nih.gov/articles/PMC2803231/>) · [Low-density lipoproteins cause atherosclerotic cardiovascular disease: pathophysiological, genetic, and therapeutic insights: a consensus statement from the European Atherosclerosis Society Consensus Panel](<https://pmc.ncbi.nlm.nih.gov/articles/PMC7308544/>) · [İlgili yayın](<https://www.ncbi.nlm.nih.gov/sites/books/NBK519561/>)

### 04 · [Biküspit aort kapağı](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/heart/bicuspid-aortic-valve?sahne=bicuspid-aortic-valve)

Aort kökünde üç sinüs ve iki koroner arter ağzını bul. Sağ ve sol koroner yaprakçıkların birleştiği örnekte rafe serbest kenara gelmeden inceliyor. İki işlevsel yaprakçığın kapanışını üç yaprakçıklı kapakla karşılaştır.

**Modelin sınırı** · Sağ-sol füzyonlu bir fenotip gösterilir. Koronerler duvar geçişinde kesilir. Ölçek ve açılma hareketi öğretim amaçlıdır, darlık ölçümü yapılmaz.

**Kaynaklar** · [International Consensus Statement on Nomenclature and Classification of the Congenital Bicuspid Aortic Valve and Its Aortopathy, for Clinical, Surgical, Interventional and Research Purposes](<https://pmc.ncbi.nlm.nih.gov/articles/PMC8424700/>) · [Pre- and Postoperative Imaging of the Aortic Root](<https://pmc.ncbi.nlm.nih.gov/articles/PMC4734055/>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC6413866/>)

### 05 · [Pnömotoraks](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/pleura/pneumothorax?sahne=pneumothorax)

Hastanın sağında üç lobu ve yatay fissürü izle. Akciğer yüzeyindeki plevra hilusa doğru çekilirken dış yaprak göğüs duvarında kalıyor. İki yaprak arasındaki hava boşluğu önce tepede belirginleşiyor.

**Modelin sınırı** · Önden öğretim kesiti. Plevra aralığı, hava işaretleri ve solunum hareketi büyütüldü. Sağ basit pnömotoraks gösteriliyor. Basınç, hacim veya tansiyon pnömotoraks modeli değil. Dallanma ve mediasten temsili.

**Kaynaklar** · [Fleischner Society: Glossary of Terms for Thoracic Imaging](<https://pmc.ncbi.nlm.nih.gov/articles/PMC10902601/>) · [Pneumothorax](<https://www.ncbi.nlm.nih.gov/books/NBK441885/>) · [Sectional Anatomy Quiz - V](<https://pmc.ncbi.nlm.nih.gov/articles/PMC6994773/>) · [Pneumothorax and Barotrauma](<https://pmc.ncbi.nlm.nih.gov/articles/PMC7151955/>)

### 06 · [Obstrüktif uyku apnesi](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/pharynx/obstructive-sleep-apnea?sahne=obstructive-sleep-apnea)

Yumuşak damak ile dil kökünün arkasındaki iki düzeyi karşılaştır. Hava akımı kesilirken diyafram ve göğüs duvarı hareket etmeyi sürdürüyor. Açılma anında hava işaretleri geri dönüyor.

**Modelin sınırı** · Orta sagital kesitte iki düzeyin katıldığı tek bir obstrüktif olay örneği. Hava okları yönü gösteriyor. Hava yolu direncini, basıncı veya apne süresini ölçmüyor. Tüm hastalar için sabit bir olay sırası varsayılmıyor.

**Kaynaklar** · [Upper airway dynamic imaging during tidal breathing in awake and asleep subjects with obstructive sleep apnea and healthy controls](<https://pmc.ncbi.nlm.nih.gov/articles/PMC5974719/>) · [Sleep Apnea, Obstructive - MeSH - NCBI](<https://www.ncbi.nlm.nih.gov/mesh/68020181>) · [Sleep Apnea - Causes and Risk Factors NHLBI, NIH](<https://www.nhlbi.nih.gov/health/sleep-apnea/causes>) · [How the Lungs Work - How Your Body Controls Breathing NHLBI, NIH](<https://www.nhlbi.nih.gov/health/lungs/body-controls-breathing>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC10108585/>)

### 07 · [Akut bronşit](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/airways/acute-bronchitis?sahne=acute-bronchitis)

Bronş duvarındaki ödem ve mukusu, aşağıdaki silli epitel büyütmesiyle birlikte izle. Dallanma boyunca uçtaki hava boşlukları açık kalıyor. Sillerin etkin vuruş yönü ana hava yoluna doğru.

**Modelin sınırı** · Dallanma sayısı ve mesafeler kısaltıldı. Alveoller, siller, damarlar ve duvar kesiti öğretim amacıyla büyütüldü. Damar ağı temsili. Bronşit örneğinde distal alveol tutulumu gösterilmiyor. Akım hızı hesaplanmıyor.

**Kaynaklar** · [Histology, Respiratory Epithelium](<https://www.ncbi.nlm.nih.gov/books/NBK541061/>) · [Chest Cold (Acute Bronchitis) Basics Acute Bronchitis CDC](<https://www.cdc.gov/acute-bronchitis/about/>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC7158303/>)

### 08 · [Akut orta kulak iltihabı](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/ears/acute-otitis-media?sahne=acute-otitis-media)

Kulak zarından çekiç, örs ve üzengiye uzanan zinciri izle. Sıvı zarın orta kulağa bakan tarafında birikiyor. İki tarafta aynı uyarana verilen zar hareketini karşılaştır.

**Modelin sınırı** · Eğik kesit ve yavaşlatılıp büyütülen titreşim. Sıvı düzeyi, hareket genlikleri ve eklem hareketi nitel örnek. İz, klinik basınç veya işitme ölçümü sağlamaz. Sağlam zarla seyreden tek bir örnek gösteriliyor.

**Kaynaklar** · [Surgical anatomy and pathology of the middle ear](<https://pmc.ncbi.nlm.nih.gov/articles/PMC4718166/>) · [Combined Effect of Fluid and Pressure on Middle Ear Function](<https://pmc.ncbi.nlm.nih.gov/articles/PMC2346543/>) · [Otitis Media (Acute) - Otolaryngology - MSD Manual Professional Edition](<https://www.msdmanuals.com/professional/ear-nose-and-throat-disorders/middle-ear-and-tympanic-membrane-disorders/otitis-media-acute>) · [Evolution of the auditory ossicles in extant hominids: metric variation in African apes and humans](<https://pmc.ncbi.nlm.nih.gov/articles/PMC4111926/>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC4923566/>)

### 09 · [Akut iskemik inme](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/stroke?sahne=stroke)

Atlasın sol yarımküresinde iç karotisten orta serebral arterin üst dalına ilerleyen emboliyi izle. Kamera pıhtıyı izlerken üst dalın uçlarında akım kesiliyor. Açık komşu dallar görünür kalıyor.

**Modelin sınırı** · MCA yolları kaynak kortekse uyarlanmış anatomik çizimdir. Yan bakışta derindeki lümen korteks üzerinden izlenir. Damar çapları büyütülmüş, renk alanı ölçülmüş penumbra ya da nekroz sınırı değildir.

**Kaynaklar** · [MCA dallanması ve kortikal alanlar](<https://pmc.ncbi.nlm.nih.gov/articles/PMC6126264/>) · [İskemik çekirdek, perfüzyon ve kollateraller](<https://pmc.ncbi.nlm.nih.gov/articles/PMC5898964/>) · [Browne ve Schlehlein · HuBMAP HRA, kadın v1.10, CC BY 4.0](<https://humanatlas.io/3d-reference-library>) · [İlgili yayın](<https://www.ncbi.nlm.nih.gov/books/NBK27374/>)

### 10 · [Epilepsi · Fokal başlangıçlı nöbet](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/brain/epilepsy?sahne=epilepsy)

Sol temporal odaktan komşu kortekse uzanan kısa yol ile parietal bölgeye uzanan daha derin yolu karşılaştır. Model, atlasın korteks kıvrımlarını kullanıyor. Kesitte işlevsel yayılımı gösteren demetler seçilebiliyor.

**Modelin sınırı** · Kesit yatağı, hücre büyüklüğü ve demet rotaları eğitim amaçlı. Bireysel traktografi ya da EEG değil. Dar ekranda açık odak etiketi kısa yolun bir kısmını örtebiliyor, etiketler kapatılabilir.

**Kaynaklar** · [ILAE · Fokal nöbet](<https://www.epilepsydiagnosis.org/seizure/focal-seizure-overview>) · [Yüzeyel U lifleri ve uzun asosiasyon yolları](<https://pmc.ncbi.nlm.nih.gov/articles/PMC6232419/>) · [İnferior parietal lobül bağlantıları](<https://pmc.ncbi.nlm.nih.gov/articles/PMC5390831/>) · [Browne ve Schlehlein · HuBMAP HRA, kadın v1.10, CC BY 4.0](<https://humanatlas.io/3d-reference-library>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC5376605/>)

### 11 · [Parkinson hastalığı](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/brain/parkinson?sahne=parkinson-pathway)

Koronal kesitte sağ substantia nigra ile aynı taraftaki putameni bul. Dallanmış akson uçlarında dopamin salımını karşılaştır. Kaudat çekirdek, pallidum ve talamus da atlas yüzeylerinden geliyor.

**Modelin sınırı** · Atlas tüm substantia nigrayı içeriyor. Pars compacta hücrelerinin konumu, yedi aksonun seyri, uç dallanması ve kayıp miktarı öğretim amaçlı. Bunlar hasta traktografisi veya nöron sayımı değil.

**Kaynaklar** · [StatPearls · Neuroanatomy, Substantia Nigra](<https://www.ncbi.nlm.nih.gov/sites/books/NBK536995/>) · [Parkinson’da nigrostriatal dejenerasyon](<https://pmc.ncbi.nlm.nih.gov/articles/PMC4319525/>) · [Browne ve Schlehlein · HuBMAP HRA, kadın v1.10, CC BY 4.0](<https://humanatlas.io/3d-reference-library>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC9418085/>)

### 12 · [Migren · tipik görsel aura](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/brain/migraine-with-aura?sahne=migraine-with-aura)

Sağ oksipital korteksin iç yüzünde ilerleyen bandı, iki gözün sol görme alanında beliren zikzak ve ardından gelen görme alanı kaybıyla birlikte izle.

**Modelin sınırı** · Konum atlas kıvrımlarına göre sınırlandırıldı. Aktivite bandı, baskılanma, hız ve görme alanı eşliği örnek bir auranın temsili. Kişiye özgü V1 sınırı veya fonksiyonel MR ölçümü yok.

**Kaynaklar** · [Ventral oksipital görme alanları](<https://pmc.ncbi.nlm.nih.gov/articles/PMC5687318/>) · [Görsel aura ve genişleyen skotom](<https://pmc.ncbi.nlm.nih.gov/articles/PMC7355979/>) · [Auranın kortikal ilerlemesi](<https://pmc.ncbi.nlm.nih.gov/articles/PMC2659426/>) · [Browne ve Schlehlein · HuBMAP HRA, kadın v1.10, CC BY 4.0](<https://humanatlas.io/3d-reference-library>)

### 13 · [Benign paroksismal pozisyonel vertigo · arka kanal](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/ears/posterior-canal-bppv?sahne=posterior-canal-bppv)

Sol iç kulakta utrikülü, arka kanal ampullasını ve ortak bacağı bul. Baş durduktan sonra kanalda ilerlemeyi sürdüren otokoniler ile kupulanın başlangıç konumuna dönüşünü izle.

**Modelin sınırı** · BT çalışmasından düzlemler alındı. Kanal kıvrımları, çaplar, baş dönüşü, kristal kümesi ve sıvı dinamiği eğitim ölçeğinde. Kanal yüzeyleri saydam parametrik modellerdir. Bu bir manevra talimatı veya bireysel BT rekonstrüksiyonu değildir.

**Kaynaklar** · [Della Santina ve ark. · İnsan yarım daire kanallarında BT ile düzlem ölçümü](<https://pmc.ncbi.nlm.nih.gov/articles/PMC2504595/>) · [Ortak bacak anatomisi](<https://pmc.ncbi.nlm.nih.gov/articles/PMC7051321/>) · [Kanalolitiazis ve kupula yanıtı](<https://pmc.ncbi.nlm.nih.gov/articles/PMC202288/>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC6542326/>)

### 14 · [İrritabl bağırsak sendromu (İBS)](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/intestines/ibs?sahne=ibs)

Kolon duvarındaki duyu uçlarından arka kök gangliyonuna ve omuriliğin arka boynuzuna uzanan yolu izle. Eşit gerilmeye verilen farklı yanıtları karşılaştır. Geçiş ve duyarlılık bölümlerine ayrı ayrı girilebilir.

**Modelin sınırı** · Omurilik ve gangliyon büyütülmüş. Olası spinal yollardan biri seçildi. Segmentler, ara nöronlar ve santral işlem basitleştirilmiştir. Uyarı sıklığı ile kortikal işaretler ağrı ölçümü veya tanı ölçütü değildir.

**Kaynaklar** · [Visceral pain from colon and rectum — mechanotransduction and biomechanics](<https://pmc.ncbi.nlm.nih.gov/articles/PMC7141966/>) · [Neural and neuro-immune mechanisms of visceral hypersensitivity in irritable bowel syndrome](<https://pmc.ncbi.nlm.nih.gov/articles/PMC3362095/>) · [Neuroscience — Sensory Components of the Visceral Motor System](<https://www.ncbi.nlm.nih.gov/books/NBK10902/>) · [Neuroimaging of Visceral Pain](<https://pmc.ncbi.nlm.nih.gov/articles/PMC4590041/>) · [Structural organization of enteric nervous system in human colon](<https://pubmed.ncbi.nlm.nih.gov/7538832/>)

### 15 · [Bağırsak tıkanıklığı ve paralitik ileus](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/intestines/bowel-obstruction?sahne=bowel-obstruction)

Mekanik tıkanıklıkta bandın tutunduğu noktada içerik duruyor. Paralitik ileusta aynı ans boyunca lümen açık ve geniş, itici hareket zayıf. Dairesel kıvrımlar, sıvı havuzları ve mezenter damarları görünür.

**Modelin sınırı** · Kesilmiş ince bağırsak ansı tüm karındaki dağılımı göstermez. İleus yaygın genişlemenin yerleştiği bir örnektir. Mekanik birikim sürgüsünden bağımsızdır. Süre, çap ve sıvı düzeyleri ölçüm değildir.

**Kaynaklar** · [StatPearls — Ileus, geçiş noktası olmadan genişleme](<https://www.ncbi.nlm.nih.gov/books/NBK558937/>) · [Small Bowel Disease — mekanik geçiş noktası ve proksimal dilatasyon](<https://www.ncbi.nlm.nih.gov/books/NBK624312/>) · [MSD Manual — Intestinal Obstruction](<https://www.msdmanuals.com/professional/gastrointestinal-disorders/acute-abdomen-and-surgical-gastroenterology/intestinal-obstruction>)

### 16 · [Akut viral gastroenterit · norovirüs örneği](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/intestines/viral-gastroenteritis?sahne=viral-gastroenteritis)

Villuslarda epitel, kapiller halka ve ortadaki lenf kılcalını ayırt et. Yüzey kısalırken emilim azalıyor. Kriptlerden lümene sıvı geçişini ve son kesitte iki kayıp yolunu izle.

**Modelin sınırı** · Villus kısalması ve sıvı akışı örnek bir norovirüs mekanizmasıdır. Akış izleri net hareketi açıklar. Tek tek su molekülleri, iyon kanalları ve enfeksiyon etkeni çizilmedi. Son görünümde saat ve yardımcı sıvı dengesi simgesi nitel anlatım içindir. Sayısal klinik ölçüm yapılmıyor.

**Kaynaklar** · [Troeger ve ark. — Structural and functional changes of the duodenum in human norovirus infection](<https://pubmed.ncbi.nlm.nih.gov/19036950/>) · [Intestinal ion transport and the pathophysiology of diarrhea](<https://pmc.ncbi.nlm.nih.gov/articles/PMC152597/>) · [Physiology of Intestinal Absorption and Secretion](<https://pmc.ncbi.nlm.nih.gov/articles/PMC4956471/>) · [The small intestine — enterocyte brush border](<https://pmc.ncbi.nlm.nih.gov/articles/PMC10246847/>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC8007205/>)

### 17 · [Stres tipi idrar kaçırma](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/pelvic-floor/stress-urinary-incontinence?sahne=stress-urinary-incontinence)

Öksürük sırasında mesane boynunu, üretra lümenini ve orta bölümdeki çizgili sfinkteri izle. Derin kas demetleriyle ön vajen duvarına uzanan fasya yük altında ayrı hareket ediyor.

**Modelin sınırı** · Orta hat kesitine komşu lifler derinlikte gösteriliyor. Olgu üretral desteğin azalmasına bir örnek. Hareket mesafesi ve açıklık klinik ölçüm değil. İzole iç sfinkter yetmezliği modellenmedi.

**Kaynaklar** · [Female Pelvic Floor Anatomy](<https://pmc.ncbi.nlm.nih.gov/articles/PMC1472875/>) · [Mayo Clinic · Stress incontinence](<https://www.mayoclinic.org/diseases-conditions/stress-incontinence/symptoms-causes/syc-20355727>)

### 18 · [Primer dismenore](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/uterus/primary-dysmenorrhea?sahne=primary-dysmenorrhea)

Rahim iç zarıyla kas tabakasını ayır. Kasılma sırasında kas içindeki küçük atardamarın çapı ve içinden geçen akım birlikte değişiyor. Bu yakın plan ağrıya katkıda bulunabilecek bir mekanizmayı gösteriyor.

**Modelin sınırı** · Yakın plan kas içi arteriyolü gösteriyor. Spiral arterler iç zardaki ayrı yapılardır. Akımda geçici azalma örnek mekanizma, ağrının tüm olgularda kanıtlanmış nedeni değil. Ağrı bildirimi ayrı zaman çizgisinde kaldı.

**Kaynaklar** · [NCBI · Anatomy, Abdomen and Pelvis: Uterus](<https://www.ncbi.nlm.nih.gov/sites/books/NBK470297/>) · [Dismenore, perfüzyon ve oksijenlenme çalışması](<https://pmc.ncbi.nlm.nih.gov/articles/PMC11070298/>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC5916049/>)

### 19 · [Endometriozis](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/uterus/endometriosis?sahne=endometriosis)

Rahmin arka yüzündeki periton odağını ve ince damarları izle. İkinci örnekte yumurtalığın aynı kuvvet altında yapışıklık varken ve yokken ne kadar yer değiştirdiğini karşılaştır.

**Modelin sınırı** · Bir yüzeyel tutulum ve ardından yapışıklık içeren ayrı bir örnek. Her odak böyle görünmez veya yapışıklık oluşturmaz. Derin tutulum ve over endometrioması gösterilmiyor. Yüzey kabarıklığı ve inflamasyon eğitsel ölçekte.

**Kaynaklar** · [Endometriosis – Morphology, Clinical Presentations and Molecular Pathology](<https://pmc.ncbi.nlm.nih.gov/articles/PMC3147077/>) · [DSÖ · Endometriosis](<https://www.who.int/news-room/fact-sheets/detail/endometriosis>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC10252330/>)

### 20 · [Polikistik over sendromu](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/ovaries/polycystic-ovary-syndrome?sahne=polycystic-ovary-syndrome)

Yumurtalık kesitinde damar ağını ve farklı büyüklüklerdeki folikülleri karşılaştır. Referansta baskın folikül, oositin çıkışı ve sarı cisim izleniyor. Seçilen olgu döngüsünde ovülasyon görülmüyor.

**Modelin sınırı** · Foliküller ve damarlar temsili. Küçük antral folikül sayısı tanı eşiği değil. Yalnız bu örnek döngüde olguda baskın folikül, ovülasyon ve sarı cisim yok. Damar kontrolü kesit düzleminde örneklenmiş uzaklıklara dayanıyor.

**Kaynaklar** · [Endotext · Morphology and Physiology of the Ovary](<https://www.ncbi.nlm.nih.gov/sites/books/NBK278951/>) · [Angiogenesis in the human corpus luteum](<https://pmc.ncbi.nlm.nih.gov/articles/PMC5904659/>) · [UHCW NHS · Polycystic ovary syndrome](<https://www.uhcw.nhs.uk/download/clientfiles/files/Patient%20Information%20Leaflets/Medicine/Diabetes%20_%20Endocrinology/Polycystic%20Ovary%20Syndrome%20%28PCOS%29.pdf>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC10047373/>)

### 21 · [Gestasyonel diyabet](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/placenta/gestational-diabetes?sahne=gestational-diabetes)

Plasenta villusunun çevresindeki anne kanını, içerideki fetal kılcallardan ayır. Glukozun bariyeri geçişini ve ayrı dolaşımları izle. Göbek kordonunda iki arter ile tek venin yönlerini karşılaştır.

**Modelin sınırı** · Kesit, dolaşım ve madde simgeleri ayrı öğretim ölçeklerinde. Sayılar ve hızlar ölçüm değil. Bir örnekte artmış transfer ve fetal insülin yanıtı karşılaştırılıyor. Villusların kendisi her iki panelde aynı. Doku içi damar denetimi örneklemeli, histolojik doğrulama yerine geçmez.

**Kaynaklar** · [NCBI · Structure of the Placenta](<https://www.ncbi.nlm.nih.gov/books/NBK53256/>) · [Guy's and St Thomas' NHS · Diabetes and pregnancy](<https://www.guysandstthomas.nhs.uk/health-information/diabetes-and-pregnancy/how-your-diabetes-can-affect-your-baby>) · [Placental-Fetal Glucose Exchange and Fetal Glucose Metabolism](<https://pmc.ncbi.nlm.nih.gov/articles/PMC1500912/>) · [NCBI · Umbilical cord](<https://www.ncbi.nlm.nih.gov/books/NBK557389/>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC5607748/>)

### 22 · [Demir eksikliği anemisi](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/bone-marrow/iron-deficiency-anemia?sahne=iron-deficiency-anemia)

Sağ femurun proksimal metafizindeki pencereden kemik iliğine yaklaş. Merkezî makrofajın çevresindeki eritroblastları, çekirdeğin ayrılmasını ve sinüzoide çıkışı izle. Eş büyütmeli iki yaymada hücre çapı ile merkezî solukluğu karşılaştır.

**Modelin sınırı** · İliğin kesit penceresi ve trabekül ağı temsili. Olgunlaşma evreleri hızlandırıldı. Eritroblast bölünmeleri ve retikülosit olgunlaşmasının tamamı gösterilmiyor. Demir, hemoglobin ve oksijen işaretleri temsili. Hücre sayısı ve çaplar klinik ölçüm değildir.

**Kaynaklar** · [Iron Deficiency Anemia - Hematology - MSD Manual Professional Edition](<https://www.msdmanuals.com/professional/hematology/anemias-caused-by-deficient-erythropoiesis/iron-deficiency-anemia>) · [The Erythroblastic Island](<https://pmc.ncbi.nlm.nih.gov/articles/PMC3234703/>) · [Iron Deficiency and Microcytic Hypochromic Anemia](<https://www.ncbi.nlm.nih.gov/sites/books/NBK560876/>) · [Proksimal metafizde kırmızı kemik iliği](<https://pmc.ncbi.nlm.nih.gov/articles/PMC3631500/>)

### 23 · [Osteoporoz](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/lumbar-spine/osteoporosis?sahne=osteoporosis)

Aynı omur kesitinde dikey trabeküllerin kalınlığını, yatay bağlantıları ve derinliğe uzanan plakları karşılaştır. Kırık seçildiğinde üst son plak çöküyor ve ön duvar yerel olarak bükülüyor.

**Modelin sınırı** · Eğilme ve çökme olası bir kama kırığı örneğidir. Gerçek kuvvet dağılımı ve mineral yoğunluğu ölçülmüyor. Trabekül ve kabuk kalınlıkları görünürlük için büyütülmüştür.

**Kaynaklar** · [Bone three-dimensional microstructural features of the common osteoporotic fracture sites](<https://pmc.ncbi.nlm.nih.gov/articles/PMC4133454/>) · [Age-Related Changes in Trabecular and Cortical Bone Microstructure](<https://pmc.ncbi.nlm.nih.gov/articles/PMC3614119/>) · [An update of our understanding of radiographic diagnostics for prevalent osteoporotic vertebral fracture in elderly women](<https://pmc.ncbi.nlm.nih.gov/articles/PMC9246755/>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC6053074/>)

### 24 · [Lateral dirsek tendinopatisi](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/elbow/lateral-elbow-tendinopathy?sahne=lateral-elbow-tendinopathy)

Dış epikondilden ortak ekstansör tendona ve kısa radyal el bileği ekstansörüne uzanan hattı izle. Yakın planda özellikle kemiğe yakın liflerin düzeni değişiyor, tendonun devamlılığı korunuyor.

**Modelin sınırı** · Ekstansör grubun seçilmiş ECRB hattı izleniyor. Çevre kaslar ve karpal küme sade. Kronik değişim zaman içinde sıkıştırılmış, lif ve damarlar büyütülmüştür. Gösterim tam kopma veya tanısal şiddet derecesi ifade etmez.

**Kaynaklar** · [Tennis Elbow (Lateral Epicondylitis) - OrthoInfo - AAOS](<https://orthoinfo.aaos.org/en/diseases--conditions/tennis-elbow-lateral-epicondylitis/>) · [Anatomy, Shoulder and Upper Limb, Forearm Extensor Carpi Radialis Brevis Muscle](<https://www.ncbi.nlm.nih.gov/sites/books/NBK539719/>) · [Current Trends for Treating Lateral Epicondylitis](<https://pmc.ncbi.nlm.nih.gov/articles/PMC7714311/>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC8190485/>)

### 25 · [Atopik dermatit](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas/organ/skin/atopic-dermatitis?sahne=atopic-dermatitis)

Dirsek kıvrımından deri kesitine yaklaş. Dermal çıkıntıları izleyen bazal hücreleri, yassılaşan keratinositleri ve yüzeydeki lipit tabakalarını ayırt et. Su işaretlerinin bariyerdeki aralıklardan çıkışını izle.

**Modelin sınırı** · Kesitte katmanlar ve moleküller farklı oranlarda büyütüldü. Tanısal su kaybı değeri verilmez. Sağlıklı bariyerde de sınırlı su geçişi var.

**Kaynaklar** · [Barrier function in atopic dermatitis](<https://dermnetnz.org/topics/barrier-function-in-atopic-dermatitis>) · [The immunological and structural epidermal barrier dysfunction and skin microbiome in atopic dermatitis-an update](<https://pmc.ncbi.nlm.nih.gov/articles/PMC10467310/>) · [İlgili yayın](<https://pmc.ncbi.nlm.nih.gov/articles/PMC7291847/>)

## Geometri ve lisans

Kristen Browne ve Heidi Schlehlein, *3D Reference Organ Set for Female v1.10*, HuBMAP, 2026. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Vitruvian yüzeyleri seçip yeniden paketledi, koronal kesit ve ilik penceresini oluşturdu. Dolaşım, hücreler ve patolojik olaylar uygulama içinde modellenmiştir. [Geometri kaynakları](../../public/anatomy/credits.txt) · [Model lisansları](../../public/model-notices.txt).
