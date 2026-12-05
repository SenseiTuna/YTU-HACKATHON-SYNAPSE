// From the repository root: node src/models/asthma/package.mjs
import { build } from 'vite';
import { mkdir, writeFile, copyFile, readFile } from 'node:fs/promises';
const result = await build({ configFile: false, esbuild: { jsx: 'automatic' }, base: './', publicDir: false, build: {
  license: {fileName: "bagimlilik-lisanslari.txt"}, write: false, assetsInlineLimit: 2000000, modulePreload: false,
  cssCodeSplit: false, rollupOptions: { input: 'asthma.html', output: { inlineDynamicImports: true } },
} });
const output = result.output;
const sourceCss = await readFile('src/models/asthma/preview.css', 'utf8');
const stamp = sourceCss.slice(0, sourceCss.indexOf(':root'));
const css = stamp + output.find(asset => asset.fileName.endsWith('.css')).source;
const js = output.find(asset => asset.type === 'chunk').code.replace(/<\/script/gi, '<\\/script');
const html = output.find(asset => asset.fileName.endsWith('.html')).source
  .replace(/<script\b[^>]*\bsrc=[^>]*><\/script>/, '')
  .replace(/<link\b[^>]*rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace('</body>', () => '<script type="module">' + js + '</script></body>');
const dir = 'teslim/asthma';
await mkdir(dir, {recursive:true});
await writeFile(dir + '/model.html', html);
const license = output.find(asset => asset.fileName.endsWith('lisanslari.txt'));
if (license) await writeFile(dir + '/bagimlilik-lisanslari.txt', license.source);



await copyFile('public/Space-Grotesk-LICENSE.txt', dir + '/Space-Grotesk-LICENSE.txt');
