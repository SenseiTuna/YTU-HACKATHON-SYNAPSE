import { siteHome } from '../v2/locale';

// A single tree serves both languages, even under a nested preview or an app's local origin.
export const anatomyAssets = new URL('anatomy/',siteHome()).href;

declare const __STUDY_BUNDLES__: Record<string,{size:number;quick:boolean}>;
export const studyBundles = __STUDY_BUNDLES__;
