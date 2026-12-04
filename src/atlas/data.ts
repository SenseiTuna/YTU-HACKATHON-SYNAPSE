export type CaseId = 'normal' | 'aortic' | 'mitral';
export type Phase = 'filling' | 'pumping';
export type Valve = 'mitral' | 'aortic';
export type ValveState = 'neutral' | 'open' | 'closed' | 'narrow' | 'leak';

export const phaseLabels: Record<Phase, string> = {
  filling: 'Dolum',
  pumping: 'Pompalama',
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
  phaseFindings: Record<Phase, string>;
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
  phaseFindings: {
    filling: 'Dolumda mitral kapak açılır ve kan sol kulakçıktan sol karıncığa geçer.',
    pumping: 'Mitral kapak kapanır. Kan sol karıncıktan aort kapağı üzerinden aortaya ilerler.'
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
  phaseFindings: {
    filling: 'Dolumda kan sol kulakçıktan açık mitral kapak yoluyla sol karıncığa geçer.',
    pumping: 'Aort kapağı açıklığı daralmıştır. Kan yine sol karıncıktan aortaya ilerler, ancak dar açıklık akışı sınırlar.'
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
  phaseFindings: {
    filling: 'Dolumda kan sol kulakçıktan açık mitral kapak yoluyla sol karıncığa geçer.',
    pumping: 'Pompalamada kan aortaya ilerlerken tam kapanmayan mitral kapaktan bir bölümü sol kulakçığa geri kaçar.'
  },
  flows: {
    filling: ['atrium-to-ventricle'],
    pumping: ['ventricle-to-aorta', 'ventricle-to-atrium']
  }
}];

export function getValveStates(item: AtlasCase, phase: Phase, revealed: boolean): Record<Valve, ValveState> {
  if (!revealed) return { mitral: 'neutral', aortic: 'neutral' };
  if (phase === 'filling') return { mitral: 'open', aortic: 'closed' };

  return {
    mitral: item.id === 'mitral' ? 'leak' : 'closed',
    aortic: item.id === 'aortic' ? 'narrow' : 'open',
  };
}
