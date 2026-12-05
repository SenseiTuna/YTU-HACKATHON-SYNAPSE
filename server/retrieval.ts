import { clinicalProfiles } from '../src/v2/clinicalProfiles.ts';
import { organCases } from '../src/v2/organCatalog.ts';
import { caseGuides } from '../src/v2/caseGuides.ts';
import { findContextCase } from '../src/v2/caseMatching.ts';

export function getClinicalCase(id: string) {
  if (!Object.hasOwn(clinicalProfiles, id)) return;
  const organCase = organCases.find(entry => entry.id === id);
  const guide = caseGuides[id];
  return { id, title: guide?.title ?? organCase?.name ?? id,
    structures: organCase?.structures ?? guide?.structures, profile: clinicalProfiles[id] };
}

export function retrieveCases(question: string, currentCase?: string) {
  const id = findContextCase(question) ?? currentCase;
  const entry = id ? getClinicalCase(id) : undefined;
  return entry ? [entry] : [];
}

export function formatSources(text: string, sources: { title: string; url: string }[]) {
  const references: (typeof sources[number] & { end: number })[] = [];
  let clean = '';
  let cursor = 0;
  for (const match of text.matchAll(/\[K(\d+)\]/g)) {
    clean += text.slice(cursor, match.index);
    const source = sources[Number(match[1]) - 1];
    if (source) references.push({ ...source, end: Array.from(clean).length });
    cursor = match.index + match[0].length;
  }
  return { text: clean + text.slice(cursor), sources: references };
}
