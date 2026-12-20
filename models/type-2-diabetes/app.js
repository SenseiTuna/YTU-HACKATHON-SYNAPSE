import { createScene } from './scene.js';
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const stage = document.querySelector('.stage');
const canvas = stage.querySelector('canvas');
const blind = params.get('blind')==='1';
document.body.classList.toggle('blind',blind);
document.body.classList.toggle('inline',params.get('inline')==='1');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const duration=15000;
const defaults={t:0,healthy:false,mono:false,opacity:.55,zoom:1,pan:0,yaw:0,focus:'auto',liver:false};
const state={...defaults};
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let english=(params.get('lang') || document.documentElement.lang).startsWith('en');
let playing=false,last=null,raf=0,scene;
const pick=(tr,en)=>english?en:tr;
const phases=[['Öğün ve pankreas','Meal and pancreas'],['Kapillerde insülin','Insulin in the capillary'],['Kasın GLUT4 yanıtı','Muscle GLUT4 response'],['Telafi edici salgı','Compensatory secretion'],['Yıllar sonra: beta hücresi','Years later: beta cell']];
const anatomy={pancreas:['Pancreas (pankreas)','Pancreas'],islet:['Insulae pancreaticae (pankreas adacıkları)','Insulae pancreaticae (pancreatic islets)'],beta:['Beta hücresi','Beta cell'],capillary:['Vas capillare (kılcal damar)','Vas capillare (capillary)'],muscle:['İskelet kası lifi','Skeletal muscle fibre'],membrane:['Hücre zarı','Cell membrane']};
function apply(patch){
  for(const [k,a,b] of [['t',0,1],['opacity',0,1],['zoom',.65,2.6],['pan',-2.5,2.5],['yaw',-Math.PI,Math.PI]]) if(patch[k]!=null && Number.isFinite(+patch[k]))state[k]=clamp(+patch[k],a,b);
  for(const k of ['healthy','mono','liver']) if(patch[k]!=null)state[k]=[true,1,'1','true'].includes(patch[k]);
  if(['auto','pancreas','muscle'].includes(patch.focus))state.focus=patch.focus;
}
apply(Object.fromEntries(params));
function translate(){
  document.documentElement.lang=english?'en':'tr';
  $('heading').textContent=pick('İnsülin ve glikoz','Insulin and glucose');
  document.title='Vitruvian | '+$('heading').textContent;
  $('question').textContent=pick('Yemekten sonra insülin dolaşırken glikoz neden kanda daha uzun kalabilir?','Why can glucose remain in the blood longer while insulin circulates after a meal?');
  for(const [id,tr,en] of [['healthy','Sağlıklı','Healthy'],['affected','Tip 2 diyabet','Type 2 diabetes'],['reset','Başa al','Rewind'],['camera','Görünümü sıfırla','Reset view'],['focusTitle','Yapı','Structure'],['opacityTitle','Çeper opaklığı','Shell opacity']])$(id).textContent=pick(tr,en);
  $('lang').textContent=pick('English','Türkçe');
  $('lang').lang=english?'tr':'en';
  for(const [id,tr,en] of [['labels','Anatomi etiketleri','Anatomy labels'],['mono','Tek renk','Monochrome'],['liver','Karaciğer penceresi','Liver window']])$(id).nextElementSibling.textContent=pick(tr,en);
  [...$('focus').options].forEach((o,i)=>o.textContent=pick(...[['Otomatik','Automatic'],['Pankreas','Pancreas'],['Kas','Muscle']][i]));
  [...$('stages').children].forEach((b,i)=>b.textContent=pick(...phases[i]));
  for(const [id,tr,en] of [['time','Zaman çizelgesi','Timeline'],['plus','Yakınlaştır','Zoom in'],['minus','Uzaklaştır','Zoom out']])$(id).setAttribute('aria-label',pick(tr,en));
  stage.setAttribute('aria-label',pick('3B görünüm. Oklarla döndür veya düşey kaydır, artı ve eksiyle yakınlaştır.','3D view. Use arrows to rotate or pan vertically, plus and minus to zoom.'));
  $('key').textContent=pick('Bağlı iki lob insülini, küçük köşeli taneler glikozu, yarıklı kapılar GLUT4 taşıyıcılarını gösterir.','Paired lobes represent insulin, small faceted beads represent glucose and slotted gates represent GLUT4 transporters.');
}
function markers(){
  const svg=$('markers');svg.replaceChildren();
  if(blind || !$('labels').checked || !scene?.anchors)return;
  const {width:w,height:h}=canvas.getBoundingClientRect();
  const points=scene.anchors().filter(p=>anatomy[p.id] && p.x>=0 && p.x<=1 && p.y>=0 && p.y<=1).sort((a,b)=>a.y-b.y);
  const node=(tag,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag); for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);svg.append(n);return n;};
  let bottom=-4;
  for(const p of points){
    const x=p.x*w,y=p.y*h,text=pick(...anatomy[p.id]),width=Math.min(w-12,16+text.length*6.5);
    const left=x>w/2?6:w-width-6,top=clamp(Math.max(bottom+3,y-30),3,h-22);
    bottom=top+18;
    node('line',{x1:x,y1:y,x2:left+width/2,y2:top+9});node('circle',{cx:x,cy:y,r:2});
    node('rect',{x:left,y:top,width,height:18,rx:3});node('text',{x:left+5,y:top+13}).textContent=text;
  }
}
function draw(){
  scene.update(state);markers();
  for(const [k,v] of Object.entries(state))if(stage.dataset[k]!==String(v))stage.dataset[k]=String(v);
  if(stage.dataset.playing!==String(playing))stage.dataset.playing=String(playing);
  if(!stage.dataset.ready)stage.dataset.ready='true';
  const action=playing?pick('Duraklat','Pause'):pick('Oynat','Play');
  if($('play').textContent!==action)$('play').textContent=action;
  $('time').value=state.t;$('opacity').value=state.opacity;$('focus').value=state.focus;
  $('healthy').setAttribute('aria-pressed',state.healthy);$('affected').setAttribute('aria-pressed',!state.healthy);
  $('mono').checked=state.mono;$('liver').checked=state.liver;
  [...$('stages').children].forEach((b,i)=>{if(i===Math.min(4,Math.floor(state.t*5)))b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
}
function stop(){playing=false;last=null;cancelAnimationFrame(raf);}
function step(now){
  if(!playing)return;
  if(last!==null && !document.hidden)state.t=clamp(state.t+(now-last)/duration);
  last=now;if(state.t>=1)stop();draw();if(playing)raf=requestAnimationFrame(step);
}
function update(patch,pause=false){if(pause)stop();apply(patch);draw();}
phases.forEach((_,i)=>{const b=document.createElement('button');b.dataset.index=i;b.onclick=()=>update({t:i/5,focus:'auto'},true);$('stages').append(b);});
translate();
try{scene=createScene(canvas);}catch(e){$('status').textContent=pick('WebGL görünümü açılamadı.','The WebGL view could not open.');throw e;}
$('play').onclick=()=>{if(playing)stop();else {if(state.t===1)state.t=0;playing=true;last=null;raf=requestAnimationFrame(step);}draw();};
$('reset').onclick=()=>update({t:0,focus:'auto',zoom:1,pan:0,yaw:0},true);
$('camera').onclick=()=>update({zoom:1,pan:0,yaw:0});
$('healthy').onclick=()=>update({healthy:true},true);$('affected').onclick=()=>update({healthy:false},true);
$('time').oninput=e=>update({t:e.target.value},true);$('opacity').oninput=e=>update({opacity:e.target.value});
$('focus').onchange=e=>update({focus:e.target.value});$('labels').onchange=draw;
for(const k of ['liver','mono'])$(k).onchange=e=>update({[k]:e.target.checked});
$('lang').onclick=()=>{english=!english;translate();draw();};
$('plus').onclick=()=>update({zoom:state.zoom*1.15});$('minus').onclick=()=>update({zoom:state.zoom/1.15});
stage.onwheel=e=>{e.preventDefault();update({zoom:state.zoom*Math.exp(-clamp(e.deltaY,-150,150)*.002)});};
const pointers=new Map();
stage.onpointerdown=e=>{pointers.set(e.pointerId,[e.clientX,e.clientY]);stage.setPointerCapture(e.pointerId);};
stage.onlostpointercapture=e=>pointers.delete(e.pointerId);
stage.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  const other=[...pointers].find(([id])=>id!==e.pointerId)?.[1];pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(other){const old=Math.hypot(prev[0]-other[0],prev[1]-other[1]);if(old>2)update({zoom:state.zoom*Math.hypot(e.clientX-other[0],e.clientY-other[1])/old});}
  else update({yaw:state.yaw+(e.clientX-prev[0])*.008,pan:state.pan-(e.clientY-prev[1])*.007/state.zoom});
};
stage.onkeydown=e=>{
  if(e.key==='ArrowUp'||e.key==='ArrowDown')update({pan:state.pan+(e.key==='ArrowUp' ? .16 : -.16)});
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight')update({yaw:state.yaw+(e.key==='ArrowLeft'?-.1:.1)});
  else if(e.key==='+'||e.key==='=')$('plus').click();else if(e.key==='-')$('minus').click();else if(e.key==='Home')$('camera').click();else return;
  e.preventDefault();
};
window.addEventListener('vitruvian-frame',e=>update(e.detail||{},true));
document.addEventListener('visibilitychange',()=>{last=null;});
motion.addEventListener('change',e=>{if(e.matches){stop();draw();}});
new ResizeObserver(()=>{scene.resize();markers();}).observe(stage);
window.addEventListener('pagehide',e=>{if(!e.persisted){stop();scene.dispose();}});
if(!blind && !motion.matches && !params.has('t'))$('play').click();
else draw();
