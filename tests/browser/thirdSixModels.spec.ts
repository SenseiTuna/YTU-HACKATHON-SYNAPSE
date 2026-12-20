import { checkInlinePlayback } from './inlinePlayback';

const cases = [
  ['acute-appendicitis', 'intestines', true],
  ['stress-urinary-incontinence', 'pelvic-floor', true],
  ['acute-kidney-injury', 'kidneys', true],
  ['tension-type-headache', 'brain', false],
  ['migraine-with-aura', 'brain', true],
  ['carpal-tunnel-syndrome', 'wrist', false],
] as const;

for(const [id,organ,reference] of cases)checkInlinePlayback(id,organ,reference);
