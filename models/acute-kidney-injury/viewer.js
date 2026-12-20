import { createScene } from './scene.js';
const $ = id => document.getElementById(id);
const q = new URLSearchParams(location.search);
const root = document.documentElement;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const duration = 16000;
const boundaries = [0, .18, .38, .54, .72, .86];
const langFromPath = __VITRUVIAN_ENGLISH__ || location.pathname.split('/').includes('en');
let lang = q.get('lang') === 'en' || !q.has('lang') && langFromPath ? 'en' : 'tr';
let phase = clamp(Number(q.get('frame')) || 0, 0, 1);
let playing = false,
  start = 0,
  animation = 0;
let healthy = q.get('sample') === 'healthy';
let labels = !q.has('bare') && q.get('labels') !== '0';
let gray = q.get('gray') === '1',
  structure = -1;
let zoom = 1,
  pan = 0,
  yaw = 0,
  opacity = .45;
root.classList.toggle('bare', q.has('bare'));
root.classList.toggle('inline', q.get('inline') === '1');
root.classList.toggle('embedded', window.parent !== window);
const tr = {
  description: 'Renal kan akımını ve glomerüler filtrasyonu eşlenmiş iki kesitte izleyin.',
  title: 'Akut böbrek hasarı',
  question: 'İdrar yolu açıkken filtrat neden azalabilir?',
  healthy: 'Referans',
  case: 'Vaka',
  labels: 'Etiketler',
  gray: 'Gri tonlar',
  restart: 'Başa al',
  'stage-label': 'Evre',
  'structure-label': 'Odak',
  'glass-label': 'Cam opaklığı',
  'reset-view': 'Görünümü sıfırla',
  'motion-note': 'Temsili hareket ve renk',
  gesture: 'Yatay sürükleyerek döndür, düşey sürükleyerek kaydır.',
  stages: ['Renal arter', 'Kortekse yaklaşım', 'Dengeli filtrasyon', 'Perfüzyonda düşüş', 'Azalmış filtrasyon', 'Erken olası toparlanma'],
  structures: ['Arteria renalis (böbrek atardamarı)', 'Cortex renalis (böbrek korteksi)', 'Arteriola glomerularis afferens (getirici arteriyol)', 'Glomerulus (kılcal yumak)', 'Capsula glomerularis (glomerül kapsülü)', 'Tubulus proximalis (proksimal tübül)'],
  auto: 'Evreyi izle',
  play: 'Oynat',
  pause: 'Duraklat',
  timeline: 'Zaman çizgisi',
  zoomIn: 'Yakınlaştır',
  zoomOut: 'Uzaklaştır',
  sample: 'İkinci örnek',
  canvas: 'Böbrek kesiti ve glomerülde filtrasyon',
  a: 'Referans',
  b: 'Vaka',
  key: 'Yassı diskler kan hücrelerini, küçük taneler kapsülden tübüle geçen filtratı gösterir.',
  recovery: 'Yapı korunmuşsa perfüzyon düzelirken filtrasyon kısmen toparlanabilir.',
  sampleLabel: 'İkinci örnek'
};
const en = {
  description: 'Compare renal blood flow and glomerular filtration in two matched sections.',
  title: 'Acute kidney injury',
  question: 'Why can filtration fall while the urinary tract stays open?',
  healthy: 'Reference',
  case: 'Case',
  labels: 'Labels',
  gray: 'Grayscale',
  restart: 'Restart',
  'stage-label': 'Stage',
  'structure-label': 'Focus',
  'glass-label': 'Glass opacity',
  'reset-view': 'Reset view',
  'motion-note': 'Schematic motion and color',
  gesture: 'Drag horizontally to rotate or vertically to pan.',
  stages: ['Renal artery', 'Approach the cortex', 'Balanced filtration', 'Falling perfusion', 'Reduced filtration', 'Possible early recovery'],
  structures: ['Arteria renalis (renal artery)', 'Cortex renalis (renal cortex)', 'Arteriola glomerularis afferens (afferent arteriole)', 'Glomerulus (capillary tuft)', 'Capsula glomerularis (glomerular capsule)', 'Tubulus proximalis (proximal tubule)'],
  auto: 'Follow stage',
  play: 'Play',
  pause: 'Pause',
  timeline: 'Timeline',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  sample: 'Second sample',
  canvas: 'Renal section and glomerular filtration',
  a: 'Reference',
  b: 'Case',
  key: 'Flat discs represent blood cells. Small beads trace filtrate from the capsule into the tubule.',
  recovery: 'With intact structure, filtration may partially recover as perfusion improves.',
  sampleLabel: 'Second sample'
};
const d = () => lang === 'tr' ? tr : en;
const canvas = $('specimen');
const scene = createScene(canvas);
const marker = $('marker');
function options(select, names, values) {
  select.replaceChildren(...names.map((name, i) => new Option(name, String(values[i]))));
}
function translate() {
  const t = d();
  root.lang = lang;
  document.querySelector('meta[name="description"]').content = t.description;
  document.title = t.title + ' | Vitruvian';
  for (const id of ['title', 'question', 'healthy', 'case', 'labels', 'gray', 'restart', 'stage-label', 'structure-label', 'glass-label', 'reset-view', 'motion-note', 'gesture']) $(id).textContent = t[id];
  $('sample-label').textContent = t.sampleLabel;
  options($('structure'), [t.auto, ...t.structures], [-1, 0, 1, 2, 3, 4, 5]);
  options($('stages'), t.stages, boundaries);
  $('structure').value = String(structure);
  $('language').textContent = lang === 'tr' ? 'EN' : 'TR';
  $('language').lang = lang === 'tr' ? 'en' : 'tr';
  $('language').setAttribute('aria-label', lang === 'tr' ? 'English' : 'Türkçe');
  for (const [id, name] of [['case-phase', 'timeline'], ['in', 'zoomIn'], ['out', 'zoomOut'], ['sample-tools', 'sample'], ['specimen', 'canvas']]) $(id).setAttribute('aria-label', t[name]);
}
function setText(id, value) {
  const el = $(id);
  if (el.textContent !== value) el.textContent = value;
}
function draw() {
  const t = d();
  const stageIndex = boundaries.findLastIndex(v => phase >= v);
  const focus = structure === -1 ? [0, 1, 3, 2, 4, 3][stageIndex] : structure;
  const anchor = scene.render({
    phase,
    healthy,
    zoom,
    pan,
    yaw,
    opacity,
    gray,
    structure: focus
  });
  canvas.style.filter = gray ? 'grayscale(1)' : '';
  for (const [id, value] of [['case', !healthy], ['healthy', healthy], ['labels', labels], ['gray', gray]]) $(id).setAttribute('aria-pressed', String(value));
  $('case-phase').value = String(Math.round(phase * 1000));
  $('case-phase').setAttribute('aria-valuetext', t.stages[stageIndex] + ' ' + Math.round(phase * 100) + '%');
  if ($('stages').selectedIndex !== stageIndex) $('stages').selectedIndex = stageIndex;
  setText('play', playing ? t.pause : t.play);
  $('play').setAttribute('aria-pressed', String(playing));
  root.dataset.playing = String(playing);
  root.dataset.phase = phase.toFixed(4);
  const visibleFrom = [0, 0, .38, .38, .38, .38];
  marker.hidden = !labels || focus < 2 && phase >= .34 || phase < visibleFrom[focus] || !anchor || !Number.isFinite(anchor.x) || !Number.isFinite(anchor.y) || anchor.x < .03 || anchor.x > .97 || anchor.y < .08 || anchor.y > .98;
  if (!marker.hidden) {
    marker.style.setProperty('--x', anchor.x * 100 + '%');
    marker.style.setProperty('--y', anchor.y * canvas.clientHeight + 'px');
    if (marker.firstElementChild.textContent !== t.structures[focus]) marker.firstElementChild.textContent = t.structures[focus];
  }
  setText('key', t.key);
  $('key').style.visibility = labels && phase >= .38 ? 'visible' : 'hidden';
  $('comparison').classList.toggle('stack', canvas.clientWidth < 560 || canvas.clientWidth / canvas.clientHeight < 1);
  $('comparison').hidden = !labels || phase < .38;
  setText('side-a', t.a);
  setText('side-b', healthy ? t.a : t.b);
  setText('motion-note', stageIndex === 5 && !healthy ? t.recovery : t['motion-note']);
}
function pause() {
  playing = false;
  cancelAnimationFrame(animation);
}
function seek(v) {
  pause();
  phase = clamp(v, 0, 1);
  draw();
}
function tick(now) {
  if (!playing) return;
  phase = clamp((now - start) / duration, 0, 1);
  if (phase >= 1) pause();
  draw();
  if (playing) animation = requestAnimationFrame(tick);
}
function toggle() {
  if (playing) {
    pause();
    draw();
    return;
  }
  if (phase >= 1) phase = 0;
  start = performance.now() - duration * phase;
  playing = true;
  draw();
  animation = requestAnimationFrame(tick);
}
function resetView() {
  zoom = 1;
  pan = yaw = 0;
  draw();
}
function scale(factor) {
  zoom = clamp(zoom * factor, .65, 2.4);
  draw();
}
$('language').onclick = () => {
  lang = lang === 'tr' ? 'en' : 'tr';
  translate();
  draw();
};
$('case-phase').oninput = e => seek(Number(e.target.value) / 1000);
$('stages').onchange = e => seek(Number(e.target.value));
$('structure').onchange = e => {
  structure = Number(e.target.value);
  if (structure < 0) draw();else seek([0, .18, .54, .38, .72, .72][structure]);
};
$('glass').oninput = e => {
  opacity = Number(e.target.value) / 100;
  draw();
};
$('in').onclick = () => scale(1.15);
$('out').onclick = () => scale(1 / 1.15);
$('reset-view').onclick = resetView;
$('play').onclick = toggle;
$('restart').onclick = () => {
  zoom = 1;
  pan = yaw = 0;
  structure = -1;
  $('structure').value = '-1';
  seek(0);
};
$('labels').onclick = () => {
  labels = !labels;
  draw();
};
$('gray').onclick = () => {
  gray = !gray;
  draw();
};
$('case').onclick = () => {
  healthy = false;
  draw();
};
$('healthy').onclick = () => {
  healthy = true;
  draw();
};
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  scale(Math.exp(-clamp(e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1), -300, 300) * .0018));
}, {
  passive: false
});
const fingers = new Map();
function gesture() {
  const [a, b] = fingers.values();
  return b ? {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    dist: Math.hypot(a.x - b.x, a.y - b.y)
  } : {
    ...a,
    dist: 0
  };
}
canvas.onpointerdown = e => {
  if (e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, {
    x: e.clientX,
    y: e.clientY
  });
};
canvas.onpointermove = e => {
  if (!fingers.has(e.pointerId)) return;
  const before = gesture();
  fingers.set(e.pointerId, {
    x: e.clientX,
    y: e.clientY
  });
  const after = gesture();
  if (before.dist > 0 && after.dist > 0) zoom = clamp(zoom * after.dist / before.dist, .65, 2.4);
  pan = clamp(pan + (after.y - before.y) / canvas.clientHeight, -.45, .45);
  yaw = clamp(yaw + (after.x - before.x) / canvas.clientWidth * 2, -.55, .55);
  draw();
};
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, e => fingers.delete(e.pointerId));
canvas.onkeydown = e => {
  const actions = {
    ArrowLeft: () => {
      yaw = clamp(yaw - .08, -.55, .55);
    },
    ArrowRight: () => {
      yaw = clamp(yaw + .08, -.55, .55);
    },
    ArrowUp: () => {
      pan = clamp(pan - .04, -.45, .45);
    },
    ArrowDown: () => {
      pan = clamp(pan + .04, -.45, .45);
    },
    '+': () => scale(1.15),
    '=': () => scale(1.15),
    '-': () => scale(1 / 1.15),
    ' ': toggle,
    Home: resetView
  };
  if (actions[e.key]) {
    e.preventDefault();
    actions[e.key]();
    draw();
  }
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing) {
    pause();
    draw();
  }
});
const motion = matchMedia('(prefers-reduced-motion: reduce)');
motion.addEventListener('change', e => {
  if (e.matches) {
    pause();
    draw();
  }
});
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
