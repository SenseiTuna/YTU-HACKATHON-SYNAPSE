import {startComparison} from '../comparison/player.js';
import {createViewer} from './scene.js';
import {seconds,chapters,frameAt,positions,tr,en} from './narrative.js';

function describe({frame,dict,panes,mono,mode,$,write}) {
  panes.forEach((pane,i)=>{
    const label=frame.chapter===0 ? dict.macro : frame.chapter===1 ? dict.micro :
      i===0||frame.reducedOutput<.45 ? dict.stable : frame.strongerStimulus<.45 ? dict.low : dict.high;
    write(pane.querySelector('.scale'),label);
  });
  const {focus,chapter}=frame;
  const caption=mode==='ref'&&chapter>=2?dict.healthy:dict[focus];
  $('anatomy').parentElement.dataset.tone=mono?'neutral':chapter===2?'immune':focus==='colloid'?'inside':'under';
  write($('anatomy'),caption[0]);
  write($('description'),caption[1]);
  $('structure').value=focus;
}

startComparison({
  createViewer,seconds,chapters,frameAt,tr,en,describe,
  selectionTime:key=>positions[key]??0,
  tapTime:t=>chapters.find(x=>x>t+.001)??(t<1?1:0),
});
