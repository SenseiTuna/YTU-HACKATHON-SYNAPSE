import { createScene } from './scene.js';

const $ = id => document.getElementById(id);
const q = new URLSearchParams(location.search);
const root = document.documentElement;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const duration = 16000;
const boundaries = [0, .22, .48, .72, 1];
const langFromPath = __VITRUVIAN_ENGLISH__ || location.pathname.split('/').includes('en');
let lang = q.get('lang') === 'en' || (!q.has('lang') && langFromPath) ? 'en' : 'tr';
let phase = clamp(Number(q.get('frame')) || 0, 0, 1);
let playing = false, start = 0, animation = 0;
let healthy = q.get('sample') === 'healthy';
let labels = !q.has('bare') && q.get('labels') !== '0';
let gray = q.get('gray') === '1', structure = -1;
let zoom = 1, pan = 0, yaw = 0, opacity = .45;
root.classList.toggle('bare', q.has('bare'));
root.classList.toggle('inline', q.get('inline') === '1');
root.classList.toggle('embedded', window.parent !== window);
const tr = {
  title:'Demir eksikliği anemisi', question:'İlikte üretilen eritrositlerin boyutu ve hemoglobin içeriği nasıl değişir?',
  healthy:'Referans', case:'Vaka', labels:'Etiketler', gray:'Gri tonlar', restart:'Başa al',
  'stage-label':'Evre', 'structure-label':'Odak', 'glass-label':'Cam opaklığı', 'reset-view':'Görünümü sıfırla',
  'motion-note':'Temsili hareket ve renk', gesture:'Döndürmek için yatay, kaydırmak için düşey sürükle',
  stages:['İlik adacığı','Demir deposu','Hemoglobin birikimi','Periferik yayma','Son kare'],
  structures:['Medulla ossium rubra (kırmızı kemik iliği)','Demir deposu','Eritroblast','Hemoglobin','Eritrosit'],
  auto:'Evreyi izle', symbol:'Sembol', play:'Oynat', pause:'Duraklat', timeline:'Zaman çizgisi', zoomIn:'Yakınlaştır',zoomOut:'Uzaklaştır',
  sample:'Sağdaki yayma örneği', canvas:'İlik adacığı ve iki periferik yayma', left:'Sol yayma: referans', right:'Sağ yayma: vaka', normal:'Sağ yayma: referans', key:'Çift küre: O₂. Granüller: demir deposu. Hücre içi tanecikler: hemoglobin.'
};
const en = {
  title:'Iron deficiency anemia', question:'How do the size and hemoglobin content of newly formed red cells change?',
  healthy:'Reference', case:'Case', labels:'Labels', gray:'Grayscale', restart:'Restart',
  'stage-label':'Stage', 'structure-label':'Focus', 'glass-label':'Glass opacity', 'reset-view':'Reset view',
  'motion-note':'Schematic motion and color', gesture:'Drag horizontally to rotate or vertically to pan',
  stages:['Marrow island','Iron store','Hemoglobin accumulation','Peripheral smear','Final frame'],
  structures:['Medulla ossium rubra (red bone marrow)','Iron store','Erythroblast','Hemoglobin','Erythrocyte'],
  auto:'Follow stage',symbol:'Symbol',play:'Play',pause:'Pause',timeline:'Timeline',zoomIn:'Zoom in',zoomOut:'Zoom out',
  sample:'Right smear sample',canvas:'Marrow island and two peripheral smears',left:'Left smear: reference',right:'Right smear: case',normal:'Right smear: reference',key:'Paired spheres: O₂. Granules: iron store. Intracellular particles: hemoglobin.'
};
const d = () => lang === 'tr' ? tr : en;
const canvas = $('specimen');
const scene = createScene(canvas);
const marker = $('marker');
const note = document.createElement('span');
$('motion-note').after(note);
const headings = document.createElement('span');
note.after(headings);
function options(select, names, values) {
  select.replaceChildren(...names.map((name,i) => new Option(name, String(values[i]))));
}
function translate() {
  const t = d();
  root.lang = lang;
  document.title = t.title + ' | Vitruvian';
  document.querySelector('meta[name="description"]').content = t.question;
  for (const id of ['title','question','healthy','case','labels','gray','restart','stage-label','structure-label','glass-label','reset-view','motion-note','gesture']) $(id).textContent = t[id];
  options($('structure'), [t.auto,...t.structures], [-1,0,1,2,3,4]);
  options($('stages'), t.stages, boundaries);
  $('structure').value = String(structure);
  $('language').textContent = lang === 'tr' ? 'EN' : 'TR';
  $('language').lang = lang === 'tr' ? 'en' : 'tr';
  $('language').setAttribute('aria-label',lang === 'tr' ? 'English' : 'Türkçe');
  for (const [id, name] of [['case-phase','timeline'],['in','zoomIn'],['out','zoomOut'],['sample-tools','sample'],['specimen','canvas']]) $(id).setAttribute('aria-label',t[name]);
}
function draw() {
  const t = d();
  const focus = structure < 0 ? (phase < .22 ? 0 : phase < .48 ? 1 : phase < .82 ? 3 : 4) : structure;
  const anchor = scene.render({phase, healthy, zoom, pan, yaw, opacity, gray, structure:focus});
  canvas.style.filter = gray ? 'grayscale(1)' : '';
  for (const [id, value] of [['case',!healthy],['healthy',healthy],['labels',labels],['gray',gray]]) $(id).setAttribute('aria-pressed',String(value));
  $('case-phase').value = String(Math.round(phase * 1000));
  const stageIndex = boundaries.findLastIndex(v => phase >= v);
  $('case-phase').setAttribute('aria-valuetext',t.stages[stageIndex] + ' ' + Math.round(phase*100) + '%');
  $('stages').selectedIndex = stageIndex;
  $('play').textContent = playing ? t.pause : t.play;
  $('play').setAttribute('aria-pressed',String(playing));
  root.dataset.playing = String(playing);
  root.dataset.phase = phase.toFixed(4);
  const visibleFrom = [0,.22,.22,.50,.82];
  marker.hidden = !labels || phase < visibleFrom[focus] || !anchor || !Number.isFinite(anchor.x) || !Number.isFinite(anchor.y) || anchor.x < .03 || anchor.x > .97 || anchor.y < .08 || anchor.y > .98;
  if (!marker.hidden) {
    const below = anchor.y < .21;
    marker.classList.toggle('below', below);
    marker.classList.toggle('reverse', anchor.x > .5);
    marker.style.setProperty('--x', anchor.x * 100 + '%');
    marker.style.setProperty('--y', anchor.y * 100 + '%');
    marker.firstElementChild.textContent = ([1,3].includes(focus) ? t.symbol + ' · ' : '') + t.structures[focus];
  }
  note.style.visibility = labels && phase >= .22 ? 'visible' : 'hidden';
  note.textContent = t.key;
  headings.style.visibility = labels && phase >= .72 ? 'visible' : 'hidden';
  headings.textContent = t.left + ' / ' + (healthy ? t.normal : t.right);
}
function pause() { playing = false; cancelAnimationFrame(animation); }
function seek(v) { pause(); phase = clamp(v, 0, 1); draw(); }
function tick(now) {
  if (!playing) return;
  phase = clamp((now-start)/duration,0,1);
  if (phase >= 1) pause();
  draw();
  if (playing) animation = requestAnimationFrame(tick);
}
function toggle() {
  if (playing) { pause(); draw(); return; }
  if (phase >= 1) phase = 0;
  start = performance.now() - duration*phase;
  playing = true; draw(); animation = requestAnimationFrame(tick);
}
function resetView() { zoom = 1; pan = yaw = 0; draw(); }
function scale(factor) { zoom = clamp(zoom * factor, .65, 2.4); draw(); }
$('language').onclick = () => { lang = lang === 'tr' ? 'en' : 'tr'; translate(); draw(); };
$('case-phase').oninput = e => seek(Number(e.target.value)/1000);
$('stages').onchange = e => seek(Number(e.target.value));
$('structure').onchange = e => {
  structure = Number(e.target.value);
  if (structure < 0) draw();
  else seek([0,.42,.52,.65,.93][structure]);
};
$('glass').oninput = e => { opacity = Number(e.target.value)/100; draw(); };
$('in').onclick = () => scale(1.15); $('out').onclick = () => scale(1/1.15);
$('reset-view').onclick = resetView; $('play').onclick = toggle;
$('restart').onclick = () => { zoom = 1; pan = yaw = 0; structure = -1; $('structure').value = '-1'; seek(0); };
$('labels').onclick = () => { labels = !labels; draw(); };
$('gray').onclick = () => { gray = !gray; draw(); };
$('case').onclick = () => { healthy = false; draw(); };
$('healthy').onclick = () => { healthy = true; draw(); };
canvas.addEventListener('wheel',e => { e.preventDefault(); scale(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1),-300,300)*.0018)); },{ passive:false });
const fingers = new Map();
function gesture() {
  const [a,b] = fingers.values();
  return b ? { x:(a.x+b.x)/2, y:(a.y+b.y)/2, dist:Math.hypot(a.x-b.x,a.y-b.y) } : { ...a, dist:0 };
}
canvas.onpointerdown = e => { if (e.button!==0) return; canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId,{ x:e.clientX,y:e.clientY }); };
canvas.onpointermove = e => {
  if (!fingers.has(e.pointerId)) return;
  const before = gesture(); fingers.set(e.pointerId,{ x:e.clientX, y:e.clientY }); const after = gesture();
  if (before.dist>0 && after.dist>0) zoom = clamp(zoom*after.dist/before.dist,.65,2.4);
  pan = clamp(pan+(after.y-before.y)/canvas.clientHeight,-.45,.45);
  yaw = clamp(yaw+(after.x-before.x)/canvas.clientWidth*2,-.55,.55);
  draw();
};
for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,e => fingers.delete(e.pointerId));
canvas.onkeydown = e => {
  const actions = { ArrowLeft:()=>{yaw=clamp(yaw-.08,-.55,.55);},ArrowRight:()=>{yaw=clamp(yaw+.08,-.55,.55);},
    ArrowUp:()=>{pan=clamp(pan-.04,-.45,.45);},ArrowDown:()=>{pan=clamp(pan+.04,-.45,.45);},
    '+':()=>scale(1.15),'=':()=>scale(1.15),'-':()=>scale(1/1.15),' ':toggle,Home:resetView };
  if (actions[e.key]) { e.preventDefault(); actions[e.key](); draw(); }
};
const motion = matchMedia('(prefers-reduced-motion: reduce)');
document.addEventListener('visibilitychange',()=>{ if (document.hidden && playing) { pause(); draw(); } });
motion.addEventListener('change',e=>{if(e.matches){pause();draw();}});
const resize = new ResizeObserver(draw);
resize.observe(canvas);
window.addEventListener('pagehide', e => {
  if (e.persisted) return;
  pause();
  resize.disconnect();
  scene.dispose();
});
translate();
if (!motion.matches && !q.has('frame') && !q.has('bare') && q.get('autoplay') !== '0') toggle();
else draw();
root.dataset.ready = 'true';
