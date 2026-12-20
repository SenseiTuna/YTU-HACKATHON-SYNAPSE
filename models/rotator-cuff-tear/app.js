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
const defaults={t:0,sample:'pair',mono:false,cut:true,opacity:.55,zoom:1,pan:0,yaw:0,focus:'auto'};
const state={...defaults};
let preferredCut=defaults.cut;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let english=(params.get('lang') || document.documentElement.lang).startsWith('en');
let playing=false,last=null,raf=0;
const pick=(tr,en)=>english?en:tr;
const phases=[['Omuz','Shoulder'],['Tendona yaklaşma','Approach the tendon'],['Kolu kaldırma','Arm elevation'],['Yük altında lifler','Fibres under load'],['Kolu indirme','Lower the arm']];
const anatomy={
  muscle:['Musculus supraspinatus (supraspinatus kası)','Musculus supraspinatus (supraspinatus muscle)'],
  tendon:['Tendo musculi supraspinati (supraspinatus tendonu)','Tendo musculi supraspinati (supraspinatus tendon)'],
  footprint:['Tuberculum majus humeri (humerusun büyük tüberkülü)','Tuberculum majus humeri (greater tubercle of humerus)'],
  acromion:['Acromion (akromiyon)','Acromion (acromion)'],
  bursa:['Bursa subacromialis (subakromiyal bursa)','Bursa subacromialis (subacromial bursa)']
};
function apply(patch){
  for(const [k,a,b] of [['t',0,1],['opacity',0,1],['zoom',.65,2.6],['pan',-2.5,2.5],['yaw',-Math.PI,Math.PI]]) if(patch[k]!=null && Number.isFinite(+patch[k]))state[k]=clamp(+patch[k],a,b);
  for(const k of ['mono','cut']) if(patch[k]!=null)state[k]=[true,1,'1','true'].includes(patch[k]);
  if(['healthy','affected','pair'].includes(patch.sample))state.sample=patch.sample;
  if(['auto','muscle','tendon','footprint','acromion','bursa'].includes(patch.focus))state.focus=patch.focus;
  if(patch.cut!=null)preferredCut=state.cut;
  else if(patch.focus!=null){
    // Show the selected structure, then restore the chosen window in automatic view.
    state.cut=state.focus==='auto'?preferredCut:state.focus!=='acromion';
  }
}
apply(Object.fromEntries(params));
function translate(){
  document.documentElement.lang=english?'en':'tr';
  $('heading').textContent=pick('Supraspinatus tendonu','Supraspinatus tendon');
  $('question').textContent=pick('Omuz kaldırılırken kasın çekişi kemiğe hangi noktadan aktarılır?','Where does the muscle transmit tension to bone as the arm rises?');
  for(const [id,tr,en] of [['pair','Karşılaştır','Compare'],['healthy','Sağlıklı','Healthy'],['affected','Fokal yırtık','Focal tear'],['reset','Başa al','Rewind'],['camera','Görünümü sıfırla','Reset view'],['focusTitle','Yapı','Structure'],['opacityTitle','Çeper opaklığı','Shell opacity']])$(id).textContent=pick(tr,en);
  $('lang').textContent=pick('English','Türkçe');
  $('lang').lang=english?'tr':'en';
  document.title=pick('Vitruvian | Supraspinatus tendonu','Vitruvian | Supraspinatus tendon');
  document.querySelector('meta[name="description"]').content=pick('Kol kaldırılırken supraspinatus kası, tendonu ve kemikteki yapışma yüzünü inceleyin.','Explore the supraspinatus muscle, its tendon and its attachment to bone as the arm rises.');
  for(const [id,tr,en] of [['labels','Anatomi etiketleri','Anatomy labels'],['mono','Tek renk','Monochrome'],['cut','Akromiyon kesiti','Acromion cutaway']])$(id).nextElementSibling.textContent=pick(tr,en);
  [...$('focus').options].forEach((o,i)=>o.textContent=pick(...[['Otomatik','Automatic'],['Supraspinatus kası','Supraspinatus muscle'],['Supraspinatus tendonu','Supraspinatus tendon'],['Yapışma yüzü','Insertion footprint'],['Akromiyon','Acromion'],['Subakromiyal bursa','Subacromial bursa']][i]));
  [...$('stages').children].forEach((b,i)=>b.textContent=pick(...phases[i]));
  for(const [id,tr,en] of [['time','Zaman çizelgesi','Timeline'],['plus','Yakınlaştır','Zoom in'],['minus','Uzaklaştır','Zoom out']])$(id).setAttribute('aria-label',pick(tr,en));
  stage.setAttribute('aria-label',pick('3B görünüm. Oklarla döndür veya düşey kaydır, artı ve eksiyle yakınlaştır.','3D view. Use arrows to rotate or pan vertically, plus and minus to zoom.'));
  for(const p of panels)p.el.querySelector('.caption').textContent=p.sample==='healthy'?pick('Sağlıklı','Healthy'):pick('Fokal tam kat yırtık','Focal full-thickness tear');
  $('key').textContent=pick('Lif boyunca ilerleyen kısa enine çizgiler, gerilimin aktarımını temsil eder.','Short transverse marks travelling along the fibres represent tension transfer.');
}
// Use a shared key instead of covering the two specimens with the same labels.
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
function draw(){
  const layoutChanged=stage.dataset.sample!==state.sample;
  stage.dataset.sample=state.sample;
  for(const p of panels)p.el.hidden=state.sample!=='pair' && state.sample!==p.sample;
  for(const p of panels){
    if(p.el.hidden)continue;
    if(layoutChanged)p.scene.resize();
    p.scene.update({...state,healthy:p.sample==='healthy'});markers(p);
  }
  for(const [k,v] of Object.entries(state))if(stage.dataset[k]!==String(v))stage.dataset[k]=String(v);
  stage.dataset.playing=String(playing);stage.dataset.ready='true';
  const playText=playing?pick('Duraklat','Pause'):pick('Oynat','Play');
  if($('play').textContent!==playText)$('play').textContent=playText;
  $('time').value=state.t;$('opacity').value=state.opacity;$('focus').value=state.focus;
  for(const k of ['pair','healthy','affected'])$(k).setAttribute('aria-pressed',state.sample===k);
  $('mono').checked=state.mono;$('cut').checked=state.cut;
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
for(const k of ['mono','cut'])$(k).onchange=e=>update({[k]:e.target.checked});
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
