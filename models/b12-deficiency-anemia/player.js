import {startComparison} from '../comparison/player.js';
import {createViewer} from './scene.js';
import {seconds,chapters,frameAt,positions,tr,en} from './narrative.js';

function describe({frame,dict,panes,mono,mode,$,write}) {
  const {focus,chapter}=frame;
  panes.forEach((pane,i)=>write(pane.querySelector('.scale'),
    focus==='marrow'?dict.bone:dict.scales[chapter][i]));
  const [term,detail]=dict[focus];
  $('anatomy').parentElement.dataset.tone=mono?'neutral':chapter>=2?'cell':chapter===1?'inside':'under';
  write($('anatomy'),term);
  write($('description'),mode==='ref'?dict.healthy[focus]??detail:detail);
  $('structure').value=focus;
}

startComparison({
  panWhenZoomed:true,createViewer,seconds,chapters,frameAt,tr,en,describe,
  selectionTime:key=>positions[key]??0,
  tapTime:t=>chapters.find(x=>x>t+.001)??(t<1?1:0),
});
