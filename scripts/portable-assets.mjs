// All builds can share byte-equivalent module graphs across languages.
// Still-image conversion is reserved for the installed builds.
import {parseAst} from 'vite';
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

// Different CSS hashes can rename an otherwise identical static dependency.
// Resolve only import/export specifiers already proven to target the same
// module. Text that happens to look like a filename must stay byte-identical.
function resolvedSignature(item,linked) {
  if(item.imports.some(dep=>!linked.has(dep)))return;
  if(item.imports.every(dep=>linked.get(dep)===dep))return 'js:'+hash(item.code);
  const pending=new Set(item.imports);
  let code=item.code;
  for(const node of parseAst(code).body.reverse()) {
    if(!['ImportDeclaration','ExportNamedDeclaration','ExportAllDeclaration'].includes(node.type))continue;
    const src=node.source;
    if(!src)continue;
    if(!src.value.startsWith('./'))return;
    const dep='assets/'+src.value.slice(2);
    const target=linked.get(dep);
    if(!target)return;
    pending.delete(dep);
    if(target===dep)continue;
    const literal=JSON.stringify('./'+target.slice('assets/'.length));
    code=code.slice(0,src.start)+literal+code.slice(src.end);
  }
  if(!pending.size)return 'js:'+hash(code);
}

// Share a module only if its whole static dependency graph is shared. In
// particular, sharing react-dom without React would create two React instances.
export function portableAssets({convertStills=true}={}) {
  const conversions=new Map(), original=new Map(), byDigest=new Map();
  return async function optimize(bundle,english) {
    const renames=new Map();
    for(const [file,item] of Object.entries(bundle)) {
      if(!convertStills || item.type!=='asset' || !/^assets\/[^/]+\.png$/.test(file)) continue;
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

    const linked=new Map();
    // Iterate from leaves up. Cycles, unknown imports and translated modules
    // deliberately keep their original sources and therefore their local URLs.
    let changed=true, saved=0;
    while(changed) {
      changed=false;
      for(const [file,id] of signatures) {
        if(linked.has(file))continue;
        const item=bundle[file];
        const css=item.type==='asset';
        const resolved=css?id:resolvedSignature(item,linked);
        if(!resolved)continue;
        const target=original.get(file)===resolved ? file : byDigest.get(resolved);
        if(!target)continue;
        const path=JSON.stringify('../../'+target);
        const redirect=(css?'@import ':item.exports.length?'export * from ':'import ')+path+';\n';
        const key=css?'source':'code';
        const diff=Buffer.byteLength(item[key])-Buffer.byteLength(redirect);
        if(diff<=0) continue;
        item[key]=redirect;
        saved+=diff;
        linked.set(file,target);
        changed=true;
      }
    }
    console.log('Shared local JS and CSS:',linked.size,'files,',saved,'bytes saved.');
  };
}
