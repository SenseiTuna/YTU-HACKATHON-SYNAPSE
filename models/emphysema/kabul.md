# Etiketsiz tarayıcı provası

## Tekrar çalıştırma

Model dalının kökünde Node, proje bağımlılıkları, Playwright Chromium ve libx264 destekli FFmpeg ile aşağıdaki komutları çalıştırın. Sistem Chrome’u için `PLAYWRIGHT_CHROMIUM_EXECUTABLE`, FFmpeg PATH dışında ise `FFMPEG_PATH` değişkenine yürütülebilir dosyanın tam yolunu verin.

```sh
npm ci
npx playwright install chromium
node scripts/package-emphysema.mjs
node scripts/emphysema-capture.mjs
npm test
npm run build
```

Betik gerçek tarayıcıda eşlenmiş panelleri açar. Son ekspirasyon karesinden iki PNG ve karşılaştırma oluşturur. Klip, akciğerden örnek asinüse yaklaşır. 4–10 saniye arasında bölme kaybı ilerler. 10–14 saniye arasında tek soluk tamamlanır. 14–16 saniye arasında son durum sabit kalır. Masaüstü görünümü 1160 × 660, telefon görünümü 390 × 844 CSS pikseldir. Etiketleri ve gaz izlerini açma/kapatma, evre seçimi ve son evreden yeniden başlatma sınanır. Üretilen MP4 tarayıcıda oynatılarak ses ve görüntü izi denetlenir.

## Görsel düzeltme

İlk karşılaştırmada düz kesilmiş bölmeler önden bakıldığında ince çubuklar gibi görünüyordu. Bölmelere eğrilik verildi, her alveolün tabanı ayrı bir çukur olarak işlendi ve bölme kaybıyla bu çukurlar birleştirildi. Nefes verme sonunda kalan gaz izleri genişlemiş boşluk içine dağıtıldı. Bu sürümden yeni kayıt alındı.

## Bağımsız inceleyicinin gözlemi

Vaka adını veya mekanizma tarifini almayan bir yapay zekâ inceleyicisi, son MP4’ün nötr adlı ve SHA-256 özeti aynı olan kopyasından ilk ve son kare dahil sekiz kareyi çözdü. Kendi sözleriyle:

> Başta iki panelde de akciğerleri, soluk borusunu ve iki yana ayrılan bronşları görüyorum. Ekranın solundaki bronş dalı bir halkayla işaretleniyor. Ardından iki panel de üstte bir tüpe bağlı, iç yüzeyi kıvrımlı mor bir keseyi yakından gösteriyor.
>
> Solda tüp geniş kalıyor ve kesenin iç kıvrımları seçiliyor. Sağda kese genişlerken özellikle alt ve yan kıvrımlar silikleşiyor. Üstteki tüp bir süre genişlese de sonunda ince bir kanal gibi görünüyor. Açık sarı noktaların hareketini en net solda izleyebildim. Kesenin ortasında toplanıp tüpten yukarı çıkıyorlar. Sağda da birkaç nokta yukarı ilerliyor, ancak son karede çok sayıda nokta kesenin içinde dağınık halde kalıyor. Solda son karede nokta göremiyorum. Noktaların neyi temsil ettiği görüntüden tek başına anlaşılmıyor.

İnceleyici bölme yüzeyinin azalmasını ve içeride kalan izleri birbirinden ayrı tarif etti. İzlerin gaz olduğunu kendiliğinden adlandırmadı. Teknik kabulde 240 karelik MP4 için bir video izi ve sıfır ses izi bulundu. Masaüstü ve telefon evre/yeniden başlatma kontrolleri, gömülü çift sahne kontrolü, 27 proje testi ve üretim derlemesi geçti.
