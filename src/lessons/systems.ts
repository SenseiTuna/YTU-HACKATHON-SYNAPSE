export type SystemId = 'circulatory' | 'respiratory' | 'nervous' | 'urinary' | 'digestive';
export type GeneralSystemId = Exclude<SystemId, 'circulatory'>;
export type LessonId = 'asthma' | 'ms' | 'stone' | 'reflux';

export const systems: { id: SystemId; name: string; structure: string }[] = [
  { id: 'circulatory', name: 'Dolaşım sistemi', structure: 'Kalp ve damarlar' },
  { id: 'respiratory', name: 'Solunum sistemi', structure: 'Akciğerler ve hava yolları' },
  { id: 'nervous', name: 'Sinir sistemi', structure: 'Beyin ve sinirler' },
  { id: 'urinary', name: 'Üriner sistem', structure: 'Böbrekler ve idrar yolları' },
  { id: 'digestive', name: 'Sindirim sistemi', structure: 'Mide ve bağırsaklar' },
];

export type GeneralLesson = {
  id: LessonId;
  name: string;
  system: GeneralSystemId;
  structure: string;
  objective: string;
  question: string;
  choices: { id: string; text: string }[];
  correct: string;
  explanation: string;
  normal: string;
  source: { label: string; url: string };
};

export const generalLessons: GeneralLesson[] = [
  {
    id: 'asthma', name: 'Astım', system: 'respiratory', structure: 'Bronş',
    objective: 'Hava yolunun daralmasının hava geçişini nasıl etkilediğini açıkla.',
    question: 'Astımda bronş daraldığında hava geçişi nasıl değişir?',
    choices: [
      { id: 'less', text: 'Havanın geçişi zorlaşır.' },
      { id: 'more', text: 'Hava daha kolay geçer.' },
      { id: 'same', text: 'Hava geçişi etkilenmez.' },
    ],
    correct: 'less',
    explanation: 'Hava yolunun duvarındaki şişme ve çevresindeki kasların sıkılması açıklığı daraltır; hava geçişi zorlaşır.',
    normal: 'Açık bronşta hava akciğerlere girip çıkabilir.',
    source: { label: 'NHLBI · Astım atağı', url: 'https://www.nhlbi.nih.gov/health/asthma/attacks' },
  },
  {
    id: 'ms', name: 'Multipl skleroz', system: 'nervous', structure: 'Miyelinli sinir lifi',
    objective: 'Miyelinin sinir iletimindeki rolünü ve hasarın etkisini açıkla.',
    question: 'Miyelin hasarı sinir iletimini nasıl etkileyebilir?',
    choices: [
      { id: 'faster', text: 'Sinyal her zaman hızlanır.' },
      { id: 'slower', text: 'Sinyal yavaşlayabilir veya kesilebilir.' },
      { id: 'same', text: 'Sinyal hiç etkilenmez.' },
    ],
    correct: 'slower',
    explanation: 'MS’te bağışıklık sistemi miyeline zarar verebilir. Bu hasar, sinir lifi boyunca iletilen sinyali yavaşlatabilir veya engelleyebilir.',
    normal: 'Miyelin, sinir lifi boyunca sinyalin hızlı iletilmesine yardımcı olur.',
    source: { label: 'NINDS · Multipl skleroz', url: 'https://www.ninds.nih.gov/sites/default/files/2025-05/multiple-sclerosis-hope-through-research.pdf' },
  },
  {
    id: 'stone', name: 'Böbrek taşı', system: 'urinary', structure: 'Böbrek ve üreter',
    objective: 'Üreterin idrar akışındaki rolünü ve taşın olası etkisini değerlendir.',
    question: 'Üreterdeki bir taş idrar akışını nasıl etkileyebilir?',
    choices: [
      { id: 'faster', text: 'İdrar her zaman daha hızlı geçer.' },
      { id: 'block', text: 'İdrarın mesaneye akışı engellenebilir.' },
      { id: 'same', text: 'İdrar akışı değişmez.' },
    ],
    correct: 'block',
    explanation: 'Üretere yerleşen bir taş geçiş yolunu kısmen veya tamamen kapatabilir ve böbrekten mesaneye idrar akışını engelleyebilir.',
    normal: 'İdrar böbrekten üreter boyunca mesaneye akar.',
    source: { label: 'NIDDK · Böbrek taşları', url: 'https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-stones/definition-facts' },
  },
  {
    id: 'reflux', name: 'Gastroözofageal reflü', system: 'digestive', structure: 'Yemek borusu ve mide',
    objective: 'Mide ile yemek borusu arasındaki içerik hareketini değerlendir.',
    question: 'Reflü sırasında mide içeriği hangi yöne hareket eder?',
    choices: [
      { id: 'up', text: 'Mideden yemek borusuna geri çıkar.' },
      { id: 'down', text: 'Yalnızca yemek borusundan mideye iner.' },
      { id: 'none', text: 'Mide içeriği hareket etmez.' },
    ],
    correct: 'up',
    explanation: 'Alt yemek borusu sfinkteri zayıfladığında veya uygun olmayan zamanda gevşediğinde mide içeriği yemek borusuna geri kaçabilir.',
    normal: 'Yutulan içerik yemek borusundan mideye ilerler; alt sfinkter geri kaçışı sınırlar.',
    source: { label: 'NIDDK · Reflü ve GERD', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults' },
  },
];

