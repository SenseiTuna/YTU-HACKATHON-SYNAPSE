# Nigrostriatal yolun 3B karşılaştırması

Model kimliği `parkinson`. Çevrimdışı model aşağıdaki paketleme komutuyla üretilebilir. [Geliştirme girişi](../../../parkinson.html) atlas içinde `./parkinson.html?inline=1` kullanır. Atlasın beyin bölümündeki göreli derleme yolu `/v2/#atlas/organ/brain/parkinson` biçimindedir.

## Anatomik kapsam

Orta beyindeki *substantia nigra pars compacta* dopaminerjik nöronları aynı taraftaki striatuma uzanır. Bu sahnede hedef olarak striatumun putamen bölümü seçildi. Koronal referans içinde izlenen yol, farklı ön-arka derinliklerde bulunan yapıları bir arada görünür kılan şematik bir 3B izdüşümdür. Kordower ve arkadaşları Parkinson hastalığında insan orta beynindeki nöronları ve postkomissüral putamendeki dopaminerjik lifleri inceledi. Model, bu kaynak–hedef ilişkisinin nitel bir temsilidir. [Kordower ve arkadaşları, *Brain*, 2013](https://pubmed.ncbi.nlm.nih.gov/23884810/)

Uyarı akson boyunca ilerler. Dopamin tanecikleri striatumdaki terminalin yakınında belirir. Uzun dönem kayıp ilerletildiğinde bazı kaynak hücreleri ve bağlantılı terminal alanları sahneden çekilir. Kalan uçlar etkinliğini sürdürür. Çizilen hücre sayıları, salınan tanecik sayıları ve hızlandırılmış süreler hasta ölçümü veya klinik ilerleme hızı ifade etmez. Eşzamanlı kayıp gösterimi, dejenerasyonun her hastada hangi uçtan başladığı konusunda bir varsayım içermez. Model sorusu beyin içindeki girdiyle sınırlı olduğundan isteğe bağlı el hareketi sahnesi kullanılmadı.

## Üretim ve kaynaklar

İlk kare iki örneği aynı koronal referansta ve aynı kamera uzaklığında açar. Önden bakışta izleyicinin solundaki yol hastanın sağ hemisferindedir. `Koronal görünüm`, `Sinir yolu` ve `Sinir ucu` ile ölçek seçilir. `Kaynak`, `İletim` ve `Salınım` bir uyarının evreleridir. `İmpuls evresi` sürgüsü ve `İmpulsu oynat` düğmesi, `Uzun dönem hücre kaybı` sürgüsünden bağımsızdır. `Etiketler` ve `Parçacıklar` kapatılabilir. Kamera sürükleme, tekerlek veya düğmelerle iki örneği birlikte döndürür ve yakınlaştırır.

`Oynat` ile başlayan 15 saniyelik anlatımın ilk 1,3 saniyesi koronal görünümdür. 1,3–4,5 saniyede kamera kaynak hücreye yaklaşır ve iletimi hedefe kadar izler. 4,5–6,7 saniyede uçtaki yerel salınım görülür. 6,7–10,1 saniyede uyarı başlangıç evresindeyken uzun dönem kayıp ilerler. 10,1–12,4 saniyede kalan bağlantılardan yeni bir uyarı geçer. 12,4–15 saniyede salınım yeniden görülür ve son kare tutulur. `Duraklat` ve `Yeniden başlat` anlatımı yönetir. Azaltılmış harekette Oynat düğmesi sıradaki evreye geçer. Tek başına impuls çevrimi 3,1 saniyedir.

### Yerel çalıştırma ve kabul

Node 22.12 veya üzeri, proje bağımlılıkları, Playwright Chromium ve Python için `opencv-python` kullanılır. Sistem Chrome’u seçmek için `PLAYWRIGHT_CHROMIUM_EXECUTABLE` ayarlanabilir. Komutlar model dalının depo kökünde çalıştırılır. Üretime dahil edilen sessiz WebM teslim paketindedir.

```sh
npm ci
node src/models/parkinson/package.mjs
node src/models/parkinson/capture.mjs
python src/models/parkinson/encode.py
npm run build
node src/models/parkinson/accept.mjs
```

Tarayıcıda geliştirme için `npm run dev` ile `parkinson.html` açılır. [3B bileşen](Model.tsx) ve [kamera, etiketler ve zaman çizelgesi](Preview.tsx) ayrı dosyalardadır. [Sessiz kayıt](../../../teslim/parkinson/sessiz.webm) ve [kabul sonuçları](../../../teslim/parkinson/kabul.md) birlikte teslim edilir.

Kör provayı tekrarlamak için `capture.mjs` ve `encode.py` öncesinde `PARKINSON_REVIEW_DIR` değişkenini boş, nötr adlı bir dizine ayarlayın. İnceleyiciye bu dizindeki `sequence.webm`, aynı kayıttan çözülen `v*.png` dizisi ve `10.png` ile `11.png` telefon görüntülerini gösterin. İnceleyici vaka adını görmeden başlangıç yerini, hedefi, hareket yönünü ve iki panel arasındaki sonucu kendi sözleriyle kaydetsin.

Beyin kabuğunun kıvrımlı yüzeyi Vitruvian atlasındaki geometriyi kullanır. Koronal kesit, kaynak hücreler, aksonlar, terminal dalları ve materyaller bu paket için kodla oluşturuldu. Dopaminin yerel salınım noktaları, striatal dopaminerjik aksonlarda tanımlanan özelleşmiş salınım bölgelerini şematik olarak gösterir. [Liu ve arkadaşları, *Cell*, 2018](https://pubmed.ncbi.nlm.nih.gov/29398114/) Karşılaştırma görselleri ve kayıt yerel tarayıcıda bu sahneden alındı. Dışarıdan beyin taraması, hasta verisi, fotoğraf veya video kullanılmadı. Paketlenmiş bağımlılıkların lisansları ve yerel yazı tipinin lisansı çevrimdışı girişin yanındadır.
