# Vitruvian | Solunum, sindirim, üriner sistem ve sinir sistemi model atölyesi

Bu dosya yeni model sohbetine verilecek üretim görevlerini içerir. Dört sistem için üretilecek 20 model paketi tanımlanmıştır. İrritabl bağırsak sendromu ve bağırsak tıkanıklığı ayrı paketlerdir. Gastrit ve peptik ülser, sistit ve piyelonefrit, lomber ve servikal radikülopati kendi paketlerinde ayrı seçilebilir sahnelerdir. Her paketin kalıcı kimliği başlığında yer alır.

## Yeni sohbete kopyalanacak görev

> Ekli SISTEM_MODELLERI.md dosyasını kullanarak yalnızca `pneumonia` kimlikli vakayı üret. Seçtiğim kimliğin bölümünü ve ortak teslim koşullarını birlikte uygula. Vitruvian’ın mevcut model paketlerini incele, Hallmark skill’ini aç ve gerçek 3B sahneyi geliştir. Gerektiğinde Sol/high ile anatomiyi ve mekanizmayı, Terra/high ile geometri ve kesiti, Sol/high ile zaman çizelgesini, Luna/medium ile etiketsiz prova ve telefon kabulünü paylaş. Bana kodu, model girişini, sağlıklı/hastalıklı karşılaştırmayı, sessiz kaydı ve tekrar edilebilir kabul sonucunu teslim et. Klinik sayfa metnini entegrasyon sohbeti dolduracak.

Başka bir hastalık için alıntıdaki `pneumonia` kimliğini ilgili başlıktaki kimlikle değiştir. Modeli isteyen sohbet birden çok vaka seçerse her kimlik için bağımsız bir paket ve ayrı teslim sonucu üret.

## Ortak sahne ve teslim koşulları

1. **Anatomi ve yön.** Bu vakada sorulan tek soruyla başla. Hologramda hedef organın komşularını sabit tut, kesme düzlemini göster, ardından mekanizmayı ortaya çıkaran yakın plana gir. Sağ ve sol hastaya aittir. Büyük organ, doku ve hücre ölçekleri arasındaki geçiş fark edilsin. İki karşılaştırmada kesit, ölçek, kamera ve olay evresi eşleşsin.
2. **Görsel dil.** Hallmark skill’ini kadraj, malzeme ve okunabilirlik için uygula. Koyu zeminde yeşil, mavi ve mor tonlarına öncelik ver. Cam benzeri dış çeperi iç duvar ve lümenin okunacağı kadar geçirgen tut. Hava, sıvı, impuls ve doku hasarı birbirinden şekil, hareket veya doku ile ayırt edilsin. Mikroskobik renkler temsili olsun. Basınç, SpO₂, hız, GFR, EEG genliği veya hasta ölçümü uydurma.
3. **Zaman ve etkileşim.** Görünüme girince ilk okunabilir kareyi göster. Oynat, duraklat, evre seç, yeniden başlat, döndür ve tekerlekle yakınlaştır kontrollerini sağla. Bir nefes veya kasılmayla aylar süren doku değişimini ayrı zaman çizelgelerinde göster. Azaltılmış harekette sabit bir başlangıç karesi ve elle ilerletme sun. Sonlu anlatımın son olayı kadrajda kalsın. Döngüsel etkinlikte tam bir çevrim bitince bir sonraki çevrime geç.
4. **Etiketler.** İlk görünümde *Latince anatomik terim (Türkçe karşılık)* kullan. Doku ölçeğindeki yerleşik terimlerde Türkçe veya klinikte kullanılan ad yeterlidir. İşaret çizgisi seçilen yüzeye bağlansın ve kamera dönünce aynı noktayı izlesin. Etiketleri kaldırınca olayın yeri, yönü ve sonucu hâlâ okunabilsin.
5. **Entegrasyon.** `vitruvian-v2` dalından ayrılan bir model dalında çalış. Vaka kimliğiyle `<kimlik>.html` veya `models/<kimlik>/index.html` girişi teslim et. GLB kullanıyorsan etkileşimli görüntüleyicisini de ekle. Giriş `?inline=1` ile aynı kaynaktaki hologram alanında çalışsın. Model dosyaları, dokular ve kayıtlar GitHub Pages’in `/v2/` altından göreli yollarla yüklenebilsin. Üst sayfaya taşınacak klinik metni veya menüleri modelin içine yerleştirme. Teslimde giriş yolu, model kimliği, açılış görünümü, animasyon süreleri, kontrol adları ve sessiz kaydın yolunu yaz.
6. **Kabul provası.** Aynı açıdan sağlıklı ve hastalıklı iki görüntü ile gerçek modelden alınmış sessiz bir WebM veya MP4 teslim et. Etiketsiz kaydı vaka adını görmemiş bir inceleyiciye göster. Başlangıç yerini, hareketin yönünü ve görülen sonucu kendi sözcükleriyle tarif etmesini iste. Tarifi her vakanın kabul ölçütüyle karşılaştır. Masaüstü ve telefon boyutunda sahneyi aç, son olayı izle, ardından yeniden başlat. Karşılaştırmayı ve kaydı yayımlamaya elverişli kaynak/lisans bilgisiyle birlikte ver.

