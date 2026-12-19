// Build the bilingual web assets for an embedded local origin. No native SDK required.
import { build } from 'vite';
import { cp, readFile, readdir, stat } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { createHash } from 'node:crypto';

const outDir='dist-app';
const en=join(outDir,'en');
const video=/\.(mp4|webm)$/i;
async function digest(path) {
  return createHash('sha256').update(await readFile(path)).digest('hex');
}

await build({build:{outDir}});
const clips=new Map();
for (const file of await readdir(join(outDir,'assets'))) {
  if (video.test(file)) clips.set(await digest(join(outDir,'assets',file)),file);
}
// Only reuse exact copies of bundled clips in the English atlas. Standalone
// pages and localized HTML/JS stay in their respective language directories.
const sharedClips={
  name:'vitruvian-shared-clips',
  enforce:'pre',
  async load(id) {
    if (!id.endsWith('?url')) return;
    const file=id.slice(0,-4);
    if (!video.test(file)) return;
    const name=clips.get(await digest(file));
    if (name) return 'export default new URL('+JSON.stringify('../assets/'+name)+',document.baseURI).href';
  },
};
await build({
  mode:'english',plugins:[sharedClips],
  build:{outDir:en,copyPublicDir:false},
});
for (const entry of await readdir('public')) {
  if (entry==='anatomy') continue;
  await cp(join('public',entry),join(en,entry),{recursive:true});
}
const files=await readdir(outDir,{recursive:true,withFileTypes:true});
let size=0;
for (const file of files) if (file.isFile()) {
  const path=join(file.parentPath,file.name);
  size+=(await stat(path)).size;
  if (resolve(file.parentPath)===resolve(en,'assets') && video.test(file.name) && clips.has(await digest(path))) {
    throw Error('Duplicate clip in the English bundle: '+basename(path));
  }
}
console.log('Portable web assets in '+outDir+' · '+(size/1e6).toFixed(1)+' MB');
