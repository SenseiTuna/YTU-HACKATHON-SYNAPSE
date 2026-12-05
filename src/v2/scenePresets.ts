export const scenePresets = {
  'parkinson-pathway': { model: 'parkinson', route: '#atlas/organ/brain/parkinson', view: 'pathway', title: 'Parkinson · Nigrostriatal yol' },
  'aortic-valve': { model: 'aortic', route: '#atlas/aortic', view: 'valve', title: 'Aort darlığı · Kapak kesiti' },
} as const;

export type ScenePreset = keyof typeof scenePresets;

export function readScenePreset(value: unknown): ScenePreset | undefined {
  return typeof value === 'string' && Object.hasOwn(scenePresets, value) ? value as ScenePreset : undefined;
}
