// Both languages keep their own pages and localized code. Geometry and media
// live at the deployment root, including under a nested GitHub Pages path.
import { build } from 'vite';
import { copyFile, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { dirname, join, posix, relative } from 'node:path';

const video=/\.(webm|mp4)$/i;
const shared=/\.(webm|mp4|png|webp|woff2)$/i;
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
export function publicLinks(code,english,remote,images,posters) {
  return code.replace(/(["'])(\.\/(?:evidence|models)\/[\w./-]+)\1/g,(match,quote,original)=>{
    const path=original.slice(2);
    const clip=video.test(path)||path==='models/dvt/media/';
    if(!clip && !path.endsWith('/') && !path.endsWith('.png'))return match;
    if(!clip)images.add(path);
    const href=clip && remote ? new URL(path,remote).href : (english?'../':'./')+(posters?.get(path)?.path??path);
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
  const images=new Set(), originals=new Map();
  const {portableAssets,portablePosters}=await import('./portable-assets.mjs');
  // Keep large atlas meshes in one locale-neutral module. Web PNGs retain
  // their public URLs for existing links and previously installed clients.
  const optimize=portableAssets({convertStills:mode!=='web'});
  const posters=mode==='web'?null:await portablePosters(path=>readFile(join('public',path)));
  const previous=process.env.VITRUVIAN_REMOTE_ANATOMY;
  if(remote)process.env.VITRUVIAN_REMOTE_ANATOMY=new URL('anatomy/',remote).href;
  else delete process.env.VITRUVIAN_REMOTE_ANATOMY;
  try {
    for(const english of [false,true]){
      const localized=english?join(outDir,'en'):outDir;
      const rewrite=code=>publicLinks(code,english,remote,images,posters);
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
          outputOptions(options){
            // Keep the lazy account module localized, share its language-neutral
            // SDK using the same graph and byte checks as other portable chunks.
            const base=options.manualChunks;
            if(mode==='web'||typeof base!=='function')return;
            return {...options,manualChunks(id,api) {
              return id.includes('/node_modules/@supabase/')?'supabase':base(id,api);
            }};
          },
          transform(code,id){
            if(!id.replaceAll('\\','/').includes('/src/')||!code.includes('./'))return;
            const changed=rewrite(code);
            if(changed!==code)return changed;
          },
          transformIndexHtml:{order:'post',handler:rewrite},
          generateBundle:{
            order:'post',
            async handler(_,bundle){
              await optimize(bundle,english);
              for(const [file,item] of Object.entries(bundle)){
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

  const compact=mode==='web'?new Map():await (await import('./offline-layers.mjs')).portableLayers(mode);
  for(const item of await readdir('public',{recursive:true,withFileTypes:true})){
    if(!item.isFile())continue;
    const source=join(item.parentPath,item.name);
    const path=relative('public',source).replaceAll('\\','/');
    if(!keepPublic(path,hybrid,images))continue;
    if(mode==='offline'&&video.test(path))originals.set(path,sha(await readFile(source)));
    const poster=posters?.get(path);
    const dest=join(outDir,poster?.path??path);
    await mkdir(dirname(dest),{recursive:true});
    // Local app servers need not implement HTTP compression. The viewer uses
    // the same streaming decoder as the meshes, including its JS fallback.
    if(mode!=='web' && /^anatomy\/(male|female)\/index\.json$/.test(path)){
      await writeFile(join(dirname(dest),'catalog.bin'),gzipSync(await readFile(source),{level:9}));
    }
    else if(poster)await writeFile(dest,poster.source);
    else if(compact.has(path))await writeFile(dest,compact.get(path));
    else await copyFile(source,dest);
    // Root-level icon, licences and downloadable examples are small and use
    // the active page's base URL. No language-specific copies of data trees.
    if(!path.includes('/'))await copyFile(source,join(outDir,'en',path));
  }

  if(mode!=='web'){
    // Offline recordings must match the original media, regardless of total size.
    const recordings=hybrid?undefined:Object.fromEntries([...originals].filter(([path])=>video.test(path)));
    await writeFile(join(outDir,'portable.json'),JSON.stringify({offline:!hybrid,remoteBase:remote,recordings}));
  }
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
