export const seconds=18;
export const chapters=[0,.4,.68,.98];
export const positions={
  auto:0,canal:.04,drum:.119,malleus:.195,incus:.206,stapes:.227,
  tube:.40,pharynx:.306,cavity:.507,fluid:.68,bulge:.839,motion:1,
};

export function ease(x,a,b){
  const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
}

// A swallow briefly opens the cartilaginous lumen. The same oscillation
// drives both ears. The response, not the stimulus, changes with disease.
export function frameAt(t,selected){
  const chapter=t<.25?0:t<.47?1:t<.71?2:3;
  let focus=t<.075?'canal':t<.16?'drum':t<.25?'malleus':t<.34?'pharynx':
    t<.47?'tube':t<.57?'cavity':t<.71?'fluid':t<.85?'bulge':'motion';
  if((selected==='incus'||selected==='stapes') && positions[selected]===t) focus=selected;
  const time=t*seconds;
  const swallow=at=>ease(time,at-.47,at-.025)*(1-ease(time,at+.46,at+1.04));
  return {
    chapter,focus,depot:focus,open:1,approach:0,reveal:0,time,
    settle:ease(t,0,.108),swallow:[1.75,4.25,6.93,10.4,13.65,17.57].reduce((v,a)=>v+swallow(a),0),
    obstruction:ease(t,.25,.399),inflammation:ease(t,.471,.681),
    effusion:ease(t,.50,.844),pressure:ease(t,.71,.90),
  };
}

