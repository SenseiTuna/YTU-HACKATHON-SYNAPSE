import type { Body, Part, Target } from '../catalog.ts';
import { practicals, type Practical } from '../practicals.ts';

// Never silently take a student from one source body to a different specimen.
export function studyFor(body:Body, target?:Target): Practical | undefined {
  const options = practicals.filter(s=>s.body===body);
  if (!target) return options.find(s=>s.organ==='heart') ?? options[0];
  if (target.organ==='bladder' && body==='female') return options.find(s=>s.id==='urinary');
  if (target.organ==='heart' && target.elements.length>1) return options.find(s=>s.organ==='heart');
  const direct = options.find(s=>s.items.some(i=>i.ids.some(id=>target.elements.includes(id))));
  if (direct || !target.organ) return direct;
  return options.find(s=>s.organ===target.organ || s.items.some(i=>i.organ===target.organ));
}

export function studyTerms(body:Body) {
  const terms = new Map<string,string[]>();
  for (const study of practicals) {
    if (study.body!==body) continue;
    for (const item of study.items) for (const id of item.ids) {
      const names = terms.get(id) ?? [];
      names.push(item.latin,...item.title);
      terms.set(id,names);
    }
  }
  return terms;
}

// The default composite omits isolated branches that otherwise float in the
// pelvis. Studying a single system or selecting a named part keeps it accessible.
export function hiddenInOverview(parts:Part[], active:Set<string>, selected:Set<string>) {
  const hidden = new Set<string>();
  if (active.has('reproductive') || active.has('pregnancy') || active.size===1) return hidden;
  for (const part of parts) {
    if (selected.has(part.id)) continue;
    if (part.id==='FJ3148' ||
      (['arterial','venous'].includes(part.system) && /\b(penis|testicular|uterine)\b/i.test(part.name))) {
      hidden.add(part.id);
    }
  }
  return hidden;
}

// Source IDs and mesh granularity differ. Transfer only an unambiguous name
// within the same layer (or a matching named group), including its laterality.
export function counterpart(targets:Target[], parts:Map<string,Part>, name:string, layer:string) {
  const result=targets.filter(t=>(parts.get(t.id)?.system ?? 'group')===layer &&
    t.name.toLowerCase()===name.toLowerCase());
  return result.length===1 ? result[0] : undefined;
}
