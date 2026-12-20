import {startComparison} from '../comparison/player.js';
import {createViewer} from './scene.js';
import {frameAt,seconds,chapters,positions,tr,en} from './narrative.js';

const params=new URLSearchParams(location.search);
if(params.get('lang')==='en'||location.pathname.includes('/en/')||
  (!params.has('lang')&&document.documentElement.lang!=='tr'))document.documentElement.lang='en';
const enabled=document.getElementById('adhesions');
enabled.checked=params.get('adhesions')!=='0';
enabled.oninput=()=>document.getElementById('glass').dispatchEvent(new Event('input'));

function describe({frame,dict,panes,mode,mono,$,write}){
  const {chapter,focus,enabled}=frame;
  const ref=mode==='ref';
  const abnormal=['lesion','flare'].includes(focus);
  const late=chapter===3;
  for(const [id,[label]] of Object.entries(dict.terms)){
    write($('structure').querySelector('[value="'+id+'"]'),label);
  }
  panes.forEach((pane,i)=>{
    const caption=late&&i&&!enabled?dict.off:dict.scales[chapter][i];
    write(pane.querySelector('.scale'),caption);
  });
  const [label,detail]=dict.terms[focus];
  $('anatomy').parentElement.dataset.tone=mono?'neutral':chapter>0&&!ref?'inside':'normal';
  write($('anatomy'),ref&&abnormal?dict.normal:ref&&late?dict.terms.ovary[0]:label);
  write($('description'),ref&&abnormal?dict.clear:ref&&late?dict.mobile:late&&!enabled?dict.released:detail);
  $('structure').value=focus;
}

startComparison({
  createViewer,seconds,chapters,tr,en,describe,panWhenZoomed:true,
  frameAt:(t,key)=>frameAt(t,enabled.checked,key),
  selectionTime:key=>{
    if(key==='adhesion')enabled.checked=true;
    return positions[key]??0;
  },
  tapTime:(_,key)=>positions[key],
});
