import {startComparison} from '../comparison/player.js';
import {createViewer} from './scene.js';
import {seconds,chapters,frameAt,positions,tr,en,strength} from './narrative.js';

if(new URLSearchParams(location.search).get('lang')==='en')document.documentElement.lang='en';
for(const [variant,id] of ['wave-ref','wave-case'].entries()) {
  const path=Array.from({length:421},(_,x)=>
    (x?'L':'M')+x+' '+(33-30*strength(x/420,.614,variant)).toFixed(2)).join('');
  document.getElementById(id).setAttribute('d',path);
}

function describe({frame,dict,panes,mono,mode,$,write}) {
  const {focus,chapter}=frame;
  panes.forEach((pane,i)=>write(pane.querySelector('.scale'),dict.scales[chapter][i]));
  const [term,detail]=dict[focus];
  $('anatomy').parentElement.dataset.tone=mono?'neutral':chapter===3?'inside':'under';
  write($('anatomy'),term);
  write($('description'),mode==='ref'?dict.healthy[focus]??detail:detail);
  $('structure').value=focus;
  document.body.classList.toggle('mono',mono);
  document.querySelector('.traces').dataset.mode=mode;
}

function viewer(canvas){
  const draw=createViewer(canvas);
  const cursor=document.getElementById('cursor');
  const render=(view,panes)=>{
    cursor.setAttribute('transform','translate('+(420*view.t)+' 0)');
    draw(view,panes);
  };
  render.pick=draw.pick;
  return render;
}
startComparison({
  createViewer:viewer,seconds,chapters,frameAt,tr,en,describe,panWhenZoomed:true,
  selectionTime:key=>positions[key]??0,
  tapTime:(t,key)=>key?positions[key]:chapters.find(x=>x>t+.001)??(t<1?1:0),
});