## Solunum sistemi

### 01 · Lober pnömoni (zatürre) — `pneumonia`

**Sahnenin sorusu.** Aynı nefeste komşu iki hava kesesinden biri neden daha az hava alıyor? Sağ alt lobda bölgesel alveoler konsolidasyon örneğini üret. Girişte sağ ve sol akciğeri, sağdaki yatay ve oblik fissürleri ve odağın alt lobdaki yerini göster.

**Yapılar.** *Pulmo dexter* (sağ akciğer), *lobus inferior* (alt lob), *bronchiolus respiratorius* (respiratuvar bronşiyol), *alveoli pulmonis* (akciğer hava keseleri) ve alveol çevresindeki kapiller ağ.

**Çekim.** Aynı düzlemde açık alveollerden oluşan bir küme ile iç boşluğu eksüda ve hücrelerle kısmen dolmuş kümeyi aç. İnspirasyonda havanın ulaştığı hacmi, ekspirasyonda kalan içeriği izle. Kapiller dolaşımı sürdürerek havalanma azalırken kanın bu bölgeden geçebileceğini göster. Konsolidasyonun oluşumunu ayrı, hızlandırılmış bir geçişle anlat.

**Etiketsiz kabul.** İzleyici sıvının alveolün içinde kaldığını, plevral aralığın dışında olduğunu ve komşu havalı dokunun korunduğunu gösterebilmeli. Tek bir solukta bütün lob iyileşip yeniden dolmamalı. [NHLBI · Pnömoni](https://www.nhlbi.nih.gov/health/pneumonia)

### 02 · Astım — `asthma`

**Sahnenin sorusu.** Bronş duvarındaki hangi değişim özellikle nefes vermeyi güçleştiriyor? Trakeadan başlayıp orta çaplı bir bronşun kesitine gir. Hava yolu ile yanındaki pulmoner damarı ayrı izlenebilir yap.

**Yapılar.** *Trachea* (soluk borusu), *bronchus* (bronş), *tunica mucosa* (mukoza), bronş düz kası ve hava yolu lümeni.

**Çekim.** Yandan ve enine kesitlerin aynı segmenti gösterdiğini sabit bir işaretle belirt. Sağlıklı örnekte bir nefes boyunca iki yönlü akışı göster. Atak görünümünde düz kas bandı kısalsın, mukoza içe kıvrılsın ve örnek bir mukus tıkacı açıklığı yerel olarak azaltsın. Hava parçacıklarını nefes sonunda iki modelde birlikte dondur. Dar segmentin ötesindeki havanın daha geç boşalması okunabilsin.

**Etiketsiz kabul.** Parçacıklar kapalıyken lümendeki daralma, yeniden açıldığında daralmanın hava geçişine etkisi seçilmeli. Bir atak sırasında olan kasılma ve uzun süreli hava yolu değişimi ayrı zamanlarda kalmalı. [NHLBI · Astım](https://www.nhlbi.nih.gov/health/asthma)

### 03 · KOAH’ın amfizem örneği — `emphysema`

**Sahnenin sorusu.** Daha geniş görünen bir hava boşluğu nasıl daha az gaz değişim yüzeyi sunar? Bir respiratuvar bronşçuk ve distalindeki asinüsü büyüt. Aynı hacimdeki sağlıklı doku, karşılaştırma için sabit kalsın.

**Yapılar.** *Bronchiolus respiratorius* (respiratuvar bronşiyol), *ductus alveolaris* (alveol kanalı), *septum interalveolare* (alveoller arası bölme), küçük hava yolunun çevresindeki elastik doku.

**Çekim.** Önce birkaç alveolü ayıran ince bölmeleri göster. Uzun dönem görünümünde komşu boşluklar arasındaki bazı bölmeler kaybolsun. Sonra ayrı bir soluk döngüsüne geç. Sağlıklı dokunun geri çekilişi ve hasta küçük hava yolunun nefes verirken daha erken daralması aynı planda izlenebilsin. Ekspirasyon sonunda kalan gazı ve azalan bölme yüzeyini birlikte göster.

**Etiketsiz kabul.** İzleyici kayıp bölmeyi ve içeride kalan havayı ayrı ayrı tarif edebilmeli. Seçilen mikroskobik mekanizma bütün KOAH türlerine veya belirli bir lob dağılımına genellenmemeli. [NHLBI · KOAH ve amfizem](https://www.nhlbi.nih.gov/health/copd)

### 04 · Pnömotoraks — `pneumothorax`

**Sahnenin sorusu.** Hava akciğerin hangi tarafında birikiyor? Sağ hemitoraksta pariyetal plevrayı göğüs duvarına, visseral plevrayı akciğer yüzeyine sabitle. Koronal kesitte karşı akciğer ve diyafram ölçek göstergesi olsun.

**Yapılar.** *Pleura parietalis* (göğüs duvarını örten plevra), *pleura visceralis* (akciğeri saran plevra), *cavitas pleuralis* (plevral boşluk), *diaphragma* (diyafram).

**Çekim.** Normal nefeste birbirine yakın plevra yüzeylerinin kaymasını göster. Tek taraflı basit pnömotoraks görünümünde hava visseral ve pariyetal yüzeyler arasına girsin. Akciğer kenarı göğüs duvarından ayrılıp içeri çekilirken dış duvar yerinde kalsın. Son kareye yaklaşıp bir nefes daha izlet.

**Etiketsiz kabul.** İzleyici havanın biriktiği aralığı ve geri çekilen akciğer kenarını iki ayrı konum olarak gösterebilmeli. Basit pnömotoraks sahnesinde tansiyon pnömotoraksına özgü ileri basınç etkilerini ekleme. [NHLBI · Plevral hastalıklar](https://www.nhlbi.nih.gov/health/pleural-disorders/types)

### 05 · Pulmoner emboli — `pulmonary-embolism`

**Sahnenin sorusu.** Hava bir alveole ulaşırken yanındaki damar yatağından neden daha az kan geçebilir? Dolaşım atlasındaki DVT vakasını tamamlayan bir segmental pulmoner arter tıkanıklığı üret. Aynı olayın akciğerdeki sonucuna odaklan.

**Yapılar.** *Ventriculus dexter* (sağ karıncık), *truncus pulmonalis* (akciğer atardamarı gövdesi), segmental pulmoner arter, eşlik eden bronş ve alveoler kapillerler.

**Çekim.** Pıhtı parçasını sağ karıncıktan pulmoner gövdeye ve daha dar bir dala kadar izle. Takıldığı çatalda kamerayı sabitle. Yan kesitte tuttuğun alveol grubuna hava girişi sürsün. Tıkalı kesitin distalinde damar parçacıklarının geçişi azalsın veya seçilen tam tıkanma örneğinde o daldan dururken komşu dalda sürsün.

**Etiketsiz kabul.** İzleyici önce pıhtının oturduğu arter dalını, ardından açık kalan hava yolunu izleyebilmeli. Tek bir dal tıkanınca tüm akciğeri soluksuz ya da hemen infarkta uğramış gösterme. [NHLBI · Pulmoner emboli](https://www.nhlbi.nih.gov/health/pulmonary-embolism)

## Sindirim sistemi

### 06 · Gastroözofageal reflü hastalığı (GÖRH) — `gerd`

**Sahnenin sorusu.** Yutma sırasında aşağı giden içerik, hangi anda yukarı dönebiliyor? Distal özofagus, diyafram geçişi ve mide girişini tek bir eğik uzun eksende göster.

**Yapılar.** *Oesophagus* (yemek borusu), *hiatus oesophageus* (diyaframdaki özofagus açıklığı), *cardia* (mide girişi), alt özofagus sfinkteri ve diyafram krusları.

**Çekim.** Sağlıklı yutmada bir lokmayı peristaltik dalgayla aşağı taşı. Sfinkter bölgesi gevşesin ve geçişten sonra yeniden tonus kazansın. Reflü görünümünde ayrı bir anda bariyerin geçici olarak gevşemesini ve bir miktar mide içeriğinin yukarı geçişini göster. Aynı içerik izini özofagusun temizleyici kasılmasıyla tekrar aşağı takip et. Sfinkteri çevresel bir kas ve basınç bölgesi olarak kur.

**Etiketsiz kabul.** İki yöndeki hareket farklı anlarda okunabilmeli. Dönüşün başlangıç noktası mide girişinde kalmalı. Mukoza etkilenmesini ayrı bir görünümde aç ve görülebilir erozyonu her hastada zorunlu kılma. [NIDDK · Reflü mekanizması](https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/symptoms-causes)

### 07 · Gastrit ve peptik ülser — `gastritis-ulcer`

**Sahnenin sorusu.** Yüzeydeki inflamasyonla derine inen ülserin sınırı nerede? Aynı pakette iki bağımsız inceleme sun. Gastrit için gastrik antrumu, ülser için mide veya duodenum bulbusunda seçilmiş bir odağı kullan.

**Yapılar.** *Antrum pyloricum* (mide antrumu), *duodenum* (onikiparmak bağırsağı), *tunica mucosa* (mukoza), *lamina muscularis mucosae* (mukozanın kas tabakası), *tela submucosa* (submukoza).

**Çekim.** Mukoza yüzeyinden başlayıp aynı noktayı duvar tabakaları boyunca kes. Gastrit örneğinde büyütme ile iltihap hücrelerini ve örnek mukozal değişikliği aç. Ülser görünümünde yüzeyden başlayan defekti mukozanın kas tabakasının ötesine kadar takip et. Duodenum seçildiğinde komşu pilor görünür kalsın.

**Etiketsiz kabul.** Kesit döndürüldüğünde izleyici doku kaybının derinliğini gösterebilmeli. Gastrit ve ülser arasında otomatik bir ilerleme animasyonu kurma. [NIDDK · Gastrit](https://www.niddk.nih.gov/health-information/digestive-diseases/gastritis-gastropathy/definition-facts) · [NIDDK · Peptik ülser](https://www.niddk.nih.gov/health-information/digestive-diseases/peptic-ulcers-stomach-ulcers/definition-facts)

### 08 · Safra taşı ve safra yolu tıkanıklığı — `gallstones`

**Sahnenin sorusu.** Taşın durduğu yer değiştiğinde hangi yol açık kalır? Karaciğer altındaki keseyi ve dallanan safra yollarını bir ağaç gibi izlenebilir kur. Kese içinde serbest taş, sistik kanal ve koledok için ayrı durumlar sun.

**Yapılar.** *Vesica biliaris* (safra kesesi), *ductus cysticus* (sistik kanal), *ductus hepaticus communis* (ortak hepatik kanal), *ductus choledochus* (koledok), *duodenum* (onikiparmak bağırsağı).

**Çekim.** Önce karaciğerden gelen akımı duodenuma kadar izle. Kese içindeki taşın kanalları açık bırakabildiğini göster. Ardından sistik kanala takılan taşta kesenin boşalamamasını ve karaciğerden gelen yolun açıklığını karşılaştır. Koledok sahnesinde taşı birleşmenin altına yerleştir. Safranın duodenuma geçişi azalırken üstteki kanalları aynı kesitte tut.

**Etiketsiz kabul.** Hastalık adı kapalıyken izleyici üç konumun en az ikisinde hangi yolun açık kaldığını parmağıyla izleyebilmeli. [NIDDK · Safra taşı ve kanallar](https://www.niddk.nih.gov/health-information/digestive-diseases/gallstones/definition-facts)

### 09 · Karaciğer yağlanması (hepatosteatoz) — `fatty-liver`

**Sahnenin sorusu.** Yağ, karaciğerin hangi bölümünde birikir? Metabolik işlev bozukluğuyla ilişkili steatotik karaciğer hastalığındaki basit steatozu örnekle. Genel organ görünümünden bir karaciğer lobülüne, ardından aynı lobüldeki hepatosite yaklaş.

**Yapılar.** *Hepar* (karaciğer), *lobulus hepatis* (karaciğer lobülü), *hepatocytus* (karaciğer hücresi), sinüzoid ve hücre çekirdeği.

**Çekim.** Her iki tarafta eş ölçekte hepatosit dizileri ve aralarından geçen sinüzoidler görülsün. Hastalıklı örnekte lipid damlacıkları hücre içinde büyüsün. Makroveziküler örnekte büyük damlanın çekirdeği yana itmesini bir kesitte dondur. Kamera geri çıkarken büyütülen hücrenin lobüldeki yerini işaretle.

**Etiketsiz kabul.** İzleyici yağ damlasını hücre sınırı içinde gösterebilmeli. Basit steatoza otomatik fibrozis, damar tıkanması veya ölçülmüş perfüzyon kaybı ekleme. Yağlanmanın nedeni görüntüden tek başına çıkarılamaz. [NIDDK · Karaciğer yağlanması](https://www.niddk.nih.gov/health-information/liver-disease/nafld-nash/definition-facts) · [AASLD · MASLD adlandırması](https://www.aasld.org/new-masld-nomenclature)

### 10 · İrritabl bağırsak sendromu (İBS) — `ibs`

**Sahnenin sorusu.** Açık bir bağırsak lümenindeki hareket ve algı nasıl değişebilir? Kolonda dış görünümü ve duvar bütünlüğünü iki örnekte de koru. Bu sahne, bağırsak–beyin etkileşimini anlatan kavramsal bir örnektir.

**Yapılar.** *Colon* (kalın bağırsak), *lumen* (iç boşluk), *tunica muscularis* (kas tabakası), enterik sinir ağı ve duyusal iletim yolu.

**Çekim.** Eşit hacimli bir içerik paketini açık iki segmente yerleştir. Seçilmiş bir alt tip için ilerleme örüntüsünü karşılaştır. Duyu görünümünde iki duvarı benzer derecede ger, hasta örnekte algılanan rahatsızlığı ayrı bir şematik duyu yolu üzerinden göster. Kullanıcı hareket ve duyu sahnelerini bağımsız inceleyebilsin.

**Etiketsiz kabul.** İçerik lümenden geçebilmeli. Yapısal bir tıkaç, ülser veya zorunlu genişleme görünmemeli. Modelden bir hastanın ağrı şiddeti ya da İBS tanısı hesaplanmamalı. [NIDDK · İrritabl bağırsak sendromu](https://www.niddk.nih.gov/health-information/digestive-diseases/irritable-bowel-syndrome/definition-facts)

### 11 · Bağırsak tıkanıklığı ve paralitik ileus — `bowel-obstruction`

**Sahnenin sorusu.** İçerik belirli bir noktada mı takılıyor, yoksa ileri taşıyan kasılmalar mı azalmış? İnce bağırsakta sağlıklı geçiş, mekanik tıkanıklık ve paralitik ileus görünümleri sun.

**Yapılar.** *Intestinum tenue* (ince bağırsak), *mesenterium* (bağırsak askısı), lümen, proksimal ve distal bağırsak ansları.

**Çekim.** Sağlıklı dalganın içeriği ileri taşıdığını göster. Mekanik örnekte ameliyat sonrası bir yapışıklık bandı ansı dışarıdan büksün. Sabit tıkanma noktasının öncesinde sıvı ve gaz birikmesini ayrı bir zaman geçişiyle göster. Ardındaki daha dar bağırsağın yönü kadrajda kalsın. Paralitik ileusta bandı kaldır. Organize ilerletici hareketi daha yaygın biçimde azalt ve tek bir geçiş noktası oluşturmadan içeriğin bekleyişini göster.

**Etiketsiz kabul.** İzleyici ilk sahnede mekanik engeli işaretleyebilmeli, ikinci sahnede birkaç farklı segmentte azalan hareketi gösterebilmeli. [NIDDK · Yapışıklık ve tıkanma](https://www.niddk.nih.gov/health-information/digestive-diseases/abdominal-adhesions) · [MedlinePlus · Mekanik tıkanma ve ileus](https://medlineplus.gov/ency/article/000260.htm)

## Boşaltım (üriner) sistemi

### 12 · Böbrek taşı ve üreter tıkanıklığı — `kidney-stone`

**Sahnenin sorusu.** Taş hangi konuma geldiğinde idrarın geçişini engelliyor ve neresi genişliyor? Tek böbreği, aynı taraftaki üreteri ve mesaneyi içeren bir model üret. Taşın kalikste serbest bulunduğu durum ile üretere ilerleyip takıldığı durumu seçilebilir yap.

**Yapılar.** *Ren* (böbrek), *calices renales* (böbrek kaliksleri), *pelvis renalis* (böbrek havuzcuğu), *ureter* (üreter), *vesica urinaria* (mesane).

**Çekim.** Koronal böbrek kesitinde idrarı kaliksten havuzcuğa, sonra üreterden mesaneye doğru izle. Taşı dar bir noktada sabitle. Yeni oluşan idrar engelin üstünde birikirken kaliks ve havuzcuğun giderek genişlediğini göster. Distaldeki üreteri ve karşı böbrekten mesaneye süren akışı kadrajda tut. Hareket evresiyle zamanla gelişen genişlemeyi ayrı ayrı kontrol ettir.

**Etiketsiz kabul.** İzleyici taşın yerini, engelin yukarısındaki genişlemeyi ve idrarın normal yönünü gösterebilmeli. Kalikste duran her taşta hidronefroz oluşmamalı. [NIDDK · Böbrek taşları](https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-stones/definition-facts)

### 13 · İdrar yolu enfeksiyonu (sistit ve piyelonefrit) — `uti`

**Sahnenin sorusu.** Mesanede sınırlı enfeksiyon ile böbreğe ulaşmış enfeksiyonun odakları nasıl ayrılır? Alt ve üst üriner sistemi bir bütün olarak kur. Başlangıç ekranında iki bağımsız vaka seçimi olsun.

**Yapılar.** *Urethra* (üretra), *vesica urinaria* (mesane), *ureter* (üreter), *pelvis renalis* (böbrek havuzcuğu) ve böbrek parankimi.

**Çekim.** Sistit görünümünde üretradan mesaneye doğru şematik yükselişi izle, kamera mesane mukozası ve duvarındaki inflamasyonda dursun. Piyelonefrit görünümünde olası asendan yolu tek üreter boyunca izlet. Böbrek kesitinde havuzcuk ve parankim tutulumuna geç. İdrarın normalde ters yönde, böbrekten mesaneye aktığını ayrı bir parçacık şekliyle koru.

**Etiketsiz kabul.** İzleyici alt ve üst enfeksiyon görünümlerinde iki farklı doku odağını seçebilmeli. Sistit sahnesi kendi son karesinde kalmalı. Üst sistem tutulumu ayrı bir seçimle başlamalı. [NIDDK · Mesane enfeksiyonu](https://www.niddk.nih.gov/health-information/urologic-diseases/bladder-infection-uti-in-adults/definition-facts) · [NIDDK · Piyelonefrit](https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-infection-pyelonephritis/definition-facts)

### 14 · Kronik böbrek hastalığı ve nefron kaybı — `chronic-kidney-disease`

**Sahnenin sorusu.** Bir nefronda süzüntünün oluştuğu yer ile böbreğin toplam süzme kapasitesi nasıl ilişkilidir? İleri skarlaşmanın görüldüğü örnek bir kronik böbrek hastalığı kesiti hazırla. Organ boyutunun korunabildiği başka nedenler de vardır.

**Yapılar.** *Cortex renalis* (böbrek korteksi), *glomerulus* (kapiller yumak), *capsula glomeruli* (glomerül kapsülü), proksimal tübül ve peritübüler kılcal damarlar.

**Çekim.** Bir sağlam glomerülde kanın kılcal damardan geçmesini ve küçük çözünenlerin suyla kapsül boşluğuna süzülmesini göster. Kan hücreleri damar içinde kalsın. Komşu sklerotik glomerülde açık kapiller yüzey ve süzüntü oluşumu azalsın. Geniş açıya geri çıkıp iş gören ve skarlaşmış nefronları aynı korteks alanında göster. Aylar veya yıllar süren kaybı ayrı bir evre seçimiyle aç.

**Etiketsiz kabul.** İzleyici damar içindeki yol ile tübüle giden süzüntüyü ayırabilmeli. Her nefronun aynı anda durduğunu veya kanın kirlilikle renk değiştirdiğini gösterme. GFR sayısının klinik hesap gerektirdiğini model notunda belirt. [NIDDK · Kronik böbrek hastalığı](https://www.niddk.nih.gov/health-information/kidney-disease/chronic-kidney-disease-ckd/what-is-chronic-kidney-disease)

### 15 · Polikistik böbrek hastalığı — `polycystic-kidney`

**Sahnenin sorusu.** Organ büyüdüğü halde iş gören parankim neden azalabilir? Otozomal dominant polikistik böbrek hastalığı örneğini seç. Sağlıklı ve hastalıklı böbreğe aynı dünya ölçeği uygula. Boyut farkı korunurken renal hiluslar karşılaştırılabilsin.

**Yapılar.** *Capsula fibrosa renis* (böbreğin fibröz kapsülü), *cortex renalis* (korteks), *medulla renalis* (medulla), *pelvis renalis* (böbrek havuzcuğu), kist duvarı ve kistler arasındaki parankim.

**Çekim.** Dış konturdan koronal kesite gir. Farklı büyüklüklerdeki sıvı dolu kistler hem yüzeyde hem derinde yer alsın. Seçilen bir kisti geçmiş–ileri evre geçişinde büyütürken komşu dokunun yer değiştirmesini göster. Kesiti kaydırınca diğer kistlerin ayrı hacimler olduğu seçilsin. Havuzcuğu üretere kadar izlenebilir bırak.

**Etiketsiz kabul.** İzleyici birkaç ayrı kisti ve aralarında kalan dokuyu gösterebilmeli. Tek bir kesedeki idrar birikimi veya taş tıkanması izlenimi oluşmamalı. [NIDDK · Polikistik böbrek hastalığı](https://www.niddk.nih.gov/health-information/kidney-disease/polycystic-kidney-disease)

### 16 · Vezikoüreteral reflü — `vesicoureteral-reflux`

**Sahnenin sorusu.** Mesane basıncı artınca aynı birleşme yeri idrarı ne zaman geriye kaçırır? İki üreter ağzını ve üretrayı tek mesane modelinde tut. Primer reflü için kısa intramural tünel örneğini seç.

**Yapılar.** *Ureter* (üreter), *ostium ureteris* (üreter ağzı), *trigonum vesicae* (mesane üçgeni), *musculus detrusor vesicae* (mesane kası) ve *urethra* (üretra).

**Çekim.** Üreterin mesane duvarı içindeki eğik seyrini yandan aç. Sağlıklı tarafta dolumdan işemeye geçerken bu segmentin basıyla kapanışını göster. Diğer tarafta kısa tünel geri akımı yeterince sınırlayamasın. Mesane kasılırken bir parçacık üretraya, diğer parçacık etkilenen üretere ilerlesin. Hafif örnekte iz üreterde bitsin. Üst sisteme ulaşan örneği ayrı bir durum olarak aç.

**Etiketsiz kabul.** İki çıkış parmakla takip edilebilmeli ve geri akımın başlangıcı mesane olmalı. Antireflü mekanizmasını duvar içindeki tünelle göster. Kalp kapağı biçiminde yaprakçık ekleme. [NIDDK · Vezikoüreteral reflü](https://www.niddk.nih.gov/health-information/urologic-diseases/hydronephrosis-newborns/vesicoureteral-reflux)

## Sinir sistemi

### 17 · Epilepsi (fokal nöbet örneği) — `epilepsy`

**Sahnenin sorusu.** Fokal bir nöbette ilk etkinleşen ağ nerede ve etkinlik hangi bağlantılarla yayılıyor? Örnek bir temporal korteks ağı seç. Sulkusları ve iki hemisferi yön bulmak için koru. Sağlıklı örnekte de nöronların etkin olduğu görülsün.

**Yapılar.** *Cortex cerebri* (beyin kabuğu), *lobus temporalis* (temporal lob), kortikal nöron toplulukları ve bağlantıları.

**Çekim.** Başlangıçta küçük toplulukların farklı zamanlarda etkinleşmesini göster. Fokal olayda sınırlı bir topluluğun aşırı eşzamanlı etkinliğe geçişini yavaş, sürekli bir yüzey iziyle canlandır. Bağlantılı bir bölgeyi sonradan öne çıkar. “Fokal kalış” ve “daha geniş ağa yayılım” ayrı seçimler olsun. EEG kullanılırsa aynı zamana hizalanmış temsili kayıt olarak sun. Yerleşim ve dalga biçimi her nöbette aynı olmaz.

**Etiketsiz kabul.** İlk kareyle yayılım karesi yan yana getirildiğinde başlangıç odağı ve yayılma yönü seçilebilmeli. Stroboskop, ani parlaklık patlamaları veya hızlı kontrast değişimleri kullanma. Tek bir nöbet örneğinin epilepsi tanısı koymadığını teslim notuna yaz. [NINDS · Epilepsi ve nöbetler](https://www.ninds.nih.gov/sites/default/files/2025-05/epilepsy-and-seizures.pdf) · [ILAE · Nöbet sınıflaması](https://www.ilae.org/guidelines/definition-and-classification/updated-classification-of-epileptic-seizures-2025)

### 18 · Multipl skleroz — `multiple-sclerosis`

**Sahnenin sorusu.** Merkezî sinir sistemindeki bir miyelin hasarı iletim zamanını nerede değiştirir? Beyin beyaz cevherinde veya servikal omurilikte bir lezyonu işaretle. Kamera buradan aynı yolu oluşturan akson demetine ve tek aksona geçsin.

**Yapılar.** *Substantia alba* (beyaz cevher), *medulla spinalis* (omurilik), akson, miyelin kılıfı, oligodendrosit ve Ranvier düğümü.

**Çekim.** Sağlıklı akson ile seçilmiş demiyelinize örneğin mesafesi eşit olsun. İkisine aynı anda uyarı gönder. Sağlıklı örnekte ardışık düğümlerde etkinleşmeyi, hastalıklı örnekte miyelin kaybının bulunduğu segmentte gecikmeyi göster. Daha ağır iletim bloğunu ayrı bir seçenek yap. Zamanı iki uçtaki varış işaretleriyle karşılaştır.

**Etiketsiz kabul.** İmpuls katmanı kapalıyken izleyici kılıf hasarının yerini gösterebilmeli. Açıldığında gecikme aynı noktada ortaya çıkmalı. Omurilik köküne mekanik bası veya periferik sinir lezyonu ekleme. [NINDS · Multipl skleroz](https://www.ninds.nih.gov/sites/default/files/2025-05/multiple-sclerosis-hope-through-research.pdf)

### 19 · Parkinson hastalığı — `parkinson`

**Sahnenin sorusu.** Orta beyindeki hücre kaybı striatuma giden dopaminerjik girdiyi nasıl değiştiriyor? Bir hemisferdeki nigrostriatal yolu yakın planda göster. Korteks, orta beyin ve striatumu bulduracak yarı saydam bir koronal referans kullan.

**Yapılar.** *Mesencephalon* (orta beyin), *substantia nigra pars compacta* (kara cevherin kompakt kısmı), *striatum* (çizgili cisim), *putamen* ve nigrostriatal akson uçları.

**Çekim.** Sağlıklı durumda kaynak hücreden striatumdaki sinir ucuna ilerle ve terminalden şematik dopamin salınımını göster. Hastalıklı durumda aynı kesitte bazı hücreler ve terminaller kaybolsun. Kalan bağlantılardan salınım görülsün. İsteğe bağlı bir yan görünümde tekrarlayan parmak hareketlerinin küçülmesini ve yavaşlamasını örnekle. Uzun dönemdeki hücre kaybını el hareketinin zaman ölçeğinden ayır.

**Etiketsiz kabul.** İzleyici hem kaynağı hem hedefi gösterebilmeli. Sinaptik salınımı doğrudan ele uçan parçacıklarla bağlama. Hareket sonucunu bir motor ağın temsili olarak sun. Tremorun her hastada bulunması gerekmez. [NINDS · Parkinson hastalığı](https://www.ninds.nih.gov/sites/default/files/2025-05/parkinsons-disease-hope-through-research.pdf)

### 20 · Disk hernisine bağlı radikülopati (bel ve boyun örnekleri) — `radiculopathy`

**Sahnenin sorusu.** Diskin taşan bölümü hangi sinir köküyle karşılaşıyor ve yakınma hangi ekstremitede hissedilebilir? Aynı pakette lomber ve servikal bölgeyi ayrı başlangıç seçenekleri yap. Her biri için sagittal yer bulma ve aksiyel yakın plan sağla.

**Yapılar.** *Discus intervertebralis* (omurlar arası disk), *anulus fibrosus* (fibröz halka), *nucleus pulposus* (jelatinöz çekirdek), spinal sinir kökü ve *foramen intervertebrale* (omurlar arası delik).

**Çekim.** Bel örneğinde L4–L5 düzeyinde tek taraflı parasantral disk hernisinin aşağı doğru seyreden L5 köküyle ilişkisini göster. Yakınma dağılımını dış bacak ve ayak sırtında temsili bir alan olarak aç. Boyun örneğinde C5–C6 düzeyindeki foraminal herniyi C6 köküyle eşleştir. Başparmak ve önkolun radyal tarafını olası dağılım olarak göster. Kök ve disk karşılaştırmada aynı kemik referanslarına otursun. Deri dağılımları kişiler arasında örtüşebilir.

**Etiketsiz kabul.** İzleyici iki kesitte de taşan diskle etkilenen kökün temasını gösterebilmeli. Boyun örneğinde kol, bel örneğinde bacak vurgulansın. Bası noktasından deriye akan sıvı veya fiziksel ateş efekti kullanma. [AAOS · Lomber disk hernisi](https://orthoinfo.aaos.org/en/diseases--conditions/herniated-disk-in-the-lower-back/) · [AAOS · Servikal radikülopati](https://orthoinfo.aaos.org/en/diseases--conditions/cervical-radiculopathy-pinched-nerve/)
