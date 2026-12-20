# Vitruvian · Atlas genişletme dosyaları

[Görev panosu ve atamalar](GOREVLER.md) · [Kaynaklar ve ticari kullanım](LISANSLAR.md)

Bu klasörde bir organın yapılarından ilgili hastalıklara, oradan çalıştırılabilir 3B modelin üretim talimatına geçebilirsin. 9 Aralık 2026 tarihli karşılaştırmada Vitruvian’da 35 model paketi ve 15 seçilebilir organ veya bölge vardı. Bu sürüm için 16 anatomik çalışma grubu ve bunları kesen dört klinik alan üzerinden **46 yeni model** seçildi.

| Yapmak istediğin iş | Açılacak dosya |
| --- | --- |
| Bir sistem seçip organlarını, alt yapılarını, dokularını ve gelişimini incelemek | [Sistemler ve anatomi](SISTEMLER-VE-ANATOMI.md) |
| Sisteme göre eksik ve yaygın vakaları görmek, model üretmeye başlamak | [Sıradaki modeller ve 46 bağımsız prompt](SIRADAKI-MODELLER.md) |
| Türkiye’de mezuniyet öncesi eğitimde beklenen başlık ve öğrenme düzeyini bulmak | [UÇEP-2020 · 342 hastalık ve klinik problem](UCEP-2020.md) |
| Bir hastalığı kodu, alt tipi veya nadir hastalık adıyla aramak | [Hastalık dizini · ICD-11 ve Orphanet](HASTALIK-DIZINI.md) |
| Modelin veya benzer bir mekanizmanın projede zaten bulunup bulunmadığını görmek | [Mevcut atlasın model ve organ envanteri](MEVCUT-ATLAS.md) |
| Kaynağın sürümünü, kullanım koşullarını ve Türkçe karşılıkların dayanağını görmek | [Kaynaklar ve kapsam](KAYNAKLAR.md) |

<a id="ortak-prompt"></a>

## Bir modeli ayrı sohbette üretmek

Kopyalamak için [üretim sırasındaki 46 vaka adını](URETIM-SIRASI.txt) aç. Her satır bir vaka. Bu dalda 46 vakanın organ bağlantıları ve iki dilde klinik bilgileri hazır. Yeni sohbette yalnızca seçtiğin vakanın model paketini üret.

Önceki ayarı tekrarlamak istersen ilk sekiz dolaşım modelinin üretim sohbetlerinde kaydedilen ana model **GPT-6.2 Astra**, düşünme düzeyi **Medium (Orta)** idi.

Proje erişimi olan yeni bir sohbete aşağıdaki promptu yapıştır. **Yalnızca ilk satırdaki vaka adını değiştir.** Örneğin `Diz osteoartriti` yerine `Diş çürüğü` veya `Tip 2 diyabet` yazabilirsin. Sohbet, seçtiğin vakanın ayrıntılı dosyasını dizindeki bağlantıdan açar.

```text
Diz osteoartriti

Vitruvian için ilk satırdaki vakayı üret. SenseiTuna/YTU-HACKATHON-SYNAPSE
reposunun codex/atlas-kapsami dalındaki ATLAS-KAPSAMI/SIRADAKI-MODELLER.md
dosyasında vakayı adı, tıbbi eş adı veya katalog kimliğiyle bul. O satırdaki
vaka dosyasını baştan sona oku ve üretim talimatlarını uygula.

Hallmark skill’ini kullan. Modeli ayrı bir dalda, atlasın hologram alanında
açılacak şekilde hazırla. Sağlıklı referans ile vakayı aynı açıdan ve aynı
evrede karşılaştır. Etiketler kapalıyken bile izleyici neyin nerede değiştiğini
ve bunun işlevi nasıl etkilediğini görebilsin.

Masaüstünde ve telefonda yakınlaştırmayı, kaydırmayı, duraklatıp sürdürmeyi
ve başa almayı dene. Animasyonun son olayına ulaştığını doğrula. Çalışan
model paketini, iki karşılaştırma karesini ve sessiz önizlemeyi teslim et.
```

