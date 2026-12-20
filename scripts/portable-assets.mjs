// Only used by the two installed builds. The web tree and the URLs of remote
// layers and recordings stay independent of the installed application's build.
import {createHash} from 'node:crypto';

const hash = data => createHash('sha256').update(data).digest('hex');

export async function smallerStill(bytes, verifyAlpha=false) {
  // Only opt into alpha for the standalone posters after comparing every channel.
  // Only replace the asset if the decoded, unscaled samples match byte for byte.
  const {default:sharp}=await import('sharp');
  const source=sharp(bytes);
  const meta=await source.metadata();
  if (meta.format!=='png'||meta.hasProfile||(!verifyAlpha&&meta.hasAlpha)||meta.orientation||
      meta.depth!=='uchar'||meta.space!=='srgb'||meta.pages>1) return;
  const encoded=await source.clone().webp({lossless:true,effort:verifyAlpha?6:5}).toBuffer();
  if(encoded.length>=bytes.length) return;
  const check=await sharp(encoded).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(check.info.width!==meta.width || check.info.height!==meta.height ||
    !check.data.equals(await source.ensureAlpha().raw().toBuffer())) return;
  return encoded;
}

// Explicit no-script and WebGL fallback posters. Avoid scanning or encoding
// the full evidence archive and keep variable directory references intact.
export async function portablePosters(read) {
  const conversions=new Map();
  for(const path of [
    'evidence/hypertension/healthy.png','evidence/hypertension/affected.png',
    'models/arrhythmia/media/healthy.png','models/arrhythmia/media/affected.png',
    'models/dvt/media/affected.png',
  ]) {
    const source=await smallerStill(await read(path),true);
    if(source)conversions.set(path,{path:path.slice(0,-4)+'.webp',source});
  }
  return conversions;
}

function scriptSignature(item) {
  if(item.type!=='chunk'||item.dynamicImports.length||item.code.includes('import.meta')||
    item.referencedFiles?.length||item.exports.includes('default')) return;
  return hash(item.code);
}

// Share a module only if its whole static dependency graph is shared. In
// particular, sharing react-dom without React would create two React instances.
export function portableAssets() {
  const conversions=new Map(), original=new Map(), byDigest=new Map();
  return async function optimize(bundle,english) {
    const renames=new Map();
    for(const [file,item] of Object.entries(bundle)) {
      if(item.type!=='asset' || !/^assets\/[^/]+\.png$/.test(file)) continue;
      const digest=hash(item.source);
      if(!conversions.has(digest))conversions.set(digest,await smallerStill(item.source));
      const source=conversions.get(digest);
      if(!source) continue;
      const replacement=file.replace(/\.png$/,'.webp');
      if(bundle[replacement]) throw Error('Duplicate asset: '+replacement);
      // JS in assets/ uses just the filename, HTML retains the path prefix.
      renames.set(file.slice('assets/'.length),replacement.slice('assets/'.length));
      delete bundle[file];
      bundle[replacement]={...item,fileName:replacement,source};
    }
    for(const [file,item] of Object.entries(bundle)) {
      const js=item.type==='chunk';
      if(!js && !/\.(html|css)$/.test(file))continue;
      const key=js?'code':'source';
      // Vite has already calculated relative prefixes for the two languages.
      for(const [before,after] of renames) {
        item[key]=item[key].replaceAll(before,after);
      }
    }

    const signatures=new Map();
    for(const [file,item] of Object.entries(bundle)) {
      if(!/^assets\/[^/]+\.(css|js)$/.test(file)) continue;
      const css=file.endsWith('.css');
      const digest=css
        ? (/@import|url\s*\(/i.test(item.source)?null:hash(item.source))
        : scriptSignature(item);
      if(!digest)continue;
      const id=(css?'css:':'js:')+digest;
      signatures.set(file,id);
      if(!english){original.set(file,id);byDigest.set(id,file);}
    }
    if(!english)return;

    const linked=new Set();
    // Iterate from leaves up. Cycles, unknown imports and translated modules
    // deliberately keep their original sources and therefore their local URLs.
    let changed=true, saved=0;
    while(changed) {
      changed=false;
      for(const [file,id] of signatures) {
        if(linked.has(file))continue;
        const target=original.get(file)===id ? file : byDigest.get(id);
        if(!target)continue;
        const item=bundle[file];
        const css=item.type==='asset';
        if(!css && item.imports.some(dep=>!linked.has(dep)||original.get(dep)!==signatures.get(dep)))continue;
        const path=JSON.stringify('../../'+target);
        const redirect=(css?'@import ':item.exports.length?'export * from ':'import ')+path+';\n';
        const key=css?'source':'code';
        const diff=Buffer.byteLength(item[key])-Buffer.byteLength(redirect);
        if(diff<=0) continue;
        item[key]=redirect;
        saved+=diff;
        linked.add(file);
        changed=true;
      }
    }
    console.log('Shared local JS and CSS:',linked.size,'files,',saved,'bytes saved.');
  };
}
