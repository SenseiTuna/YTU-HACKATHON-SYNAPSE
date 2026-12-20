import {startComparison} from '../comparison/player.js';
import {createViewer} from './scene.js';
import {seconds,chapters,frameAt,positions,tr,en} from './narrative.js';

if (new URLSearchParams(location.search).get('lang')==='en' || /\/en\//.test(location.pathname)) {
  document.documentElement.lang='en';
}

function describe({frame,dict,panes,mono,mode,$,write}) {
  const {focus,chapter}=frame;
  const {names,notes,captions}=dict[focus];
  const term=mode==='case'?names[1]:names[0];
  panes.forEach((pane,i)=>write(pane.querySelector('.scale'),captions[i]));
  $('anatomy').parentElement.dataset.tone=mono?'neutral':chapter===3?'inside':'under';
  write($('anatomy'),term);
  write($('description'),mode==='pair'?notes.join(' '):notes[mode==='case'?1:0]);
  $('structure').value=focus;
}

startComparison({
  panWhenZoomed:true,createViewer,seconds,chapters,frameAt,tr,en,describe,
  selectionTime:key=>positions[key]??0,
  tapTime:(t,picked)=>picked?positions[picked]:chapters.find(x=>x>t+.001)??(t<1?1:0),
});
