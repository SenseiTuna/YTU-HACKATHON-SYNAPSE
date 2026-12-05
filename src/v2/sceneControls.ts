export type SceneCommand = 'zoom-in' | 'pause' | 'compare';
export type ControlledModel = 'parkinson' | 'aortic' | 'asthma';
export const sceneControlsChannel = 'vitruvian-scene-controls-v1';

export function isControlledModel(value: unknown): value is ControlledModel {
  return value === 'parkinson' || value === 'aortic' || value === 'asthma';
}

export function isSceneCommand(value: unknown): value is SceneCommand {
  return value === 'zoom-in' || value === 'pause' || value === 'compare';
}

const intents: [SceneCommand, RegExp][] = [
  ['zoom-in', /^(?:(?:please|can you|could you) )?(?:(?:modeli |biraz |daha |lutfen |hologrami |bu sahneyi )*yakinlastir(?:ir misin)?|zoom in(?: a (?:bit|little))?(?: on (?:the model|this scene))?)$/],
  ['pause', /^(?:(?:please|can you|could you) )?(?:(?:(?:animasyonu|oynatmayi|modeli|burada|simdi|lutfen) )*(?:duraklat(?:ir misin)?|durdur(?:ur musun)?)|(?:pause|stop)(?: (?:the )?(?:animation|playback|model))?(?: here)?)$/],
  ['compare', /^(?:(?:please|can you|could you) )?(?:(?:(?:saglikli(?: olan(?:i|la)?)? (?:ve |ile )?hastalikli(?: olani| modeli| gorunumu| ornegi)?|saglikliyla hastalikliyi|iki modeli|ikisini|bu iki modeli) )?karsilastir(?:ir misin)?|karsilastirmayi (?:goster|ac)|(?:show (?:the )?comparison|compare (?:the )?(?:(?:healthy|normal) (?:and|vs) (?:the )?(?:diseased|affected)(?: (?:models?|versions?))?|both(?: (?:models?|versions?))?)))$/],
];

export function readSceneCommands(question: string): SceneCommand[] | undefined {
  const normalized = question.toLocaleLowerCase('tr').normalize('NFKD')
    .replace(/\p{M}/gu, '').replaceAll('ı', 'i')
    .replace(/[.!?]+$/g, '').replace(/\s+/g, ' ').trim();
  if (/\b(?:neden|nasil|veya|yok|etme|yapma|why|how|what|not|dont|explain)\b/.test(normalized)) return;
  // Keep "healthy and diseased" together when splitting combined commands.
  const clauses = normalized.split(/\s*,\s*|\s+(?:ve|and)\s+(?=(?:sonra |then )?(?:animasyonu |modeli |biraz |duraklat|durdur|yakinlastir|pause|stop|zoom|compare|show|saglikli))/)
    .map(clause => clause.replace(/^(?:sonra|then) /, '').replace(/^(?:parkinson|aort darligi|astim) modelini /, 'modeli '));
  if (clauses.length > 3) return;
  const commands = clauses.map(clause => intents.find(([, pattern]) => pattern.test(clause))?.[0]);
  if (!commands.every(isSceneCommand)) return;
  return [...new Set(commands)];
}
