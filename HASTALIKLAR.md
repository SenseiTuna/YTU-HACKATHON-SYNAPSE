# Vitruvian | Dolaşım hastalıkları model atölyesi

**Yeni sohbete verilecek görev:** Bu dosyayı model üretim promptu olarak kullan. Kullanıcı bir vaka seçmişse o kimlikten başla. Seçim yoksa önce `mitral` modelini uçtan uca tamamla, sonra aşağıdaki sırayla devam et. Her bölümdeki **Sayfa metni** yayınlanabilecek Türkçe içeriktir. **Model**, **Etiketler** ve **Kabul** bölümleri üretim ve entegrasyon içindir. Modeller yazılar kapalıyken de okunabilmeli.

## Ortak üretim promptu

**Tek vakayı yeni sohbette çalıştırmak için** dosyayı ekle ve aşağıdaki mesajı kopyala. `mitral` yerine istediğin vaka başlığındaki kimliği yaz.

> Ekli HASTALIKLAR.md içinden yalnızca `mitral` vakasını üret. Ortak üretim promptunu, etiket dilini ve bu vakanın bütün talimatlarını birlikte uygula. Hallmark skill’ini aç. Önce kaynakla anatomiyi doğrula, sonra çalışan modeli üret. Etiketleri ve sesi kapatıp gerçek tarayıcı çıktısını hastalık adını bilmeyen bir inceleyiciye göster. Hangi yapıda ne gördüğünü kendi sözcükleriyle kaydet. Tarif mekanizmayla uyuşmuyorsa modeli düzelt ve yeniden dene. Bana modeli, sağlıklı/hastalıklı karşılaştırmayı ve sessiz önizlemeyi teslim et.

Vitruvian, dolaşım sisteminde hastalığın **nerede başladığını, neyi değiştirdiğini ve bunun kanın hareketini ya da dokuyu nasıl etkilediğini** gösteren etkileşimli bir 3B görüntüleme uygulaması. İzleyici ilk kez kalp kesiti gören biri olabilir. İlk açı ona vücuttaki yeri göstersin. Ardından olayı en iyi anlatan kesite yaklaş. Kesitin yönünü geçiş boyunca koru. Sağ ve sol hastaya aittir.

1. **Projeden başla.** `vitruvian-v2` dalındaki `src/v2/pathologies.ts`, `src/v2/ScannerScene.tsx`, `src/anatomy/` ve `src/atlas/useCardiacCycle.ts` dosyalarını incele. V2’den ayrılan bir model dalında çalış. Katalog kimliklerini aynen kullan. Ana sayfayı ve yazıları entegrasyon ajanı yerleştirecek.
2. **Hallmark skill’ini kullan.** Kurulu `hallmark/SKILL.md` yönergelerini model önizlemesinin kadrajına, ışığına, görsel hiyerarşisine ve tarayıcı incelemesine uygula. Koyu zeminde yeşil, mavi ve mor tonları kullan. Cam etkisini dış yüzeyin kenarında tut. İçeride temas eden yaprakçıklar, açık damar boşluğu ve duvar kalınlığı seçilebilsin. Renge ek olarak gerçek geometri, hareket yönü ve parçacık izleri kullan.
3. **İşi paylaş.** Sol/high veya extra high anatomiyi, kaynakları ve zamanlamayı denetleyebilir. Terra/high geometriyi, kesiti, malzemeyi ve kamerayı hazırlayabilir. Sol/high hareketi ve entegrasyon sözleşmesini kurabilir. Luna/medium sessiz, etiketsiz önizlemeyi izleyip gördüğü yapıyı, değişimi ve hareket yönünü kendi sözcükleriyle tarif edebilir. Bu tarif vaka mekanizmasıyla örtüşmüyorsa kadrajı veya modeli düzelt.
4. **Karşılaştırmayı adil kur.** Sağlıklı ve hastalıklı örneklerde kamera, ölçek ve seçilen evre eşleşsin. Kalpte sistol ve diyastolü, bacak venlerinde kasılma ve gevşemeyi, damar duvarında uzun vadeli değişimi ayrı zaman ölçeklerinde göster. Olayı incelerken duraklatma, elle ilerletme, döndürme ve tekerlekle yakınlaştırma çalışsın. Hareket azaltma tercihinde mekanizmayı gösteren kareyi veya ardışık kareleri sun.
5. **Şemayı ölçümden ayır.** Parçacıklar yönü anlatır. Basınç, hız, ejeksiyon fraksiyonu veya hasar yüzdesi için ölçüm uydurma. Zamanı hızlandırdıysan model notuna gerçek olayın zaman ölçeğini yaz. Damar varyasyonları, kollateral akım veya hastalığın seçilen alt tipi sonucu değiştiriyorsa vakaya özgü varsayımı belirt.
6. **Takılabilir paket teslim et.** GLB veya tipli React Three Fiber bileşeni, gerekli yerel malzemeler, adlandırılmış yapılar ve etiket bağlantı noktaları ver. Kullanım örneği yüklemeyi, kamera hedefini, sağlıklı/hastalıklı durumu ve dışarıdan evre seçimini göstersin. Modele sayfa yazısı gömme. Kaynak ve lisans notunu ekle. Her vaka için modelin gerçek çıktısından aynı açıyla iki karşılaştırma görüntüsü ve kısa sessiz kayıt teslim et. Masaüstünde ve telefon genişliğinde kabul kontrolünü yap. Doğruladığın her modeli adı anlaşılır bir commit ile model dalına pushla.

## Etiket dili

