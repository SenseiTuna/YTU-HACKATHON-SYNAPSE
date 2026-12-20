import {startComparison} from '../comparison/player.js';
import {createViewer} from './scene.js';
import {seconds,chapters,positions,frameAt,tr,en} from './narrative.js';

if (new URLSearchParams(location.search).get('lang')==='en'||location.pathname.includes('/en/')) {
  document.documentElement.lang='en';
}

function describe({frame,dict,panes,mono,mode,$,write}){
  const {focus,chapter}=frame;
  panes.forEach((pane,i)=>write(pane.querySelector('.scale'),
    chapter===1&&frame.t<.335?dict.exchangeBoth:dict.scales[chapter][i]));
  const [term,detail,clear]=dict[focus];
  $('anatomy').parentElement.dataset.tone=mono?'neutral':chapter>0?'inside':'under';
  write($('anatomy'),mode==='ref'&&focus==='dehydration'?dict.balanced:term);
  write($('description'),mode==='ref'&&clear?clear:detail);
  $('structure').value=focus;
}

startComparison({
  createViewer,seconds,chapters,positions,frameAt,tr,en,describe,panWhenZoomed:true,
  selectionTime:key=>positions[key]??0,
  tapTime:(t,key)=>key?positions[key]:null,
});
