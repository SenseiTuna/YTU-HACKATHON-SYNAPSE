import type { Point } from '../anatomy/geometry.ts';

export const regions = {
  heart: { name: 'Sol karıncık', point: [0.22, -0.18, 0.45] },
  coronary: { name: 'Koroner damarlar', point: [0.21, 0.05, 0.55] },
  aortic: { name: 'Aort kapağı', point: [0.23, 0.43, 0.12] },
  mitral: { name: 'Mitral kapak', point: [0.43, 0.28, 0.06] },
  aorta: { name: 'Abdominal aort', point: [0.03, -1.79, -0.15] },
  arterial: { name: 'Sistemik arterler', point: [0, -0.44, 0] },
  legArtery: { name: 'Femoral arter', point: [-0.42, -3.47, -0.01] },
  legVein: { name: 'Derin bacak veni', point: [-0.36, -4.13, 0.04] },
  superficial: { name: 'Yüzeyel bacak veni', point: [0.75, -4.5, 0.32] },
  brain: { name: 'Serebral arterler', point: [0.18, 3.03, 0.17] },
} satisfies Record<string, { name: string; point: Point }>;

export const categories = ['Kalp ve ritim', 'Tansiyon ve atardamar', 'Toplardamar ve beyin damarı'] as const;
type Mechanism = 'narrow' | 'block' | 'pump' | 'rhythm' | 'valve' | 'shunt' | 'pressure' | 'bulge' | 'reflux' | 'clot';

export interface Pathology {
  id: string;
  name: string;
  category: number;
  region: keyof typeof regions;
  mechanism: Mechanism;
  effect: string;
  signs: string;
  risk: string;
  source: string;
  urgent?: boolean;
}

const nhlbi = 'https://www.nhlbi.nih.gov/health/';
const ahaValve = 'https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/';

