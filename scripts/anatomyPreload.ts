import type { Plugin } from 'vite';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { organCases } from '../src/v2/organCatalog';
import { atlasReference, organReferences } from '../src/systems/caseReferences';

const root=fileURLToPath(new URL('../public/anatomy/',import.meta.url));
const study=join(root,'study');
export const bundles=Object.fromEntries(readdirSync(study).filter(name=>/^[a-z0-9-]+\.bin$/.test(name)).map(name=>[
  name.slice(0,-4), {size:statSync(join(study,name)).size, quick:existsSync(join(root,'quick',name))}
]));

// Begin only the selected view while the React and WebGL modules are still in flight.
// Keep this short script in the page so a deep link doesn't need another request.
export function anatomyPreload(english:boolean,modelPages:Record<string,string>):Plugin {
  // Only preload references that open automatically. An optional comparison
  // behind a button must not cause an extra download on a disease page.
  const inline:Record<string,string>={};
  for(const [id,ref] of Object.entries(organReferences)){
    if(ref.region.startsWith('pelvis-')) inline['#atlas/organ/'+id]=ref.region;
  }
  for(const item of organCases) {
    const ref=atlasReference(undefined,undefined,item.id);
    if(ref && !modelPages[item.id]) for(const organ of item.organs) {
      inline['#atlas/organ/'+organ+'/'+item.id]=ref.region;
    }
  }
  for(const system of ['female-reproductive','male-reproductive']) {
    inline['#atlas?sistem='+system]=atlasReference(system)!.region;
  }
  return {
    name:'anatomy-preload', apply:'build',
    transformIndexHtml(html,ctx) {
      if(ctx.path!=='/index.html') return;
      const data=JSON.stringify(Object.fromEntries(Object.entries(bundles).map(([id,b])=>[id,b.quick])));
      const entry=(path:string)=>JSON.stringify(Object.values(ctx.bundle??{}).find(item=>item.type==='chunk' &&
        (item.facadeModuleId?.endsWith(path) || item.moduleIds.some(id=>id.endsWith(path))))?.fileName||'');
      return [{tag:'script', injectTo:'head', children:`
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
        if(route[0]==='#anatomi')hint(${entry('/systems/Systems.tsx')});
        else{
          var refs=${JSON.stringify(inline)};
          id=refs[route[0]==='#atlas'?'#atlas?sistem='+q.get('sistem'):route[0]];
          if(!id)return;
          hint(${entry('/v2/Console.tsx')});
          hint(${entry('/systems/CaseReferenceView.tsx')});
        }
        function load(path,priority){
          var link=document.createElement('link');
          link.rel='preload'; link.as='fetch'; link.crossOrigin='anonymous';
          link.fetchPriority=priority; link.href='${english?'../':'./'}anatomy/'+path;
          document.head.appendChild(link);
        }
        if(route[0]==='#anatomi' && ['aortic','mitral','infarction'].includes(q.get('compare'))) load('study/heart-cycle.bin','auto');
        else if(id && Object.prototype.hasOwnProperty.call(list,id)){
          if(list[id])load('quick/'+id+'.bin','high');
          load('study/'+id+'.bin','low');
        }else if(!id && !q.has('compare')){
          var body=q.get('model')==='female'?'female/':'male/';
          load(body+'index.json','auto');
          if(!q.has('layers')&&!q.has('solo')&&q.get('view')!=='organs')load(body+'preview.bin','low');
        }
      })();`}];
    }
  };
}
