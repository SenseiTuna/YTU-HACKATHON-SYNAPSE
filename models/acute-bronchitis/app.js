import { createScene } from './scene.js';
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const stage = document.querySelector('.stage');
const panels = [...stage.querySelectorAll('.panel')].map(el=>({el,canvas:el.querySelector('canvas'),svg:el.querySelector('.markers'),sample:el.dataset.sample}));
const blind = params.get('blind')==='1';
document.body.classList.toggle('blind',blind);
document.body.classList.toggle('inline',params.get('inline')==='1');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const duration=15000;
const defaults={t:0,sample:'pair',mono:false,opacity:.55,zoom:1,pan:0,yaw:0,focus:'auto'};
const state={...defaults};
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let english=(params.get('lang') || document.documentElement.lang).startsWith('en');
let playing=false,last=null,raf=0;
const pick=(tr,en)=>english?en:tr;
const phases=[['Bronş kesiti','Bronchial section'],['İnflamasyon (günler)','Inflammation (days)'],['Epitel ve silyalar','Epithelium and cilia'],['Tek öksürük (saniyeler)','One cough (seconds)'],['İyileşme (günler)','Recovery (days)']];
const anatomy={bronchus:['Bronchus (bronş)','Bronchus (bronchial airway)'],mucosa:['Tunica mucosa (mukoza)','Tunica mucosa (mucosa)'],epithelium:['Epithelium ciliatum (silli epitel)','Epithelium ciliatum (ciliated epithelium)'],alveoli:['Alveoli pulmonis (akciğer hava keseleri)','Alveoli pulmonis (air sacs)']};
function apply(patch){
  for(const [k,a,b] of [['t',0,1],['opacity',0,1],['zoom',.65,2.6],['pan',-2.5,2.5],['yaw',-Math.PI,Math.PI]]) if(patch[k]!=null && Number.isFinite(+patch[k]))state[k]=clamp(+patch[k],a,b);
  for(const k of ['mono']) if(patch[k]!=null)state[k]=[true,1,'1','true'].includes(patch[k]);
  if(['healthy','affected','pair'].includes(patch.sample))state.sample=patch.sample;
  if(['auto','epithelium','alveoli'].includes(patch.focus))state.focus=patch.focus;
}
apply(Object.fromEntries(params));
function translate(){
  document.documentElement.lang=english?'en':'tr';
  $('heading').textContent=pick('Bronş ve silli epitel','Bronchus and ciliated epithelium');
  $('question').textContent=pick('Öksürükte etkilenen yer bronş mu, hava kesesi mi?','During a cough, is the bronchus or the air sac affected?');
  for(const [id,tr,en] of [['pair','Karşılaştır','Compare'],['healthy','Sağlıklı','Healthy'],['affected','Bronşit','Bronchitis'],['reset','Başa al','Rewind'],['camera','Görünümü sıfırla','Reset view'],['focusTitle','Yapı','Structure'],['opacityTitle','Çeper opaklığı','Shell opacity']])$(id).textContent=pick(tr,en);
  $('lang').textContent=pick('English','Türkçe');
  $('lang').lang=english?'tr':'en';
  for(const [id,tr,en] of [['labels','Anatomi etiketleri','Anatomy labels'],['mono','Tek renk','Monochrome']])$(id).nextElementSibling.textContent=pick(tr,en);
  [...$('focus').options].forEach((o,i)=>o.textContent=pick(...[['Otomatik','Automatic'],['Epitel','Epithelium'],['Alveoller','Alveoli']][i]));
  [...$('stages').children].forEach((b,i)=>b.textContent=pick(...phases[i]));
  for(const [id,tr,en] of [['time','Zaman çizelgesi','Timeline'],['plus','Yakınlaştır','Zoom in'],['minus','Uzaklaştır','Zoom out']])$(id).setAttribute('aria-label',pick(tr,en));
  stage.setAttribute('aria-label',pick('3B görünüm. Oklarla döndür veya düşey kaydır, artı ve eksiyle yakınlaştır.','3D view. Use arrows to rotate or pan vertically, plus and minus to zoom.'));
  for(const p of panels)p.el.querySelector('.caption').textContent=p.sample==='healthy'?pick('Sağlıklı','Healthy'):pick('Akut bronşit','Acute bronchitis');
  $('key').textContent=pick('Yüzeydeki kabartılar mukusu, kısa yönlü çizgiler öksürükte yutağa giden havayı gösterir.','Surface ridges mark mucus. Short directional strokes show air moving toward the throat during the cough.');
}
// Keep the airway itself clear. Both panels share a numbered key.
const key=document.createElement('ol');
key.className='marker-key';
stage.after(key);
const ids=Object.keys(anatomy);
function refreshLabels(){
  key.hidden=blind || !$('labels').checked;
  key.replaceChildren();
  if (key.hidden) return;
  for (const id of ids) {
    const item=document.createElement('li');
    item.textContent=pick(...anatomy[id]);
    key.append(item);
  }
}
function markers({scene,canvas,svg}){
  svg.replaceChildren();
  if(key.hidden || !scene?.anchors)return;
  const {width:w,height:h}=canvas.getBoundingClientRect();
  const points=scene.anchors().filter(p=>ids.includes(p.id) && p.x>=0 && p.x<=1 && p.y>=0 && p.y<=1).sort((a,b)=>a.y-b.y);
  function node(tag,attrs){
    const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [attr,v] of Object.entries(attrs))n.setAttribute(attr,v);
    svg.append(n);
    return n;
  }
  let previous=20; // Leave the first line clear for the sample caption.
  points.forEach((p,i)=>{
    const x=p.x*w, y=p.y*h;
    const px=x>w/2 ? w-18 : 18;
    const py=clamp(y-14,previous+25,h-16-25*(points.length-i-1));
    previous=py;
    node('line',{x1:x,y1:y,x2:px,y2:py});
    node('circle',{cx:x,cy:y,r:2.5});
    node('circle',{cx:px,cy:py,r:10});
    const label=node('text',{x:px,y:py+4,'text-anchor':'middle'});
    label.textContent=String(ids.indexOf(p.id)+1);
    label.setAttribute('aria-label',pick(...anatomy[p.id]));
  });
}
function scaleDescription(){
  if(state.focus==='alveoli')return pick('Distal alveol kümesi','Distal alveolar cluster');
  if(state.focus==='epithelium')return pick('Silli epitel yakın planı','Ciliated epithelium close-up');
  if(state.t<.36)return pick('Bronş kesiti ve distal alveoller','Bronchial section and distal alveoli');
  if(state.t<.432)return pick('Bronş duvarından epitele yaklaşma','Moving from the bronchial wall to the epithelium');
  if(state.t<.602)return pick('Silli epitel yakın planı','Ciliated epithelium close-up');
  if(state.t<.65)return pick('Bronş kesitine dönüş','Returning to the bronchial section');
  return pick('Bronş kesiti ve büyütülmüş epitel','Bronchial section with magnified epithelium');
}
function draw(){
  $('scale').textContent=scaleDescription();
  const layoutChanged=stage.dataset.sample!==state.sample;
  stage.dataset.sample=state.sample;
  for(const p of panels)p.el.hidden=state.sample!=='pair' && state.sample!==p.sample;
  for(const p of panels){
    if(p.el.hidden)continue;
    if(layoutChanged)p.scene.resize();
    p.scene.update({...state,healthy:p.sample==='healthy'});markers(p);
  }
  for(const [k,v] of Object.entries(state))stage.dataset[k]=String(v);
  stage.dataset.playing=String(playing);stage.dataset.ready='true';
  $('play').textContent=playing?pick('Duraklat','Pause'):pick('Oynat','Play');
  $('time').value=state.t;$('opacity').value=state.opacity;$('focus').value=state.focus;
  for(const k of ['pair','healthy','affected'])$(k).setAttribute('aria-pressed',state.sample===k);
  $('mono').checked=state.mono;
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
refreshLabels();
try{for(const p of panels)p.scene=createScene(p.canvas);}catch(e){$('status').textContent=pick('WebGL görünümü açılamadı.','The WebGL view could not open.');throw e;}
$('play').onclick=()=>{if(playing)stop();else {if(state.t===1)state.t=0;playing=true;last=null;raf=requestAnimationFrame(step);}draw();};
$('reset').onclick=()=>update({t:0,focus:'auto',zoom:1,pan:0,yaw:0},true);
$('camera').onclick=()=>update({zoom:1,pan:0,yaw:0});
for(const sample of ['pair','healthy','affected'])$(sample).onclick=()=>update({sample},true);
$('time').oninput=e=>update({t:e.target.value},true);$('opacity').oninput=e=>update({opacity:e.target.value});
$('focus').onchange=e=>update({focus:e.target.value,zoom:1,pan:0,yaw:0});$('labels').onchange=()=>{refreshLabels();draw();};
for(const k of ['mono'])$(k).onchange=e=>update({[k]:e.target.checked});
$('lang').onclick=()=>{english=!english;translate();refreshLabels();draw();};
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
const observer=new ResizeObserver(()=>{for(const p of panels)if(!p.el.hidden)p.scene.resize();draw();});
for(const p of panels)observer.observe(p.el);
window.addEventListener('pagehide',e=>{
  if (e.persisted) return;
  stop();
  observer.disconnect();
  for (const p of panels) p.scene.dispose();
});
if(!blind && !motion.matches && !params.has('t'))$('play').click();
else draw();