export const pathologies: Pathology[] = [
  { id: 'coronary', name: 'Koroner arter hastalığı', category: 0, region: 'coronary', mechanism: 'narrow',
    effect: 'Koroner arterde plak, kalp kasına giden kan akışını sınırlar. Kısıtlanma efor sırasında daha belirgin olabilir.',
    signs: 'Eforla göğüste baskı, nefes darlığı', risk: 'Koroner akışın kesilmesi kalp krizine yol açabilir.', source: nhlbi + 'coronary-heart-disease' },
  { id: 'infarction', name: 'Kalp krizi', category: 0, region: 'coronary', mechanism: 'block',
    effect: 'Bu örnekte koroner arter tıkanır. Oksijen akışı kesilince ilgili kalp kası hasar görür.',
    signs: 'Göğüste baskı, yayılan ağrı, soğuk terleme veya nefes darlığı',
    risk: 'Bu belirtiler yeni başladıysa Türkiye’de 112’yi arayın.', source: 'https://ankaraeah.saglik.gov.tr/TR-1443532/kalp-krizi-tehdidini-yaratan-sebepler.html', urgent: true },
  { id: 'failure', name: 'Kalp yetmezliği', category: 0, region: 'heart', mechanism: 'pump',
    effect: 'Bu örnek azalmış ejeksiyonlu yetmezliği gösterir. Sol karıncık kasılması zayıflar ve bir atımda çıkarılan kan azalır.',
    signs: 'Nefes darlığı, yorgunluk, bacaklarda şişlik', risk: 'Akciğerlerde sıvı birikimi nefes almayı güçleştirebilir.', source: nhlbi + 'heart-failure' },
  { id: 'arrhythmia', name: 'Aritmi', category: 0, region: 'heart', mechanism: 'rhythm',
    effect: 'Bu örnekte düzensiz atım aralıkları karıncığın dolum süresini değiştirir. Aritminin etkisi ritim türüne göre değişir.',
    signs: 'Çarpıntı, baş dönmesi, bazen bayılma', risk: 'Atriyal fibrilasyon gibi bazı ritimler inme riskini artırabilir.', source: nhlbi + 'arrhythmias' },
  { id: 'aortic', name: 'Aort darlığı', category: 0, region: 'aortic', mechanism: 'valve',
    effect: 'Dar kapak açıklığı, kasılma sırasında sol karıncıktan aorta giden akışı sınırlar.',
    signs: 'Eforla göğüs ağrısı, nefes darlığı veya bayılma', risk: 'Sol karıncığın pompalama yükü artar.', source: ahaValve + 'problem-aortic-valve-stenosis' },
  { id: 'mitral', name: 'Mitral yetersizliği', category: 0, region: 'mitral', mechanism: 'valve',
    effect: 'Kasılma sırasında kanın bir bölümü, tam kapanmayan mitral kapaktan sol kulakçığa geri döner.',
    signs: 'Nefes darlığı, yorgunluk, çarpıntı', risk: 'Sol kulakçıkta basınç artabilir ve akciğer dolaşımı etkilenebilir.', source: ahaValve + 'problem-mitral-valve-regurgitation' },
  { id: 'congenital', name: 'Doğumsal kalp rahatsızlıkları', category: 0, region: 'heart', mechanism: 'shunt',
    effect: 'Bu örnek, karıncıklar arası septum açıklığını gösterir. Açıklıktan sol karıncıktan sağ karıncığa kan geçebilir.',
    signs: 'Büyük açıklıklarda hızlı solunum, beslenme güçlüğü', risk: 'Büyük bir açıklık akciğer dolaşımına fazladan yük bindirebilir.', source: 'https://www.cdc.gov/heart-defects/about/ventricular-septal-defect.html' },
  { id: 'hypertension', name: 'Hipertansiyon', category: 1, region: 'arterial', mechanism: 'pressure',
    effect: 'Sistemik arterlerde basınç kalıcı olarak yükselir. Kalp kanı daha yüksek bir basınca karşı pompalar.',
    signs: 'Çoğu kişide belirti görülmez', risk: 'Uzun süre yüksek basınç kalp, beyin ve böbrek damarlarına zarar verebilir.', source: nhlbi + 'high-blood-pressure' },
  { id: 'atherosclerosis', name: 'Ateroskleroz', category: 1, region: 'aorta', mechanism: 'narrow',
    effect: 'Damar duvarında biriken plak lümeni daraltabilir ve arterin esnekliğini azaltabilir.',
    signs: 'Etkilenen damara göre değişir. Erken evreler sessiz olabilir.', risk: 'Plak yırtılırsa pıhtı oluşabilir ve akış kesilebilir.', source: nhlbi + 'atherosclerosis' },
  { id: 'pad', name: 'Periferik arter hastalığı', category: 1, region: 'legArtery', mechanism: 'narrow',
    effect: 'Bacak atardamarındaki darlık, özellikle yürüyüş sırasında kasa giden kanı sınırlar.',
    signs: 'Yürürken baldır ağrısı, iyileşmeyen ayak yarası', risk: 'Ağır dolaşım kaybı uzuv dokusunu tehlikeye sokabilir.', source: nhlbi + 'peripheral-artery-disease' },
  { id: 'aneurysm', name: 'Anevrizma', category: 1, region: 'aorta', mechanism: 'bulge',
    effect: 'Bu örnekte abdominal aortun zayıflayan duvarı genişler. Genişleyen kesitte akışın yönü ve hızı yerel olarak değişebilir.',
    signs: 'Sıklıkla belirtisiz. Bazı kişilerde karın veya sırt ağrısı.', risk: 'Ani şiddetli karın veya sırt ağrısı ve bayılma acil değerlendirme gerektirir.', source: nhlbi + 'aortic-aneurysm', urgent: true },
  { id: 'varicose', name: 'Varis', category: 2, region: 'superficial', mechanism: 'reflux',
    effect: 'Yüzeyel toplardamar kapakları kapanamayınca kan geri kaçar. Damar genişleyebilir ve kıvrımlı hâle gelebilir.',
    signs: 'Görünür kıvrımlı damarlar, ağırlık veya kaşıntı', risk: 'Bazı kişilerde şişlik ve cilt değişiklikleri gelişir.', source: nhlbi + 'varicose-veins' },
  { id: 'venous', name: 'Kronik venöz yetmezlik', category: 2, region: 'legVein', mechanism: 'reflux',
    effect: 'Kapak yetersizliği veya tıkanıklık bacak toplardamarlarında dönüşü zorlaştırır ve ayakta venöz basıncı artırabilir.',
    signs: 'Ayak bileğinde şişlik, renk değişikliği, yara', risk: 'Süregelen basınç artışı venöz ülsere yol açabilir.', source: 'https://medlineplus.gov/ency/article/000203.htm' },
  { id: 'dvt', name: 'Derin ven trombozu', category: 2, region: 'legVein', mechanism: 'clot',
    effect: 'Derin toplardamardaki pıhtı akışı kısmen veya tamamen engelleyebilir. Kesik hat, pıhtı koparsa akciğere ulaşabileceği rotayı gösterir.',
    signs: 'Tek taraflı şişlik, ağrı, sıcaklık artışı', risk: 'Ani nefes darlığı veya göğüs ağrısı gelişirse Türkiye’de 112’yi arayın.', source: 'https://www.cdc.gov/blood-clots/about/index.html', urgent: true },
  { id: 'stroke', name: 'İnme', category: 2, region: 'brain', mechanism: 'block',
    effect: 'Bu örnek iskemik inmeyi gösterir. Tıkalı beyin damarı, ilgili bölgeye giden oksijenli kanı keser.',
    signs: 'Ani yüz asimetrisi, kol güçsüzlüğü veya konuşma bozukluğu', risk: 'Bu belirtiler yeni başladıysa Türkiye’de 112’yi arayın.', source: 'https://nigdeulukislaidh.saglik.gov.tr/TR-392174/inme-ve-belirtileri.html', urgent: true },
];

export const pathologyCount = pathologies.length - 1; // Both valve variants share one condition in the catalog.
