import {startComparison} from '../comparison/player.js';
import {createViewer} from './scene.js';
import {seconds,chapters,positions,frameAt,tr,en} from './narrative.js';

const query=new URLSearchParams(location.search);
if(query.get('lang')==='en'||location.pathname.includes('/en/'))document.documentElement.lang='en';
const reports=document.getElementById('reports');
reports.checked=query.get('reports')!=='0';

function describe({frame,dict,panes,mono,mode,$,write}){
  frame.reports=reports.checked;
  const {focus,chapter,week}=frame;
  const later=chapter>=2,ref=mode==='ref';
  const names=later?dict.weekNames:dict.minuteNames;
  panes.forEach((p,i)=>{
    write(p.querySelector('.title'),later?(reports.checked?names[i]:[dict.ref,dict.case][i]):names[i]);
    write(p.querySelector('.scale'),later?dict.week(week):dict.scale);
  });
  const observed=focus==='trip',account=focus==='fear'||later&&!observed;
  let [name,detail]=dict[focus];
  if(ref)detail=dict.healthy[focus]??detail;
  if(!reports.checked){
    if(account)detail=dict.noReport;
    if(observed)detail=dict.tripOnly[ref?0:1];
  }
  $('anatomy').closest('.explain').dataset.tone=mono?'neutral':account?'report':observed?'inside':'under';
  write($('anatomy'),name);
  write($('source'),account?dict.self:observed?dict.observation:dict.anatomy);
  write($('description'),detail);
  if($('structure').value!==focus)$('structure').value=focus;
}

startComparison({
  createViewer,seconds,chapters,frameAt,tr,en,describe,panWhenZoomed:true,
  selectionTime:key=>positions[key]??0,
  tapTime:(_,key)=>key?positions[key]:null,
});
reports.onchange=()=>document.getElementById('glass').dispatchEvent(new Event('input'));
