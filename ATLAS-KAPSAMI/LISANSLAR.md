# Vitruvian modelleri ve ticari kullanım

[Görev panosu](GOREVLER.md) · [Anatomi atıfları](../public/anatomy/credits.txt) · [Uygulama içindeki lisans bildirimi](../public/model-notices.txt)

**İncelenen ana anatomi lisansları ücretli uygulamaya ve aboneliğe izin veriyor.** Ekip, yazdığı yazılım ile ürettiği sahnelerdeki kendi katkıları üzerinde hak sahibi olabilir. Başka kurumların ürettiği temel geometri aynı lisans koşullarıyla başka geliştiriciler tarafından da kullanılabilir. Bu dosya teknik kaynak incelemesidir. Her varlığın münhasır mülkiyetini, telif tescilini veya tüm ürünün hukuki uygunluğunu belgelemez.

## Hangi parça nereden geliyor?

| Bileşen | Kaynak | Kayıt ve kullanım koşulu |
|---|---|---|
| Erkek anatomi referansı, kadın referansındaki tamamlayıcı kemikler, kalp karşılaştırmasının temel yüzeyleri | [BodyParts3D, The Database Center for Life Science](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) | Kurumun 27 Şubat 2025 tarihli lisans sayfasında CC BY 4.0 belirtiliyor. İstenen atıf biçimi dağıtımda korunuyor. Eski OBJ başlıklarındaki CC BY-SA 2.1 Japan ibaresi nedeniyle yeni bir kaynak sürümüne geçişte dosya ve lisans eşleşmesini tekrar denetle. |
| Kadın anatomi referansı ve ek pelvis parçaları | [Human Reference Atlas / HuBMAP, Browne ve Schlehlein](https://humanatlas.io/3d-reference-library) | 3B referans nesneleri CC BY 4.0. Bu paketin kaynak notlarında v1.10 ve v1.5 kayıtlı. |
| Kadın alt ekstremite kasları | [University of Denver, Andreassen ve diğerleri](https://digitalcommons.du.edu/visiblehuman/1/) | CC BY 4.0. Katmanın konumlandırma ve ölçek uyarlamaları anatomi kaynaklarında listeleniyor. |
| Ara veri düzeni ve dönüştürülen dosyalar | [Human-Atlas sürümü](https://github.com/slorksmo/Human-Atlas/tree/5bb5713aab18d7fe9380c3339eb09f173491ea06) · [Sabitlenmiş dosyalar](../scripts/anatomy-source.json) | İzin ve telif bildirimi [credits.txt](../public/anatomy/credits.txt) içinde. Alttaki veri setlerinin atıflarını da koru. |
| Anatomik hologram ve ilk 35 vaka | [Sahne kodu](../src/models/) · [Hologram](../src/v2/ScannerScene.tsx) | Kaynak taramasında yerel geometri üretimi görüldü. Harici model yükleyicisi veya Tripo3D dosyası bulunmadı. Dosya taraması tek başına mülkiyet kanıtı sağlamaz. Yedi sahnenin katkı geçmişi Y08 kapsamında açık. |
| İlk altı vaka ve kayıtları | [Üretim dalları M01–M06](GOREVLER.md) · [Kayda bağlanan kaynaklar](../src/v2/InlineModel.tsx) | Vaka sahneleri ayrı dallardan alındı. Diyabet modelinin [kendi MIT metni](../models/type-2-diabetes/LICENSE.txt) var. Diz, göz, diyabet ve LDL vakalarında ayrıca açılabilen normal anatomi görünümü yukarıdaki referansları kullanıyor. |
| İkinci gruptaki vakalar ve kayıtları | [M07–M12](denetim/IKINCI-GRUP.md) · [Ek lisans metinleri](../public/model-notices.txt) | Ortostatik hipotansiyon, obstrüktif uyku apnesi ve akut bronşit sahnelerinin MIT bildirimleri dağıtıma eklendi. Biküspit kapak, soğuk algınlığı ve yavaş geçiş modelleri projenin Three.js bağımlılığını kullanır. Normal anatomi görünümü için yukarıdaki veri kümesi atıfları geçerlidir. |
| Üçüncü gruptaki vakalar ve kayıtları | [M13–M18](denetim/UCUNCU-GRUP.md) · [MIT bildirimleri](../public/model-notices.txt) | Stres tipi idrar kaçırma ve görsel auralı migrenin MIT bildirimleri dağıtımda. Apandisit ve karpal tünel modelleri ortak görüntüleyiciyi kullanıyor. Akut böbrek hasarı ve gerilim tipi baş ağrısı kayıtları, bu dalda düzenlenen sahnelerden yeniden üretildi. Üç boyutlu sahneler Three.js kullanıyor. |
| Yazılım ve yazı tipleri | [Three.js](https://github.com/mrdoob/three.js/blob/r180/LICENSE), [React Three Fiber](https://github.com/pmndrs/react-three-fiber/blob/master/LICENSE), [Space Grotesk](../public/Space-Grotesk-LICENSE.txt), [JetBrains Mono](../public/JetBrains-Mono-LICENSE.txt) | Derleme bağımlılıkları `bagimlilik-lisanslari.txt` içinde. Ek MIT izinleri `model-notices.txt` içinde. [MIT](https://opensource.org/license/mit) kapsamındaki bileşenlerin telif ve izin metinlerini koru. |

## Ücretli yayında uygulanacaklar

- [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) kapsamındaki parçalar için üretici adı, kaynak, lisans bağlantısı ve değişiklik bilgisi göster. Kaynak kurumların ürünü onayladığı izlenimini verme. Bu lisans tek başına uygulama kaynak kodunu açma şartı getirmiyor.
- [CC BY 4.0 yasal metni](https://creativecommons.org/licenses/by/4.0/legalcode.en) uyarınca alıcının lisansla edindiği hakları ek sözleşme veya teknik önlemle engelleme. Mağaza korumaları ve son kullanıcı sözleşmesinde lisanslı verinin ayrımını hukukçuyla kontrol et. Uygulamadan bağımsız dağıtılan video ve görsellerde de kullanılan kaynaklara uygun atıf ver.
- [OpenAI kullanım koşullarının](https://openai.com/policies/terms-of-use/) çıktı hükümleri OpenAI ile kullanıcı arasındaki ilişkiyi düzenler. Üçüncü taraf verilerine ilişkin izinleri ve ekip içi hak zincirini ayrıca kontrol et. Üretilen çıktılar başka kullanıcıların çıktılarıyla benzer olabilir.
- [5846 sayılı Kanun, madde 52](https://www.mevzuat.gov.tr/MevzuatMetin/1.3.5846.pdf?dil=tr-TR#page=26) kapsamında Türkiye'de mali haklar için yapılacak sözleşmelerde yazılı şekil ve her bir hakkın ayrı belirtilmesi konusunu hukukçuyla değerlendir. Ekip üyeleri, varsa yükleniciler ve hakları devralacak şirket arasındaki yetkileri belgeleyin.
- İmzalanmış hackathon katılım koşulları, logo hakları, ilgili hesapların hizmet sözleşmeleri ve üçüncü taraf katkı beyanları bu teknik incelemede doğrulanmadı. [Hastalık sınıflamaları ve araştırma dosyaları](KAYNAKLAR.md) ayrı şartlara tabi. Anatomik model lisanslarını bu dosyalara genelleme.

## Sonraki modeller için teslim kaydı

Her vaka dosyasında sahneyi hazırlayan kişi, varsa alınan varlığın adresi ve sürümü, lisans metni, uygulanan değişiklikler, kayıt kaynağı, doğrulama tarihi ve dağıtımdaki atıf yeri bulunsun. Üçüncü taraf varlığının ticari yeniden dağıtım izni belirsizse o parçayı ücretli sürüme almadan önce izin al veya lisansı doğrulanmış bir kaynakla değiştir.
