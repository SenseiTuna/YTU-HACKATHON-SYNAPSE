// Both languages keep their own pages and localized code. Geometry and media
// live at the deployment root, including under a nested GitHub Pages path.
import { build } from 'vite';
import { copyFile, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { dirname, join, posix, relative } from 'node:path';

const video=/\.(webm|mp4)$/i;
const shared=/\.(webm|mp4|png|woff2)$/i;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const defaultBase='https://senseituna.github.io/YTU-HACKATHON-SYNAPSE/anatomi-onizleme/';

export function mediaBase(value=defaultBase) {
  const url=new URL(value);
  if(url.protocol!=='https:' || url.username || url.password || url.search || url.hash)
    throw Error('VITRUVIAN_MEDIA_BASE must be an HTTPS directory without credentials, query or fragment');
  if(!url.pathname.endsWith('/'))url.pathname+='/';
  return url.href;
}

// Public URLs in standalone scenes and the inline player are document-relative.
// The DVT directory is used to construct two video links. The other computed
// directory URLs name local WebGL fallback images.
export function publicLinks(code,english,remote,images) {
  return code.replace(/(["'])(\.\/(?:evidence|models)\/[\w./-]+)\1/g,(match,quote,original)=>{
    const path=original.slice(2);
    const clip=video.test(path)||path==='models/dvt/media/';
    if(!clip && !path.endsWith('/') && !path.endsWith('.png'))return match;
    if(!clip)images.add(path);
    const href=clip && remote ? new URL(path,remote).href : (english?'../':'./')+path;
    return quote+href+quote;
  });
}

export function keepPublic(path,hybrid,images){
  if(path==='vitruvian-emblem.png')return false;
  // Production evidence pages use their own source-relative files. Ship
  // only images referenced by the viewer or by a no-script fallback.
  if(/^evidence\/.*\.md$/.test(path))return false;
  if(/^(evidence|models)\/.*\.png$/.test(path))
    return images.has(path)||images.has(posix.dirname(path)+'/');
  if(!hybrid)return true;
  if(video.test(path))return false;
  // The shell still contains all practicals, previews, catalogues and notices.
  if(/^anatomy\/(male|female)\/[^/]+\.bin$/.test(path))return path.endsWith('/preview.bin');
  return true;
}

export async function packageAssets({outDir,mode}){
  if(!['web','offline','hybrid'].includes(mode))throw Error('Unknown package mode');
  const hybrid=mode==='hybrid';
  const remote=hybrid?mediaBase(process.env.VITRUVIAN_MEDIA_BASE):'';
  const images=new Set(), originals=new Map(), libraries=new Map();
  const previous=process.env.VITRUVIAN_REMOTE_ANATOMY;
  if(remote)process.env.VITRUVIAN_REMOTE_ANATOMY=new URL('anatomy/',remote).href;
  else delete process.env.VITRUVIAN_REMOTE_ANATOMY;
  try {
    for(const english of [false,true]){
      const localized=english?join(outDir,'en'):outDir;
      const rewrite=code=>publicLinks(code,english,remote,images);
      await build({
        mode:english?'english':'production',
        define:{__PACKED_CATALOGS__:mode!=='web'},
        build:{outDir:localized,copyPublicDir:false},
        experimental:{
          renderBuiltUrl(file,{hostId,hostType,type}){
            if(type!=='asset' || !shared.test(file))return;
            if(remote && video.test(file))return new URL(file,remote).href;
            if(!english)return;
            // Vite gives the source name for styles and the output name for
            // JS/HTML. Styles are emitted directly into the assets directory.
            const host=hostType==='css'?'assets/'+posix.basename(hostId):hostId;
            const path=posix.relative(posix.dirname('en/'+host),file);
            if(hostType==='js')return {runtime:'new URL('+JSON.stringify(path)+',import.meta.url).href'};
            return path;
          },
        },
        plugins:[{
          name:'vitruvian-shared-assets',
          transform(code,id){
            if(!id.replaceAll('\\','/').includes('/src/')||!code.includes('./'))return;
            const changed=rewrite(code);
            if(changed!==code)return changed;
          },
          transformIndexHtml:{order:'post',handler:rewrite},
          generateBundle:{
            order:'post',
            handler(_,bundle){
              for(const [file,item] of Object.entries(bundle)){
                // Installed bundles serve these tiny re-exports locally. Share only
                // identical, self-contained libraries, never translated entry pages.
                if(mode!=='web' && item.type==='chunk' && !item.isEntry && !item.imports.length &&
                  !item.dynamicImports.length && !item.exports.includes('default') &&
                  /^assets\/(three\.module|fflate\.module)-[\w-]+\.js$/.test(file)){
                  if(!english)libraries.set(file,sha(item.code));
                  else if(libraries.get(file)===sha(item.code))item.code='export * from "../../'+file+'";\n';
                }
                if(item.type!=='asset'||!shared.test(file))continue;
                const digest=sha(item.source);
                if(english){
                  if(originals.get(file)!==digest)throw Error('Media mismatch between languages: '+file);
                  delete bundle[file];
                }else{
                  originals.set(file,digest);
                  if(hybrid&&video.test(file))delete bundle[file];
                }
              }
            },
          },
        }],
      });
    }
  }finally{
    if(previous===undefined)delete process.env.VITRUVIAN_REMOTE_ANATOMY;
    else process.env.VITRUVIAN_REMOTE_ANATOMY=previous;
  }

  const compact=mode==='offline'?await (await import('./offline-layers.mjs')).offlineLayers():new Map();
  for(const item of await readdir('public',{recursive:true,withFileTypes:true})){
    if(!item.isFile())continue;
    const source=join(item.parentPath,item.name);
    const path=relative('public',source).replaceAll('\\','/');
    if(!keepPublic(path,hybrid,images))continue;
    const dest=join(outDir,path);
    await mkdir(dirname(dest),{recursive:true});
    // Local app servers need not implement HTTP compression. The viewer uses
    // the same streaming decoder as the meshes, including its JS fallback.
    if(mode!=='web' && /^anatomy\/(male|female)\/index\.json$/.test(path)){
      await writeFile(join(dirname(dest),'catalog.bin'),gzipSync(await readFile(source),{level:9}));
    }
    else if(compact.has(path))await writeFile(dest,compact.get(path));
    else await copyFile(source,dest);
    // Root-level icon, licences and downloadable examples are small and use
    // the active page's base URL. No language-specific copies of data trees.
    if(!path.includes('/'))await copyFile(source,join(outDir,'en',path));
  }

  if(mode!=='web')await writeFile(join(outDir,'portable.json'),JSON.stringify({offline:!hybrid,remoteBase:remote}));
  let bytes=0;
  for (const file of await readdir(outDir,{recursive:true,withFileTypes:true})){
    if(!file.isFile())continue;
    const path=join(file.parentPath,file.name);
    if(hybrid&&video.test(path))throw Error('Local clip in hybrid build: '+path);
    bytes+=(await stat(path)).size;
  }
  console.log('Vitruvian '+mode+' · '+outDir+' · '+(bytes/1e6).toFixed(1)+' MB');
  return bytes;
}
