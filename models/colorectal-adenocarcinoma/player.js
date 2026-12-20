import {startComparison} from '../comparison/player.js';
import {createViewer} from './scene.js';
import {seconds,chapters,positions,frameAt,tr,en} from './narrative.js';

const params=new URLSearchParams(location.search);
if(params.get('lang')==='en'||location.pathname.includes('/en/'))document.documentElement.lang='en';

function describe({frame,dict,panes,mode,mono,$,write}){
  const {focus,chapter}=frame;
  const [title,detail]=dict.terms[focus];
  panes.forEach((pane,i)=>write(pane.querySelector('.scale'),dict.scales[chapter][i]));
  for(const [id,[label]] of Object.entries(dict.terms)){
    write($('structure').querySelector('[value="'+id+'"]'),label);
  }
  $('anatomy').parentElement.dataset.tone=mono?'neutral':chapter===2?'inside':'normal';
  const normal=mode==='ref'&&['polyp','adenoma','invasion'].includes(focus);
  write($('anatomy'),normal?dict.normal:title);
  write($('description'),mode==='ref'?(dict.reference[focus]??detail):detail);
  $('structure').value=focus;
}
startComparison({
  createViewer,seconds,chapters,positions,frameAt,tr,en,describe,panWhenZoomed:true,
  selectionTime:key=>positions[key]??0,tapTime:(_,key)=>positions[key],
});
