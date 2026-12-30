import { clinicalHeart } from './clinicalHeart.ts';
import { clinicalVascular } from './clinicalVascular.ts';
import { clinicalRespiratoryDigestive } from './clinicalRespiratoryDigestive.ts';
import { clinicalUrinaryNeuro } from './clinicalUrinaryNeuro.ts';
import { clinicalExpansionA } from './clinicalExpansionA.ts';
import { clinicalExpansionB } from './clinicalExpansionB.ts';
import { clinicalExpansionC } from './clinicalExpansionC.ts';

export interface ClinicalProfile {
  causes: string;
  mechanism: string;
  presentation: string;
  diagnosis: string;
  complications: string;
  sources: [string, string][];
}

export const clinicalProfiles: Record<string, ClinicalProfile> = {
  ...clinicalHeart, ...clinicalVascular, ...clinicalRespiratoryDigestive, ...clinicalUrinaryNeuro,
  ...clinicalExpansionA, ...clinicalExpansionB, ...clinicalExpansionC,
};
