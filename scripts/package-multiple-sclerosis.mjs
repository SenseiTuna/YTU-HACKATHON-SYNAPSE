import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

// A portable local viewer for recipients who do not have Node or the atlas.
const output = await build({
  build: {
    write: false, license: { fileName: 'licenses.txt' }, assetsInlineLimit: Infinity, cssCodeSplit: false,
    rollupOptions: {
      input: 'src/models/multiple-sclerosis/preview.tsx',
      output: { inlineDynamicImports: true },
    },
  },
});
const files = output.output;
const script = files.find(file => file.type === 'chunk' && file.isEntry);
const style = files.find(file => file.type === 'asset' && file.fileName.endsWith('.css'));
if (!script || !style) throw new Error('Eksik önizleme paketi');
const template = await readFile('models/multiple-sclerosis/index.html', 'utf8');
const licenses = files.find(file => file.fileName === 'licenses.txt')?.source ?? '';
const fontLicense = await readFile('public/Space-Grotesk-LICENSE.txt', 'utf8');
const notice = '<script type="text/plain" id="licenses">' + licenses + '\n' + fontLicense + '</script>';
const viewer = template
  .replace('</head>', () => '<style>' + style.source + '</style>' + notice + '</head>')
  .replace(/<script type="module"[^>]+><\/script>/, () =>
    '<script type="module">' + script.code.replace(/<\/script/gi, '<\\/script') + '</script>');
await writeFile('models/multiple-sclerosis/model.html', viewer);
