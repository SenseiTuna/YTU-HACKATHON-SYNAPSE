import {startComparison} from '../comparison/player.js';
import {createViewer} from './scene.js';
import {seconds,chapters,frameAt,tr,en} from './narrative.js';

function describe({frame,dict,panes,mono,mode,$,write}) {
  const {depot,chapter,focus}=frame;
  const micro=frame.reveal>=.5;
  const label=depot==='subcutaneous'?dict.under:depot==='visceral'?dict.inside:dict.apron;
  const scale = micro ? (matchMedia('(max-width:600px)').matches?label:dict.micro+' / '+label) : dict.macro;
  for(const pane of panes)write(pane.querySelector('.scale'),scale);
  const key=mode==='ref'&&chapter===3?'refGrowth':
    focus==='growth'||focus==='sample'?focus+'Text':focus;
  const caption= dict[key];
  $('anatomy').parentElement.dataset.tone=mono||chapter===0?'neutral':depot==='subcutaneous'?'under':'inside';
  write($('anatomy'),caption[0]);
  write($('description'),caption[1]);
}

startComparison({
  createViewer,seconds,chapters,frameAt,tr,en,describe,
  selectionTime:(_,t)=>Math.max(t,chapters[1]),
  tapTime:(t,picked)=>t<chapters[1]?chapters[1]:picked?t:null,
});
