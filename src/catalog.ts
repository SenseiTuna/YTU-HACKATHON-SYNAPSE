import { cases, type CaseId } from './atlas/data';
import { generalLessons, systems, type LessonId, type SystemId } from './lessons/systems';

export type CatalogId = CaseId | LessonId;
export interface CatalogEntry {
  id: CatalogId;
  name: string;
  system: SystemId;
  structure: string;
}

const cardiacEntries: CatalogEntry[] = cases.map(({ id, name, structure }) => ({
  id, name, structure, system: 'circulatory',
}));

export const catalog: CatalogEntry[] = [...generalLessons, ...cardiacEntries];

export function systemName(id: SystemId) {
  return systems.find((system) => system.id === id)!.name;
}

export function getLessonsForSystem(id: SystemId) {
  return catalog.filter((entry) => entry.system === id);
}

// The same system taxonomy drives the layer selector, the directory and shareable lesson links.
export const systemOrder: SystemId[] = ['respiratory', 'nervous', 'urinary', 'digestive', 'circulatory'];
