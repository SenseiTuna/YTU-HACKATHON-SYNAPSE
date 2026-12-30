import type { Plugin } from 'vite';
import { existsSync, readdirSync, statSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { organCases } from '../src/v2/organCatalog';
import { atlasReference, organReferences } from '../src/systems/caseReferences';

const root=fileURLToPath(new URL('../public/anatomy/',import.meta.url));
const study=join(root,'study');
export const layerManifest=Object.fromEntries(['male','female'].flatMap(body=>
  readdirSync(join(root,body)).filter(n=>n.endsWith('.bin') && n!=='preview.bin').map(file=>{
    const bytes=readFileSync(join(root,body,file));
    return [body+'/'+file,{size:bytes.length,sha:createHash('sha256').update(bytes).digest('hex')}];
  })
));
export const bundles=Object.fromEntries(readdirSync(study).filter(name=>/^[a-z0-9-]+\.bin$/.test(name)).map(name=>[
  name.slice(0,-4), {size:statSync(join(study,name)).size, quick:existsSync(join(root,'quick',name))}
]));

// Begin only the selected view while the React and WebGL modules are still in flight.
// Keep this short script in the page so a deep link doesn't need another request.
export function anatomyPreload(english:boolean,modelPages:Record<string,string>):Plugin {
  let catalog='index.json';
  // Only preload references that open automatically. An optional comparison
  // behind a button must not cause an extra download on a disease page.
  const inline:Record<string,string>={};
  for(const [id,ref] of Object.entries(organReferences)){
    if(ref.region.startsWith('pelvis-')) inline['#atlas/organ/'+id]=ref.region;
  }
  for(const item of organCases) {
    const ref=atlasReference(undefined,undefined,item.id);
    if(ref && !item.nativeModel && !modelPages[item.id]) for(const organ of item.organs) {
      inline['#atlas/organ/'+organ+'/'+item.id]=ref.region;
    }
  }
  for(const system of ['female-reproductive','male-reproductive']) {
    inline['#atlas?sistem='+system]=atlasReference(system)!.region;
  }
  return {
    name:'anatomy-preload', apply:'build',
    configResolved(config) {
      if(config.define?.__PACKED_CATALOGS__===true)catalog='catalog.bin';
    },
    transformIndexHtml(html,ctx) {
      if(ctx.path!=='/index.html') return;
      const data=JSON.stringify(Object.fromEntries(Object.entries(bundles).map(([id,b])=>[id,b.quick])));
      const entry=(path:string)=>JSON.stringify(Object.values(ctx.bundle??{}).find(item=>item.type==='chunk' &&
        (item.facadeModuleId?.endsWith(path) || item.moduleIds.some(id=>id.endsWith(path))))?.fileName||'');
      const prefix=english?'../':'./';
      const start=`
      (function(){
        var route=location.hash.split('?');
        if(route[0]!=='#anatomi' && !route[0].startsWith('#atlas'))return;
        function hint(entry){
          if(!entry)return;
          var module=document.createElement('link');
          module.rel='modulepreload'; module.href='./'+entry; module.crossOrigin='anonymous';
          document.head.appendChild(module);
        }
        var q=new URLSearchParams(route[1]), id=q.get('study'), list=${data};
        var inAnatomy=route[0]==='#anatomi';
        if(inAnatomy)hint(${entry('/systems/Systems.tsx')});
        else{
          var refs=${JSON.stringify(inline)};
          id=refs[route[0]==='#atlas'?'#atlas?sistem='+q.get('sistem'):route[0]];
          if(!id)return;
          hint(${entry('/v2/Console.tsx')});
          hint(${entry('/systems/CaseReferenceView.tsx')});
        }
        var body=q.get('model')==='female'?'female':'male';
        var comparison=inAnatomy && ['aortic','mitral','infarction'].includes(q.get('compare'));
        var hasStudy=id && Object.prototype.hasOwnProperty.call(list,id);
        var overview=!id && !comparison && !q.has('layers') && !q.has('solo');
        var poster=hasStudy && !comparison?id:overview && !q.has('part') && (!q.has('view')||q.get('view')==='torso')?'torso-'+body:'';
        if(poster) {
          var image=new Image();
          image.fetchPriority='high';
          image.setAttribute('elementtiming','anatomy-preview');
          image.alt='';
          image.src='${prefix}anatomy/posters/'+poster+'.webp';
          var boot=document.createElement('div');
          boot.id='anatomy-boot'; boot.setAttribute('role','status');
          boot.append(image,document.createTextNode('${english?'Preview · Loading the 3D model…':'Önizleme · 3B model yükleniyor…'}'));
          image.onload=function(){boot.dataset.drawn='true'};
          var check=new MutationObserver(function(){
            if(!boot.isConnected && document.body)document.body.prepend(boot);
            if(document.querySelector('.an-stage canvas, .console, [role="alert"], .welcome-header, .an-notice button'))clear();
          });
          function clear(){check.disconnect();boot.remove();window.removeEventListener('hashchange',clear)}
          image.onerror=clear;
          check.observe(document.documentElement,{subtree:true, childList:true});
          window.addEventListener('hashchange',clear);
          setTimeout(clear,25000);
        }
        hint(${entry('/systems/Practice.tsx')});
        hint(${entry('/three/build/three.module.js')});
        function load(path,priority){
          var link=document.createElement('link');
          link.rel='preload'; link.as='fetch'; link.crossOrigin='anonymous';
          link.fetchPriority=priority; link.href='${prefix}anatomy/'+path;
          document.head.appendChild(link);
        }
        if(comparison) load('study/heart-cycle.bin','auto');
        else if(hasStudy){
          if(list[id])load('quick/'+id+'.bin','high');
          load('study/'+id+'.bin','low');
        }else if(!id && !q.has('compare')){
          load(body+'/${catalog}','auto');
          if(overview)load(body+'/preview.bin','low');
        }
      })();`;
      // This script must run before render-blocking styles and the entry module.
      return html.replace('</title>', () => '</title><style>'+
        '#anatomy-boot{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:12px;background:#081422;color:#b6d5e3;font:14px system-ui;pointer-events:none}'+
        '#anatomy-boot img{max-width:86vw;max-height:68dvh;object-fit:contain}'+
        '</style><script>'+start+'</script>');
    }
  };
}