Tip 2 diyabette izleyici, insülinin varlığında kas hücresine glikoz girişinin nasıl azalabildiğini görmeli. [Diz osteoartritinde](promptlar/kemik-eklem/knee-osteoarthritis.md) aynı diz açısında kıkırdak yüzeyi ve eklem aralığı karşılaştırılır. [Aksiyel miyopide](promptlar/goz/axial-myopia.md) ışınların retinaya göre nerede odaklandığı izlenir. Her dosyanın etiketsiz kabul sorusu farklıdır.

## Kapsam sayıları nasıl okunur?

| Kaynak | Yerel kapsam | Kullanım |
| --- | --- | --- |
| FIPAT TA2 2.07 | 7.113 numara, 7.112 adlandırılmış satır | Organ, bölge, alt yapı ve Latin terimi arama. 2259 numarası özgün tabloda boş. [Anatomi dizini](referans/anatomi.tsv) |
| UÇEP-2020 | 342 numaralı başlık | Türkiye’de tıp eğitiminin mezuniyet öncesi çekirdeği. Bir başlık birden çok klinik durumu kapsayabilir. [Eğitim kapsamı](UCEP-2020.md) |
| DSÖ ICD-11 MMS 2026-01 | 28 bölüm, 35.664 kodlu kategori | Hastalıkların yanı sıra bulgular, dış nedenler ve uzatma kodları da içerir. [Özgün Türkçe çalışma kitabı](referans/SimpleTabulation-ICD-11-MMS-tr.xlsx) |
| Orphanet | 11.645 ORPHA kimliği | Bozukluk, grup, alt tip ve tarihsel kayıtları türüne göre arama. [Nadir hastalık dizini](referans/orphanet.tsv) |

TA2’nin tam numaralı dizini makroskopik yapıları kapsar. Hücreler, dokular ve gelişim basamakları için sistem dosyasında seçilmiş hedefler ve ilgili histoloji ve embriyoloji terminolojileri yer alır. Sınıflamalardaki kayıtlar kesişir. Örneğin UÇEP’te bir satırla karşılanan hastalık ailesinin ICD-11’de çok sayıda alt tipi, atlasta ise tek bir örnek sahnesi olabilir.

## Yeni vaka eklerken

1. Mevcut paketlerde hastalığın eş adını, alt tipini ve mekanizmasını kontrol et. Örneğin sistit ve piyelonefrit aynı idrar yolu enfeksiyonu paketindedir.
2. Hedef organı, sağlıklı işlevi ve hastalıkta görülebilen somut değişikliği seç. Görüntüyle belirlenemeyen bir bulguda kişinin bildirimini ve görüntüden çıkarılabilen sonucu ayrı belirt.
3. Sıklık gerekçesini ülke, yaş grubu, zaman aralığı ve ölçü türüyle kaydet. İlgili UÇEP satırını ve ICD-11 başlığını kontrol et. Bir üst kategorinin sıklığını tek bir alt tipe atfetme.
4. Yakın bir vakadaki üretim dosyasını örnek al. Benzersiz bir kimlik seç, sistem ve üretim dizinlerine ekle. Model gerçekten teslim edildiğinde giriş dosyasını ve etiketsiz kabul sonucunu envantere işle.

## Üretilen paketin atlasa bağlanması

Model girişini `models/<kimlik>/index.html` veya `<kimlik>.html` olarak teslim et. Vite, katalogda kayıtlı kimliklerin bu iki konumdaki girişlerini derlemeye alır. Yeni bir organ için seçilebilir hologram bölgesi ve organ–vaka eşlemesi de gerekir. Entegrasyonda başlangıç odağını, seçili alt tipi ve gömülü görünümü kontrol et. [Organ kataloğu](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/src/v2/organCatalog.ts) · [Vite model girişleri](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/vite.config.ts) · [Odak ve alt tipler](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/src/v2/modelFocus.ts)

İncelenen sürümde sohbetten yakınlaştırma, duraklatma ve karşılaştırma Parkinson, aort darlığı ve astım için tanımlı. Yeni pakette sohbet kontrolü isteniyorsa model içindeki denetimlerin yanı sıra asistanın komut bağlantısını da sınamak gerekir. [Sahne komutları](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/src/v2/sceneControls.ts)

46 yeni vakanın üretim talimatları hazır. Bugün çalışan 35 paket, mevcut atlas envanterinde listeleniyor. [Canlı Vitruvian atlası](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/v2/#atlas)
