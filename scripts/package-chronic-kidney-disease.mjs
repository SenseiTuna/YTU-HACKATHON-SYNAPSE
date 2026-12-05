import { build } from 'vite';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import react from '@vitejs/plugin-react';

// Produce the local handoff as a single HTML file that also runs from file://.
const result = await build({
  configFile: false, base: './', plugins: [react()], publicDir: false,
  build: { write: false, assetsInlineLimit: 500000, modulePreload: false,
    license: { fileName: 'licenses.txt' },
    rollupOptions: { input: 'chronic-kidney-disease.html', output: { inlineDynamicImports: true } } },
});
const assets = result.output;
const chunk = assets.find(item => item.type === 'chunk');
const css = assets.find(item => item.fileName.endsWith('.css'));
const license = assets.find(item => item.fileName === 'licenses.txt');
const html = assets.find(item => item.fileName.endsWith('.html'));
const fontLicense = await readFile('public/Space-Grotesk-LICENSE.txt','utf8');
const icon = await readFile('public/favicon.svg','base64');
const inline = String(html.source)
  .replace(/<script\b[^>]*\bsrc="[^"]+"[^>]*><\/script>/, '')
  .replace(/<link\b[^>]*rel="stylesheet"[^>]*>/, () => '<style>'+css.source+'</style>')
  .replace('./favicon.svg', 'data:image/svg+xml;base64,'+icon)
  .replace('</body>', () => '<script type="module">'+chunk.code.replace(/<\/script/gi,'<\\/script')+'</script>\n' +
    '<script type="text/plain" id="dependency-licenses">'+(license.source+'\n'+fontLicense).replace(/<\/script/gi,'<\\/script')+'</script></body>');
await mkdir('artifacts/chronic-kidney-disease',{recursive:true});
await writeFile('artifacts/chronic-kidney-disease/model.html',inline);
