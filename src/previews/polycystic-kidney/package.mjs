// From the repository root: node src/previews/polycystic-kidney/package.mjs
import { build } from 'vite';
import { mkdir, writeFile, copyFile, readFile } from 'node:fs/promises';
const result = await build({ base: './', publicDir: false, build: {
  write: false, assetsInlineLimit: 2000000, modulePreload: false,
  cssCodeSplit: false, rollupOptions: { input: 'polycystic-kidney.html', output: { inlineDynamicImports: true } },
} });
const output = result.output;
const sourceCss = await readFile("src/previews/polycystic-kidney/preview.css", "utf8");
const stamp = sourceCss.split(/\r?\n/).slice(0, 2).join("\n");
const css = stamp + "\n" + output.find(asset => asset.fileName.endsWith('.css')).source;
const js = output.find(asset => asset.type === 'chunk').code.replace(/<\/script/gi, '<\\/script');
const html = output.find(asset => asset.fileName.endsWith('.html')).source
  .replace(/<script\b[^>]*\bsrc=[^>]*><\/script>/, '')
  .replace(/<link\b[^>]*rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace('</body>', () => '<script type="module">' + js + '</script></body>');
const dir = 'deliverables/polycystic-kidney';
await mkdir(dir, {recursive:true});
await writeFile(dir + '/model.html', html);
const license = output.find(asset => asset.fileName.endsWith('lisanslari.txt'));
if (license) await writeFile(dir + '/bagimlilik-lisanslari.txt', license.source);
await copyFile('public/Space-Grotesk-LICENSE.txt', dir + '/Space-Grotesk-LICENSE.txt');
