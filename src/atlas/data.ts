export type CaseId = 'normal' | 'aortic' | 'mitral';
export type Phase = 'filling' | 'pumping';
export type AnswerId = 'fill' | 'forward' | 'both';
export type Valve = 'mitral' | 'aortic';
export type ValveState = 'neutral' | 'open' | 'closed' | 'narrow' | 'leak';

export const phaseLabels: Record<Phase, string> = {
  filling: 'Dolum',
  pumping: 'Pompalama',
};

export const questions: Record<Phase, string> = {
  filling: 'Dolum sırasında kan hangi yolu izler?',
  pumping: 'Pompalama sırasında kan hangi yolu izler?',
};

const fillAnswer = { id: 'fill', label: 'Sol kulakçıktan sol karıncığa' } as const;
const forwardAnswer = { id: 'forward', label: 'Sol karıncıktan aortaya' } as const;
const bothAnswer = { id: 'both', label: 'Sol karıncıktan aortaya ve sol kulakçığa' } as const;

export const answerOptions: Record<Phase, { id: AnswerId; label: string }[]> = {
  filling: [fillAnswer, forwardAnswer, bothAnswer],
  pumping: [forwardAnswer, bothAnswer, fillAnswer],
};

export const cardiacCycleSource = {
  label: 'OpenStax · Kalp döngüsü',
  url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/19-3-cardiac-cycle',
};

export const heartAnatomySource = {
  label: 'OpenStax · Kalp anatomisi',
  url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/19-1-heart-anatomy',
};
export type Flow = 'atrium-to-ventricle' | 'ventricle-to-aorta' | 'ventricle-to-atrium';
export type AtlasCase = {
  id: CaseId;
  name: string;
  short: string;
  structure: string;
  focusValves: Valve[];
  source: {
    label: string;
    url: string;
  };
  lessons: Record<Phase, string>;
  mechanisms: Record<Phase, string>;
  flows: Record<Phase, Flow[]>;
};
export const cases: AtlasCase[] = [{
  id: 'normal',
  name: 'Normal dolaşım',
  short: 'Sağlıklı kapak işleyişi',
  structure: 'Mitral ve aort kapakları',
  focusValves: ['mitral', 'aortic'],
  source: {
    label: 'NHLBI · Kalpte kan akışı',
    url: 'https://www.nhlbi.nih.gov/health/heart/blood-flow'
  },
  lessons: {
    filling: 'Dolumda mitral kapak açılır ve kan sol kulakçıktan sol karıncığa geçer.',
    pumping: 'Mitral kapak kapanır. Kan sol karıncıktan aort kapağı üzerinden aortaya ilerler.'
  },
  mechanisms: {
    filling: 'Sol karıncık gevşeyince basıncı düşer. Kulakçık basıncı karıncık basıncını aştığında mitral yaprakçıklar açılır ve dolumun büyük bölümü kulakçık kasılmadan gerçekleşir.',
    pumping: 'Artan karıncık basıncı önce mitral kapağı kapatır. Sol karıncık basıncı aort basıncını aştığında aort kapağı açılır ve kan aortaya atılır.',
  },
  flows: {
    filling: ['atrium-to-ventricle'],
    pumping: ['ventricle-to-aorta']
  }
}, {
  id: 'aortic',
  name: 'Aort darlığı',
  short: 'Daralmış aort kapağı',
  structure: 'Aort kapağı',
  focusValves: ['aortic'],
  source: {
    label: 'AHA · Aort darlığı',
    url: 'https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-aortic-valve-stenosis'
  },
  lessons: {
    filling: 'Dolumda kan mitral kapaktan sol kulakçıktan sol karıncığa geçer.',
    pumping: 'Aort kapağı açıklığı daralmıştır. Kan yine sol karıncıktan aortaya ilerler, ancak dar açıklık akışı sınırlar.'
  },
  mechanisms: {
    filling: 'Bu evrede aort kapağının iki tarafındaki basınç farkı kapağı kapalı tutar. Gevşeyen sol karıncığın basıncı düşünce mitral kapak açılır ve karıncık dolar.',
    pumping: 'Dar açıklık kanın çıkışına direnç oluşturur. Sol karıncık, kanı bu açıklıktan aortaya itmek için daha fazla çalışır.',
  },
  flows: {
    filling: ['atrium-to-ventricle'],
    pumping: ['ventricle-to-aorta']
  }
}, {
  id: 'mitral',
  name: 'Mitral yetersizliği',
  short: 'Tam kapanmayan mitral kapak',
  structure: 'Mitral kapak',
  focusValves: ['mitral'],
  source: {
    label: 'AHA · Mitral yetersizliği',
    url: 'https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-mitral-valve-regurgitation'
  },
  lessons: {
    filling: 'Dolumda kan mitral kapaktan sol kulakçıktan sol karıncığa geçer.',
    pumping: 'Pompalamada kan aortaya ilerlerken tam kapanmayan mitral kapaktan bir bölümü sol kulakçığa geri kaçar.'
  },
  mechanisms: {
    filling: 'Gevşeyen sol karıncığın basıncı kulakçık basıncının altına iner. Bu basınç farkı, kanı açık mitral kapaktan karıncığa taşır.',
    pumping: 'Sol karıncık kasıldığında içindeki basınç sol kulakçık basıncını aşar. Mitral yaprakçıklar tam birleşmediğinde bu basınç farkı sol kulakçığa doğru ikinci bir akış yolu oluşturur.',
  },
  flows: {
    filling: ['atrium-to-ventricle'],
    pumping: ['ventricle-to-aorta', 'ventricle-to-atrium']
  }
}];
export type LessonRequest = {
  vaka: string;
  evre: string;
  yapı: string;
  soru: string;
  kaynaklıDersÖzeti: string;
};

export function getMechanismSource(item: AtlasCase, phase: Phase) {
  return phase === 'filling' || item.id === 'normal' ? cardiacCycleSource : item.source;
}

export function lessonRequest(item: AtlasCase, phase: Phase, question: string): LessonRequest {
  const source = getMechanismSource(item, phase);
  return {
    vaka: item.name,
    evre: phaseLabels[phase],
    yapı: item.structure,
    soru: question,
    kaynaklıDersÖzeti: `${item.mechanisms[phase]} Kaynak: ${source.url}`,
  };
}

export function correctAnswer(item: AtlasCase, phase: Phase): AnswerId {
  const flows = item.flows[phase];
  if (flows.includes('atrium-to-ventricle')) return 'fill';
  return flows.includes('ventricle-to-atrium') ? 'both' : 'forward';
}

export function getValveStates(item: AtlasCase, phase: Phase, revealed: boolean): Record<Valve, ValveState> {
  if (!revealed) return { mitral: 'neutral', aortic: 'neutral' };
  if (phase === 'filling') return { mitral: 'open', aortic: 'closed' };

  return {
    mitral: item.id === 'mitral' ? 'leak' : 'closed',
    aortic: item.id === 'aortic' ? 'narrow' : 'open',
  };
}
