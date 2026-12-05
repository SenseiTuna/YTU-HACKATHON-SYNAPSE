# Etiketsiz prova ve kabul

Bağımsız yapay zekâ inceleyicisi vaka adını, kaynak kodu ve beklenen mekanizmayı görmedi. İnceleyiciye 11 saniyelik sessiz WebM'nin kodlanmış video izinden zaman sırasıyla çözülen sekiz kare ve 390 × 844 telefon görüntüsü sunuldu. Değerlendirme bu görüntüler üzerinden yapıldı.

**Hücre yakın planı için inceleyicinin kendi sözleri**

> Hücre yakın planında iki örnek başlangıçta benzer: açık yeşil sınır, mor iç alan ve solda küçük mavi yuvarlak yapı. Değişim sağdaki örneğin hücre içinde başlıyor. Ortanın biraz sağında sarı yuvarlak bir birikim beliriyor, giderek büyüyor ve mavi yapıyı sola, hücre kenarına doğru itiyor. Birkaç küçük sarı küre de çevrede bulunuyor. Soldaki örnek aynı kalıyor.

**Telefon için gözlemi**

> Telefon görüntüsünde iki örnek üst üste. Hücrelerin dıştaki açık yeşil sınırlarını bütünüyle takip edebiliyorum; alt örnekte sarı kürenin ve sola itilmiş mavi yapının sınırları da seçiliyor. Sarı içeriğin tam olarak ne olduğu ve hücrenin kesin adı yalnız bu görsellerden belirlenemiyor.

İnceleyici organ üzerindeki altıgen işaretten lobüle, oradan halka içindeki hücreye geçildiğini ve dönüşte halkanın yine merkez sağındaki hücreyi gösterdiğini de tarif etti. Kabul ölçütü karşılandı: damlacık hücre sınırı içinde büyüdü, çekirdek çevreye doğru yer değiştirdi ve sinüzoidler hücre sıralarının arasında kaldı. Görsel prova birikimin kimyasal bileşimini veya hastalığın nedenini saptamaz.

## Çıktılar

[Sağlıklı hepatosit](saglikli.png) · [Makroveziküler steatoz](yaglanma.png) · [Aynı kadrajda karşılaştırma](karsilastirma.png) · [Telefon](telefon.png) · [Sessiz WebM](sessiz.webm)

[Yeniden üretim komutları ve anatomi kaynakları](../../src/models/fatty-liver/README.md). Kayıt 1200 × 680 piksel ve 12 kare/s'dir. Betik 132 kareyi geri çözer, büyümenin hastalıklı örnekle sınırlı kaldığını, hücrenin son evresinin tutulduğunu ve lobül görünümüne dönüldüğünü kontrol eder.

Üretim derlemesinde 1280 piksel genişlikte aynı kaynaklı `/v2/fatty-liver.html?inline=1` görünümünde oynatma, duraklatma, ölçek geçişleri, son evre, etiketler, kamera ve yeniden başlatma geçti. 390 piksel genişlikte azaltılmış hareket tercihinde elle evre ilerletme, son lobül ve yeniden başlatma geçti. Çevrimdışı HTML dış ağ isteği yapmadan çalıştı. Chrome kaydı sonuna kadar oynattı ve sıfır ses baytı çözdü. TypeScript, Vite ve Hallmark tarayıcı denetimleri tamamlandı.
