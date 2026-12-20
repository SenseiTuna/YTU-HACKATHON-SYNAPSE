import {MathUtils} from 'three';
const ramp=MathUtils.smoothstep;
export const seconds=18;
export const chapters=[0,.267,.413,.70];
export const positions={cavity:.045,turbinate:.15,mast:.282,ige:.394,release:.488,vessel:.62,mucosa:.825,secretion:1};
export const entry='mast';
export const links=[
  '../../#anatomi?model=male&part=FJ3263&solo=1',
  'https://www.nhs.uk/conditions/allergic-rhinitis/',
  'https://pmc.ncbi.nlm.nih.gov/articles/pmid/35463011/',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC9599528/',
];

export function frameAt(t) {
  const chapter=chapters.findLastIndex(x=>t>=x);
  const focus=t<.104?'cavity':t<.267?'turbinate':t<.326?'mast':t<.413?'ige':
    t<.516?'release':t<.70?'vessel':t<.849?'mucosa':'secretion';
  const approach=ramp(t,.17,.24)-ramp(t,.669,.73);
  const reveal=ramp(t,.209,.267)-ramp(t,.637,.695);
  return {
    t,open:1,chapter,focus,approach,reveal,depot:approach?'mucosa':focus,
    exposure:ramp(t,.028,.183),contact:ramp(t,.29,.39),release:ramp(t,.397,.526),
    leak:ramp(t,.526,.634),swelling:ramp(t,.66,.846),wetness:ramp(t,.84,.983),
  };
}
export const tr={
  title:'Alerjik rinit ve burun tıkanıklığı',description:'Polenin duyarlanmış burun mukozasındaki etkisini karşılaştırın.',
  plate:'Önden burun kesiti, mast hücresi ve küçük damar',phases:['Polen','IgE','Salınım','Tıkanıklık'],
  scales:[['Koronal kesit','Koronal kesit'],['Özgül IgE yok','Önceden duyarlanmış'],['Damar duvarı','Geçirgenlik artıyor'],['Açık hava yolu','Şişen mukoza']],
  labels:{
    cavity:['Burun boşluğu','Cavitas nasi (burun boşluğu)','İki burunda da solukla gelen poleni izle. Altın renkli tanecikler poleni, ince çizgiler hava geçişini gösteriyor.'],
    turbinate:['Alt konka','Concha nasalis inferior (alt burun konkası)','Kıvrımlı kemiğin çevresindeki mukoza havayı ısıtır ve nemlendirir. Halka bu yumuşak dokuda büyütülecek alanı işaretler.'],
    mast:['Mast hücresi','Mast hücresi ve granülleri','Epitelin altındaki granüllü hücreyi bul. Bu örnekte kişi daha önce polene duyarlanmış. Yeni temas hazır bir yanıtı tetikleyebilir.','Epitelin altında granüller içeren bir mast hücresi var. Bu örnekte hücre yüzeyinde bu polene özgü IgE gösterilmiyor.'],
    ige:['Özgül IgE','Polene özgü immünoglobulin E (IgE)','Y biçimleri mast hücresine bağlı IgE’yi gösterir. Polenden çözünen alerjen komşu IgE moleküllerini birbirine bağlar.','Aynı polenle karşılaşma bu örnekte özgül IgE üzerinden bir yanıt başlatmıyor.'],
    release:['Mediyatörler','Degranülasyon (granül içeriğinin salınması)','Etkinleşen mast hücresi histamin gibi mediyatörler salgılar. Küçük noktalar bu habercileri temsil eder.','Bu polene karşı mast hücresi granüllerini boşaltmıyor.'],
    vessel:['Küçük damar','Postkapiller venül (kılcal damar sonrası toplardamar)','Damar duvarı daha geçirgen hale gelir. Sıvı çevre dokuya geçerken alyuvarların damar içinde kaldığına dikkat et.','Damar çevresindeki dokuya belirgin bir sıvı sızıntısı görülmüyor.'],
    mucosa:['Mukoza','Tunica mucosa nasi (burun mukozası)','Damarların dolgunlaşması ve doku ödemi konkayı kalınlaştırır. Ortadaki bölmeyle konka arasındaki hava geçidi daralırken kemik aynı kalır.','Konkanın kemik çekirdeği ile üzerindeki ince mukoza tabakasını ayırt et. Hava geçidi açık kalır.'],
    secretion:['Sulu salgı','Burun salgısı ve hava geçişi','Şişmiş mukozaya artan sulu salgı eşlik eder. Akıntı ve tıkanıklık birlikte görülebilir. İki panelde konka kemikleri aynı büyüklüktedir.','Bu polenle karşılaşma sonrası belirgin şişlik veya sulu salgı artışı görülmüyor.'],
  },
  energy:'Aynı polen neden farklı yanıtlar oluşturur?',topics:['Duyarlanma','Erken yanıt','Belirtiler'],
  texts:[
    'Daha önceki temaslar sırasında oluşan özgül IgE, mast hücresinin yüzeyindeki yüksek afiniteli reseptörlere bağlanabilir. Bu sahne polenle yeniden karşılaşmada başlar.',
    'Mediyatörler damar geçirgenliğini ve dolgunluğunu artırır. Sulu akıntıda bez salgıları ve sinirsel refleksler de rol oynar. Sıvının doku içinde birikmesiyle burun yüzeyindeki salgı ayrı olaylardır.',
    'Kaşıntı, art arda hapşırma ve berrak akıntı görülebilir. Mevsimle ve ortamla ilişki önemlidir. Duyarlanmayı gösteren testler belirtilerle birlikte değerlendirilir.',
  ],
  limit:'Erken yanıt hızlandırıldı. Moleküller ve hava izleri şematiktir. Geç faz ve alt solunum yolları bu kesitin dışındadır.',
  brain:'Alt konkayı 3B aç',r1:'NHS hasta rehberi',r2:'Alerjik yanıt',r3:'Mast hücreleri',
};
export const en={
  title:'Allergic rhinitis and nasal obstruction',description:'Compare the effect of pollen on sensitised and non-sensitised nasal tissue.',
  plate:'Coronal nasal section, mast cell and small vessel',phases:['Pollen','IgE','Release','Blockage'],
  scales:[['Coronal section','Coronal section'],['No specific IgE','Previously sensitised'],['Vessel wall','Increased permeability'],['Open airway','Swollen lining']],
  labels:{
    cavity:['Nasal cavity','Cavitas nasi (nasal cavity)','Follow the inhaled pollen in both panels. The golden grains represent pollen and the thin lines trace airflow.'],
    turbinate:['Inferior turbinate','Concha nasalis inferior (inferior nasal concha)','The lining around the curved bone warms and humidifies air. The ring marks the tissue shown at higher magnification.'],
    mast:['Mast cell','Mast cell and granules','Find the granular cell beneath the epithelium. Previous sensitisation to this pollen enables a rapid response on re-exposure.','A mast cell containing granules lies beneath the epithelium. No IgE specific to this pollen is shown on its surface.'],
    ige:['Specific IgE','Pollen-specific immunoglobulin E (IgE)','The Y shapes represent IgE bound to the mast cell. A soluble allergen released from pollen cross-links neighbouring IgE molecules.','Exposure to this pollen does not trigger a specific IgE response here.'],
    release:['Mediators','Degranulation (release of granule contents)','An activated mast cell releases mediators such as histamine. The small dots represent these chemical messengers.','The mast cell retains its granules on exposure to this pollen.'],
    vessel:['Small vessel','Postcapillary venule','The vessel wall becomes more permeable. Fluid escapes into surrounding tissue while red cells remain inside the vessel.','There is no substantial leakage into the surrounding tissue.'],
    mucosa:['Mucosa','Tunica mucosa nasi (nasal mucosa)','Vascular engorgement and oedema thicken the soft tissue over the turbinate. The space next to the septum narrows while the bone stays the same size.','Distinguish the bony core of the turbinate from its thin lining. The airway remains open.'],
    secretion:['Watery discharge','Nasal secretions and airflow','Watery discharge increases as the mucosa swells. A runny nose can coexist with obstruction. Compare the unchanged bony cores.','No appreciable swelling or increase in watery discharge occurs here.'],
  },
  energy:'Why can the same pollen trigger different responses?',topics:['Sensitisation','Early response','Symptoms'],
  texts:[
    'Specific IgE produced after earlier exposure can bind high-affinity receptors on mast cells. This sequence starts on re-exposure to pollen.',
    'Mediators increase vascular permeability and engorgement. Glandular secretion and neural reflexes also contribute to a runny nose. Fluid collecting within the tissue and secretions on its surface are distinct phenomena.',
    'Itching, bouts of sneezing and clear discharge can occur. The time of year and the setting matter. Sensitisation tests are interpreted alongside the symptoms.',
  ],
  limit:'The early response is compressed in time. Molecules and airflow are schematic. The late response and lower airways are outside this section.',
  brain:'View inferior concha in 3D',r1:'NHS patient guide',r2:'Allergic response',r3:'Mast cells',
};
