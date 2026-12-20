'use strict';
const $ = id => document.getElementById(id);
const videos = [...document.querySelectorAll('video')];
const canvases = [...document.querySelectorAll('canvas')];
const screens = canvases.map(c => c.getContext('2d', { alpha: false }));
const fps = 24, total = 456, duration = total / fps;
const pairedCallbacks = Boolean(videos[0].requestVideoFrameCallback);
const timeline = $('timeline'), toggle = $('toggle'), bench = $('bench');
let frame = 0, ready = false, failed = false, seeking = false, running = false, generation = 0;
let intended = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let scale = 1, x = .5, y = .5;
let lastPaint = 0, nextStep = 0;
const surfaces = videos.map(() => Array.from({length:4}, () => {
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 432;
  return { n: -1, canvas:c, g:c.getContext('2d',{alpha:false}) };
}));
const clamp = (value, lo, hi) => Math.max(lo, Math.min(value, hi));
const clock = t => t.toFixed(2).replace('.', ',');
const timeAt = n => (n + .35) / fps; // Avoid the rounded millisecond boundary between WebM frames.
function report(text) {
  if ($('message').textContent !== text) $('message').textContent = text;
}
function controls() {
  const label = intended ? 'Duraklat' : frame === total-1 ? 'Baştan oynat' : 'Oynat';
  toggle.setAttribute('aria-label', label);
  toggle.title = label + ' (boşluk)';
}
function position(n) {
  frame = clamp(n, 0, total - 1);
  timeline.value = frame;
  timeline.style.setProperty('--played', 100 * frame / (total-1) + '%');
  $('time').textContent = clock(frame === total-1 ? duration : frame / fps);
  $('frame').textContent = (frame+1) + ' / ' + total + ' kare';
  timeline.setAttribute('aria-valuetext', (frame+1) + '. kare');
}
function show(n, pair) {
  screens.forEach((g,i) => g.drawImage(pair[i],0,0));
  position(n);
  lastPaint = performance.now();
}
function halt() {
  generation++;
  running = false;
  videos.forEach(v => v.pause());
}
function error() {
  halt();
  intended = false;
  failed = true;
  controls();
  report('Kayıt açılamadı. Bağlantını kontrol et veya VP9 destekli bir tarayıcı dene.');
  $('retry').hidden = false;
}
function waitForPair() {
  if (!failed && running && !videos.every(v => v.ended)) seek(frame, true);
}

