import { clinicalProfiles } from '../src/v2/clinicalProfiles.ts';
import { organCases } from '../src/v2/organCatalog.ts';
import { caseGuides } from '../src/v2/caseGuides.ts';
import type { Message } from './llama.ts';
import { findContextCase, findDiseaseMentions } from '../src/v2/caseMatching.ts';

export function getClinicalCase(id: string) {
  if (!Object.hasOwn(clinicalProfiles, id)) return;
  const organCase = organCases.find(entry => entry.id === id);
  const guide = caseGuides[id];
  return { id, title: guide?.title ?? organCase?.name ?? id,
    structures: organCase?.structures ?? guide?.structures, anatomyNote: organCase?.anatomyNote,
    profile: clinicalProfiles[id] };
}

function questionTopic(question: string) {
  const mentions = findDiseaseMentions(question).map(entry => entry.id);
  const asksForDefinition = /\b(?:nedir|ne ise yarar|nasil calisir|gorevi ne|what (?:is|are)|what does .+ do|how does .+ work)\b/.test(normalizeQuestion(question));
  const id = mentions.length || asksForDefinition ? undefined : findContextCase(question);
  return { mentions, ids: id ? [id] : mentions };
}

function normalizeQuestion(question: string) {
  return question.toLocaleLowerCase('tr').normalize('NFKD')
    .replace(/\p{M}/gu, '').replaceAll('ı', 'i').replace(/[^a-z0-9]+/g, ' ').trim();
}

function isFollowup(question: string) {
  const text = normalizeQuestion(question).replace(/^(?:peki ya|peki|so|and|then) /, '');
  return /^(?:bu arada|by the way|unrelated|baska bir konu|different topic)\b/.test(text) ? false :
    /^(?:bu (?:ne(?:ye|yi|nin)?|neden|nasil|hastali[kg][a-z]*|durum[a-z]*|darli[kg][a-z]*|mekanizma[a-z]*|belirti[a-z]*|yapi[a-z]*|bulgu[a-z]*)|bunun|bunlar|bunu|burada|it|its|this|that|these|those)\b/.test(text) ||
    /^(?:(?:what|how|why|when|where) )?(?:does|do|is|are|can|could|will|would|did) (?:it|they|this|that|these|those)\b/.test(text) ||
    /^(?:neden olur|nasil olusur|nasil gelisir|mekanizma nasil gelisir|nasil anlasilir|belirtileri|sebepleri|nedenleri|sonuclari|komplikasyonlari|tani nasil|what causes it|what are the symptoms|symptoms|complications|how is it diagnosed)(?:\s|$)/.test(text);
}

const clinicalCases = (ids: string[]) => ids.slice(0, 2).flatMap(id => {
  const entry = getClinicalCase(id);
  return entry ? [entry] : [];
});

export function retrieveCases(question: string, currentCase?: string) {
  return scopeClinicalConversation([{ role: 'user', content: question }], currentCase).cases;
}

export function scopeClinicalConversation(messages: Message[], openCase?: string) {
  let start = messages.length - 1;
  const question = messages[start]?.content ?? '';
  const latest = questionTopic(question);
  let ids = latest.ids;
  let followup = !ids.length && isFollowup(question);

  // Keep a contiguous topic segment. A standalone general question is a boundary
  // even when the user has left an older atlas model open.
  if (ids.length || followup) {
    for (let index = start - 1; index >= 0; index--) {
      const previous = messages[index];
      if (previous.role !== 'user') continue;
      const prior = questionTopic(previous.content).ids;
      if (prior.length) {
        if (ids.length && (prior.length !== ids.length || prior.some(id => !ids.includes(id)))) break;
        ids = prior;
        followup = false;
      } else if (!isFollowup(previous.content)) {
        if (followup) { start = index; followup = false; }
        break;
      } else if (!followup) {
        // Include earlier implicit turns only if a matching explicit anchor
        // is found before them.
        continue;
      }
      start = index;
    }
  }

  if (followup && openCase) ids = [openCase];
  return { cases: clinicalCases(ids), mentions: latest.mentions, messages: messages.slice(start) };
}

export function formatSources(text: string, sources: { title: string; url: string }[]) {
  const references: (typeof sources[number] & { end: number })[] = [];
  let clean = '';
  let cursor = 0;
  for (const match of text.matchAll(/\[K(\d+)\]/gi)) {
    clean += text.slice(cursor, match.index);
    const source = sources[Number(match[1]) - 1];
    const end = Array.from(clean).length;
    if (source && clean.trim() && !references.some(reference => reference.url === source.url && reference.end === end)) {
      references.push({ ...source, end });
    }
    cursor = match.index + match[0].length;
  }
  return { text: clean + text.slice(cursor), sources: references };
}
