export type ExplanationLevel = 'plain' | 'standard' | 'clinical';

export function readExplanationLevel(value: unknown): ExplanationLevel {
  return value === 'plain' || value === 'clinical' ? value : 'standard';
}
