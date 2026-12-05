# Lober pnömoni

Model kimliği `pneumonia`. Vite sunucusunda `pneumonia.html` bağımsız giriş, `pneumonia.html?inline=1` aynı kaynaktaki atlas için gömülü giriştir. Depo kökünde `npm ci` ve `npm run dev` komutlarıyla açılır. `npm run build` göreli bağlantılarla üretim paketini oluşturur.

### Anatomi ve model varsayımı

Önden görünümde hastanın sağ akciğeri ekranın solundadır. Yatay ve oblik fissürler sağ akciğerin üç lobunu ayırır. Kesit sağ alt lobdaki bölgesel odağı seçer. Yakın plan, respiratuvar bronşiyolün beslediği komşu alveolleri ve alveol duvarının çevresindeki kapillerleri gösterir. Plevra, akciğerin dış yüzeyini örter. [NCI akciğer anatomisi](https://training.seer.cancer.gov/lung/anatomy/)

Seçilen örnekte eksüda ve hücreler bazı alveollerin hava boşluğunu kısmen doldurur. Komşu hava keseleri açık kalır. Aynı solukta etkilenen keseye giren hava azalırken çevrede kapiller akım sürer. Birikmiş içeriğin oluşumu ayrı bir hızlandırılmış geçiştir. Parçacıklar akım yönünü temsil eder. Renk ve animasyon süresi hasta ölçümü vermez. [NHLBI pnömoni](https://www.nhlbi.nih.gov/health/pneumonia)

### Görünüm ve zaman

Atlas hologramında açılış alveol kesitinde başlar. Altı saniye içinde konsolidasyonun nasıl geliştiği görülür. Azaltılmış hareket tercihinde son kare sabit kalır. **Konsolidasyonu izle** aynı geçişi yeniden başlatır.

Model iki akciğeri gösteren sabit organ görünümünde açılır. **Alveol kesiti** doku ölçeğine geçer. **Oynat / Duraklat**, **Soluk evresi** ve **Yeniden başlat** soluk hareketini incelemeye yarar. Bir soluk 5 saniyedir. **Konsolidasyonu izle** 6 saniyelik ayrı bir geçiştir. Kapiller işaretçilerin öğretim amaçlı döngüsü 2,4 saniyedir. Sahne sürükleyerek döner. Tekerlek veya yakınlaştırma düğmeleri ölçeği değiştirir. Klavyede yön tuşları, +/− ve Home desteklenir.

Model bileşeninin girişleri `view` (organ veya mikro), `phase` (soluk evresi), `disease` (konsolidasyon), `perfusion` (kapiller dolaşım evresi) ve `labels` değerleridir. Üç sayısal girdi 0–1 aralığındadır. Sağlıklı ve hastalıklı kayıtlar için kamera ve evre sabit tutulup yalnız `disease` değiştirilir. Derlemeden sonra kayıt `./evidence/pneumonia/silent.webm` yolundan açılır.

### Kabulü yeniden çalıştırma

Depo kökünde bağımlılıkları kurduktan sonra Playwright Chromium’u `npx playwright install chromium` ile kurun veya yerel Chrome'un yolunu `PLAYWRIGHT_CHROMIUM_EXECUTABLE` ile belirtin.

```sh
node tests/pneumonia/browser.mjs
node tests/pneumonia/browser.mjs --capture
```

İlk komut masaüstü ve telefon kontrollerini çalıştırıp `.qa/pneumonia/checks.json` yazar. İkincisi FFmpeg ve VP9 kodlayıcısıyla gerçek tarayıcı karelerinden karşılaştırma görüntülerini ve sessiz videoyu üretir. FFmpeg PATH üzerinde değilse `FFMPEG` ile yürütülebilir dosyanın yolunu verin. Kör prova kareleri teslim videosundan çözülür. [Çekim ve kabul betiği](../../../tests/pneumonia/browser.mjs)

### Kaynak ve lisans

Anatomik yüzeyler, parçacıklar ve malzemeler proje koduyla üretilir. Görseller ve sessiz kayıt tarayıcıdaki modelden alınmıştır. Klinik kaynaklardan resim veya hasta verisi kullanılmamıştır. Model proje kaynaklarıyla birlikte teslim edilir. Depo model için ayrı bir yeniden dağıtım lisansı bildirmiyor. Bağımlılıkların lisansları üretim derlemesinde `bagimlilik-lisanslari.txt` dosyasındadır.
