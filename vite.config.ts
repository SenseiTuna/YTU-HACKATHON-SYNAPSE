import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pathologies } from './src/v2/pathologies';

// Each delivered model may provide its own standalone Vite entry.
const modelPages = Object.fromEntries(pathologies.flatMap(({ id }) => {
  const page = [id + '.html', 'models/' + id + '/index.html']
    .find((entry) => existsSync(fileURLToPath(new URL(entry, import.meta.url))));
  return page ? [[id, page]] : [];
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
