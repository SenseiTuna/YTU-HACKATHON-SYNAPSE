export const seconds=18;
export const chapters=[0,.21,.474,.798];
export const positions={auto:0,cornea:.044,iris:.154,lens:.262,capsule:.363,nucleus:.564,retina:.732,vision:1};

function smooth(t,a,b){
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return u*u*(3-2*u);
}
export function frameAt(t){
  const chapter=chapters.findLastIndex(x=>t>=x);
  const focus=t<.117?'cornea':t<.21?'iris':t<.324?'lens':t<.405?'capsule':
    t<.65?'nucleus':t<.798?'retina':'vision';
  return {
    chapter,focus,depot:focus,open:1,approach:0,reveal:0,
    travel:smooth(t,0,.201),opacity:.24*smooth(t,.211,.481)+.76*smooth(t,.405,.949),
  };
}

export const tr={
  title:'Yaşa bağlı katarakt',
  description:'Mercek çekirdeğindeki bulanıklığın ışık saçılımını ve görüntü kontrastını nasıl etkilediğini inceleyin.',
  plate:'Gözün optik ekseni boyunca kesit ve örnek görüş manzarası',language:'English',
  phases:'Evreler',start:'Işık yolu',age:'Mercek',scatter:'Saçılım',contrast:'Kontrast',
  part:'Yapı',auto:'Başlangıç',front:'Kornea',diaphragm:'İris',crystal:'Mercek',cover:'Mercek kapsülü',
  core:'Mercek çekirdeği',layer:'Retina',vista:'Görüş penceresi',
  view:'Görünüm',pair:'Karşılaştır',ref:'Referans',case:'Vaka',
  play:'Oynat',pause:'Duraklat',restart:'Başa al',timeline:'Zaman',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  glass:'Saydamlık',labels:'Etiket',color:'Renk',
  scales:[
    ['Aynı manzara','Aynı manzara'],
    ['Saydam mercek','Çekirdekte başlayan bulanıklık'],
    ['Retinada dar odak','Odak çevresine saçılan ışık'],
    ['Belirgin sınırlar','Azalan kontrast'],
  ],
  cornea:['Cornea (kornea)','Işık öndeki saydam korneada yön değiştirir. Alt pencerede gözün baktığı manzarayı izleyin.'],
  iris:['Iris (iris)','İrisin ortasındaki açıklık göz bebeğidir. Işık bu açıklıktan merceğe geçer.'],
  lens:['Lens (göz merceği)','İrisin arkasındaki doğal mercek, korneayla birlikte ışığı retinaya odaklar. Yıllar içinde merceğin içi bulanıklaşabilir.'],
  capsule:['Capsula lentis (mercek kapsülü)','İnce kapsül merceği sarar. Bu örnekte bulanıklık kapsülün içinde, merceğin merkezinde başlar.','İnce, saydam kapsül doğal merceğin dış sınırını oluşturur.'],
  nucleus:['Nucleus lentis (mercek çekirdeği)','Çekirdek sararıp saydamlığını yitirdikçe içinden geçen ışığın bir bölümü farklı yönlere saçılır.','Saydam çekirdekten geçen ışık dar bir demet halinde retinaya yönelir.'],
  retina:['Retina (ağ tabaka)','Doğrudan gelen ışık aynı noktada odaklanır. Saçılan ışık komşu alanlara da ulaştığı için koyu bölgeler aydınlanır.','Aynı uzak noktadan gelen ışınlar retinanın üzerinde birleşir.'],
  vision:['Görüş penceresi','Deniz fenerinin şeritlerine ve yelkenlere bakın. Gözün uzunluğu değişmeden, saçılan ışık açık ve koyu alanlar arasındaki farkı azaltır.','Deniz fenerinin şeritlerini ve gökyüzünün önündeki yelkenleri ayırt edebilirsiniz.'],
  more:'Gözün uzunluğu aynıyken kontrast neden düşer?',factors:'Optik mekanizma',
  texts:[
    'Doğal mercekteki proteinler yaşla değişip kümelenebilir. Nükleer kataraktta saydamlık kaybı özellikle merkezdeki çekirdeği etkiler. Başlangıçta görme az etkilenebilir.',
    'Kesitteki ana demet, uzaktaki tek bir noktadan gelen ışığı temsil eder. Çekirdekten ayrılan ışınlar, ileri saçılmanın ışığı retinada daha geniş bir alana yaymasını gösterir.',
    'Parlak bir bölgeden gelen ışığın bir kısmı komşu karanlık ayrıntılara ulaşır. Bu ışık, manzaranın üzerinde ince bir perde varmış gibi kontrastı azaltabilir ve kamaşmaya yol açabilir.',
  ],
  limit:'Bu örnekte saçılmayı ayrı incelemek için odak konumu sabit tutuldu. Gerçek kataraktta kırma gücü de değişebilir. Görüş penceresi kişisel görme düzeyini ölçmez.',
  hint:'Yıllara yayılan değişim ve ışık hareketi temsilîdir. Döndürmek için sürükleyin. Yakınlaştırınca kesiti kaydırabilirsiniz.',
  atlas:'Atlasta mercek',nei:'NEI · Katarakt',ncbi:'NCBI · Nükleer katarakt',study:'Işık saçılımı çalışması',
  loading:'Göz kesitleri hazırlanıyor…',fail:'Kesitler açılamadı. WebGL desteğini kontrol edip sayfayı yenileyin.',
};

