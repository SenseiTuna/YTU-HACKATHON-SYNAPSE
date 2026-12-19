# Paket 04 · Karaciğer ve bağırsak

İki inceleme de [Human Reference Atlas](https://humanatlas.io/3d-reference-library) kadın v1.10 geometrisini kullanır. [Künye ve lisans](../../public/anatomy/credits.txt) ile [kadın kataloğundaki](../../public/anatomy/female/index.json) kimlikler korunmuştur. Aşağıdaki numaraların öneki `HRAF`’tır. Geometriye ekleme, dönüştürme veya sadeleştirme yapılmadı.

| İnceleme | Kaynak parçalar | Hedef | Bayt |
| --- | --- | ---: | ---: |
| `liver-female` | 0474–0475, 0498–0500, 0503, 0505, 0527, 0651, 0686, 0689–0701, 0715–0716 | 20 | 200.910 |
| `bowel-female` | 0512–0514, 0518–0525 | 11 | 229.266 |

## Anatomik denetim

- **Karaciğer** · Dış yüzeyi kapsül ve çıplak alan oluşturur. [Portal venin oluşumu](https://my.clevelandclinic.org/health/body/25048-portal-vein), [arter ve portal dallar](https://pmc.ncbi.nlm.nih.gov/articles/PMC4994882/), [hepatik venlerin drenajı](https://pmc.ncbi.nlm.nih.gov/articles/PMC11127201/) ve [safra yolları](https://pmc.ncbi.nlm.nih.gov/articles/PMC8354732/) ayrı katmanlarda izlenebilir. Sağ ve sol dallar önden, venöz çıkış üstten, alt ana toplardamar arkadan kontrol edildi.
- **Sınırlar** · Sağ ve orta hepatik ven yüzeyleri alt ana toplardamarla kesişiyor. Sol hepatik ven orta vene temas ediyor, ancak ortak gövde tam modellenmemiş. Portal çatallanma ve ven ağızları kesintisiz bir lümen olarak yorumlanmamalı. Küçük yan dalların uçları açık. Sinüzoidler, segment sınırları, çölyak gövde, gastroduodenal dal ve koledoğun duodenuma açılışı gösterilmiyor.
- **Bağırsak** · [İnce bağırsağın](https://www.ncbi.nlm.nih.gov/books/NBK459366/) çekuma geçişi, [apendiks](https://www.ncbi.nlm.nih.gov/books/NBK459205/), [kolonun iki dönüşü ve rektum](https://www.ncbi.nlm.nih.gov/books/NBK470577/?report=printable) izlendi. Terminal ileum, [safra tuzlarının geri emilimi](https://www.ncbi.nlm.nih.gov/books/NBK542254/) üzerinden portal dolaşımla ilişkilendirildi. 0517 ve 0526 komşu kolon yüzeyleriyle çakıştığından eklenmedi. Kıvrımlar 0519–0518 ve 0518–0521 geçişlerinde korunuyor.
- **Sınırlar** · Jejunum başlangıcı açık. Duodenum ve ayrı bir anal kanal hedefi yok. Katmanlar kaldırıldığında kesik uçlar görünür. 0522 yalnızca ileoçekal açıklığın kenarını gösterir. Ven birleşimleri ve kapak ayrıntısı için uzman incelemesi gerekir. Renkler ve vurgular eğitim amaçlıdır. Bu denetim klinik onay sağlamaz.

## Doğrulama

`pack-practicals.mjs` yalnız iki yeni kimlik için çalıştırıldı. `practicals.test.ts` 13/13 geçti. 36 parçanın kaynak baytları, soru benzersizliği, iki dil ve hedef görünürlüğü doğrulandı. `tsc --noEmit` hatasız tamamlandı.

Chromium’da ipucusuz turda hem 1440×900 fareyle hem 390×844 dokunarak ilk denemede karaciğer 20/20, bağırsak 11/11. Kırpılma, yanlış taraf, erişilemeyen hedef veya konsol hatası saptanmadı. Masaüstünde ayrıntı etiketleri kontrol edildi. Dar ekranda Latince ad bilgi panelinde. İnce sistik kanalı elle seçerken yakınlaştırma yararlı olabilir.

**Arka yüz** · 1440×900 görünümünde Hepar, Vena splenica, Arteria hepatica communis ve Vena cava inferior etiket düğmelerinin dördü de doğru yapıyı açtı. Vena splenica çizgisinin uç noktası damar kenarında. İlk kontrolde merkezine tıklama bazen boşa düşüyordu. Ortak sahnede nokta doğrudan etiket düğmesine bağlandı. Merkeze tıklamanın aynı damarı açtığı tarayıcı testinde doğrulandı. `liver-female-desktop-posterior.png` bu görünümü, `liver-female-desktop-item-1.png` portal ve arteriyel giriş ile hepatik venöz çıkışın açıklamasını gösteriyor.

Yerel görseller `.qa/anatomy-review/` altında. Her kimlik için `-desktop-` ve `-mobile-` ile başlayan son ekler arasında `region.png`, `detail.png` ve `score.png` bulunur. Ek karelerde `item-7` karaciğer kapısını, `item-12` sol hepatik veni, bağırsak serisinde `item-3` ileoçekal kapağı gösterir.