Etiketin ilk görünümünde *Latince yapı adı (Türkçe karşılık)* kullan. Sayfa metninde sonrasında Türkçe karşılık yeterli. Hastalık başlıklarında yaygın Türkçe klinik ad ve varsa yerleşik tıbbi Latince ad birlikte verilir. HFrEF, VSD ve DVT klinik kısaltmadır.

| Latince | Türkçe | Modelde neyi işaretler? |
| --- | --- | --- |
| *Atrium dextrum / atrium sinistrum* | Sağ / sol kulakçık | Kalbe dönen kanı alan üst boşluk |
| *Ventriculus dexter / ventriculus sinister* | Sağ / sol karıncık | Kanı akciğerlere veya aorta pompalayan alt boşluk |
| *Valva mitralis* | Mitral kapak | Sol kulakçıkla sol karıncık arasındaki kapağın tamamı |
| *Cuspis posterior* | Arka yaprakçık | Mitral kapağın hareket eden iki yaprakçığından biri |
| *Valva aortae* | Aort kapağı | Sol karıncıktan aorta çıkıştaki kapak |
| *Arteriola* | Arteriyol, küçük atardamar | Bir damardır. “Kulakçık” için *atrium*, “kapak” için *valva* kullanılır. |
| *Myocardium* | Kalp kası | Kalp duvarının kasılan tabakası |
| *Lumen* | Lümen, iç boşluk | Damar içinde kanın geçebildiği alan |

