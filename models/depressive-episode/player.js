import {startComparison} from '../comparison/player.js';
import {createViewer} from './scene.js';
import {seconds,chapters,frameAt,positions,tr,en,entry} from './narrative.js';

const query=new URLSearchParams(location.search);
if(query.get('lang')==='en'||location.pathname.includes('/en/'))document.documentElement.lang='en';
let selected=null;

function describe({frame,dict,panes,mono,mode,$,write}){
  const {focus,day}=frame;
  if(selected&&(focus!==selected.focus||mode!==selected.mode||day!==selected.at))selected=null;
  frame.selected=selected?.day;
  const sample=selected?.sample;
  const ref=sample===0||mode==='ref';
  const record=focus==='activity'&&!selected?.day,calendar=focus==='calendar'||selected?.day;
  let source=record?dict.observed:calendar?dict.both:dict.reported;
  let name=dict[focus][0];
  let detail=ref?dict.healthy[focus]??dict[focus][1]:dict[focus][1];
  if(selected?.day){
    source=dict.combined;
    name=dict.day(selected.day);
    detail=dict.daily(entry(selected.day,!!sample),selected.day);
  }
  if(sample!=null&&mode==='pair')name=(ref?dict.ref:dict.case)+' · '+name;
  const stamp=selected?.day?dict.part+' · '+dict.day(selected.day):dict.day(day);
  panes.forEach(p=>write(p.querySelector('.scale'),stamp));
  $('anatomy').closest('.explain').dataset.tone=mono?'neutral':record?'inside':calendar?'under':'report';
  write($('anatomy'),name);
  write($('source'),source);
  write($('description'),detail);
  if($('structure').value!==focus)$('structure').value=focus;
}

startComparison({
  createViewer:canvas=>createViewer(canvas,hit=>{selected=hit;}),
  seconds,chapters,tr,en,describe,panWhenZoomed:true,
  frameAt,
  selectionTime:key=>{selected=null;return positions[key]??0;},
  tapTime:(t,key)=>{
    if(!key)return null;
    const time=selected?.day?t:positions[key];
    if(selected)Object.assign(selected,{at:frameAt(time).day,focus:frameAt(time).focus});
    return time;
  },
});
for(const id of ['play','timeline','restart','phases']){
  document.getElementById(id).addEventListener(id==='timeline'?'input':'click',()=>{selected=null;},true);
}
