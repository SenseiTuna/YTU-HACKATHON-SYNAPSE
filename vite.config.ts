import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pathologies } from './src/v2/pathologies';
import { organCases } from './src/v2/organCatalog';

// Each delivered model may provide its own standalone Vite entry.
const caseIds = new Set([...pathologies, ...organCases].map(({ id }) => id));
const modelPages = Object.fromEntries([...caseIds].flatMap(id => {
  const page = [id + '.html', 'models/' + id + '/index.html']
    .find((entry) => existsSync(fileURLToPath(new URL(entry, import.meta.url))));
  return page ? [[id, page]] : [];
}));

export default defineConfig({
  plugins: [react()],
  base: './',
  server: { proxy: { '/api/assistant': 'http://127.0.0.1:8787' } },
  define: { __MODEL_PAGES__: JSON.stringify(modelPages) },
  build: {
    license: { fileName: 'bagimlilik-lisanslari.txt' },
    rollupOptions: { input: { atlas: 'index.html', ...modelPages } },
  },
});
