import { organCases, organs as atlasOrgans } from './organCatalog.ts';
import { pathologies } from './pathologies.ts';
import { focusedVariants, modelFocus } from './modelFocus.ts';

export type SceneLink = {
  model: string; route: string; title: string; view?: 'pathway' | 'valve';
  focus?: string; params?: Readonly<Record<string, string>>;
};

const featuredScenes = {
  'parkinson-pathway': { model: 'parkinson', route: '#atlas/organ/brain/parkinson', view: 'pathway', title: 'Parkinson · Nigrostriatal yol' },
  'aortic-valve': { model: 'aortic', route: '#atlas/aortic', view: 'valve', title: 'Aort darlığı · Kapak kesiti' },
} satisfies Record<string, SceneLink>;

const featuredModels = new Set(Object.values(featuredScenes).map(scene => scene.model));
const standardScenes = [
  ...pathologies.map(({ id, name }) => ({ model: id, route: '#atlas/' + id, title: name })),
  ...organCases.filter(entry => !entry.existing).map(({ id, name, organs }) => ({
    model: id, route: '#atlas/organ/' + organs[0] + '/' + id, title: name,
    focus: atlasOrgans.find(organ => organ.id === organs[0])?.name,
  })),
].filter(scene => !featuredModels.has(scene.model));

const baseScenes: Record<string, SceneLink> = {
  ...Object.fromEntries(standardScenes.map(scene => [scene.model, scene])),
  ...featuredScenes,
};

export const scenePresets: Readonly<Record<string, SceneLink>> = {
  ...Object.fromEntries(Object.entries(baseScenes).map(([id, scene]) => {
    const focus = modelFocus[scene.model];
    return [id, { ...scene, focus: focus?.label ?? scene.focus, params: focus?.params }];
  })),
  ...Object.fromEntries(focusedVariants.map(variant => {
    const base = Object.values(baseScenes).find(scene => scene.model === variant.model)!;
    const route = 'organ' in variant ? '#atlas/organ/' + variant.organ + '/' + variant.model : base.route;
    return [variant.id, { ...base, route, title: variant.label, focus: variant.label, params: variant.params }];
  })),
};

export function readScenePreset(value: unknown): string | undefined {
  return typeof value === 'string' && Object.hasOwn(scenePresets, value) ? value : undefined;
}

export function readSceneLink(value: unknown) {
  const preset = readScenePreset(value);
  if (!preset) return;
  const scene = scenePresets[preset];
  return { ...scene, id: preset, href: scene.route + '?sahne=' + preset };
}

// Organ links from the side panel don't have a scene query. Respect an
// explicit assistant/search scene first, then use the organ-specific variant.
export function readAtlasScene(model: string | undefined, organ: string | undefined, requested: unknown) {
  if (!model) return;
  const link = readSceneLink(requested);
  if (link?.model === model) return link;
  const variant = focusedVariants.find(item => item.model === model && 'organ' in item && item.organ === organ);
  return readSceneLink(variant?.id);
}

export function findFocusedScene(model: string, question: string) {
  const text = question.toLocaleLowerCase('tr');
  const variant = focusedVariants.find(item => item.model === model && (item.terms.test(text) || item.terms.test(text.replaceAll('ı', 'i'))));
  return readSceneLink(variant?.id);
}

export function findCaseScene(model: string, question = '') {
  const preset = Object.keys(baseScenes).find(id => baseScenes[id].model === model);
  return findFocusedScene(model, question) ?? readSceneLink(preset);
}
