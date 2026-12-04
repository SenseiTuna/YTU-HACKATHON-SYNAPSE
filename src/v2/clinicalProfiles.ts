import { clinicalHeart } from './clinicalHeart';
import { clinicalVascular } from './clinicalVascular';
import { clinicalRespiratoryDigestive } from './clinicalRespiratoryDigestive';
import { clinicalUrinaryNeuro } from './clinicalUrinaryNeuro';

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
};
