# Vitruvian 3B referans kütüphanesi

[27 bölgeyi aç, kaynak sınırlamalarını ve altı grubun denetim raporlarını incele](denetim/README.md)

## Bağlantı ve önizleme denetimi

Kaynakta bir kesinti varsa [ayrı bağlantı katmanındaki](../src/systems/connections/) örnekleri incele. Yön kılavuzunu ve uç kesitine dayalı yüzey tahminini ayrı etiketle. Uçları, ilgili yapı kimliklerini, uygun bakış yönünü, iki dilde açıklamayı ve dayanağı kaydet. Kaynak paketlerini bu eklerle değiştirme. [Altı bağlantıdaki ölçüm yöntemi](denetim/README.md) ve [otomatik geometri denetimi](../tests/anatomyConnections.test.ts) ortak karşılaştırma sağlar.

Bölge paketleri değiştiğinde bütünleştirme sırasında `node --experimental-strip-types scripts/pack-preview.mjs` çalıştır. Önizleme yalnızca yükleme süresince görünür. Sınama modunu her zaman özgün geometriyle kontrol et.

## Bütün üretim sohbetleri için ortak görev

İlk satırdaki paketi kendi çalışma ağacında hazırla. Önce bu belgeyi, ardından `src/systems/practicals.ts` içindeki kalp örneğini, kendi kaynak kataloglarını, `public/anatomy/credits.txt` dosyasını ve bölgenin tıbbi kaynaklarını incele. Her bulgunun hangi yapıyı desteklediğini kontrol et. Hallmark kullanırken Vitruvian'ın mevcut inceleme arayüzünü ve sahnesini koru.

| Paket | İlk hedef | Kaynak dosya |
|---|---|---|
| 01 | Erkek kalbi, kapak yaprakçıkları, koroner dolaşım | cardiac.ts |
| 02 | Solunum yolları ve akciğerlerin segmentleri | pulmonary.ts |
| 03 | Beyin ve duyu yolları, göz | neural.ts |
| 04 | Karaciğer, safra ve sindirim organları | visceral.ts |
| 05 | İdrar yolları, ayrı kadın ve erkek pelvisleri | pelvic.ts |
| 06 | Eklem, bağ, kemik ve kas ilişkileri | mobility.ts |

## Geometri

- Her bölge için tek referans kullan. `male/index.json` içindeki BodyParts3D ve `female/index.json` içindeki HRA kimlikleri farklı uzaylardadır. Aynı sahnede iki referansın parçalarını gelişigüzel birleştirme. Ek kemik ve bacak katmanlarının kökenini ayrıca belirt.
- Parça kimliklerini koru. Ön görünümde modelin solu ekranın sağında, +X anatomik sol, +Y üst, +Z ön yöndedir. Görüntüleyicinin kaynak dönüşümünü koru. Yerel koordinatları klinik bir uzunluk ölçümü gibi sunma.
- Sağlıklı geometri bir defa tanımlanır. Aynı referansta her kullanımda kaynağın aynı köşelerini ve üçgenlerini kullan. Sabit damar bağlantılarını, sağ ve sol yönleri, organların komşuluğunu farklı açılarda denetle. Eksik segmentleri çizerek tamamlanmış gibi gösterme. Yeterli kanıt yoksa parçayı dışarıda bırak ve raporla.
- Tüm sahneler ortak kamera, ışık, doku, kesit ve seçme altyapısını kullanır. İki ana referans ayrı kalır. Patolojide nötr genel manken kullanılır. Üremeye özel yapılar ilgili bölge içinde ayrı örnekler olarak açılır.
- Genel anatomik bilgi ve örnek modele ait varyasyonları ayır. Şematik renkler veya animasyonlar hastaya ait bilgi, klinik ölçüm ya da histolojik görüntü olarak sunulmaz. Geometri kaynağını, kapsamı, eksik yapıları ve uzman incelemesi gereken noktaları kayda geçir.

## Teslimat

Telefon ve tablet için her bölge tek başına, yerel paket üzerinden yüklenebilmeli. Mutlak sunucu adresi kullanma. Dokunmayla seçimi, iki parmakla yakınlaştırmayı, ekranı çevirmeyi ve dar ekrandaki etiketleri [mobil denetim yönergesine](denetim/MOBIL.md) göre kontrol et.

1. Yalnızca kendi `src/systems/library/<paket>.ts` dosyandaki varsayılan `Practical[]` dışa aktarımını doldur. Yardımcılar `./shared.ts` içinde. Her bölgeye benzersiz kısa bir kimlik, Türkçe ve İngilizce açıklama, en az iki doğrulanmış kaynak ver. Latince terimler, anatomik konum, işlev, ayırt edici soru her yapı için gereklidir. Bir yapı tıklanarak seçilebilmeli. Derindeki yapılar için `uncover` ve uygun bakış açısı kullan. Mevcut bölge kimliklerini yeniden kullanma.
2. `node --experimental-strip-types scripts/pack-practicals.mjs <bölge-kimlikleri>` ile yalnızca kendi paketlerini üret. Her bölge 550.000 baytın altında kalır. Gerekirse bölgeyi anlamlı alt bölümlere ayır. Tam çözünürlüğü ve kaynak kimliklerini koru.
3. `node --experimental-strip-types --test tests/practicals.test.ts` ile byte eşitliği, iki dilde benzersizlik, masaüstü ve telefonda gerçek seçilebilirlik kontrollerini çalıştır. Ardından `node node_modules/typescript/bin/tsc --noEmit` çalıştır.
4. `node --experimental-strip-types scripts/review-studies.mjs <bölge-kimlikleri>` ile 1440×900 ve 390×844 görüntüler üret. `.qa/anatomy-review` altındaki kareleri incele. Gerekirse düzeltip tekrarla. Kırpılma, ayrık yapılar, yanlış taraf, eksik bağlantı, etiket ve erişilemeyen hedefleri bildir.
5. Yalnızca kendi modülünü, ilgili `public/anatomy/study/*.bin` dosyalarını ve kısa `ATLAS-KAPSAMI/denetim/<paket>.md` raporunu kendi dalına kaydet. Ana uygulamaya birleştirme ve yayımlama. Son mesajda commit, çalışma ağacı, inceleme yolları, doğrulananlar ve açık sorunları yaz. Bu aşama mühendislik ve kaynak denetimidir. Klinik onay ayrı değerlendirilir.
