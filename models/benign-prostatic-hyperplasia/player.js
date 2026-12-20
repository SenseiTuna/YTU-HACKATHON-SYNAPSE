import {startComparison} from '../comparison/player.js';
import {createViewer} from './scene.js';
import {seconds,chapters,frameAt,positions,tr,en} from './narrative.js';

const residual=document.getElementById('residual');
const params=new URLSearchParams(location.search);
if(params.get('lang')==='en')document.documentElement.lang='en';
residual.checked=params.get('residual')!=='0';

function describe({frame,dict,panes,mono,mode,$,write}){
  const {focus,chapter}=frame;
  frame.residual=residual.checked;
  const alt=chapter===3&&!frame.residual;
  panes.forEach((pane,i)=>{
    const caption=alt&&i?dict.empty:dict.scales[chapter][i];
    write(pane.querySelector('.scale'),caption);
  });
  const [term,detail]=dict[focus];
  $('anatomy').parentElement.dataset.tone=mono?'neutral':chapter===1?'zone':chapter>1?'inside':'under';
  write($('anatomy'),mode==='ref'&&focus==='nodules'?dict.transition[0]:term);
  let text=alt?dict.complete:detail;
  if(mode==='ref')text=dict.healthy[focus]??detail;
  if(mode==='case'&&focus==='urethra')text=dict.caseFlow;
  write($('description'),text);
  if($('structure').value!==focus)$('structure').value=focus;
  residual.disabled=mode==='ref';
}

startComparison({
  createViewer,seconds,chapters,frameAt,tr,en,describe,panWhenZoomed:true,
  selectionTime:key=>positions[key]??0,
  tapTime:(t,picked)=>positions[picked]??(chapters.find(x=>x>t+.001)??(t<1?1:0)),
});

// Repaint the current instant without restarting or seeking the common clock.
residual.onchange=()=>document.getElementById('glass').dispatchEvent(new Event('input'));