export const tr={
  title:'Akut orta kulak iltihabı',
  description:'Aynı ses uyaranında sağlıklı kulak zarı ile orta kulakta sıvı biriken örneği karşılaştırın.',
  plate:'Dış kulak yolu, kulak zarı, kemikçikler ve işitme tüpü kesiti',
  ref:'Referans',case:'Vaka',pair:'Karşılaştır',view:'Görünüm',part:'Yapı',auto:'Başlangıç',
  start:'Sağlıklı kulak',block:'Tüp daralması',fill:'Sıvı birikimi',pressure:'Bombeleşme',
  outer:'Dış kulak yolu',membrane:'Kulak zarı',hammer:'Çekiç',anvil:'Örs',stirrup:'Üzengi',
  auditory:'İşitme tüpü',throat:'Nazofarenks',middle:'Orta kulak boşluğu',effusion:'Orta kulakta sıvı',
  convex:'Bombeleşme',response:'Zar hareketi',
  play:'Oynat',pause:'Duraklat',restart:'Başa al',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  glass:'Saydamlık',labels:'Etiket',color:'Renk',phases:'Evre',timeline:'Zaman',language:'English',
  loading:'Kesitler hazırlanıyor…',fail:'3B görüntü açılamadı. WebGL desteğini kontrol edip sayfayı yenile.',
  scales:[
    ['Hava dolu boşluk','Hava dolu boşluk'],['Tüp açılabilir','Açılma kısıtlı'],
    ['Zar arkası havalı','Zar arkasında sıvı'],['Serbest hareket','Azalmış hareket'],
  ],
  canal:['Meatus acusticus externus (dış kulak yolu)','Soldaki dalgalar iki kulağa da aynı sesi taşır. Kulak yolu, ince zarla sonlanır.'],
  drum:['Membrana tympanica (kulak zarı)','Zar, dış kulak yolunu hava dolu orta kulaktan ayırır. Sesle ileri geri titreşir. Alttaki iz bu hareketi büyüterek gösterir.'],
  malleus:['Malleus (çekiç)','Zara bağlı çekiç sapı onunla birlikte hareket eder. Titreşim örs ve üzengi üzerinden iç kulağa iletilir.'],
  incus:['Incus (örs)','Çekicin başıyla eklem yapan örsün uzun kolu aşağı iner ve üzengiye bağlanır.'],
  stapes:['Stapes (üzengi)','İki kolu arasındaki açıklığı izle. Üzenginin tabanı orta kulağın iç duvarındaki oval pencereye oturur.'],
  pharynx:['Pars nasalis pharyngis (nazofarenks)','Sağ alttaki tüp, orta kulaktan genze doğru iner. Üst solunum yolu enfeksiyonundan sonra tüpün iç yüzü şişebilir.'],
  tube:['Tuba auditiva (işitme tüpü)','Yutkunurken kısa süre açılan tüp orta kulağı havalandırır. Bu vakada şişlik tüpün açılmasını kısıtlar.'],
  cavity:['Cavitas tympani (orta kulak boşluğu)','Zarın arkasındaki boşluğu izle. Bu örnekte havalanma bozulduktan sonra orta kulak mukozasında akut iltihap gelişir.'],
  fluid:['Orta kulak efüzyonu','Sıvı sağlam zarın arkasında yükselir. Dış kulak yolu açık kalır. Tek başına sıvı görülmesi akut enfeksiyon anlamına gelmez.'],
  bulge:['Kulak zarında bombeleşme','İltihaplı orta kulakta biriken sıvının basıncı zarı sola, dış kulak yoluna doğru iter. Kenarları tutunan zar bütünlüğünü korur.'],
  motion:['Aynı sesle azalan zar hareketi','Dışarı doğru bombeleşen zar aynı sesle artık daha az titreşir. Her kesitin altındaki iz, zarın kendi duruşu çevresindeki hareketini gösterir.'],
  refNames:{fluid:'Hava dolu orta kulak',bulge:'Kulak zarının konumu',motion:'Sağlıklı zar hareketi'},
  healthy:{
    pharynx:'İşitme tüpünün geniz ağzı orta kulaktan daha aşağıdadır.',
    tube:'Normalde kapalı olan kıkırdak bölüm yutkunurken kısa süre açılır. Orta kulaktaki hava basıncının dengelenmesine yardım eder.',
    cavity:'Zarın iç tarafındaki hava dolu boşlukta çekiç, örs ve üzengi bulunur.',
    fluid:'Zarın arkasındaki boşluk havalıdır. Arada sıvı seviyesi görülmez.',
    bulge:'Sağlıklı zarın merkezi, çekicin sapına tutunduğu noktada hafifçe içeri çekiktir.',
    motion:'Ses dalgaları sağlıklı zarı ileri geri hareket ettirir. Alttaki iz bu hareketin büyütülmüş gösterimidir.',
  },
  more:'Zar hareketi nasıl karşılaştırılır?',factors:'Orta kulak işlevi',
  texts:[
    'Tüp öne, içe ve aşağı doğru ilerleyerek nazofarenkse açılır. Çocuklarda daha yatay seyreder. Açılıp kapanma, yutkunma sırasında havalanmayı temsil eder.',
    'Bu kesitte sıvı, kulak zarının orta kulak tarafındadır. Dış kulak yolunda bulunan kulak kiriyle karıştırılmamalıdır. Akut iltihap olmadan da efüzyon görülebilir.',
    'Soldan gelen yaylar ortak ses uyaranıdır. Alt iz, zarın ortasındaki titreşimi iki panelde aynı ölçekte gösterir. Kalıcı yer değişimini zarın kesitteki biçiminden izle.',
  ],
  limit:'Temsili eğik kesit. Süreç hızlandırıldı, titreşim yavaşlatılıp büyütüldü. İz klinik ölçüm değildir. Zar bu vakada delinmez.',
  hearing:'NIDCD işitme',nidcd:'NIDCD kulak enfeksiyonları',cdc:'CDC klinik bulgular',anatomyRef:'Orta kulak anatomisi',
  hint:'Döndürmek için yana, kaydırmak için yukarı veya aşağı sürükle. İki parmakla ya da tekerlekle yakınlaş. Saydamlık kesitin ön yüzünü ayarlar.',
};