export const en={
  title:'Age-related cataract',
  description:'Explore how clouding in the centre of the natural lens scatters light and reduces image contrast.',
  plate:'Eye section along the optical axis and a simulated view of a landscape',language:'Türkçe',
  phases:'Phases',start:'Light path',age:'Lens',scatter:'Scatter',contrast:'Contrast',
  part:'Structure',auto:'Start',front:'Cornea',diaphragm:'Iris',crystal:'Lens',cover:'Lens capsule',
  core:'Lens nucleus',layer:'Retina',vista:'Simulated view',
  view:'View',pair:'Compare',ref:'Reference',case:'Case',
  play:'Play',pause:'Pause',restart:'Restart',timeline:'Time',in:'Zoom in',out:'Zoom out',reset:'Reset view',
  glass:'Transparency',labels:'Labels',color:'Colour',
  scales:[
    ['Same scene','Same scene'],
    ['Clear lens','Early nuclear clouding'],
    ['Narrow retinal focus','Light scattered around the focus'],
    ['Distinct edges','Reduced contrast'],
  ],
  cornea:['Cornea','Light bends as it enters the clear front surface of the eye. The window below shows the scene in view.'],
  iris:['Iris','Light passes through the pupil, the opening in the centre of the iris, to reach the lens.'],
  lens:['Crystalline lens','Behind the iris, the natural lens works with the cornea to focus light onto the retina. The lens can cloud over the years.'],
  capsule:['Capsula lentis (lens capsule)','A thin capsule surrounds the lens. Clouding begins inside it, in the centre of the lens in this example.','A thin transparent capsule encloses the natural lens.'],
  nucleus:['Nucleus lentis (lens nucleus)','As the nucleus yellows and becomes less transparent, it scatters some of the passing light in other directions.','Light passing through the clear nucleus travels towards the retina in a narrow beam.'],
  retina:['Retina','Direct rays still converge at the same point. Scattered light also reaches nearby areas and brightens dark regions.','Rays from one distant point converge on the retina.'],
  vision:['Simulated view','Look at the stripes on the lighthouse and the sails. Scattered light reduces the contrast between bright and dark areas while eye length stays the same.','The stripes on the lighthouse and the sails stand out against the sky.'],
  more:'Why does contrast fall if eye length stays the same?',factors:'Optical mechanism',
  texts:[
    'Proteins in the natural lens can change and clump together with age. A nuclear cataract affects the central part of the lens. Vision may change very little at first.',
    'The main bundle represents light from a single distant point. The rays separating in the nucleus illustrate how forward scatter spreads light over a larger area of the retina.',
    'Some light from a bright area reaches neighbouring dark details. It can veil the scene, reducing contrast and causing glare.',
  ],
  limit:'The model holds the focal point fixed to isolate scattering. A cataract can also change refractive power. The simulated view cannot measure an individual’s vision.',
  hint:'The time course over years and the motion of light are illustrative. Drag to rotate, or to pan when zoomed in.',
  atlas:'Lens in the atlas',nei:'NEI · Cataracts',ncbi:'NCBI · Nuclear cataract',study:'Light scattering study',
  loading:'Preparing eye sections…',fail:'Unable to display the sections. Check WebGL support and reload the page.',
};
