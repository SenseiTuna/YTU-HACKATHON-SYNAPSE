export const seconds=18;
export const chapters=[0,.25,.445,.78];
export const positions={stomach:.085,duodenum:.199,ileum:.414,marrow:.47,erythroblast:.55,nucleus:.755,rbc:.844,neutrophil:1};

function smooth(t,a,b) {
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return u*u*(3-2*u);
}

export function frameAt(t) {
  const chapter=chapters.findLastIndex(start=>t>=start);
  const focus=t<.127?'stomach':t<.25?'duodenum':t<.445?'ileum':
    t<.51?'marrow':t<.61?'erythroblast':t<.78?'nucleus':t<.891?'rbc':'neutrophil';
  const bone=chapter>=2;
  return {
    chapter,focus,bone,open:1,depot:bone?'marrow':focus,
    gastric:smooth(t,.012,.123),binding:smooth(t,.127,.211),
    transit:smooth(t,.212,.324),uptake:smooth(t,.33,.413),
    approach:smooth(t,.46,.51),reveal:smooth(t,.485,.51),
    maturation:smooth(t,.545,.738),flow:smooth(t,.785,.979),
  };
}

export const tr={
  title:'B12 eksikliğinde kan hücreleri',
  description:'B12 emilimini, kemik iliğindeki olgunlaşmayı ve periferik kan yaymasını karşılaştırın.',
  ref:'Referans',case:'Vaka',pair:'Karşılaştır',view:'Görünüm',depot:'Yapı',auto:'Başlangıç',
  gastricCell:'Pariyetal hücre',bindingSite:'Duodenum',absorptionSite:'Terminal ileum',boneSite:'Kırmızı ilik',precursor:'Eritroblast',
  chromatin:'Çekirdek',redCell:'Eritrosit',whiteCell:'Nötrofil',
  section:'Mide',stores:'Emilim',sample:'İlik',growth:'Yayma',
  glass:'Saydamlık',labels:'Etiket',color:'Renk',play:'Oynat',pause:'Duraklat',restart:'Başa al',
  language:'English',phases:'Evre',timeline:'Zaman',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
  plate:'Mide, ince bağırsak, kemik iliği ve kan yayması',loading:'Örnekler hazırlanıyor…',
  fail:'3B görünüm başlatılamadı. Atlas içindeki sessiz kaydı açabilirsin.',
  scales:[
    ['İntrinsik faktör var','İntrinsik faktör eksik'],['B12 emilimi','Emilim azalmış'],
    ['Kemik iliği','Kemik iliği'],['Kan yayması','Kan yayması'],
  ],
  bone:'Omur gövdesi kesiti',
  marrow:['Medulla ossium rubra (kırmızı kemik iliği)','Emilim azalınca zamanla B12 depoları tükenebilir. Bu da kemik iliğinde kan hücrelerinin DNA sentezini aksatır. Halka, omur içindeki kırmızı iliği gösterir.'],
  stomach:['Gaster (mide) ve pariyetal hücre','Pariyetal hücre intrinsik faktör salgılar. B12’nin emilmesini sağlayan bu protein vakada eksik.'],
  duodenum:['Duodenum (onikiparmak bağırsağı)','Pankreas enzimleri B12’yi haptokorrinden ayırır. Referansta intrinsik faktör serbest kalan vitamini sarar. Vakada bu birleşme gerçekleşmez.'],
  ileum:['Ileum terminale (ince bağırsağın son bölümü)','Hücre yüzeyindeki reseptör, B12 ile intrinsik faktörün oluşturduğu kompleksi tanır. Vakada bu yolla emilim azalır.'],
  erythroblast:['Erythroblastus (eritroblast)','Kemik iliğindeki bu öncül hücre henüz çekirdeğini taşır. Olgunlaştıkça sitoplazmasında hemoglobin birikir. İki örnekte de sitoplazmanın rengi değişir.'],
  nucleus:['Nucleus (çekirdek)','B12 eksikliğinde DNA sentezi aksar. Sitoplazma olgunlaşırken çekirdek iri ve kromatini gevşek kalır. Bu uyumsuzluğu gösteren hücreye megaloblast denir.'],
  rbc:['Erythrocytus (eritrosit)','Şimdi periferik kan yaymasına bak. Olgun alyuvarlar çekirdeksizdir. Vakadaki iri, oval alyuvarlara makro-ovalosit denir.'],
  neutrophil:['Granulocytus neutrophilus (nötrofil)','İnce ipliklerle bağlanan lobları say. Vakada tek çekirdeğin altı lobu var. Bu hipersegmentasyon folat eksikliğinde de görülebilir.'],
  healthy:{
    stomach:'Midedeki pariyetal hücre intrinsik faktör salgılar. Küre B12’yi, açık halka intrinsik faktörü gösterir.',
    duodenum:'Pankreas enzimleri B12’yi haptokorrinden ayırır. Serbest kalan B12 intrinsik faktöre bağlanır.',
    ileum:'İntrinsik faktöre bağlanan B12, hücre yüzeyindeki reseptörler aracılığıyla içeri alınır.',
    marrow:'Omurun süngerimsi kemiğindeki kirişçiklerin arasında kan hücrelerinin geliştiği kırmızı ilik bulunur.',
    nucleus:'Olgunlaşma sırasında çekirdek küçülür ve kromatin sıkıca paketlenir. Bir sonraki basamakta hücre çekirdeğini dışarı atar.',
    rbc:'Yaymada olgun, çekirdeksiz alyuvarları incele. İki yüzü çukur olan bu hücrelerin ortası kenarlarından daha açık görünür.',
    neutrophil:'Bu örnekte nötrofilin tek çekirdeği ince ipliklerle birbirine bağlı üç lobdan oluşur.',
  },
  energy:'Emilim kusuru kan yapımını nasıl etkiler?',factors:'Mekanizma',biology:'Emilim',environment:'DNA sentezi',social:'Kan yayması',
  texts:[
    'Besinlerden ayrılan B12 önce haptokorrine bağlanır. Duodenumda bu protein parçalanır. Mideden gelen intrinsik faktör B12’yi bağlar. Bu kompleks terminal ileumda reseptör aracılı endositozla alınır.',
    'B12, DNA sentezinde kullanılan folatın yeniden kullanılabilmesine yardım eder. Eksikliğinde çekirdek olgunlaşması yavaşlar. Öncül hücrelerin bir kısmı dolaşıma çıkmadan ilikte ölür. Buna etkisiz eritropoez denir.',
    'Makro-ovalositler ve hipersegmente nötrofiller megaloblastik bir süreci düşündürür. Nedeni tek başına yaymadan anlaşılamaz. B12 eksikliğinde kansızlık gelişmeden de nörolojik bulgular görülebilir.',
  ],
  limit:'Bu hızlandırılmış örnek intrinsik faktör eksikliğini gösterir. Emilim, ilik ve kan ayrı ölçeklerdedir. Hücre sayıları temsili, iki panelin büyütmesi eşittir.',
  brain:'Mideyi 3B aç',r1:'NIH – B12',r2:'Merck – Megaloblastik anemi',r3:'NHLBI – B12 eksikliği',
  hint:'Küre B12’yi, iki parçalı kılıf haptokorrini, açık halka intrinsik faktörü gösterir. Sürükleyerek döndür. İki parmakla ya da tekerlekle yakınlaştırdıktan sonra sürükleyerek kaydır.',
};

