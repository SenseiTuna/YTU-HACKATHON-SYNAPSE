/* vitruvian-bilingual */
import '@fontsource-variable/space-grotesk/wght.css';
import './viewer.css';
import { AmbientLight, DirectionalLight, HemisphereLight, OrthographicCamera, Scene, Vector3, WebGLRenderer, MathUtils } from 'three';
import { anchors, createValve } from './scene';

type Language = 'tr' | 'en';
type State = {t:number; playing:boolean; zoom:number; pan:number; yaw:number; labels:boolean; mono:boolean; clean:boolean; lang:Language; structure:number};
const words = {
  tr: {
    title:'Biküspit aort kapağı', question:'İki kapak aynı sistolde nasıl açılır?', healthy:'Sağlıklı referans', diseased:'Biküspit kapak',
    labels:'Etiketler', mono:'Tek renk', structurelabel:'Yapı', stagelabel:'Evre', restart:'Başa al', viewreset:'Görünümü sıfırla',
    zoomin:'Yakınlaştır', zoomout:'Uzaklaştır', timeline:'Zaman çizgisi', gestures:'Yatay sürükle ve döndür. Düşey sürükle ve kaydır.',
    play:'Oynat', pause:'Duraklat', resume:'Sürdür', stages:['Diyastol başlangıcı','Açılma','Sistolde tam açık','Kapanma','Diyastolde kapalı'],
    structures:['Valva aortae (aort kapağı)','Cuspis (yaprakçık)','Commissura (komissür)','Aorta ascendens (çıkan aort)','Raphe (birleşme izi)','Koroner ostium 1','Koroner ostium 2','Koroner olmayan sinüs'],
  },
  en: {
    title:'Bicuspid aortic valve', question:'How do the two valves open in the same systole?', healthy:'Healthy reference', diseased:'Bicuspid valve',
    labels:'Labels', mono:'Monochrome', structurelabel:'Structure', stagelabel:'Stage', restart:'Restart', viewreset:'Reset view',
    zoomin:'Zoom in', zoomout:'Zoom out', timeline:'Timeline', gestures:'Drag sideways to rotate. Drag vertically to pan.',
    play:'Play', pause:'Pause', resume:'Resume', stages:['Initial diastole','Opening','Fully open in systole','Closing','Closed in diastole'],
    structures:['Valva aortae (aortic valve)','Cuspis (leaflet)','Commissura (commissure)','Aorta ascendens (ascending aorta)','Raphe (fusion ridge)','Coronary ostium 1','Coronary ostium 2','Non-coronary sinus'],
  },
};
const boundaries = [0,.12,.35,.50,.78];
const duration = 14;
const get = <T extends HTMLElement>(id:string) => document.getElementById(id) as T;
const phase = get<HTMLSelectElement>('phase');
const structure = get<HTMLSelectElement>('structure');
const slider = get<HTMLInputElement>('timeline');
const params = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const initialLanguage = params.get('lang') || document.documentElement.lang;
const state:State = {t:0, playing:false, zoom:1, pan:0, yaw:.10, labels:true, mono:false, clean:params.get('clean')==='1',lang:initialLanguage==='en'?'en':'tr',structure:0};
document.body.classList.toggle('inline',params.get('inline') === '1');
const clamp = MathUtils.clamp;
function localize() {
  const w = words[state.lang];
  document.documentElement.lang = state.lang;
  document.title = w.title + ' | Vitruvian';
  for (const id of ['title','question','healthy','diseased','labels','mono','structurelabel','stagelabel','restart','viewreset','gestures'] as const) get(id).textContent=w[id];
  for (const id of ['zoomin','zoomout','timeline'] as const) get(id).setAttribute('aria-label',w[id]);
  get('lang').textContent = state.lang === 'tr' ? 'EN' : 'TR';
  get('lang').setAttribute('aria-label',state.lang==='tr'?'English':'Türkçe');
  for (const [select,options] of [[phase,w.stages],[structure,w.structures]] as const) {
    select.replaceChildren(...options.map((name,i)=>new Option(name,String(i))));
  }
}
function createPanel(element:HTMLElement, diseased:boolean) {
  const renderer = new WebGLRenderer({ antialias:true,alpha:true,preserveDrawingBuffer:false });
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setClearColor(0,0);
  element.prepend(renderer.domElement);
  const scene = new Scene();
  const valve = createValve(diseased);
  scene.add(valve.group, new AmbientLight(0xffffff,.58), new HemisphereLight(0xe6fffc,0x929cb0,1.46));
  const key = new DirectionalLight(0xfff8e5,2.05);
  key.position.set(-4,7,7);
  const rim = new DirectionalLight(0xc4e6ff,1.2);
  rim.position.set(4,0,3);
  scene.add(key,rim);
  const camera = new OrthographicCamera(-1,1,1,-1,.1,60);
  const pin = element.querySelector<HTMLElement>('.pin')!;
  let width = 0, height = 0, lastT = -1;
  return function drawPanel() {
    const w = element.clientWidth, h = element.clientHeight;
    if (!w || !h) return;
    if (w!==width || h!==height) {
      width=w; height=h; renderer.setSize(w,h,false);
    }
    if (lastT!==state.t) { valve.update(state.t); lastT=state.t; }
    const approach = reduced.matches && !state.clean ? Number(state.t>=.12) : MathUtils.smoothstep(state.t,0,.12);
    const aspect = w/h;
    const field = MathUtils.lerp(5.35,4.2,approach) / Math.min(1,aspect) / state.zoom;
    const target = new Vector3(0,state.pan,0);
    camera.left=-field*aspect/2; camera.right=-camera.left;
    camera.top=field/2; camera.bottom=-camera.top;
    camera.position.set(10*Math.sin(state.yaw),MathUtils.lerp(1.65,.35,approach),10*Math.cos(state.yaw)).add(target);
    camera.lookAt(target); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    renderer.render(scene,camera);
    pin.hidden=!state.labels || state.clean || (!diseased && state.structure===4);
    if (!pin.hidden) {
      const a=anchors(diseased,state.t)[state.structure], projected=new Vector3(a[0],a[1],a[2]).project(camera);
      const x=(.5+projected.x/2)*w, y=(.5-projected.y/2)*h;
      pin.textContent=words[state.lang].structures[state.structure];
      // Keep the label outside the opening, even when the anchor is central.
      const left=w-pin.offsetWidth-6, top=h-pin.offsetHeight-6;
      pin.style.left=left+'px'; pin.style.top=top+'px';
      const dx=x-left-pin.offsetWidth/2, dy=y-top;
      pin.style.setProperty('--length',Math.hypot(dx,dy)+'px');
      pin.style.setProperty('--angle',Math.atan2(dy,dx)+'rad');
      pin.hidden=y<0||y>h||x<0||x>w;
    }
  };
}
const panels = Array.from(document.querySelectorAll<HTMLElement>('[data-specimen]'));
const renderers = panels.map((panel,i)=>createPanel(panel,i===1));
function render() {
  const w = words[state.lang];
  const stage = boundaries.reduce((index,b,i)=>state.t>=b ? i : index,0);
  document.body.classList.toggle('clean',state.clean);
  document.body.classList.toggle('mono',state.mono);
  phase.value=String(stage); structure.value=String(state.structure); slider.value=String(state.t);
  get('play').textContent=state.playing?w.pause:state.t>0&&state.t<1?w.resume:w.play;
  get('labels').setAttribute('aria-pressed',String(state.labels)); get('mono').setAttribute('aria-pressed',String(state.mono));
  panels.forEach((panel,i)=>panel.setAttribute('aria-label',i?w.diseased:w.healthy));
  renderers.forEach(draw=>draw());
}
let raf=0, lastFrame=0;
function next(now:number) {
  raf=0;
  if (!state.playing) return;
  if (lastFrame) state.t = Math.min(1,state.t+(now-lastFrame)/(duration*1000));
  lastFrame=now;
  if (state.t>=1) state.playing=false;
  render();
  if (state.playing) raf=requestAnimationFrame(next);
}
function seek(patch:Partial<State>) {
  const old=state.lang;
  Object.assign(state,patch);
  state.t=clamp(state.t,0,1); state.zoom=clamp(state.zoom,.65,3.25);
  state.pan=clamp(state.pan,-3,3); state.yaw=clamp(state.yaw,-1.28,1.28);
  if (old!==state.lang) localize();
  if (!state.playing && raf) { cancelAnimationFrame(raf); raf=0; }
  lastFrame=0; render();
  if (state.playing && !raf) raf=requestAnimationFrame(next);
}
function nudgeZoom(factor:number) {seek({zoom:state.zoom*factor});}
const resetView = {zoom:1,pan:0,yaw:.10};
get('play').onclick=()=>seek({playing:!state.playing,t:state.t>=1?0:state.t});
get('restart').onclick=()=>seek({...resetView,t:0,playing:false});
get('viewreset').onclick=()=>seek(resetView);
get('labels').onclick=()=>seek({labels:!state.labels});
get('mono').onclick=()=>seek({mono:!state.mono});
get('lang').onclick=()=>seek({lang:state.lang==='tr'?'en':'tr'});
get('zoomin').onclick=()=>nudgeZoom(1.2);get('zoomout').onclick=()=>nudgeZoom(1/1.2);
phase.onchange=()=>seek({t:boundaries[Number(phase.value)],playing:false});
structure.onchange=()=>seek({structure:Number(structure.value),labels:true});
slider.oninput=()=>seek({t:Number(slider.value),playing:false});
for (const panel of panels) {
  const points=new Map<number,{x:number;y:number}>();
  panel.addEventListener('wheel',e=>{e.preventDefault(); nudgeZoom(Math.exp(-clamp(e.deltaY,-200,200)*.002));},{passive:false});
  panel.onpointerdown=e=>{panel.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY})};
  panel.onpointermove=e=>{
    const from=points.get(e.pointerId); if (!from) return;
    const to={x:e.clientX,y:e.clientY};
    const other=[...points].find(([id])=>id!==e.pointerId)?.[1];
    points.set(e.pointerId,to);
    if (other) {
      const before=Math.hypot(from.x-other.x,from.y-other.y), after=Math.hypot(to.x-other.x,to.y-other.y);
      if(before>1 && after>1) nudgeZoom(after/before);
    } else {
      seek({yaw:state.yaw+(to.x-from.x)*.006,pan:state.pan+(to.y-from.y)*4/panel.clientHeight/state.zoom});
    }
  };
  panel.onpointerup=panel.onpointercancel=panel.onlostpointercapture=e=>{points.delete(e.pointerId)};
  panel.onkeydown=e=>{
    const steps:Record<string,Partial<State>> = {ArrowLeft:{yaw:state.yaw-.10},ArrowRight:{yaw:state.yaw+.10},ArrowUp:{pan:state.pan+.16},ArrowDown:{pan:state.pan-.16},'+':{zoom:state.zoom*1.2},'-':{zoom:state.zoom/1.2},Home:resetView};
    if (steps[e.key]) {e.preventDefault(); seek(steps[e.key]);}
  };
}
document.addEventListener('visibilitychange',()=>{lastFrame=0;});
reduced.addEventListener('change',e=>{if(e.matches) seek({playing:false});});
localize();
seek({playing:document.body.classList.contains('inline') && !reduced.matches && !state.clean});
new ResizeObserver(render).observe(get('root'));
window.addEventListener('resize',render);
Object.assign(window,{valvePreview:{seek,state:()=>({...state}),duration}});
