# Vitruvian’da hangi modeller var?

[Anatomi önizlemesinde](https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/#atlas) 113 vakanın tamamında etkileşimli model bulunuyor. [M73–M78](denetim/M73-M78.md) grubunda mitral darlığı, nazal septum deviasyonu, doğuştan gözyaşı kanalı tıkanıklığı, infantil hipertrofik pilor stenozu, üreteropelvik bileşke darlığı ve gut artriti var. [M67–M72](denetim/M67-M72.md) grubunda hipertrofik kardiyomiyopati, adenoid hipertrofi, kulak zarı perforasyonu, kasık fıtığı, akut glomerülonefrit ve plak tipi psoriasis var. [M61–M66](denetim/M61-M66.md) grubunda enfektif endokardit, bronşektazi, akut subdural hematom, invajinasyon, ektopik gebelik ve ön omuz çıkığı var. [M55–M60](denetim/M55-M60.md) grubunda aort diseksiyonu, plevral efüzyon, hidrosefali, akut pankreatit, nefrotik sendrom ve ön çapraz bağ yırtığı var. [M49–M54](denetim/M49-M54.md) grubunda kardiyak tamponad, akut bronşiyolit, primer açık açılı glokom, karaciğer sirozu, testis torsiyonu ve romatoid artrit var. [M47 ve M48](denetim/M47-M48.md) akciğer ödemi ve akut ürtikerin beş aşamasını doğrudan açar. Aşağıdaki 35 modele eklenen 46 sahneyi [M01–M06](denetim/ILK-ALTI.md), [M07–M12](denetim/IKINCI-GRUP.md), [M13–M18](denetim/UCUNCU-GRUP.md) ve [M19–M24](denetim/DORDUNCU-GRUP.md) grup raporlarından ve [M25](denetim/M25.md), [M26](denetim/M26.md), [M27](denetim/M27.md), [M28–M35](denetim/M28-M35.md), [M36–M41](denetim/M36-M41.md) ve [M42–M46](denetim/M42-M46.md) raporlarından açabilirsin. [Görev panosu](GOREVLER.md)

## Ana sürümde başlangıç envanteri

9 Aralık 2026 karşılaştırmasında `main` üzerindeki `6a3c433` sürümü esas alındı. Vite’ın kullandığı iki katalogda 35 benzersiz vaka için bağımsız HTML model girişi ve hologramda 15 seçilebilir organ veya bölge bulundu. Aşağıdaki kaynak bağlantıları bu sürüme sabitlenmiştir. [Kaynak sürüm](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/tree/6a3c4332d442d70274da2f278db4824d902c494a)

## Hologramda seçilebilir organ ve bölgeler

| Sistem | Seçilebilir bölge | Katalogdaki anatomik ad | Kimlik |
| --- | --- | --- | --- |
| Dolaşım | Kalp | *Cor* | `heart` |
| Solunum | Akciğerler | *Pulmones* | `lungs` |
| Solunum | Soluk borusu ve bronşlar | *Trachea et bronchi* | `airways` |
| Solunum | Akciğer zarı | *Pleura* | `pleura` |
| Sindirim | Yemek borusu | *Oesophagus* | `esophagus` |
| Sindirim | Mide | *Gaster* | `stomach` |
| Sindirim | Karaciğer | *Hepar* | `liver` |
| Sindirim | Safra kesesi ve yolları | *Vesica biliaris* | `gallbladder` |
| Sindirim | Bağırsaklar | *Intestinum tenue et intestinum crassum* | `intestines` |
| Boşaltım | Böbrekler | *Renes* | `kidneys` |
| Boşaltım | Üreterler | *Ureteres* | `ureters` |
| Boşaltım | Mesane | *Vesica urinaria* | `bladder` |
| Sinir | Beyin | *Encephalon* | `brain` |
| Sinir | Omurilik | *Medulla spinalis* | `spinal-cord` |
| Sinir | Sinir kökleri ve çevresel sinirler | *Radices nervorum spinalium et nervi peripherici* | `nerves` |

## Sisteme göre model paketleri

Bir paket birden çok durumu gösterebilir. Örneğin `uti` hem sistiti hem piyelonefriti içerir. `congenital` ventriküler septal defekti, `arrhythmia` atriyal fibrilasyonu gösterir. Yeni modeller klinik başlık ve mekanizma düzeyinde bu kapsamla karşılaştırıldı.

### Dolaşım

| Paket | Katalog başlığı | Mevcut sahne veya ilgili bölge | Model girişi |
| --- | --- | --- | --- |
| `coronary` | Koroner arter hastalığı | Koroner arter hastalığı — sabit koroner darlık | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/models/coronary/index.html) |
| `infarction` | Kalp krizi | Akut miyokart enfarktüsü — *Infarctus myocardii* | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/infarction.html) |
| `failure` | Kalp yetmezliği | Düşük ejeksiyon fraksiyonlu kalp yetersizliği — HFrEF | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/failure.html) |
| `arrhythmia` | Aritmi | Atriyal fibrilasyon — *Fibrillatio atriorum* | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/arrhythmia.html) |
| `aortic` | Aort darlığı | Aort kapağı darlığı — *Stenosis valvae aortae* | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/aortic.html) |
| `mitral` | Mitral yetersizliği | Mitral kapak yetersizliği — *Insufficientia valvae mitralis* | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/mitral.html) |
| `congenital` | Doğumsal kalp rahatsızlıkları | Ventriküler septal defekt — VSD | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/congenital.html) |
| `hypertension` | Hipertansiyon | Arteriyel hipertansiyon — *Hypertensio arterialis* | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/hypertension.html) |
| `atherosclerosis` | Ateroskleroz | Ateroskleroz — *Atherosclerosis* | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/atherosclerosis.html) |
| `pad` | Periferik arter hastalığı | Periferik arter hastalığı — bacakta eforla akım kısıtlanması | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/models/pad/index.html) |
| `aneurysm` | Anevrizma | Abdominal aort anevrizması — *Aneurysma aortae abdominalis* | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/aneurysm.html) |
| `varicose` | Varis | Alt ekstremite varisleri — *Varices* | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/varicose.html) |
| `venous` | Kronik venöz yetmezlik | Kronik venöz yetersizlik — derin venöz reflü örneği | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/venous.html) |
| `dvt` | Derin ven trombozu | Derin ven trombozu — DVT | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/dvt.html) |
| `stroke` | İnme | Akut iskemik inme — orta serebral arter embolisi | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/stroke.html) |

