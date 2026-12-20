import {startComparison} from '../comparison/player.js';
import {createViewer} from './scene.js';
import {seconds,chapters,frameAt,positions,tr,en} from './narrative.js';

if(new URLSearchParams(location.search).get('lang')==='en'||location.pathname.includes('/en/'))document.documentElement.lang='en';
function describe({frame,dict,panes,mono,mode,$,write}) {
  const {focus,chapter}=frame;
  const settled=chapter===3&&frame.pressure===0;
  panes.forEach((pane,i)=>write(pane.querySelector('.scale'),i&&settled?dict.settled:dict.scales[chapter][i]));
  const [term,detail]=dict[focus];
  $('anatomy').parentElement.dataset.tone=mono?'neutral':chapter===3?'inside':'under';
  write($('anatomy'),term);
  write($('description'),mode==='ref'?dict.healthy[focus]??detail:detail);
  $('structure').value=focus;
  document.body.classList.toggle('mono',mono);
}

startComparison({
  createViewer,seconds,chapters,frameAt,tr,en,describe,panWhenZoomed:true,
  selectionTime:key=>positions[key]??0,
  tapTime:(t,key)=>key?positions[key]:null,
});
