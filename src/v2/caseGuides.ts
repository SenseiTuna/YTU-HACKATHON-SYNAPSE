interface CaseGuide {
  title: string;
  description: string;
  question: string;
  healthy: string;
  altered: string;
  structures: [string, string][];
  sources: [string, string][];
}

export const caseGuides: Partial<Record<string, CaseGuide>> = {
  mitral: {
    title: "Mitral kapak yetersizliği",
    healthy: "Sistolde yaprakçıklar birleşir. Sol karıncıktan çıkan kan aorta ilerler.",
    altered: "Arka yaprakçık sarktığında kapanma hattında bir açıklık kalır. Kanın bir kısmı buradan sol kulakçığa döner.",
    description: "Sol karıncık kasılırken mitral kapağın iki yaprakçığı birleşir. Bu örnekte arka yaprakçık sol kulakçığa doğru sarkar. Kapanma hattında kalan aralıktan kanın bir kısmı kulakçığa geri kaçar. Aynı atımda kanın bir kısmı aorta doğru ilerlemeyi sürdürür.",
    question: "Kapağın kenarları nerede ayrılıyor?",
    structures: [
      ["Atrium sinistrum", "sol kulakçık"],
      ["ventriculus sinister", "sol karıncık"],
      ["valva mitralis", "mitral kapak"],
      ["cuspis posterior", "arka yaprakçık"],
    ],
    sources: [
      ["AHA, kapak yetersizliği", "https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-heart-valve-regurgitation"],
      ["Mitral prolapsusta kaçak yönünü inceleyen Doppler çalışması", "https://pubmed.ncbi.nlm.nih.gov/2598943/"],
    ],
  },
  aortic: {
    title: "Aort kapağı darlığı",
    healthy: "Kasılma sırasında üç yaprakçık kenara çekilir ve karıncığın çıkış yolu açılır.",
    altered: "Sertleşen yaprakçıklar daha az açılır. İleri akımın geçtiği açıklık sistolde bile dar kalır.",
    description: "Sol karıncık kasılınca aort kapağı açılır. Bu örnekte üç yaprakçıklı kapağın kireçlenip sertleşen yaprakçıkları tam açılamaz. Kan daha dar bir açıklıktan aorta çıkar. Karıncık bu engeli aşmak için daha yüksek basınç üretir.",
    question: "Kapak hangi noktada açılmayı bırakıyor?",
    structures: [
      ["Valva aortae", "aort kapağı"],
      ["ventriculus sinister", "sol karıncık"],
      ["aorta ascendens", "çıkan aort"],
    ],
    sources: [
      ["AHA, aort darlığı", "https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-aortic-valve-stenosis"],
    ],
  },
  coronary: {
    title: "Koroner arter hastalığı",
    healthy: "Eforla birlikte kalp kasının oksijen ihtiyacı artar. Sağlıklı koroner dolaşım bu ihtiyaca daha fazla kan sağlayabilir.",
    altered: "Sabit darlığın ötesine kan geçer, ancak efor sırasında akım artışı sınırlı kalabilir.",
    description: "Kalp kasını besleyen koroner atardamarın duvarında plak büyüyebilir. Bu örnekte damar açık kalır. Dinlenirken yeterli olabilen kan akışı, eforla kasın oksijen ihtiyacı arttığında yeterince artamaz. Bu durum efor sırasında göğüste baskı hissine yol açabilir.",
    question: "Damar açıkken efor farkı nerede görülüyor?",
    structures: [
      ["Arteria coronaria sinistra", "sol koroner arter"],
      ["ramus interventricularis anterior", "ön interventriküler dal, LAD"],
      ["myocardium", "kalp kası"],
    ],
    sources: [
      ["NHLBI, koroner kalp hastalığı", "https://www.nhlbi.nih.gov/health/coronary-heart-disease"],
    ],
  },
  infarction: {
    title: "Akut miyokart enfarktüsü",
    healthy: "Açık koroner dal, beslediği kalp kasına kan taşır.",
    altered: "Bu örnekte plak yüzeyinde oluşan pıhtı damarı kapatır. Etki önce akımda, sonra o dalın beslediği dokuda görülür.",
    description: "Bu kalp krizi örneğinde koroner damardaki plağın yüzeyi yırtılır. Üzerinde oluşan pıhtı damarı kapatır. Damarın beslediği kalp kası oksijensiz kalır. Akım yeniden sağlanamazsa zamanla o bölgedeki kas hücreleri ölür.",
    question: "Plak nerede bitiyor, yeni pıhtı nerede başlıyor?",
    structures: [
      ["Ramus interventricularis anterior", "ön interventriküler dal"],
      ["lumen", "damar iç boşluğu"],
      ["myocardium", "kalp kası"],
    ],
    sources: [
      ["NHLBI, kalp krizinin nedenleri", "https://www.nhlbi.nih.gov/health/heart-attack/causes"],
    ],
  },
  failure: {
    title: "Düşük ejeksiyon fraksiyonlu kalp yetersizliği",
    healthy: "Sol karıncık kasılırken iç boşluğu küçülür ve içerdiği kanın bir kısmı aorta çıkar.",
    altered: "Aynı başlangıç hacminde daha zayıf kasılma, atım sonunda karıncıkta daha fazla kan bırakır.",
    description: "Sol karıncık dolduktan sonra içindeki kanın bir bölümünü aorta pompalar. Bu örnekte kalp kasının kasılma gücü azalmıştır. Başlangıçta içeride bulunan kanın daha küçük bir bölümü dışarı atılır. Atım bittiğinde karıncıkta daha fazla kan kalır.",
    question: "Atım bittiğinde içeride ne kadar kan kalıyor?",
    structures: [
      ["Ventriculus sinister", "sol karıncık"],
      ["myocardium", "kalp kası"],
      ["valva aortae", "aort kapağı"],
    ],
    sources: [
      ["AHA, kalp yetersizliğinin tipleri", "https://www.heart.org/en/health-topics/Heart-failure/what-is-Heart-failure/types-of-Heart-failure"],
    ],
  },
  arrhythmia: {
    title: "Atriyal fibrilasyon",
    healthy: "Kulakçıkların eşgüdümlü kasılmasını düzenli aralıklarla karıncık kasılması izler.",
    altered: "Kulakçıklar etkili biçimde birlikte kasılamaz. Karıncıklara iletilen uyarıların aralığı ve dolum süresi değişir.",
    description: "Normal ritimde elektriksel uyarı kulakçıklara düzenli yayılır ve iki kulakçık birlikte kasılır. Atriyal fibrilasyonda düzenli yayılım bozulur ve kulakçıklar etkili biçimde kasılamaz. Uyarıların bir kısmı karıncıklara düzensiz aralıklarla ulaşır. Bu nedenle atımdan atıma doluş süresi değişir.",
    question: "Kulakçığın düzensizliği karıncığa nasıl yansıyor?",
    structures: [
      ["Atrium dextrum", "sağ kulakçık"],
      ["atrium sinistrum", "sol kulakçık"],
      ["nodus sinuatrialis", "sinüs düğümü"],
      ["nodus atrioventricularis", "atriyoventriküler düğüm"],
    ],
    sources: [
      ["AHA, atriyal fibrilasyonda ritim ve doluş", "https://www.heart.org/en/health-topics/atrial-fibrillation/why-atrial-fibrillation-af-or-afib-matters/"],
    ],
  },
  congenital: {
    title: "Ventriküler septal defekt",
    healthy: "İki karıncık arasındaki sağlam bölme, sağ ve sol karıncığın çıkış yollarını ayırır.",
    altered: "Bu örnekte sistolde kanın bir kısmı kaslı bölmedeki açıklıktan sol karıncıktan sağ karıncığa geçer.",
    description: "İki karıncığı ayıran duvarda doğuştan bir açıklık vardır. Bu örnekte sol karıncıktaki basınç daha yüksektir. Kasılma sırasında kanın bir bölümü açıklıktan sağ karıncığa geçer ve akciğer dolaşımına katılır. Geçen miktar açıklığın büyüklüğüne ve iki tarafın basınçlarına bağlıdır.",
    question: "Akım bir karıncıktan diğerine hangi duvarı geçerek ulaşıyor?",
    structures: [
      ["Septum interventriculare", "karıncıklar arası bölme"],
      ["ventriculus sinister", "sol karıncık"],
      ["ventriculus dexter", "sağ karıncık"],
      ["truncus pulmonalis", "akciğer atardamarı ana gövdesi"],
    ],
    sources: [
      ["CDC, ventriküler septal defekt", "https://www.cdc.gov/heart-defects/about/ventricular-septal-defect.html"],
    ],
  },
  hypertension: {
    title: "Arteriyel hipertansiyon",
    healthy: "Sol karıncığın duvarı bir atım içinde kalınlaşıp gevşer. Karşılaştırma aynı dolum evresinde yapılır.",
    altered: "Uzun süren basınç yüküne karşı kas duvarı kalınlaşabilir. Bu değişim bazı kişilerde zaman içinde gelişir.",
    description: "Sistemik atardamarlardaki basınç kalıcı olarak yükseldiğinde sol karıncık, kanı daha yüksek bir basınca karşı pompalar. Uzun süreli basınç yükü bazı kişilerde kalp kasının kalınlaşmasına yol açar. Bu sahne bu kişilerde zamanla gelişebilen duvar değişimini gösterir.",
    question: "Duvar gerçekten kalın mı, yoksa kalp o anda kasılmış mı?",
    structures: [
      ["Ventriculus sinister", "sol karıncık"],
      ["myocardium", "kalp kası"],
      ["aorta", "ana atardamar"],
    ],
    sources: [
      ["NHLBI, yüksek kan basıncı", "https://www.nhlbi.nih.gov/health/high-blood-pressure"],
      ["Mayo Clinic, sol karıncık hipertrofisi", "https://www.mayoclinic.org/diseases-conditions/left-ventricular-hypertrophy/symptoms-causes/syc-20374314"],
    ],
  },
  atherosclerosis: {
    title: "Ateroskleroz",
    healthy: "Kan, atardamarın açık lümeni boyunca ilerler.",
    altered: "Bu kesitte duvarın bir yanında gelişmiş plak lümene doğru uzanır. Kan, açık kalan bölümden geçer.",
    description: "Aterosklerotik plak atardamarın duvarında gelişir. Bu örnekte plak bir tarafta büyüyerek kanın geçebildiği boşluğu daraltır. Plak duvara bağlı kalırken kan açık lümenden geçmeyi sürdürür.",
    question: "Plak damarın hangi katmanına bağlı?",
    structures: [
      ["Aorta abdominalis", "karın aortu"],
      ["tunica intima", "damarın en iç tabakası"],
      ["tunica media", "orta tabaka"],
      ["lumen", "iç boşluk"],
    ],
    sources: [
      ["NHLBI, ateroskleroz", "https://www.nhlbi.nih.gov/health/atherosclerosis"],
    ],
  },
  pad: {
    title: "Periferik arter hastalığı",
    healthy: "Yürürken baldır kasının oksijen ihtiyacı artar. Açık atardamarlar kasa ulaşan kanın artmasına izin verir.",
    altered: "Uyluktaki darlık, efor sırasında aşağıdaki baldır kasına ulaşabilecek ek akımı sınırlar.",
    description: "Bu örnekte uyluk atardamarındaki darlık, yürürken baldır kasının artan oksijen gereksinimini karşılamayı güçleştirir. Kişi yürürken baldırında ağrı veya kramp hissedebilir. Dinlenince kasın gereksinimi azalır ve yakınma hafifleyebilir.",
    question: "Uyluktaki daralma neden baldırda hissediliyor?",
    structures: [
      ["Arteria femoralis", "uyluk atardamarı"],
      ["arteria poplitea", "diz arkası atardamarı"],
      ["musculus gastrocnemius", "baldır kası"],
    ],
    sources: [
      ["NHLBI, periferik arter hastalığı", "https://www.nhlbi.nih.gov/health/peripheral-artery-disease"],
    ],
  },
  aneurysm: {
    title: "Abdominal aort anevrizması",
    healthy: "Karın aortu diyaframdaki aort açıklığında başlar. Bu görünümde böbrek atardamarlarının altından sağ ve sol ortak iliyak arterlere ayrıldığı noktaya kadar olan bölümü izlenir.",
    altered: "Bu örnekte böbrek atardamarlarının altında kalan bir bölüm genişlemiştir. Genişleme kalp gevşediğinde de görülebilir.",
    description: "Bu örnekte aortun böbrek atardamarlarının altında kalan bölümü genişlemiştir. Damarın dış çapı bir kesim boyunca artar, ardından yeniden olağan çapa yaklaşır. Karşılıklı iki duvar arasındaki bu genişleme, damarın bütün olarak izlendiği kesitte görülür.",
    question: "Genişleyen segmenti aynı ölçekte nasıl bulurum?",
    structures: [
      ["Aorta abdominalis", "karın aortu"],
      ["arteriae renales", "böbrek atardamarları"],
      ["bifurcatio aortae", "aortun iki dala ayrıldığı yer"],
    ],
    sources: [
      ["Society for Vascular Surgery, abdominal aort anevrizması", "https://vascular.org/your-vascular-health/vascular-conditions/common-conditions/abdominal-aortic-aneurysm"],
    ],
  },
  varicose: {
    title: "Alt ekstremite varisleri",
    healthy: "Bacak toplardamarındaki kapakçıklar kan yukarı ilerledikten sonra kapanarak geri akışı sınırlar.",
    altered: "Seçilen yüzeyel damarda yaprakçıklar tam birleşemez. Kanın bir kısmı aşağıya döner.",
    description: "Sağlıklı toplardamar kapakları bacakta kanın kalbe doğru ilerlemesine yardım eder. Bu örnekte yüzeyel bir damarın kapak yaprakçıkları tam birleşemez. Kanın bir kısmı aşağı geri döner. Deri altında genişlemiş, kıvrımlı damarlar görülebilir.",
    question: "Aşağı dönen kan hangi kapaktan geçiyor?",
    structures: [
      ["Vena saphena magna", "büyük safen toplardamarı"],
      ["valvula venosa", "toplardamar kapakçığı"],
      ["cutis", "deri"],
    ],
    sources: [
      ["NHLBI, varisler", "https://www.nhlbi.nih.gov/health/varicose-veins"],
    ],
  },
  venous: {
    title: "Kronik venöz yetersizlik",
    healthy: "Baldır kası kasıldığında kan yukarı itilir. Kapaklar gevşeme sırasında geri kaçışı sınırlar.",
    altered: "Bu örnekte eski bir pıhtının ardından kapak hasarlı kalmıştır. Zamanla ayak bileği çevresinde sıvı birikebilir.",
    description: "Baldır kasları yürürken derindeki toplardamarları sıkar ve kanı yukarı iter. Bu örnekte eski bir trombozdan sonra damar yeniden açılmış, ancak kapaklar hasarlı kalmıştır. Gevşemede kanın bir kısmı geri döner. Zamanla artan venöz basınç ayak bileğinde şişmeye ve deri değişikliklerine yol açabilir.",
    question: "Bir adımdaki geri kaçak ile ayak bileğindeki ödem nasıl ayrılır?",
    structures: [
      ["Vena poplitea", "diz arkası toplardamarı"],
      ["valvula venosa", "toplardamar kapakçığı"],
      ["musculus gastrocnemius", "baldır kası"],
      ["subcutis", "deri altı doku"],
    ],
    sources: [
      ["Society for Vascular Surgery, kronik venöz yetersizlik", "https://vascular.org/your-vascular-health/vascular-conditions/chronic-venous-insufficiency"],
    ],
  },
  dvt: {
    title: "Derin ven trombozu",
    healthy: "Diz arkasındaki derin toplardamar, bacaktan dönen kanı kalbe doğru taşır.",
    altered: "Duvara tutunan pıhtı damar boşluğunun bir kısmını doldurur. Dar bir kanal açık kalır.",
    description: "Derin ven trombozunda derindeki bir toplardamarda pıhtı oluşur. Bu örnekte diz arkasındaki pıhtı damarı kısmen doldurur ve kanın dönüşünü zorlaştırır. Pıhtıdan bir parça koparsa sağ kalpten geçip akciğer atardamarının bir dalına ulaşabilir. Bu olası komplikasyona pulmoner emboli denir.",
    question: "Pıhtı yerindeyken ve bir parçası kopmuşken ne görüyorum?",
    structures: [
      ["Vena poplitea", "diz arkası toplardamarı"],
      ["vena cava inferior", "alt ana toplardamar"],
      ["atrium dextrum", "sağ kulakçık"],
      ["ventriculus dexter", "sağ karıncık"],
      ["truncus pulmonalis", "akciğer atardamarı ana gövdesi"],
    ],
    sources: [
      ["CDC, venöz tromboz ve pulmoner emboli", "https://www.cdc.gov/blood-clots/risk-factors/ha-vte.html"],
    ],
  },
  stroke: {
    title: "Akut iskemik inme",
    healthy: "Beyin atardamarının dalları, ulaştıkları korteks bölgelerine kan taşır.",
    altered: "Bu örnekte bir pıhtı parçası bir dalı tıkar. Komşu dal açık kalırken etkilenen dalın beslediği bölgeye daha az kan ulaşır.",
    description: "Beyni besleyen bir atardamara başka bir yerden gelen pıhtı parçası yerleşebilir. Bu örnekte sol orta serebral arterin bir dalı tıkanır. Dalın beslediği bölgeye kan ve oksijen ulaşması azalır. Etkilenen beyin işlevi tıkanmanın konumuna ve çevreden sağlanan kan akımına bağlıdır.",
    question: "Bir daldaki tıkanma beynin hangi bölümünü etkiliyor?",
    structures: [
      ["Arteria carotis interna", "iç karotis atardamarı"],
      ["arteria cerebri media", "orta serebral arter"],
      ["cortex cerebri", "beyin kabuğu"],
    ],
    sources: [
      ["American Stroke Association, iskemik inme ve emboli", "https://www.stroke.org/en/about-stroke/types-of-stroke/ischemic-stroke-clots"],
    ],
  },
};
