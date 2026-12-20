import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';

export function startComparison({createViewer,seconds,chapters,frameAt,tr,en,describe,selectionTime,tapTime,panWhenZoomed=false}) {
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const blind = params.get('blind')==='1';
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const canvas = $('plate');
  const viewer = canvas.parentElement;
  const phases = [...$('phases').children];
  const contexts = [...document.querySelectorAll('.contexts button')];
  const controls = [...document.querySelectorAll('.deck input, .deck button, .deck select, #tools button')];
  const state = {zoom:1,pan:0,panX:0,yaw:0,mode:'pair'};
  const panes = ['ref','case'].map(key=>{
    const pane = document.createElement('div');
    pane.className='pane';
    pane.innerHTML='<span class="title"></span><span class="scale"></span><span class="marker" hidden></span>';
    pane.firstChild.dataset.i=key;
    $('margin').append(pane);
    return pane;
  });
  let dict = document.documentElement.lang==='en' ? en : tr;
  let t=0, playing=false, last=0, raf=0, context=0, draw;
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  const write=(node,str)=>{ if(node.textContent!==str)node.textContent=str; };
  document.body.classList.toggle('inline',params.get('inline')==='1');
  document.body.classList.toggle('blind',blind);
  $('labels').checked=!blind;
  $('color').checked=params.get('mono')!=='1';
  if (['ref','case'].includes(params.get('mode'))) $('view').value=params.get('mode');
  const selection=document.querySelector('#depot,#structure');
  const initial=params.get(selection.id);
  if([...selection.options].some(o=>o.value===initial))selection.value=initial;

  function updateContext() {
    contexts.forEach((b,i)=>b.setAttribute('aria-pressed',i===context));
    write($('context'),dict.texts[context]);
    $('brain').hidden=context!==0;
  }
  function translate() {
    document.documentElement.lang=dict===en?'en':'tr';
    document.title=dict.title;
    document.querySelector('meta[name=description]').content=dict.description;
    $('lang').lang=dict===en?'tr':'en';
    $('lang').setAttribute('aria-label',dict.language);
    write($('lang'),dict===en?'TR':'EN');
    for(const el of document.querySelectorAll('[data-i]')) write(el,dict[el.dataset.i]);
    for(const id of ['plate','in','out','reset','restart','phases','timeline']) {
      $(id).setAttribute('aria-label',dict[id]);
      if ($(id).tagName==='BUTTON') $(id).title=dict[id];
    }
    document.querySelector('.contexts').setAttribute('aria-label',dict.factors);
    updateContext();
  }
  function show() {
    if (!draw) return;
    const frame=frameAt(t,selection.value);
    const {focus,chapter}=frame;
    state.mode=$('view').value;
    const mono=!$('color').checked;
    const labels=$('labels').checked;
    viewer.classList.toggle('single',state.mode!=='pair');
    panes[0].hidden=state.mode==='case';
    panes[1].hidden=state.mode==='ref';
    $('margin').hidden=!labels;
    describe({frame,dict,panes,mono,mode:state.mode,$,write});
    phases.forEach((b,i)=>b.setAttribute('aria-current',chapter===i));
    write($('play'),playing?dict.pause:dict.play);
    $('timeline').value=Math.round(1000*t);
    const clock='0:'+String(Math.floor(seconds*t)).padStart(2,'0');
    write($('time'),clock+' / 0:'+seconds);
    $('timeline').setAttribute('aria-valuetext',clock);
    $('in').disabled=state.zoom>=3.5;
    $('out').disabled=state.zoom<=.7;
    draw({...state,...frame,t,labels,mono,english:dict===en,glass:(1-$('glass').valueAsNumber/100)*.96+.04},panes);
    viewer.dataset.t=t;
    viewer.dataset.focus=focus;
  }
  function tick(now) {
    if(!playing) return;
    // Exclude time spent in hidden tabs or long stalls, including the first GPU compile.
    if(last)t=Math.min(1,t+clamp(now-last,0,100)/(seconds*1000));
    last=now;
    if(t===1)playing=false;
    show();
    if(playing)raf=requestAnimationFrame(tick);
  }
  function setPlaying(next) {
    cancelAnimationFrame(raf);
    playing=next;
    last=0;
    if(playing && t>=1)t=0;
    show();
    if(playing)raf=requestAnimationFrame(tick);
  }
  function seek(x) { t=clamp(x,0,1); setPlaying(false); }
  function reset() { Object.assign(state,{zoom:1,pan:0,panX:0,yaw:0}); show(); }
  function zoom(factor) {
    const next=clamp(state.zoom*factor,.7,3.5);
    // Preserve the tissue under the centre, including when a pinch ends.
    state.pan*=next/state.zoom;
    state.panX=next>1?state.panX*next/state.zoom:0;
    state.zoom=next;
    show();
  }
  function move(x,y) {
    state.yaw=clamp(state.yaw+x,-.82,.82);
    state.pan=clamp(state.pan+y,-.48*state.zoom,.48*state.zoom);
    show();
  }
  $('play').onclick=()=>setPlaying(!playing);
  $('restart').onclick=()=>{t=0;reset();setPlaying(!reduced.matches);};
  $('timeline').oninput=e=>seek(e.target.valueAsNumber/1000);
  $('lang').onclick=()=>{dict=dict===en?tr:en;translate();show();};
  $('reset').onclick=reset;
  $('in').onclick=()=>zoom(1.2);
  $('out').onclick=()=>zoom(1/1.2);
  phases.forEach((b,i)=>b.onclick=()=>seek(chapters[i]));
  contexts.forEach((b,i)=>b.onclick=()=>{context=i;updateContext();});
  for(const id of ['view','glass','labels','color']) $(id).oninput=show;
  selection.onchange=()=>seek(selectionTime(selection.value,t));
  canvas.addEventListener('wheel',event=>{
    event.preventDefault();
    zoom(Math.exp(-clamp(event.deltaY,-160,160)*.002));
  },{passive:false});
  const pointers = new Map();
  let tap;
  function gap() {
    const [a,b]=pointers.values();
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);
    tap=pointers.size===1?e:null;
  };
  canvas.onpointermove=e=>{
    const old=pointers.get(e.pointerId);
    if(!old)return;
    if(tap && Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)<5)return;
    tap=null;
    const d=pointers.size===2?gap():0;
    pointers.set(e.pointerId,e);
    if(d)zoom(gap()/d);
    else if(pointers.size===1){
      const stacked=state.mode==='pair'&&matchMedia('(max-width:600px)').matches;
      const dx=e.clientX-old.clientX;
      const panning=panWhenZoomed && state.zoom>1 && !e.shiftKey;
      if(panning) {
        const panels=state.mode==='pair'&&!stacked?2:1;
        const limit=(state.zoom-1)*.5;
        state.panX=clamp(state.panX+dx*panels/canvas.clientWidth,-limit,limit);
      }
      move(panning?0:dx*.008,(e.clientY-old.clientY)*(stacked?2:1)/canvas.clientHeight);
    }
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{tap=null;pointers.delete(e.pointerId);};
  canvas.onpointerup=e=>{
    pointers.delete(e.pointerId);
    if(!tap)return;
    tap=null;
    const picked=draw?.pick?.(e.offsetX,e.offsetY);
    if(picked)selection.value=picked;
    const next=tapTime(t,picked);
    if(next!=null)seek(next);
  };
  canvas.onkeydown=e=>{
    const run={ArrowLeft:()=>move(-.1,0),ArrowRight:()=>move(.1,0),ArrowUp:()=>move(0,-.08),
      ArrowDown:()=>move(0,.08),'+':()=>zoom(1.2),'-':()=>zoom(1/1.2),Home:reset,' ':()=>setPlaying(!playing)};
    if(Object.hasOwn(run,e.key)){e.preventDefault();run[e.key]();}
  };
  document.addEventListener('visibilitychange',()=>{last=0;});
  reduced.addEventListener('change',()=>{if(reduced.matches)setPlaying(false);});
  if(blind) window.addEventListener('vitruvian-frame',e=>{
    if(Number.isFinite(e.detail?.t))seek(e.detail.t);
  });

  function status(error=false) {
    controls.forEach(el=>el.disabled=true);
    $('status').hidden=false;
    $('status').setAttribute('role',error?'alert':'status');
    write($('status'),error?dict.fail:dict.loading);
    viewer.setAttribute('aria-busy',!error);
  }
  function ready() {
    $('status').hidden=true;
    controls.forEach(el=>el.disabled=false);
    viewer.setAttribute('aria-busy','false');
    setPlaying(!blind&&!reduced.matches&&t===0);
  }
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();setPlaying(false);status(true);});
  translate();
  status();
  try {
    draw=createViewer(canvas);
    if(selection.value!=='auto')t=selectionTime(selection.value,0);
    canvas.addEventListener('webglcontextrestored',ready);
    new ResizeObserver(show).observe(viewer);
    ready();
  } catch(error) {
    console.error(error);
    status(true);
  }
}
