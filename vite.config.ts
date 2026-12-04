import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pathologies } from './src/v2/pathologies';

// Each delivered model may provide its own standalone Vite entry.
const modelPages = Object.fromEntries(pathologies.flatMap(({ id }) => {
  const page = id + '.html';
  return existsSync(fileURLToPath(new URL(page, import.meta.url))) ? [[id, page]] : [];
}));

export default defineConfig({
  plugins: [react()],
  base: './',
  define: { __MODEL_PAGES__: JSON.stringify(modelPages) },
  build: {
    license: { fileName: 'bagimlilik-lisanslari.txt' },
    rollupOptions: { input: { atlas: 'index.html', ...modelPages } },
  },
});