export const en={
  title:'Acute otitis media',description:'Compare two eardrums responding to the same sound with and without fluid in the middle ear.',
  plate:'Section of the ear canal, eardrum, ossicles and auditory tube',
  ref:'Reference',case:'Case',pair:'Compare',view:'View',part:'Structure',auto:'Start',
  start:'Healthy ear',block:'Tube narrowing',fill:'Fluid build-up',pressure:'Bulging',
  outer:'Ear canal',membrane:'Eardrum',hammer:'Malleus',anvil:'Incus',stirrup:'Stapes',
  auditory:'Auditory tube',throat:'Nasopharynx',middle:'Middle ear cavity',effusion:'Middle ear fluid',
  convex:'Bulging',response:'Drum movement',
  play:'Play',pause:'Pause',restart:'Restart',in:'Zoom in',out:'Zoom out',reset:'Reset view',
  glass:'Transparency',labels:'Labels',color:'Color',phases:'Stage',timeline:'Time',language:'Türkçe',
  loading:'Preparing sections…',fail:'Unable to display the 3D view. Check WebGL support and reload.',
  scales:[
    ['Air-filled cavity','Air-filled cavity'],['Tube can open','Limited opening'],
    ['Air behind drum','Fluid behind drum'],['Free movement','Reduced movement'],
  ],
  canal:['Meatus acusticus externus (ear canal)','The waves from the left carry the same sound to both ears. The canal ends at a thin membrane.'],
  drum:['Membrana tympanica (eardrum)','The eardrum separates the canal from the air-filled middle ear. Sound makes it vibrate. The trace below magnifies this movement.'],
  malleus:['Malleus (hammer)','The handle of the malleus moves with the drum. The incus and stapes carry the vibration towards the inner ear.'],
  incus:['Incus (anvil)','The incus articulates with the head of the malleus. Its long limb descends to meet the stapes.'],
  stapes:['Stapes (stirrup)','Look between the two limbs. The footplate sits in the oval window on the inner wall of the middle ear.'],
  pharynx:['Pars nasalis pharyngis (nasopharynx)','The tube at the lower right runs down to the back of the nose. Its lining may swell after an upper respiratory infection.'],
  tube:['Tuba auditiva (auditory tube)','Swallowing briefly opens the tube to ventilate the middle ear. Here, swelling limits that opening.'],
  cavity:['Cavitas tympani (middle ear cavity)','Watch the space behind the drum. In this example acute inflammation develops in the middle ear lining after ventilation is impaired.'],
  fluid:['Middle ear effusion','Fluid rises behind the intact eardrum. The external canal stays clear. Fluid alone does not establish acute infection.'],
  bulge:['Bulging eardrum','Pressure from fluid in the inflamed middle ear pushes the eardrum to the left into the ear canal. The edges stay attached and the membrane remains intact.'],
  motion:['Reduced response to the same sound','The bulging drum vibrates less under the same stimulus. The trace below each ear shows motion about its own resting position.'],
  refNames:{fluid:'Air-filled middle ear',bulge:'Eardrum position',motion:'Healthy eardrum movement'},
  healthy:{
    pharynx:'The tube opens into the nasopharynx below the level of the middle ear.',
    tube:'The cartilaginous segment is normally closed. It opens briefly during swallowing to help equalise pressure.',
    cavity:'The air space beyond the drum houses the malleus, incus and stapes.',
    fluid:'Air fills the middle ear. There is no fluid level behind the drum.',
    bulge:'The healthy membrane dips slightly inward where it attaches to the handle of the malleus.',
    motion:'Sound waves move the normal drum back and forth. The trace below magnifies this movement.',
  },
  more:'How can you compare eardrum motion?',factors:'Middle ear function',
  texts:[
    'The auditory tube runs forwards, inwards and downwards to the nasopharynx. It lies more horizontally in children. Brief opening represents ventilation during swallowing.',
    'The fluid in this example lies behind the eardrum. Wax would lie in the external canal. Middle ear fluid can occur without acute infection.',
    'The arcs entering from the left represent the same sound. Both traces show vibration at the centre of the drum on the same scale. The section shows the change in resting shape.',
  ],
  limit:'Illustrative oblique section. Disease progression is compressed. Vibration is enlarged and slowed. The trace is qualitative. The membrane remains intact in this case.',
  hearing:'NIDCD hearing',nidcd:'NIDCD ear infections',cdc:'CDC clinical signs',anatomyRef:'Middle ear anatomy',
  hint:'Drag sideways to rotate or vertically to pan. Pinch or scroll to zoom. Transparency adjusts the front of the section.',
};
