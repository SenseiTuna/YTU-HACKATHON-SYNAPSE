import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pathologies } from './src/v2/pathologies';
import { organCases } from './src/v2/organCatalog';
import { clinicalProfiles } from './src/v2/clinicalProfiles';
import { telemetryChannels } from './src/v2/telemetryChannels';
import { englishAssets } from './scripts/localize';
import { anatomyPreload, bundles, layerManifest } from './scripts/anatomyPreload';
import translations from './localization/en.json';

// Each delivered model may provide its own standalone Vite entry.
const caseIds = new Set([...pathologies, ...organCases].map(({ id }) => id));
const modelPages = Object.fromEntries([...caseIds].flatMap(id => {
  const page = [id + '.html', 'models/' + id + '/index.html']
    .find((entry) => existsSync(fileURLToPath(new URL(entry, import.meta.url))));
  return page ? [[id, page]] : [];
}));
const englishSourceTitles = Object.fromEntries([
  ...Object.values(clinicalProfiles).flatMap(profile => profile.sources.map(([title]) => title)),
  ...Object.values(telemetryChannels).map(channel => channel.source.title),
].flatMap(title => title in translations ? [[title, (translations as Record<string, string>)[title]]] : []));
Object.assign(englishSourceTitles, {
  'Sağlık Bakanlığı · 112 ne zaman aranmalı?': 'Turkish Ministry of Health · When to call 112',
  'MedlinePlus · Sağlık konuları': 'MedlinePlus · Health topics',
});

export default defineConfig(({ mode }) => ({
  plugins: [...(mode === 'english' ? [englishAssets(translations)] : []), react(), anatomyPreload(mode==='english',modelPages)],
  base: './',
  worker: { format: 'es' },
  server: { proxy: { '/api/assistant': 'http://127.0.0.1:8787' } },
  define: { __STUDY_BUNDLES__: JSON.stringify(bundles), __MODEL_PAGES__: JSON.stringify(modelPages), __VITRUVIAN_ENGLISH__: JSON.stringify(mode === 'english'),
    __ANATOMY_REMOTE__: JSON.stringify(process.env.VITRUVIAN_REMOTE_ANATOMY || ''),
    __ANATOMY_LAYERS__: JSON.stringify(layerManifest),
    __PACKED_CATALOGS__: false,
    __SOURCE_TITLES__: JSON.stringify(mode === 'english' ? englishSourceTitles : {}) },
  build: {
    license: { fileName: 'bagimlilik-lisanslari.txt' },
    rollupOptions: { input: { atlas: 'index.html', ...modelPages }, output: {
      onlyExplicitManualChunks:true,
      manualChunks(id) {
        // The same bilingual study data can be reused by both portable editions.
        if(/\/src\/systems\/pathology\/(g0[1-6]|cases|variants)\.ts$/.test(id))return 'studyCases';
        if(id.includes('/node_modules/lucide-react/'))return 'icons';
      },
    } },
  },
}));
