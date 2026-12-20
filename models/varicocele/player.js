import {startComparison} from '../comparison/player.js';
import {createViewer} from './scene.js';
import {seconds,chapters,frameAt,positions,tr,en} from './narrative.js';

function describe({frame,dict,panes,mono,mode,$,write}) {
  const {focus,chapter}=frame;
  panes.forEach((pane,i)=>write(pane.querySelector('.scale'),dict.scales[chapter][i]));
  const [name,detail]=dict[focus];
  $('anatomy').parentElement.dataset.tone=mono?'neutral':
    focus==='artery'?'inside':focus==='plexus'?'venous':'under';
  write($('anatomy'),name);
  write($('description'),mode==='ref'?dict.healthy[focus]??detail:chapter===3?dict.final:detail);
  $('structure').value=focus;
}

if(new URLSearchParams(location.search).get('lang')==='en') document.documentElement.lang='en';

startComparison({
  panWhenZoomed:true,createViewer,seconds,chapters,frameAt,tr,en,describe,
  selectionTime:key=>positions[key]??0,
  tapTime:(t,picked)=>picked ? positions[picked] : chapters.find(x=>x>t+.001)??(t<1?1:0),
});
