// From the repository root: node src/previews/pulmonary-embolism/package.mjs
import { build } from 'vite';
import { mkdir, writeFile, copyFile } from 'node:fs/promises';
const result = await build({ base: './', publicDir: false, build: {
  write: false, assetsInlineLimit: 2000000, modulePreload: false,
  cssCodeSplit: false, rollupOptions: { input: 'pulmonary-embolism.html', output: { inlineDynamicImports: true } },
} });
const output = result.output;
const css = output.find(asset => asset.fileName.endsWith('.css')).source;
const js = output.find(asset => asset.type === 'chunk').code.replace(/<\/script/gi, '<\\/script');
const html = output.find(asset => asset.fileName.endsWith('.html')).source
  .replace(/<script\b[^>]*\bsrc=[^>]*><\/script>/, '')
  .replace(/<link\b[^>]*rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace('</body>', () => '<script type="module">' + js + '</script></body>');
const dir = 'deliverables/pulmonary-embolism';
await mkdir(dir, {recursive:true});
await writeFile(dir + '/model.html', html);
const license = output.find(asset => asset.fileName.endsWith('lisanslari.txt'));
if (license) await writeFile(dir + '/bagimlilik-lisanslari.txt', license.source);
await copyFile('public/Space-Grotesk-LICENSE.txt', dir + '/Space-Grotesk-LICENSE.txt');