// Never show frames from different timestamps. Stage up to four frames per
// side, then paint the matching pair together before the next screen refresh.
function play() {
  running = true;
  const ticket = ++generation;
  const slots = surfaces;
  slots.forEach(side=>side.forEach(slot=>slot.n=-1));
  lastPaint = performance.now();
  videos.forEach((v,i) => {
    const capture = (_, meta) => {
      if (generation !== ticket) return;
      const n = clamp(Math.round(meta.mediaTime * fps),0,total-1);
      const slot = slots[i][n % 4];
      slot.g.drawImage(v,0,0);
      slot.n = n;
      if (n >= frame && slots[1-i][n % 4].n === n) show(n, slots.map(side => side[n % 4].canvas));
      v.requestVideoFrameCallback(capture);
    };
    v.requestVideoFrameCallback(capture);
  });
  Promise.all(videos.map(v => v.play())).catch(e => {
    if (generation !== ticket) return;
    if (e.name !== 'NotAllowedError') return error();
    seek(frame, false);
  });
}
function buffered(v) {
  const t = frame / fps;
  for (let i=0;i<v.buffered.length;i++) {
    if (v.buffered.start(i)<=t+.03 && v.buffered.end(i)>=t) return v.buffered.end(i);
  }
  return t;
}
function tick() {
  if (failed) return;
  const end = Math.min(...videos.map(buffered));
  const pct = Math.min(100, Math.floor(end/duration*100));
  timeline.style.setProperty('--ready', pct + '%');
  if (!ready) {
    if (videos.some(v => v.readyState<2)) return report('İki görüntü hazırlanıyor…');
    ready = true;
    show(0, videos);
    for (const b of [toggle, timeline, $('back'), $('forward'), $('detail')]) b.disabled = false;
    controls();
  }
  if (seeking) {
    if (videos.some(v => v.seeking || v.readyState<2)) return report('Aynı kare iki kayıtta da aranıyor…');
    show(frame, videos);
    seeking = false;
  }
  if (intended && !running) {
    if (end < duration-.02 && end-frame/fps < .75) return report('İki kayıt birlikte yükleniyor…   %' + pct + ' hazır');
    if (pairedCallbacks) play();
    else if (frame === total-1) {intended=false;controls();}
    else if (performance.now() >= nextStep) {
      // Older browsers wait for both seeks instead of letting the images drift.
      nextStep = performance.now() + 1000 / fps;
      seek(frame+1, true);
    }
  }
  if (running) {
    if (videos.every(v => v.ended)) {
      halt(); intended = false;
      show(total-1, videos);
      controls();
    } else if (Math.abs(videos[0].currentTime - videos[1].currentTime) > .12 ||
        (performance.now()-lastPaint>650 && frame < total-2)) {
      return waitForPair();
    }
  }
  report(scale>1 ? 'İki görüntüyü birlikte kaydırmak için birini sürükle.' :
    'Aynı bölgeyi iki tarafta büyütmek için görüntüye dokun.');
}
function seek(n, resume) {
  if (!ready || failed) return;
  halt();
  intended = resume;
  position(n);
  controls();
  seeking = true;
  videos.forEach(v => {v.currentTime = timeAt(frame);});
}
function pauseOrPlay() {
  if (!ready || failed) return;
  seek(!intended && frame===total-1 ? 0 : frame, !intended);
}
function zoom(value, cx=x, cy=y) {
  scale = value;
  const min = .5 / scale;
  x = clamp(cx, min, 1-min); y = clamp(cy, min, 1-min);
  bench.classList.toggle('magnified',scale>1);
  for (const c of canvases) c.style.transform =
    'translate(' + (50-x*scale*100) + '%, ' + (50-y*scale*100) + '%) scale(' + scale + ')';
  document.querySelectorAll('[data-zoom]').forEach(b => b.setAttribute('aria-pressed',+b.dataset.zoom===scale));
}
for (const c of canvases) {
  const area = c.parentElement;
  let start;
  area.onpointerdown = e => {
    const r = c.getBoundingClientRect();
    start = {a:e.clientX,b:e.clientY,x,y,r};
    area.setPointerCapture(e.pointerId);
  };
  area.onpointermove = e => {
    if (!start || scale===1) return;
    zoom(scale, start.x+(start.a-e.clientX)/start.r.width, start.y+(start.b-e.clientY)/start.r.height);
  };
  area.onpointerup = e => {
    if (!start) return;
    const {a,b,r} = start; start=null;
    if (Math.hypot(e.clientX-a,e.clientY-b)<5) zoom(scale===4?1:scale*2, (a-r.left)/r.width, (b-r.top)/r.height);
  };
  area.onpointercancel = () => { start=null; };
}
for (const b of document.querySelectorAll('[data-zoom]')) b.onclick = () => zoom(Number(b.dataset.zoom));
$('detail').disabled = true;
$('detail').onclick = () => { seek(15*fps, false); zoom(4,.75,.46); };
$('back').onclick = () => seek(frame-1,false);
$('forward').onclick = () => seek(frame+1,false);
$('retry').onclick = () => location.reload();
toggle.onclick = pauseOrPlay;
timeline.oninput = () => seek(+timeline.value, false);
document.addEventListener('keydown', e => {
  if (e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.code==='Space' && (!e.target.closest('button,a') || e.target.id==='detail')) {e.preventDefault(); pauseOrPlay();}
  if (e.key==='ArrowRight'||e.key==='ArrowLeft') {e.preventDefault();seek(frame+(e.key==='ArrowRight'?1:-1),false);}
});
$('full').hidden = !document.fullscreenEnabled;
$('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : bench.requestFullscreen();
document.onfullscreenchange = () => {
  $('full').title = document.fullscreenElement ? 'Tam ekrandan çık' : 'Tam ekran';
  $('full').setAttribute('aria-label',$('full').title);
};
videos.forEach(v => {
  v.muted = true;
  v.onwaiting = () => { if (v.readyState<3) waitForPair(); };
  v.onerror = error;
  if (v.error) error();
});
document.addEventListener('visibilitychange',()=>{if (document.hidden && running) seek(frame,false);});
position(0);
setInterval(tick, pairedCallbacks ? 50 : 20);
tick();
