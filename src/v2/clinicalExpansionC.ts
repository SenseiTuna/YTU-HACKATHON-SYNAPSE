import type { ClinicalProfile } from './clinicalProfiles.ts';

export const clinicalExpansionC: Record<string, ClinicalProfile> = {
  'pulmonary-edema': {
    causes: 'Kalbin sol tarafındaki dolum basıncı birden yükseldiğinde akciğer ödemi gelişebilir. Kalp kasına kan akışının azalması, ani bir kapak sorunu, ritim bozukluğu veya kan basıncında ciddi artış bu tabloyu tetikleyebilir. Sol karıncığın ejeksiyon fraksiyonu korunmuş olsa da ödem gelişebilir.',
    mechanism: 'Sol kulakçıktaki basınç artışı akciğer toplardamarlarına ve kılcal damarlara iletilir. Artan hidrostatik basınç, sıvıyı kılcal damarlardan doku aralığına iter. Lenf damarları bu sıvıyı yeterince hızlı uzaklaştıramadığında ödem artar. Sıvı alveollere doldukça havanın yerini alır ve kana oksijen geçişi azalır.',
    presentation: 'Nefes darlığı aniden başlayabilir ve sırtüstü yatınca artabilir (ortopne). Terleme ve hızlı solunum görülebilir. Hekim, kişi nefes alırken her iki akciğerde ince çıtırtılar (raller) duyabilir. Bazı kişilerde pembe, köpüklü balgam olur.',
    diagnosis: 'Oksijen satürasyonu ölçülür. Muayene bulguları, akciğer grafisi veya akciğer ultrasonu ile birlikte değerlendirilir. Elektrokardiyografi (EKG) ritim bozukluğunu, ekokardiyografi ise kalp kası ve kapaklardaki işlev bozukluğunu araştırmaya yardımcı olur. Kanda BNP veya NT-proBNP düzeyi kalp yetersizliği olasılığını değerlendirmeye katkı sağlar.',
    complications: 'Kandaki oksijen düzeyi hızla düşebilir ve akut solunum yetersizliği gelişebilir. Ani ve şiddetli nefes darlığı, morarma veya bilinç bulanıklığı acil yardım gerektirir. Bu belirtilerde Türkiye’de hemen 112’yi arayın.',
    sources: [
      ['MSD Manual · Kardiyojenik akciğer ödemi', 'https://www.msdmanuals.com/professional/cardiovascular-disorders/heart-failure/pulmonary-edema'],
      ['Advances in Respiratory Medicine · Akciğerde sıvı dengesi', 'https://www.mdpi.com/2543-6031/91/5/34'],
      ['Mayo Clinic · Akciğer ödeminde acil belirtiler', 'https://www.mayoclinic.org/diseases-conditions/pulmonary-edema/symptoms-causes/syc-20377009'],
      ['Mayo Clinic · Akciğer ödeminde tanı', 'https://www.mayoclinic.org/diseases-conditions/pulmonary-edema/diagnosis-treatment/drc-20377014'],
      ['MedlinePlus · Plevral efüzyon', 'https://medlineplus.gov/ency/article/000086.htm'],
    ],
  },
  'acute-urticaria': {
    causes: 'Akut ürtikeri (kurdeşen) özellikle çocuklarda viral enfeksiyonlar tetikleyebilir. Bazı gıdalar, ilaçlar ve böcek sokmaları da rol oynayabilir. Her atak alerjiye bağlı değildir. Çoğu zaman belirli bir tetikleyici saptanamaz.',
    mechanism: 'Derideki mast hücreleri histamin ve başka kimyasal aracılar salgılar. Küçük damarlar genişler ve geçirgenlikleri artar. Yüzeyel dermiste biriken sıvı deriyi kabartır. Duyu siniri uçlarının uyarılması kaşıntıya yol açar.',
    presentation: 'Kaşıntılı kabarıklıkların ortası soluk, çevresi kızarık olabilir. Tek bir kabarıklık genellikle 24 saat içinde sönerken başka bölgelerde yenileri belirebilir. Anjiyoödemde şişlik daha derindedir. Özellikle dudakları ve göz kapaklarını tutabilir ve daha uzun sürebilir.',
    diagnosis: 'Hekim önce solunum ve dolaşımı değerlendirerek anafilaksi bulgularını araştırır. Tanıda kabarıklıkların görünümü, tek bir lezyonun süresi ve olası tetikleyiciyle zaman ilişkisi önemlidir. Tipik akut ürtikerde rutin alerji testleri genellikle gerekmez. Aynı yerde kalıp ağrı yapan ve morluk bırakan lezyonlar başka nedenleri düşündürür.',
    complications: 'Akut ürtiker altı haftadan kısa sürer ve çoğunlukla birkaç gün içinde düzelir. Dudak, ağız, dil veya boğazda ani şişme, yutma güçlüğü, nefes darlığı ya da bayılma acil yardım gerektirir. Döküntü olmasa bile bu belirtilerde Türkiye’de hemen 112’yi arayın.',
    sources: [
      ['DermNet · Akut ürtiker', 'https://dermnetnz.org/topics/acute-urticaria'],
      ['Royal Children’s Hospital Melbourne · Çocuklarda ürtiker', 'https://www.rch.org.au/clinicalguide/guideline_index/Urticaria/'],
      ['NHS · Anjiyoödem ve acil belirtiler', 'https://www.nhs.uk/conditions/angioedema/'],
    ],
  },
};