Yön ve isimler için insan anatomisi terminolojisini esas al. [FIPAT, Terminologia Anatomica](https://fipat.library.dal.ca/wp-content/uploads/2021/08/FIPAT-TA2-Part-4.pdf) · [Fribourg Üniversitesi, sol karıncık ve mitral kapak terimleri](https://ifaa.unifr.ch/Public/TNAEntryPage/auto/TA98/LAEN/TAH3686%20A3%20EN.htm)

## Kalp, kapaklar ve ritim

### 01 · Mitral kapak yetersizliği — *Insufficientia valvae mitralis* (`mitral`)

**Sayfa metni.** Sol karıncık kasılırken mitral kapağın iki yaprakçığı birleşir. Bu örnekte arka yaprakçık sol kulakçığa doğru sarkar. Kapanma hattında kalan aralıktan kanın bir kısmı kulakçığa geri kaçar. Aynı atımda kanın bir kısmı aorta doğru ilerlemeyi sürdürür.

**Etiketler.** *Atrium sinistrum* (sol kulakçık), *ventriculus sinister* (sol karıncık), *valva mitralis* (mitral kapak), *cuspis posterior* (arka yaprakçık).

**Model.** Sol kalbin uzun ekseninde kulakçığı, kapak kenarlarını ve aort çıkışını aynı kesite al. Önce diyastolde açık kapaktan karıncığa doluşu izle. Sistolde sağlıklı yaprakçıkların temas çizgisini göster. Hastalıklı eşinde arka yaprakçığın sarkmasını, açıklıkla bağlantılı kaçak jetini ve genellikle ön tarafa yönelen izi çiz. İzi duvarın içinden geçirme.

**Sahnenin sorusu.** Kapağın kenarları nerede ayrılıyor?

**Çekim sırası.** Kameranın hedefini iki yaprakçığın serbest kenarlarının birleştiği hatta koy. Eğik uzun eksende ön yaprakçık ile aort çıkışını aynı tarafta gör. Diyastol sonunda kapaktan aşağı geçen bir parçacığı izle. Sonra aynı kamera konumunda kasılmayı ilerlet. Sağlıklı örnekte kenarların birbirine değdiği, hasta örnekte arka yaprakçığın kulakçığa taşarak karşı kenarla teması kaybettiği anı ayrı ayrı durdur.

**Etiketsiz prova.** Sistolde parçacık katmanını kapat. Aralığı bulmak hâlâ mümkün mü? Katmanı açınca kaçak tam o aralıktan başlamalı. Jeti daha parlak yapmak yerine, kaynağı yaprakçık arkasında kalıyorsa kesiti birkaç derece döndür. Telefonda da jetin çıktığı yer ve ulaştığı kulakçık aynı karede kalmalı.

**Kabul.** Sistolde durdurunca izleyici açıklığı gösterebilmeli. Parmağıyla hem aorta giden ileri akımı hem de sol kulakçığa dönen kaçağı takip edebilmeli. [AHA, kapak yetersizliği](https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-heart-valve-regurgitation) · [Mitral prolapsusta kaçak yönünü inceleyen Doppler çalışması](https://pubmed.ncbi.nlm.nih.gov/2598943/)

### 02 · Aort kapağı darlığı — *Stenosis valvae aortae* (`aortic`)

**Sayfa metni.** Sol karıncık kasılınca aort kapağı açılır. Bu örnekte üç yaprakçıklı kapağın kireçlenip sertleşen yaprakçıkları tam açılamaz. Kan daha dar bir açıklıktan aorta çıkar. Karıncık bu engeli aşmak için daha yüksek basınç üretir.

**Etiketler.** *Valva aortae* (aort kapağı), *ventriculus sinister* (sol karıncık), *aorta ascendens* (çıkan aort).

**Model.** Aort kökünden kapağa karşıdan bak. İki örneği diyastolde kapanmış halde başlat. Sistolde sağlıklı yaprakçıklar kenara çekilirken hastalıklı yaprakçıkların hareketi sınırlı kalsın. Eğik kesite geçildiğinde dar açıklıktan çıkan ileri jet görülsün. Kireçlenmenin kabartıları hareketli yaprakçığa bağlı kalsın.

**Sahnenin sorusu.** Kapak hangi noktada açılmayı bırakıyor?

**Çekim sırası.** Karşıdan görünümde aort kökünün dış sınırını iki modelde üst üste getir. Açılmayı yavaşça ilerlet. Sağlıklı modelde üç serbest kenarın birbirinden uzaklaştığını, hastalıklı modelde ise sert yaprakçıklar nedeniyle daha küçük bir açıklık kaldığını göster. En büyük açıklıkta zamanı kilitle ve kamerayı yana al. Aynı açıklığı bu kez sol karıncık çıkışından geçen akımla ilişkilendir.

**Etiketsiz prova.** Kapak halkasının çapını ve yakınlaştırmayı sabit tut. Kapağa karşıdan bakarken serbest kenarların çevrelediği boşluk, yandan bakarken akımın geçtiği boğaz seçilebilmeli. Darlık yalnızca bütün aort kökü küçültüldüğü için görünüyorsa yaprakçık geometrisini düzelt.

**Kabul.** En geniş açılma anında, parçacıklar gizlense bile izleyici iki açıklığın sınırını çizebilmeli. Kesitte kanın sol karıncıktan aorta geçtiğini gösterebilmeli. [AHA, aort darlığı](https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-aortic-valve-stenosis)

### 03 · Koroner arter hastalığı — sabit koroner darlık (`coronary`)

**Sayfa metni.** Kalp kasını besleyen koroner atardamarın duvarında plak büyüyebilir. Bu örnekte damar açık kalır. Dinlenirken yeterli olabilen kan akışı, eforla kasın oksijen ihtiyacı arttığında yeterince artamaz. Bu durum efor sırasında göğüste baskı hissine yol açabilir.

**Etiketler.** *Arteria coronaria sinistra* (sol koroner arter), *ramus interventricularis anterior* (ön interventriküler dal, LAD), *myocardium* (kalp kası).

**Model.** Kalbin ön yüzünde LAD’yi seç. Aynı damarı boyuna açıp duvardan lümene doğru uzanan sabit plağı göster. Akışın darlığı geçerek ön duvara ulaşmasını izle. Efor durumunda sağlıklı örnekte artan akışı, darlık olan tarafta sınırlı artışla aynı süre içinde karşılaştır. Dinlenmeden efora geçerken darlığın çapı sabit kalsın.

**Sahnenin sorusu.** Damar açıkken efor farkı nerede görülüyor?

**Çekim sırası.** Birinci çekimde kalbin ön yüzünden damarı ön duvara kadar kesintisiz izle. İkinci çekimde darlığın hemen ötesindeki küçük bir dalı sabit gözlem noktası seç. Dinlenme ve efor kayıtlarını eşit sürelerle oynat. Eforla sağlıklı örnekte o dala daha çok parçacık ulaşırken darlıklı örnekte artış sınırlı kalsın. İzleyici darlığı ve beslenen kas alanını tek bir geri çekilme hareketiyle birbirine bağlayabilsin.

**Etiketsiz prova.** Görüntüyü önce dinlenmede, sonra eforda aynı açıdan durdur. Darlığın şekli iki karede eşleşmeli. Akımın geçtiğini ve farkın darlığın ötesinde ortaya çıktığını sessiz klipte kontrol et. Yalnız lezyon üzerindeki parıltı değişiyorsa distal dalı daha görünür kıl.

**Kabul.** İzleyici hem lezyonun ötesine geçen kanı hem de efor sırasında iki örnek arasındaki beslenme farkını bulabilmeli. [NHLBI, koroner kalp hastalığı](https://www.nhlbi.nih.gov/health/coronary-heart-disease)

### 04 · Akut miyokart enfarktüsü — *Infarctus myocardii* (`infarction`)

**Sayfa metni.** Bu kalp krizi örneğinde koroner damardaki plağın yüzeyi yırtılır. Üzerinde oluşan pıhtı damarı kapatır. Damarın beslediği kalp kası oksijensiz kalır. Akım yeniden sağlanamazsa zamanla o bölgedeki kas hücreleri ölür.

**Etiketler.** *Ramus interventricularis anterior* (ön interventriküler dal), *lumen* (damar iç boşluğu), *myocardium* (kalp kası).

**Model.** 03’teki kalp açısını kullan. Yakın planda plak yüzeyindeki açılma, üzerine tutunan trombüs ve lümenin kapanmasını sırayla göster. Sonra kamerayı geri çekerek tıkalı dalı ön duvarda beslediği bölgeyle birlikte göster. Kan akımının kesildiği an ile kalıcı doku hasarının geliştiği sonraki dönemi ayrı zaman adımlarına koy.

**Sahnenin sorusu.** Plak nerede bitiyor, yeni pıhtı nerede başlıyor?

**Çekim sırası.** Kalbin ön yüzünde önce sağlam komşu dalı ve etkilenecek dalı birlikte göster. Yakın çekimde damar duvarındaki plağın kesitini sabit tut. Örtü açılırken pıhtının açılan yüzeyden lümene doğru büyümesini izle. Tam kapanmada dur ve aynı noktadan geri çekil. İzleyici kesintinin aşağısındaki kas bölgesini, komşu dalın beslediği bölgeyle aynı kalp üzerinde karşılaştırsın.

**Etiketsiz prova.** Üç sessiz kare teslim et: yüzeyi açılmış plak, lümeni kapatan pıhtı, daha sonra etkilenen kas alanı. Üçüncü kareye geçmeden zamanı erken evreye geri sar. Pıhtı ve kas görünümü o evreyle uyumlu hale dönmeli. Pıhtı damar içinde başka yerden geliyormuş gibi görünüyorsa ilk iki kareyi yeniden kur.

**Kabul.** İlk durakta plağın üzerinde yeni oluşan pıhtı, ikinci durakta bu tıkanmanın etkilediği sınırlı kas bölgesi işaretlenebilmeli. Komşu açık koroner dalda akım sürmeli. [NHLBI, kalp krizinin nedenleri](https://www.nhlbi.nih.gov/health/heart-attack/causes)

### 05 · Düşük ejeksiyon fraksiyonlu kalp yetersizliği — HFrEF (`failure`)

**Sayfa metni.** Sol karıncık dolduktan sonra içindeki kanın bir bölümünü aorta pompalar. Bu örnekte kalp kasının kasılma gücü azalmıştır. Başlangıçta içeride bulunan kanın daha küçük bir bölümü dışarı atılır. Atım bittiğinde karıncıkta daha fazla kan kalır.

**Etiketler.** *Ventriculus sinister* (sol karıncık), *myocardium* (kalp kası), *valva aortae* (aort kapağı).

**Model.** Aynı başlangıç dolum hacmiyle mekanizmayı izole et. Uzun eksende karıncık iç sınırının diyastol sonundaki izini ince bir konturla koru. Sistol sonunda iki modelde duvarın ne kadar içeri ilerlediğini ve içeride kalan hacmi karşılaştır. Atım hızlarını eşleştir. Model notunda eşit başlangıç hacminin karşılaştırma tercihi olduğunu belirt.

**Sahnenin sorusu.** Atım bittiğinde içeride ne kadar kan kalıyor?

**Çekim sırası.** Kamera ve kalp apeksi kadrajda sabitken diyastol sonunda iki iç boşluğun sınırlarını hizala. Aynı dolumdan başlayan örnekleri birer atım ilerlet. Duvarın iç yüzünün hareketini ve aort çıkışından geçen kanı aynı anda göster. Sistol sonunda hareketi kes. Başlangıç sınırının soluk izi, her modelin kendi duvarının ne kadar yol aldığını göstersin.

**Etiketsiz prova.** Renkleri ve parçacıkları kapat. Bir izleyici iki karede önce iç duvarı, sonra kalan boşluğu gösterebilmeli. Bütün organın ekranda küçülüp büyümesi bu testi yanıltır. Kalp çevresindeki sabit referansı koru ve hacim değişimini duvarın kendi hareketiyle üret.

**Kabul.** Parçacıklar kapalıyken bile sistol sonu karesinde izleyici, başlangıçtaki kanın daha büyük bölümünü içeride tutan karıncığı seçebilmeli. [AHA, kalp yetersizliğinin tipleri](https://www.heart.org/en/health-topics/Heart-failure/what-is-Heart-failure/types-of-Heart-failure)

### 06 · Atriyal fibrilasyon — *Fibrillatio atriorum* (`arrhythmia`)

**Sayfa metni.** Normal ritimde elektriksel uyarı kulakçıklara düzenli yayılır ve iki kulakçık birlikte kasılır. Atriyal fibrilasyonda düzenli yayılım bozulur ve kulakçıklar etkili biçimde kasılamaz. Uyarıların bir kısmı karıncıklara düzensiz aralıklarla ulaşır. Bu nedenle atımdan atıma doluş süresi değişir.

**Etiketler.** *Atrium dextrum* (sağ kulakçık), *atrium sinistrum* (sol kulakçık), *nodus sinuatrialis* (sinüs düğümü), *nodus atrioventricularis* (atriyoventriküler düğüm).

**Model.** Dört boşluğu önden aç. Sağlıklı tarafta sinüs düğümünden başlayan yayılımı mekanik kasılmayla sırala. Hasta tarafta kulakçık yüzeyinde farklı yönlere ilerleyen düzensiz uyarıları ve küçük, koordinasyonsuz hareketleri göster. Karıncık her iletilen atımda bütün olarak kasılsın. Aynı ortalama hız çevresinde, tekrar oynatılabilir düzensiz atım dizisi kullan.

**Sahnenin sorusu.** Kulakçığın düzensizliği karıncığa nasıl yansıyor?

**Çekim sırası.** Kesitte üst ve alt boşluklar birlikte görünsün. Önce düzenli bir atımda elektriksel yayılımı izlet, ardından aynı hareketi elektrik katmanı kapalı olarak tekrar oynat. Hastalıklı dizide kulakçık yüzeyinin farklı bölgelerinde eşgüdümsüz hareket sürerken karıncık yalnızca iletilen uyarılarda kasılsın. Kısa ve uzun iki ardışık dolum aralığını aynı kamera açısından tekrar oynatılabilir yap.

**Etiketsiz prova.** İki sessiz kayıt kullan. Birinde yalnız duvar hareketi, diğerinde elektrik ve duvar birlikte görünsün. İlkinde düzensiz aralıklar, ikincisinde her kulakçık uyarısının karıncığa iletilmediği anlaşılmalı. Hareket azaltıldığında kısa ve uzun iki aralığın süre farkını koruyan bir zaman şeridi sun.

**Kabul.** En az altı atımlık sessiz klipte izleyici hangi boşlukların eşgüdümünü kaybettiğini ve hangi boşlukların değişken aralıklarla hâlâ pompaladığını ayırabilmeli. [AHA, atriyal fibrilasyonda ritim ve doluş](https://www.heart.org/en/health-topics/atrial-fibrillation/why-atrial-fibrillation-af-or-afib-matters/)

### 07 · Ventriküler septal defekt — VSD (`congenital`)

**Sayfa metni.** İki karıncığı ayıran duvarda doğuştan bir açıklık vardır. Bu örnekte sol karıncıktaki basınç daha yüksektir. Kasılma sırasında kanın bir bölümü açıklıktan sağ karıncığa geçer ve akciğer dolaşımına katılır. Geçen miktar açıklığın büyüklüğüne ve iki tarafın basınçlarına bağlıdır.

**Etiketler.** *Septum interventriculare* (karıncıklar arası bölme), *ventriculus sinister* (sol karıncık), *ventriculus dexter* (sağ karıncık), *truncus pulmonalis* (akciğer atardamarı ana gövdesi).

**Model.** Tek bir müsküler VSD seç. Kesiti septumun kaslı bölümündeki açıklığın eksenine getir. Sağlıklı eşinde aynı bölme kesintisiz görünsün. Sistolde bir parçacık grubunu sol karıncıktan açıklık boyunca sağ karıncığa, ardından pulmoner çıkışa kadar takip edilebilir kıl. Aort çıkışında olağan ileri akım da sürsün.

**Sahnenin sorusu.** Akım bir karıncıktan diğerine hangi duvarı geçerek ulaşıyor?

**Çekim sırası.** Dört boşluk görünümünde iki alt boşluğun ortak duvarını bul. Kaslı septuma yaklaşırken deliğin bir kenarını kesit dışında bırakma. Akımın ilk izini sol karıncıkta başlat, açıklığın içinden geçir ve sağ karıncık boşluğunda izlenebilir tut. Yakın çekimden çıkarken kamera açısını koru ki izleyici geçtiği deliğin yerini genel kalp üzerinde yeniden bulabilsin.

**Etiketsiz prova.** Parçacıkları kapatıp modeli hafifçe döndür. Septumun kalınlığı ve açıklığın iki ağzı görünebilmeli. Sonra akımı geri aç ve başlangıçla varış boşluklarını kontrol et. Kesit düzlemi yüzünden duvarın tamamı yok olmuş görünüyorsa yerel bir pencere aç.

**Kabul.** Görüntü dondurulduğunda izleyici jetin başlangıcını, geçtiği duvarı ve vardığı boşluğu gösterebilmeli. İki kulakçık arasındaki bölme bütün kalmalı. [CDC, ventriküler septal defekt](https://www.cdc.gov/heart-defects/about/ventricular-septal-defect.html)

## Sistemik basınç ve atardamarlar

### 08 · Arteriyel hipertansiyon — *Hypertensio arterialis* (`hypertension`)

**Sayfa metni.** Sistemik atardamarlardaki basınç kalıcı olarak yükseldiğinde sol karıncık, kanı daha yüksek bir basınca karşı pompalar. Uzun süreli basınç yükü bazı kişilerde kalp kasının kalınlaşmasına yol açar. Bu sahne bu kişilerde zamanla gelişebilen duvar değişimini gösterir.

**Etiketler.** *Ventriculus sinister* (sol karıncık), *myocardium* (kalp kası), *aorta* (ana atardamar).

**Model.** Sol karıncık ile aort arasındaki bağlantıyı genel planda göster. Ardından kısa eksende karıncığın ortasından kesit al. Önce tek bir normal atımı oynat. Ayrı bir uzun dönem geçişinde aynı diyastol evresine ait kesitleri yan yana getir. Dış sınır ve iç boşluk birlikte görünürken kronik örnekte çepeçevre kalınlaşan kas duvarını göster. Aort kapağı serbestçe açılmalı.

**Sahnenin sorusu.** Duvar gerçekten kalın mı, yoksa kalp o anda kasılmış mı?

**Çekim sırası.** Aynı seviyeden alınmış iki kısa eksen kesitini aynı diyastol sonunda durdur. Her ikisinde de kasın iç ve dış sınırı seçilsin. Normal kalbi bir atım oynat ve başladığın evreye dön. Ardından atım saatini sabit tutarak kronik basınç yükü örneğine geç. Artık izleyici kasılma hareketi ile uzun dönemdeki duvar kalınlığı farkını ayrı ayrı görebilmeli.

**Etiketsiz prova.** Hareketi azaltılmış görünümde her iki kesite aynı doğrultuda birer ince radyal çizgi yerleştir. Çizgi yalnızca kas tabakasını kessin. Kalın duvarı seçmek için sayısal tansiyon değeri gerekmemeli. Bu görünümü hipertansiyonun olası bir sonucu olarak tanımla. Duvardan tansiyon ölçümü türetme.

**Kabul.** Aynı faz ve ölçekte izleyici iki duvarın kalınlığını karşılaştırabilmeli. Atımın oynatılması ile yıllar içinde gelişebilen değişim birbirinden bağımsız incelenebilmeli. [NHLBI, yüksek kan basıncı](https://www.nhlbi.nih.gov/health/high-blood-pressure) · [Mayo Clinic, sol karıncık hipertrofisi](https://www.mayoclinic.org/diseases-conditions/left-ventricular-hypertrophy/symptoms-causes/syc-20374314)

### 09 · Ateroskleroz — *Atherosclerosis* (`atherosclerosis`)

**Sayfa metni.** Aterosklerotik plak atardamarın duvarında gelişir. Bu örnekte plak bir tarafta büyüyerek kanın geçebildiği boşluğu daraltır. Plak duvara bağlı kalırken kan açık lümenden geçmeyi sürdürür.

**Etiketler.** *Aorta abdominalis* (karın aortu), *tunica intima* (damarın en iç tabakası), *tunica media* (orta tabaka), *lumen* (iç boşluk).

**Model.** Abdominal aorttan kısa bir parçayı hem boyuna hem enine kes. Enine kesitin konumunu boyuna görünümde işaretle. Seçilen örnekte tek taraflı plağın üzerindeki fibröz örtüyü ve altında kalan lipitçe zengin bölgeyi ayır. Yavaş doku değişimini ve açık lümendeki hızlı kan geçişini ayrı oynat.

**Sahnenin sorusu.** Plak damarın hangi katmanına bağlı?

**Çekim sırası.** Aynı kısa damar parçasında önce dış duvarı, ardından dar bir pencere açarak duvar katmanlarını göster. Boyuna görünümde kesit düzlemini sağlam bölümden plağın en kalın olduğu yere kaydır. Yan görünümdeki kesit konumu ile enine görünümdeki şekil bire bir eşleşsin. Yüzeyi izleyen bir akım çizgisi açık kalan lümenin daralan ve yeniden genişleyen yolunu ortaya çıkarsın.

**Etiketsiz prova.** Görüntüyü parçacıksız ve tek renkte incele. İzleyici plak tabanını duvara kadar, fibröz örtüyü de lümene bakan yüzüne kadar takip edebilmeli. Plak serbestçe yüzen bir cisim gibi görünüyorsa tabanla duvarın birleşimini ve kesit ışığını düzelt.

**Kabul.** Akış gizlendiğinde izleyici duvar içindeki plağı ve açık kalan lümeni gösterebilmeli. Kesit biraz ilerletildiğinde duvardaki lezyonun boyuna uzanımı anlaşılmalı. [NHLBI, ateroskleroz](https://www.nhlbi.nih.gov/health/atherosclerosis)

### 10 · Periferik arter hastalığı — bacakta eforla akım kısıtlanması (`pad`)

**Sayfa metni.** Bu örnekte uyluk atardamarındaki darlık, yürürken baldır kasının artan oksijen gereksinimini karşılamayı güçleştirir. Kişi yürürken baldırında ağrı veya kramp hissedebilir. Dinlenince kasın gereksinimi azalır ve yakınma hafifleyebilir.

**Etiketler.** *Arteria femoralis* (uyluk atardamarı), *arteria poplitea* (diz arkası atardamarı), *musculus gastrocnemius* (baldır kası).

**Model.** Kamerayı kasıktan diz arkasına, oradan baldıra giden yol üzerinde gezdir. Darlığı uylukta, etkisini daha aşağıdaki kasta göster. Aynı sayıda adım boyunca sağlıklı ve hastalıklı bacakta kasa ulaşan akımı karşılaştır. Yürüyüş durunca talep azalırken darlık yerinde kalsın. Yerel kesit üzerinde arter ve komşu veni ayırt edilebilir tut.

**Sahnenin sorusu.** Uyluktaki daralma neden baldırda hissediliyor?

**Çekim sırası.** Bacağın iç-ön yüzünden başla. Uylukta darlığı gösterdikten sonra çizgiyi kaybetmeden diz arkasına ve baldırdaki küçük dallara kadar in. Dinlenmede bir akım döngüsü, ardından eşit sayıda yürüyüş adımı göster. Sağlıklı ve hastalıklı bacakta aynı kas aynı anda çalışsın. Kasın talebi artarken izleyici o kasa ulaşan akımı aynı boyuttaki iki alanda karşılaştırsın.

**Etiketsiz prova.** Yürüyüşten dinlenmeye dönüldüğünde uyluk kesitini tekrar aç. İzleyici hâlâ aynı darlığı bulabilmeli. Sessiz kayıtta darlıkla etkilenen kasın ayrı yerlerde olduğu seçilemiyorsa yakın görünümler arasına ikisini bağlayan kesintisiz bir bacak görünümü ekle.

**Kabul.** İzleyici darlığın yerini ve efor sırasında etkisini gösteren kası ayrı ayrı işaretleyebilmeli. Duraklama sonrası damarın geometrisi aynı kalmalı. [NHLBI, periferik arter hastalığı](https://www.nhlbi.nih.gov/health/peripheral-artery-disease)

### 11 · Abdominal aort anevrizması — *Aneurysma aortae abdominalis* (`aneurysm`)

**Sayfa metni.** Bu örnekte aortun böbrek atardamarlarının altında kalan bölümü genişlemiştir. Damarın dış çapı bir kesim boyunca artar, ardından yeniden olağan çapa yaklaşır. Karşılıklı iki duvar arasındaki bu genişleme, damarın bütün olarak izlendiği kesitte görülür.

**Etiketler.** *Aorta abdominalis* (karın aortu), *arteriae renales* (böbrek atardamarları), *bifurcatio aortae* (aortun iki dala ayrıldığı yer).

**Model.** İğ biçimli, yırtılmamış bir örnek kur. İki böbrek arterinin çıkışını ve aşağıda aort çatallanmasını kadrajda koru. Sabit büyütmede uzun eksen ile damara dik kısa eksen arasında geç. Atım sırasında az miktarda hareket eden genişlemiş segment, diyastolde de geniş kalmalı.

**Sahnenin sorusu.** Genişleyen segmenti aynı ölçekte nasıl bulurum?

**Çekim sırası.** İlk kareye iki böbrek arteri çıkışını ve aortun çatallanmasını al. Damarı uzunlamasına izle. Enine kesiti genişlemenin üstünden başlayarak en geniş düzleme, oradan tekrar olağan çapa kaydır. Uzun eksende kesitin yerini gösteren hareketli bir iz bırak. Sağlıklı eşini aynı seviyelerde ve aynı büyütmede tut.

**Etiketsiz prova.** En geniş kesitte dış duvarın iki kenarı görünürken önce sistolü, sonra diyastolü durdur. Genişleme her iki karede de aynı anatomik segmentte bulunmalı. Otomatik yakınlaştırma kesitlerin ekrandaki boyunu eşitliyorsa kamerayı sabitle. Aksi halde görünmesi gereken çap farkı kaybolur.

**Kabul.** İzleyici anevrizmanın başlangıç ve bitişini böbrek arterlerine ve çatallanmaya göre tarif edebilmeli. Aynı ölçekli kısa eksen görüntülerinde dış çap farkı açıkça görünmeli. [Society for Vascular Surgery, abdominal aort anevrizması](https://vascular.org/your-vascular-health/vascular-conditions/common-conditions/abdominal-aortic-aneurysm)

## Toplardamarlar ve beyin dolaşımı

### 12 · Alt ekstremite varisleri — *Varices* (`varicose`)

**Sayfa metni.** Sağlıklı toplardamar kapakları bacakta kanın kalbe doğru ilerlemesine yardım eder. Bu örnekte yüzeyel bir damarın kapak yaprakçıkları tam birleşemez. Kanın bir kısmı aşağı geri döner. Deri altında genişlemiş, kıvrımlı damarlar görülebilir.

**Etiketler.** *Vena saphena magna* (büyük safen toplardamarı), *valvula venosa* (toplardamar kapakçığı), *cutis* (deri).

**Model.** Ayakta duran bacağın iç yüzünde safen sistemi ve seçilen variköz yan dalı göster. Deriyi yerel olarak saydamlaştır. Baldır kas pompasının çalışmasının ardından ileri akım azalınca sağlam kapak kapanırken yetersiz kapaktan aşağı dönen parçacıkları göster. Damarın kıvrımlı biçimi döngü boyunca korunmalı.

**Sahnenin sorusu.** Aşağı dönen kan hangi kapaktan geçiyor?

**Çekim sırası.** Ayakta bacağın iç yüzündeki kıvrımlı dalı bul. Damarın yüzeyel seyrini izleyerek seçilen yetersiz kapak düzeyine yaklaş. Kamera dikey yönünü korusun. Yukarı giden kısa bir parçacık grubunu izle, sonra aynı grubun bir bölümünün açık kalan kapak kenarları arasından aşağı geçtiği ana dön. Sağlıklı eşinde geri yönelim başladığında kenarların kavuşması görülsün.

**Etiketsiz prova.** Modeli yana çevirince parçacıkların yüzeyel damar içinde kaldığını ve derindeki arterle kesişmediğini kontrol et. Renkler kapalıyken geri kaçağın başlangıcı ile yönü bulunamıyorsa parçacık izlerini kısalt, yaprakçık temas hattını açığa çıkar.

**Kabul.** Dış görünümdeki kıvrımlı yüzeyel dal ile yakın kesitte geri kaçağın görüldüğü safen sistemi aynı bacakta eşleştirilebilmeli. İzleyici en az bir parçacığın yön değiştirdiği anı bulabilmeli. [NHLBI, varisler](https://www.nhlbi.nih.gov/health/varicose-veins)

### 13 · Kronik venöz yetersizlik — derin venöz reflü örneği (`venous`)

**Sayfa metni.** Baldır kasları yürürken derindeki toplardamarları sıkar ve kanı yukarı iter. Bu örnekte eski bir trombozdan sonra damar yeniden açılmış, ancak kapaklar hasarlı kalmıştır. Gevşemede kanın bir kısmı geri döner. Zamanla artan venöz basınç ayak bileğinde şişmeye ve deri değişikliklerine yol açabilir.

**Etiketler.** *Vena poplitea* (diz arkası toplardamarı), *valvula venosa* (toplardamar kapakçığı), *musculus gastrocnemius* (baldır kası), *subcutis* (deri altı doku).

**Model.** Bir görünümde baldır kas pompasını ve derin veni, diğerinde ayak bileğinin doku kesitini tut. Aynı adımın sıkışma ve gevşeme evresini iki örnekte karşılaştır. Hasta tarafta kapaktan geri geçen kanı göster. Ayrı bir uzun dönem görünümünde ayak bileğinde doku sıvısı artışını göster. Bir adım atıldığında ödem aniden oluşmamalı.

**Sahnenin sorusu.** Bir adımdaki geri kaçak ile ayak bileğindeki ödem nasıl ayrılır?

**Çekim sırası.** İlk klibi tek bir kas pompası döngüsüne ayır. Kas sıkışırken derin venden yukarı çıkan kanı, gevşerken hasarlı kapaktan geri dönen kısmı aynı damarda izle. Son kareyi koruyup ayrı bir doku kesitine geç. Uzun dönem görünümünde ayak bileğinin deri altı aralığında birikmiş sıvının nerede yer kapladığı anlaşılmalı. Damar içindeki kanla çevre dokudaki sıvının sınırlarını ayrı çiz.

**Etiketsiz prova.** İki görünümün zamanını ayrı sınayabilmek için adımı geri sar. Kas ve kan o adıma dönmeli, uzun dönem doku kesiti sabit kalmalı. İzleyici önce hasarlı kapağı, sonra ayak bileğindeki damar dışı birikimi bulabiliyorsa neden ve sonuç ayrı ayrı okunuyordur.

**Kabul.** İzleyici kısa kayıtta kapak düzeyindeki geri akımı, uzun dönem karesinde ise sıvının damar dışındaki dokuda biriktiğini gösterebilmeli. [Society for Vascular Surgery, kronik venöz yetersizlik](https://vascular.org/your-vascular-health/vascular-conditions/chronic-venous-insufficiency)

### 14 · Derin ven trombozu — DVT (`dvt`)

**Sayfa metni.** Derin ven trombozunda derindeki bir toplardamarda pıhtı oluşur. Bu örnekte diz arkasındaki pıhtı damarı kısmen doldurur ve kanın dönüşünü zorlaştırır. Pıhtıdan bir parça koparsa sağ kalpten geçip akciğer atardamarının bir dalına ulaşabilir. Bu olası komplikasyona pulmoner emboli denir.

**Etiketler.** *Vena poplitea* (diz arkası toplardamarı), *vena cava inferior* (alt ana toplardamar), *atrium dextrum* (sağ kulakçık), *ventriculus dexter* (sağ karıncık), *truncus pulmonalis* (akciğer atardamarı ana gövdesi).

**Model.** Önce diz arkasında ven ile komşu arteri göster. Veni kesitte aç, duvara tutunan trombüs ile çevresindeki açık kanalı birlikte göster. Olağan oynatmada trombüs yerinde kalsın. Ayrı seçilebilir emboli yolunda yalnızca kopan parçayı uyluk ve pelvis venlerinden alt ana toplardamara, sağ kulakçığa, sağ karıncığa ve pulmoner arter dalına götür.

**Sahnenin sorusu.** Pıhtı yerindeyken ve bir parçası kopmuşken ne görüyorum?

**Çekim sırası.** Diz arkası venini uzunlamasına aç. Duvara bağlı pıhtının kenarından geçen kanı yandan, kalan açık boşluğu ise damara dik kesitten göster. İki görünümde de pıhtının aynı kenarını referans al. Emboli olasılığı ayrıca seçildiğinde başlangıç karesini koru. Ana pıhtının yerinde kalan kısmı ile yola çıkan parçayı ayırt ettikten sonra hareketli parçayı sağ kalp üzerinden pulmoner arter dalına kadar takip et.

**Etiketsiz prova.** İlk sessiz klipte parçacıklar ilerlerken ana pıhtı sabit durmalı. İkinci klipte sağ kulakçığa giriş, sağ karıncıktan çıkış ve akciğer dalında duruş ayrı ayrı duraklatılabilmeli. Geçişlerde kamera parçayı kaybediyorsa organlar arası yolu koruyan daha geniş bir açı kullan.

**Kabul.** Yerel görüntüde kanın pıhtının hangi kenarından geçtiği görülebilmeli. Olası emboli yolu seçilirse izleyici parçayı sağ kalbin iki boşluğundan akciğerde durduğu dala kadar takip edebilmeli. [CDC, venöz tromboz ve pulmoner emboli](https://www.cdc.gov/blood-clots/risk-factors/ha-vte.html)

### 15 · Akut iskemik inme — orta serebral arter embolisi (`stroke`)

**Sayfa metni.** Beyni besleyen bir atardamara başka bir yerden gelen pıhtı parçası yerleşebilir. Bu örnekte sol orta serebral arterin bir dalı tıkanır. Dalın beslediği bölgeye kan ve oksijen ulaşması azalır. Etkilenen beyin işlevi tıkanmanın konumuna ve çevreden sağlanan kan akımına bağlıdır.

**Etiketler.** *Arteria carotis interna* (iç karotis atardamarı), *arteria cerebri media* (orta serebral arter), *cortex cerebri* (beyin kabuğu).

**Model.** Sol beyin yarımküresini yarı saydam göster. İç karotisten orta serebral artere giren emboliyi tek bir kortikal dalın ayrımına kadar izle. Parça sıkışınca o daldaki ileri akımın kaybını, komşu dalda süren akımla yan yana göster. Beslenmesi azalan dokuyu ilgili dalın dağılımına bağla. Bu alanın tamamını aynı anda kalıcı hasara uğramış gibi gösterme.

**Sahnenin sorusu.** Bir daldaki tıkanma beynin hangi bölümünü etkiliyor?

**Çekim sırası.** Sol yarımkürede seçilen kortikal dal ile komşu açık dalın ayrıldığı yeri kadraja al. İkisinde de ileri akım varken kökten gelen parçayı takip et. Parça takılınca aynı açıda bekle. Tıkanmanın ötesindeki akımdaki azalmayı ve komşu dalda akımın sürdüğünü birlikte göster. Sonra yüzey görünümüne geçerken etkilenen dal ile onun beslediği korteks bölgesini aynı anda görünür bırak.

**Etiketsiz prova.** Tıkanmadan hemen önce ve hemen sonra aynı kamera konumunda iki kare teslim et. İzleyici tıkacı bulabilmeli ve açık kalan dalı parmağıyla izleyebilmeli. Beslenme azalmasını gösteren yüzey görünümü klinik hasar sınırı izlenimi veriyorsa belirginliği azalt ve model notunda temsil edilen alanı tanımla.

**Kabul.** Etiketler kapalıyken izleyici açık ve tıkalı dalların ayrımını, pıhtının yerini ve daha az kanlanan sınırlı korteks bölgesini gösterebilmeli. Damar duvarı bütün kalmalı. [American Stroke Association, iskemik inme ve emboli](https://www.stroke.org/en/about-stroke/types-of-stroke/ischemic-stroke-clots)
