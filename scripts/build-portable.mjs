// Default shell streams recordings and downloads detailed full-body layers on demand.
// Add --offline to embed all of them in the same bilingual directory.
import { parseArgs } from 'node:util';
import { packageAssets } from './package-assets.mjs';

const {values}=parseArgs({options:{offline:{type:'boolean'}}});
await packageAssets({outDir:'dist-app',mode:values.offline?'offline':'hybrid'});
