import { organCases } from './organCatalog.ts';
import { pathologies } from './pathologies.ts';

type SceneLink = { model: string; route: string; title: string; view?: 'pathway' | 'valve' };

const featuredScenes = {
  'parkinson-pathway': { model: 'parkinson', route: '#atlas/organ/brain/parkinson', view: 'pathway', title: 'Parkinson · Nigrostriatal yol' },
  'aortic-valve': { model: 'aortic', route: '#atlas/aortic', view: 'valve', title: 'Aort darlığı · Kapak kesiti' },
} satisfies Record<string, SceneLink>;

const featuredModels = new Set(Object.values(featuredScenes).map(scene => scene.model));
const standardScenes = [
  ...pathologies.map(({ id, name }) => ({ model: id, route: '#atlas/' + id, title: name })),
  ...organCases.filter(entry => !entry.existing).map(({ id, name, organs }) => ({
    model: id, route: '#atlas/organ/' + organs[0] + '/' + id, title: name,
  })),
].filter(scene => !featuredModels.has(scene.model));

export const scenePresets: Readonly<Record<string, SceneLink>> = {
  ...Object.fromEntries(standardScenes.map(scene => [scene.model, scene])),
  ...featuredScenes,
};

export function readScenePreset(value: unknown): string | undefined {
  return typeof value === 'string' && Object.hasOwn(scenePresets, value) ? value : undefined;
}

export function readSceneLink(value: unknown) {
  const preset = readScenePreset(value);
  if (!preset) return;
  const scene = scenePresets[preset];
  return { ...scene, href: scene.route + (scene.view ? '?sahne=' + preset : '') };
}

export function findCaseScene(model: string) {
  const preset = Object.keys(scenePresets).find(id => scenePresets[id].model === model);
  return readSceneLink(preset);
}
