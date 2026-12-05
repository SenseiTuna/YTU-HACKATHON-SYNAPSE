# Multipl skleroz — miyelin kaybı iletimi nerede değiştirir?

[Atlas modeli](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/#atlas/organ/spinal-cord/multiple-sclerosis) · [Karşılaştırma görüntüsü](./media/comparison.png) · [Sessiz kayıt](./media/silent.mp4) · [Kabul provası](./kabul.md)

Servikal omuriliğin beyaz cevherindeki örnek alanı bulun. **Akson demeti** ve ardından **Tek akson** görünümüne geçin. İmpulsu kapatıp sağlıklı ve demiyelinize liflerin kılıflarını karşılaştırın. Düzenli aralıklardaki küçük Ranvier düğümleri her iki lifte de bulunur. Hasta örnekte daha uzun bir segmentte kılıf kaybı vardır; akson bu segment boyunca devam eder.

İmpulsu açıp iki eş uzunluktaki life aynı anda verilen uyarıyı izleyin. Sağlıklı lifte ardışık düğümler etkinleşir. **Gecikme** seçiminde fark, hasta lifteki açık segmentte ortaya çıkar. İki uçtaki varış işaretleri farklı zamanlarda yanar. **İletim bloğu** seçiminde uyarı hasarlı segmenti aşamaz ve hasta lifin uç işareti sönük kalır.

## Anatomik yorum ve zaman

Model, merkezî sinir sisteminde oligodendrositlerin oluşturduğu miyelin kılıfının odaksal kaybına bir örnektir. Organ, demet ve lif ayrı büyütmelerde gösterilir. Doku hasarı uyarı verilmeden önce mevcuttur. İletim bloğu aynı oynatmada ilerleyen bir hastalık evresi değil, ayrıca seçilen bir örnektir. Sekiz saniyelik saat, hızlı elektriksel olayı gözle karşılaştırmak için yavaşlatır. Gösterilen sürelerden hastaya ait iletim hızı veya lezyon şiddeti hesaplanamaz. [NINDS, Multiple Sclerosis: Hope Through Research](https://www.ninds.nih.gov/sites/default/files/2025-05/multiple-sclerosis-hope-through-research.pdf)

## Entegrasyon

Katalog kimliği `multiple-sclerosis`. [Vite girişi](./index.html) aynı kaynaktaki holograma `models/multiple-sclerosis/index.html?inline=1` ile yüklenir. Üretim varlıkları `/v2/` altında göreli yollardan çözülür. [Tipli R3F bileşeni](../../src/models/multiple-sclerosis/MultipleSclerosisModel.tsx) dış saatten model saniyesini alır. İki paneli karşılaştırırken aynı `time`, `detail` ve kamerayı verin.

```tsx
<MultipleSclerosisModel variant="ms" mode="delay" detail={2} time={5.5} impulses />
```

Bu karede sağlıklı eşin varış işareti yanmıştır ve geciken impuls hâlâ yoldadır. `variant="healthy"` sağlıklı eşi, `mode="block"` iletim bloğunu seçer. `detail` sırasıyla 0, 1 ve 2 olduğunda omurilik, demet ve tek akson gösterilir. `msFraming` hedef ve kadrajı, `msLabels` anatomik etiketleri ve yerel bağlantı noktalarını verir.

## Kaynak ve lisans

Geometri, materyaller ve hareket yerel koddan üretilir. Görüntüler ve sessiz kayıt modelin tarayıcı çıktılarıdır. Dış kaynaklar anatomi ve mekanizma referansıdır. Hasta verisi veya atlas görseli kullanılmamıştır. Yazı tipi ve bağımlılık lisansları pakette belirtilir. Proje için ayrıca bir açık dağıtım lisansı belirtilmemiştir; yeniden yayın proje hak sahibinin koşullarına tabidir.

## Açılış, kontroller ve kayıt

Model, iki servikal omurilik kesitini aynı açıdan ve duraklatılmış olarak açar. **Oynat**, omurilikten demete ve tek aksona yaklaşık iki saniyede yaklaşır. Sekiz saniyelik iletim gösteriminde sağlıklı uç 4,8. saniyede, gecikmeli uç 7,2. saniyede yanar. Blok örneğinde hasta uç sönük kalır. **Duraklat**, **Evre** ve **Yeniden başlat** ortak saati yönetir. **Etiketler** ve **İmpuls** bağımsız açılıp kapanır. **Omurilik**, **Akson demeti** ve **Tek akson** düğmeleriyle ölçeği seçin. Sürükleyerek döndürün. Fare tekerleğiyle veya **Yakınlaştır** ve **Uzaklaştır** düğmeleriyle kadrajı ayarlayın.

34 saniyelik sessiz kaydın ilk 6,6 saniyesinde üç ölçek görülür ve tek akson impuls kapalıyken incelenir. 6,6–19,6. saniyelerde gecikme örneği oynar. Sağlıklı ucun tek başına yanması ve ardından ikinci uca varış ayrı ayrı izlenebilir. İki uç söndükten sonra 21. saniyede blok örneğine ortak uyarı verilir. Son karede yalnızca sağlıklı lifin üst ucu yanar. Karşılaştırma görselinin satırları sırasıyla uyarı öncesini, yalnızca sağlıklı uca varıldığı anı ve blok örneğinin sonunu gösterir.
