# Amfizem — asinüs kesiti

**Daha geniş bir hava boşluğu nasıl daha az gaz değişim yüzeyi sunar?** Aynı büyütmedeki iki örnekte önce komşu alveolleri ayıran duvarları izleyin. Bir bölme kaybolduğunda iki küçük boşluk birleşir ve o bölmenin iki yüzü de gaz değişim alanından çıkar. Ardından nefes verme evresinde küçük hava yolunun açıklığını ve içeride kalan gazı karşılaştırın.

## Anatomik dayanak ve varsayımlar

Respiratuvar bronşiyol, alveol kanalı ve alveoller arası bölmeler bir asinüsün kesitinde gösterilir. Amfizem örneğinde septal kayıp ve küçük hava yoluna çevre dokudan gelen elastik desteğin azalması birlikte ele alınır. Ekspirasyonda geri çekilme zayıflar, hava yolu daha erken daralır ve gazın bir bölümü daha geniş boşluklarda kalır. Sağlıklı referans aynı ölçektedir. Sağlıklı akciğerde de nefes verme sonunda gaz vardır. [NHLBI, KOAH ve amfizem](https://www.nhlbi.nih.gov/health/copd)

Model kronik yapısal değişimi öğretim için hızlandırır. Ayrı soluk döngüsünde kazanılmış septal kayıp kalıcıdır. Seçilen alan örnek bir asinüstür. Belirli bir lob dağılımı veya bütün KOAH alt tipleri için çıkarım yapılamaz. Duvar renkleri ve gaz izleri temsilidir. Görüntü partikül sayısından hacim, gaz değişim hızı veya oksijen satürasyonu hesaplamak için kalibre edilmemiştir.

## Entegrasyon

Kimlik `emphysema`. [Model girişi](./index.html) Vite üzerinden, `models/emphysema/index.html?inline=1` ise aynı kaynaktaki hologram alanında açılır. Üretim derlemesinde göreli varlık yolları kullanılır. [Tipli R3F bileşeni](../../src/models/emphysema/EmphysemaModel.tsx) iki örnek için aynı kamera ve dış saati kabul eden görüntüleyicide kullanılır. `variant` örneği, `detail` büyütmeyi, `damage` kronik değişimi, `phase` ise soluğun içindeki anı seçer.

## Kaynak ve lisans

[Karşılaştırma](./media/comparison.png) · [Sağlıklı](./media/healthy.png) · [Amfizem](./media/emphysema.png) · [Sessiz MP4](./media/silent.mp4) · [Kabul tutanağı](./kabul.md)

Hologram alanında açılış, asinüs düzeyinde alveol bölmelerinin kaybını gösterir. Azaltılmış hareket tercihinde doku değişiminin son karesi sabit kalır. Çevrimdışı görüntüleyici için derlemeden sonra `node scripts/package-emphysema.mjs` çalıştırın.

Girişte göğüs içindeki akciğerler ve büyütülecek alanın kesit düzlemi görülür. **Akciğer / Asinüs** düğmeleri ölçeği değiştirir. **Uzun dönem** seçeneği altı saniyelik doku değişiminin sonunda durur. **Soluk** seçeneğinde dört saniyelik çevrimin ilk yarısı inspirasyon, ikinci yarısı ekspirasyondur. **Oynat / Duraklat**, **Evre** kaydırıcısı ve **Yeniden başlat** zamanı yönetir. Etiketler ve gaz izleri ayrı ayrı açılabilir. Sürükleyerek döndürün, tekerlek veya yakınlaştırma düğmeleriyle büyütmeyi değiştirin.

### Atıf ve dağıtım

Geometri ve materyaller model kodundan üretilir. Görüntüler ve sessiz kayıt bu sahnenin tarayıcı çıktılarıdır. Dış kaynağın metni, çizimi veya hasta görüntüsü dağıtıma eklenmemiştir. Proje için ayrıca bir yeniden kullanım lisansı belirtilmemiştir. Dışarıya yeniden dağıtımda proje hak sahibinin lisans koşulları geçerlidir. Bağımlılık ve yazı tipi bildirimleri üretim paketinde yer alır.