### Solunum

| Paket | Katalog başlığı | Mevcut sahne veya ilgili bölge | Model girişi |
| --- | --- | --- | --- |
| `pneumonia` | Lober pnömoni (zatürre) | Akciğerler | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/pneumonia.html) |
| `asthma` | Astım | Soluk borusu ve bronşlar · Akciğerler | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/asthma.html) |
| `emphysema` | KOAH · Amfizem | Akciğerler · Soluk borusu ve bronşlar | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/models/emphysema/index.html) |
| `pneumothorax` | Pnömotoraks | Akciğer zarı · Akciğerler | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/pneumothorax.html) |
| `pulmonary-embolism` | Pulmoner emboli | Akciğerler · Kalp | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/pulmonary-embolism.html) |

### Sindirim

| Paket | Katalog başlığı | Mevcut sahne veya ilgili bölge | Model girişi |
| --- | --- | --- | --- |
| `gerd` | Gastroözofageal reflü hastalığı | Yemek borusu · Mide | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/gerd.html) |
| `gastritis-ulcer` | Gastrit ve peptik ülser | Mide · Bağırsaklar | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/gastritis-ulcer.html) |
| `gallstones` | Safra taşı ve safra kanalı tıkanıklığı | Safra kesesi ve yolları · Karaciğer | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/models/gallstones/index.html) |
| `fatty-liver` | Karaciğer yağlanması (hepatosteatoz) | Karaciğer | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/fatty-liver.html) |
| `ibs` | İrritabl bağırsak sendromu (İBS) | Bağırsaklar | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/ibs.html) |
| `bowel-obstruction` | Bağırsak tıkanıklığı ve paralitik ileus | Bağırsaklar | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/bowel-obstruction.html) |

### Boşaltım

| Paket | Katalog başlığı | Mevcut sahne veya ilgili bölge | Model girişi |
| --- | --- | --- | --- |
| `kidney-stone` | Böbrek taşı ve üreter tıkanıklığı | Böbrekler · Üreterler | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/kidney-stone.html) |
| `uti` | İdrar yolu enfeksiyonu · Sistit ve piyelonefrit | Mesane · Üreterler · Böbrekler | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/models/uti/index.html) |
| `chronic-kidney-disease` | Kronik böbrek hastalığı · Nefron kaybı | Böbrekler | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/chronic-kidney-disease.html) |
| `polycystic-kidney` | Polikistik böbrek hastalığı | Böbrekler | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/polycystic-kidney.html) |
| `vesicoureteral-reflux` | Vezikoüreteral reflü | Mesane · Üreterler · Böbrekler | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/vesicoureteral-reflux.html) |

### Sinir

| Paket | Katalog başlığı | Mevcut sahne veya ilgili bölge | Model girişi |
| --- | --- | --- | --- |
| `epilepsy` | Epilepsi · Fokal başlangıçlı nöbet | Beyin | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/epilepsy.html) |
| `multiple-sclerosis` | Multipl skleroz (MS) | Beyin · Omurilik | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/models/multiple-sclerosis/index.html) |
| `parkinson` | Parkinson hastalığı | Beyin | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/parkinson.html) |
| `radiculopathy` | Disk fıtığına bağlı radikülopati | Sinir kökleri ve çevresel sinirler · Omurilik | [Kaynak](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/radiculopathy.html) |

Kataloglar ve üretim kuralları [Dolaşım](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/src/v2/pathologies.ts) · [Organlar ve diğer vakalar](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/src/v2/organCatalog.ts) · [Model girişlerini bulan Vite yapılandırması](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/vite.config.ts) · [Dolaşım atölyesi](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/HASTALIKLAR.md) · [Organ sistemleri atölyesi](https://github.com/SenseiTuna/YTU-HACKATHON-SYNAPSE/blob/6a3c4332d442d70274da2f278db4824d902c494a/SISTEM_MODELLERI.md).
