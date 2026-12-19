import type { Bilingual, Structure } from '../practicals.ts';

// These are stable IDs from the source catalogs, never offsets in a particular bundle.
export const fj = (...n: number[]) => n.map(i => 'FJ' + i);
export const hra = (...n: number[]) => n.map(i => 'HRAF' + String(i).padStart(4, '0'));
export const series = (start: number, end: number) => Array.from({length:end - start + 1}, (_,i)=>start+i);
export const book = (title: string, id: number): [string,string] => [title, 'https://www.ncbi.nlm.nih.gov/books/NBK' + id + '/'];
export function structure(ids: string[], title: Bilingual, latin: string, locate: Bilingual, explain: Bilingual,
  question: Bilingual, options: Partial<Pick<Structure,'organ'|'uncover'|'aspect'>> = {}): Structure {
  return {ids, title, latin, locate, explain, question, ...options};
}
