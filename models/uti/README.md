# İdrar yolu enfeksiyonu — iki bağımsız odak

[Çevrimdışı 3B modeli aç](./model.html) · [Karşılaştırma](./media/comparison.png) · [Sessiz MP4](./media/silent.mp4) · [Kabul tutanağı](./kabul.md)

[Sağlıklı örneğin iki kesiti](./media/healthy.png) · [Enfeksiyonlu örneğin iki kesiti](./media/uti.png) · [Telefon görünümü](./media/phone.png)

Başlangıçta iki böbrek, üreterler, mesane ve üretra birlikte görülür. **Sistit** seçiminde üretradan yükselen işaretleri mesane mukozasına kadar izleyin. Kamera duvardaki inflamasyon odağında durur. **Piyelonefrit** seçildiğinde ayrı bir olay başlar. Bu örnekte yol hastanın sol üreterini izler ve böbrek kesitinde havuzcuk ile komşu parankime ulaşır. Önden görünümde hastanın solu ekranın sağındadır.

Normal idrar akışı her iki örnekte böbrekten mesaneye doğrudur. Ters yönde ilerleyen, farklı biçimdeki işaretler olası asendan enfeksiyon yolunu temsil eder. Bu anlatım her sistitin böbreğe ilerlediği anlamına gelmez. [NIDDK, mesane enfeksiyonu](https://www.niddk.nih.gov/health-information/urologic-diseases/bladder-infection-uti-in-adults/definition-facts) · [NIDDK, böbrek enfeksiyonu](https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-infection-pyelonephritis/definition-facts)

## Zaman ve kontroller

Her vaka sekiz model saniyesine sıkıştırılmış bir anlatımdır. Gerçek yayılım hızı veya bir hastanın enfeksiyon süresi bu saatten hesaplanamaz. **Oynat / Duraklat**, **Evre** ve **Yeniden başlat** seçilen olayı kontrol eder. Son evre, yeni bir seçim yapılana kadar kadrajda kalır. **Genel görünüm** ile tüm sistemi, **Odağı izle** ile yerel kesiti inceleyin. Sürükleme ve tekerlek iki panelin açısını ve büyütmesini birlikte değiştirir. **Etiketler** ve **Akış izleri** ayrı katmanlardır.

## Entegrasyon ve malzeme

Kimlik `uti`. [Vite girişi](./index.html) holograma aynı kaynaktan `models/uti/index.html?inline=1` ile yüklenir. [UtiModel.tsx](../../src/models/uti/UtiModel.tsx) tipli React Three Fiber bileşenidir. İki panelde aynı kamera, zaman ve kesit kullanılır. Örneğin `site="cystitis"`, `variant="uti"`, `time={8}` ve `detail={1}` hasta örneğin mesane son karesini seçer.

Organlar, kesit yüzeyleri ve parçacıklar yerel model kodundan üretilmiştir. Kayıt ve PNG’ler bu sahnenin tarayıcı çıktılarıdır. Dış kaynaklar anatomik referanstır; atlas çizimleri ya da hasta görüntüleri pakete alınmamıştır. Yazı tipi ve bağımlılık bildirimleri paketle birlikte gelir. Bu model için ayrıca açık bir dağıtım lisansı belirtilmemiştir. Yeniden yayında proje hak sahibinin koşulları geçerlidir.
