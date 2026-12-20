import { checkInlinePlayback } from './inlinePlayback';

const cases = [
  ['osteoporosis', 'lumbar-spine', false],
  ['nonspecific-low-back-pain', 'lumbar-spine', false],
  ['rotator-cuff-tear', 'shoulder', true],
  ['lateral-elbow-tendinopathy', 'elbow', true],
  ['acne-vulgaris', 'skin', false],
  ['atopic-dermatitis', 'skin', false],
] as const;

for(const [id,organ,reference] of cases)checkInlinePlayback(id,organ,reference);
