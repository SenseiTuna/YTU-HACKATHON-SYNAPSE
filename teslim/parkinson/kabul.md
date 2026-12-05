# Parkinson modelinin kabul provası

[Atlas modeli](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/#atlas/organ/brain/parkinson) · [Sağlıklı ve Parkinson karşılaştırması](karsilastirma.png) · [Uçtaki salınım](salinim.png) · [Sessiz kayıt](sessiz.webm)

## Etiketsiz okuma

Her iki inceleyiciye de vaka adı ve beklenen mekanizma gizlendi. Gerçek Chromium kaydından sırayla çözülen kareler ile telefon görüntüleri nötr dosya adlarıyla verildi. İlk inceleyici bağlantı sayısındaki azalmayı ve uçların çevresindeki sarı tanecikleri gördü. Aksonun hangi ucundan hangi ucuna etkinlik gittiğini kesinleştiremedi. Beyaz uyarıya yerel yolun teğetini izleyen bir ok başı ve kısa bir iz eklendi. Kaynak hücrede çevrimin başlangıcı aydınlatıldı, yerel salınım tanecikleri büyütüldü ve kayıt yeniden üretildi.

İkinci bağımsız inceleyicinin son kayda ilişkin sözleri aşağıdadır.

> Saydam, iki yarıya ayrılmış bir beyin görünümü içinde iki bölgeyi bağlayan yeşil lifler görüyorum. Liflerin alt ucu küçük sarı/turuncu, kısa çıkıntılı yuvarlak gövdelerde; üst ucu soldaki büyük mavimsi oval alan üzerinde çatallanıp küçük yeşil düğmelerle bitiyor.
>
> Beyaz oklar lifler üzerinde alttan üste, mavimsi oval bölgedeki çatallı uçlara doğru ilerliyor. Ardından uçlara yakın sarı tanecikler beliriyor ve çevreye dağılıyor.
>
> Sol örnekte lif ve gövde sayısı korunuyor. Sağ örnekte zamanla bazı alt gövdeler, bunlara bağlı uzun lifler ve üstteki uçları birlikte kayboluyor; sonunda yalnız iki bağlantı kalıyor. Kalan iki lifte okların yukarı hareketi sürüyor.

İnceleyici hem kaynak hem hedefi yerinde gösterdi. Alttaki gövdeler orta beyindeki *substantia nigra pars compacta*, üstteki çatallı uçlar putamen içindeki terminal alanıdır. Etiketsiz karede çekirdeklerin adlarını ve taneciklerin kimyasal kimliğini çıkaramadığını belirtti. Telefonda hem bağlantı kaybını hem yerel salınım farkını gördü. Terminalin yakın planında hücre gövdeleri kadraj dışında kalıyor. Tüm yolu izlemek için “Sinir yolu” görünümü kullanılabilir. [Telefon · Tüm yol](telefon.png) · [Telefon · Terminal](telefon-salinim.png)

## Çalıştırılabilir denetimler

**Sonuç.** Masaüstü ve telefon boyutundaki atlas denetimleri, çevrimdışı çalıştırma, salınım karşılaştırması ve okların kaynak hücreden uzaklaştığını sınayan video denetimi geçti. Chromium sessiz kaydı sona kadar oynattığında çözülen ses verisi sıfır bayttı.

- `capture.mjs` çevrimdışı 3B modeli gerçek Chromium’da açar, etiketleri ve arayüzü gizler. Kaydın 180 karesini oynatıcının kendi zaman ve kamera işlevinden örnekler. Ayrı PNG’lerde iki örnek eşlenmiş kamera, kesit, ölçek ve uyarı evresinde çekilir. [Sağlıklı](saglikli.png) · [Parkinson](parkinson.png)
- `encode.py` 1200 × 720 piksel, saniyede 12 kare, 15 saniye süreli sessiz VP8 WebM üretir. Kayıt yeniden çözülerek her iki panelin çizildiği, kayıp evresinde sağlıklı panelin korunduğu, kalan uçlardan daha az sayıda salınım işareti çıktığı ve son karenin tutulduğu denetlenir. Piksel karşılaştırmaları görsel davranışı ölçer.
- `accept.mjs` üretim derlemesini `/v2/` altında sunar. 1280 × 844 masaüstü görünümünde oynatma, duraklatma, son evre, yeniden başlatma ve sessiz kayıttan 3B modele dönüş sınanır. 390 × 844 dokunmatik telefon emülasyonunda aynı atlas girişi açılır, azaltılmış hareketle son evreye elle ilerlenir ve model başa alınır. Çevrimdışı `model.html` dış ağ istekleri ve tarayıcı hataları açısından denetlenir.

Kör incelemede gösterilen WebM, atlasın derlenmiş kaydı ve teslim dosyası aynı SHA-256 değerine sahiptir (`091380717d831a1b91cbd098a443934089bccbae457908112590cfd627105723`). TypeScript denetimi ve Hallmark’ın beş ekran görünümündeki son taraması geçti. [Komutlar, zaman çizelgesi ve anatomi kaynakları](../../src/models/parkinson/README.md)
