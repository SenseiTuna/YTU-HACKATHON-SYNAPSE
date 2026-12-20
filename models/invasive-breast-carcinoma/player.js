import {startComparison} from '../comparison/player.js';
import {createViewer} from './scene.js';
import {seconds,chapters,positions,frameAt,tr,en} from './narrative.js';

if(new URLSearchParams(location.search).get('lang')==='en'||location.pathname.includes('/en/')) {
  document.documentElement.lang='en';
}
function describe({frame,dict,panes,mono,mode,$,write}) {
  const {focus,chapter}=frame;
  panes.forEach((pane,i)=>write(pane.querySelector('.scale'),dict.scales[chapter][i]));
  const [term,detail]=mode==='ref' ? dict.healthy[focus]??dict[focus] : dict[focus];
  $('anatomy').parentElement.dataset.tone=mono?'neutral':chapter>=2?'inside':chapter===1?'lining':'under';
  write($('anatomy'),term);
  write($('description'),detail);
  $('structure').value=focus;
}
startComparison({
  createViewer,seconds,chapters,frameAt,tr,en,describe,panWhenZoomed:true,
  selectionTime:key=>positions[key]??0,
  tapTime:(_,key)=>key?positions[key]:null,
});
