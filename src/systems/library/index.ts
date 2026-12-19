import type { Practical } from '../practicals.ts';
import cardiac from './cardiac.ts';
import pulmonary from './pulmonary.ts';
import neural from './neural.ts';
import visceral from './visceral.ts';
import pelvic from './pelvic.ts';
import mobility from './mobility.ts';

export const regionalStudies: Practical[] = [
  ...cardiac,
  ...pulmonary,
  ...neural,
  ...visceral,
  ...pelvic,
  ...mobility,
];