export const en={
  title:'Blood cells in vitamin B12 deficiency',
  description:'Compare vitamin B12 absorption, bone marrow maturation and peripheral blood smears.',
  ref:'Reference',case:'Case',pair:'Compare',view:'View',depot:'Structure',auto:'Start',
  gastricCell:'Parietal cell',bindingSite:'Duodenum',absorptionSite:'Terminal ileum',boneSite:'Red marrow',precursor:'Erythroblast',
  chromatin:'Nucleus',redCell:'Red blood cell',whiteCell:'Neutrophil',
  section:'Stomach',stores:'Uptake',sample:'Marrow',growth:'Smear',
  glass:'Transparency',labels:'Labels',color:'Color',play:'Play',pause:'Pause',restart:'Restart',
  language:'Türkçe',phases:'Stage',timeline:'Time',in:'Zoom in',out:'Zoom out',reset:'Reset view',
  plate:'Stomach, small intestine, marrow and blood smear',loading:'Preparing samples…',
  fail:'3D view unavailable. Open the silent recording in the atlas.',
  scales:[
    ['Intrinsic factor present','Intrinsic factor deficient'],['B12 uptake','Reduced uptake'],
    ['Bone marrow','Bone marrow'],['Blood smear','Blood smear'],
  ],
  bone:'Vertebral body section',
  marrow:['Medulla ossium rubra (red bone marrow)','Reduced absorption can deplete B12 stores over time and impair DNA synthesis in developing blood cells. The ring marks red marrow within a vertebra.'],
  stomach:['Gaster (stomach) and parietal cell','A parietal cell releases intrinsic factor. This protein helps the body absorb vitamin B12. It is deficient in the case.'],
  duodenum:['Duodenum (first part of the small intestine)','Pancreatic enzymes release B12 from haptocorrin. Intrinsic factor binds the free vitamin in the reference sample. In the case, this binding step fails.'],
  ileum:['Ileum terminale (terminal ileum)','A receptor on the intestinal cell recognises the B12 and intrinsic factor complex. Less B12 is absorbed through this pathway in the case.'],
  erythroblast:['Erythroblastus (erythroblast)','This red cell precursor in the marrow still has a nucleus. Its cytoplasm changes colour in both samples as haemoglobin accumulates.'],
  nucleus:['Nucleus','B12 deficiency impairs DNA synthesis. The cytoplasm matures while the nucleus remains large with loose chromatin. A cell with this mismatch is called a megaloblast.'],
  rbc:['Erythrocytus (red blood cell)','Switch to a peripheral blood smear. Mature red cells have no nucleus. The large oval red cells in the case are called macro-ovalocytes.'],
  neutrophil:['Granulocytus neutrophilus (neutrophil)','Count the lobes connected by thin strands. The case shows a single nucleus with six lobes. This hypersegmentation can also occur in folate deficiency.'],
  healthy:{
    stomach:'A gastric parietal cell secretes intrinsic factor. The sphere represents B12 and the open ring represents intrinsic factor.',
    duodenum:'Pancreatic enzymes release B12 from haptocorrin. The free vitamin then binds to intrinsic factor.',
    ileum:'Receptors on intestinal cells mediate uptake of B12 bound to intrinsic factor.',
    marrow:'Blood cells develop in red marrow between the bony struts of the vertebral body.',
    nucleus:'As the cell matures, its nucleus shrinks and its chromatin condenses. The cell will expel the nucleus in the next step.',
    rbc:'Examine the mature red cells. They lack a nucleus. Their biconcave shape makes the centre appear paler than the rim.',
    neutrophil:'This neutrophil has a single nucleus with three lobes connected by thin strands.',
  },
  energy:'How does poor absorption affect blood formation?',factors:'Mechanism',biology:'Absorption',environment:'DNA synthesis',social:'Blood smear',
  texts:[
    'B12 released from food first binds to haptocorrin. Enzymes break down this protein in the duodenum. Intrinsic factor from the stomach binds B12. Receptors in the terminal ileum take up the complex by endocytosis.',
    'Vitamin B12 helps recycle folate for DNA synthesis. Deficiency slows nuclear maturation. Some red cell precursors die in the marrow before reaching the circulation. This is called ineffective erythropoiesis.',
    'Macro-ovalocytes and hypersegmented neutrophils suggest a megaloblastic process. Identifying the cause requires more than a smear. B12 deficiency can cause neurological symptoms even without anaemia.',
  ],
  limit:'This time-compressed example shows intrinsic factor deficiency. The gut, marrow and blood appear at different scales. Both panels use the same magnification. Cell counts are illustrative.',
  brain:'View stomach in 3D',r1:'NIH – Vitamin B12',r2:'Merck – Megaloblastic anaemias',r3:'NHLBI – B12 deficiency',
  hint:'The sphere represents B12, the two-part shell haptocorrin and the open ring intrinsic factor. Drag to rotate. Pinch or use the mouse wheel to zoom, then drag to pan.',
};
