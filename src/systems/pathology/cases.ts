import { cases as g01 } from './g01.ts';
import { cases as g02 } from './g02.ts';
import { cases as g03 } from './g03.ts';
import { cases as g04 } from './g04.ts';
import { cases as g05 } from './g05.ts';
import { cases as g06 } from './g06.ts';
import type { Study } from './types.ts';

export const pathologyCases: Record<string, Study> = {
  ...g01, ...g02, ...g03, ...g04, ...g05, ...g06,
};
