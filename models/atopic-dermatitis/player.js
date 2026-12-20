import { createScene } from './scene.js';

(() => {
  const el = id => document.getElementById(id);
  const canvas = el('skin');
  const qs = new URLSearchParams(location.search);
  const blind = qs.get('blind') === '1';
  document.body.classList.toggle('blind', blind);
  document.body.classList.toggle('inline', qs.get('inline') === '1');
  const text = {
    tr: {tone:'Cilt tonu',light:'Açık',medium:'Orta',deep:'Koyu',layer:'Katman',all:'Tümü',barrier:'Bariyer',sensation:'Hassasiyet',inflammation:'İnflamasyon',heading:'Deri bariyerinden su geçişi', question:'Aynı ortamda bir deri örneğinden neden daha fazla su kaybolur?', view:'Görünüm', case:'Atopik deri', healthy:'Sağlıklı referans', pair:'Birlikte izle', structure:'Yapı', restart:'Başa al', labels:'Etiket', color:'Renk', glass:'Dış çeper', reset:'Görünümü sıfırla', hint:'Hareket eden moleküller dışarı geçen suyu temsil eder. Yakınlaştırmak için tekerleği veya iki parmağınızı kullanın. Döndürmek ve kaydırmak için sürükleyin.', play:'Oynat', pause:'Duraklat', phase:'Evre', timeline:'Zaman', canvas:'Dirsek kıvrımı ve epidermis kesiti', phases:['Dirsek kıvrımı','Bariyer kesiti','Su geçişi','Doku yanıtı'], names:{epidermis:'Epidermis (üst deri)',corneum:'Stratum corneum (boynuzsu tabaka)',keratinocytes:'Keratinositler',lipids:'Hücreler arası lipit tabakaları'}},
    en: {tone:'Skin tone',light:'Light',medium:'Medium',deep:'Deep',layer:'Layer',all:'All',barrier:'Barrier',sensation:'Sensitivity',inflammation:'Inflammation',heading:'Water loss through the skin', question:'Why does one skin sample lose more water in the same environment?', view:'View', case:'Atopic skin', healthy:'Healthy reference', pair:'Compare both', structure:'Structure', restart:'Restart', labels:'Labels', color:'Colour', glass:'Outer shell', reset:'Reset view', hint:'Moving molecules represent outward water transport. Scroll or pinch to zoom. Drag to rotate and pan.', play:'Play', pause:'Pause', phase:'Phase', timeline:'Time', canvas:'Elbow crease and section of epidermis', phases:['Elbow crease','Barrier section','Water transport','Tissue response'],names:{epidermis:'Epidermis (outer skin layer)',corneum:'Stratum corneum (horny layer)',keratinocytes:'Keratinocytes',lipids:'Intercellular lipid layers'}}
  };
  let inherited = '';
  try { if (parent !== window) inherited = parent.document.documentElement.lang; } catch { /* Cross-origin embeds use the requested locale. */ }
  let lang = (qs.get('lang') || inherited || document.documentElement.lang).startsWith('en') ? 'en' : 'tr';
  if (['healthy','case','pair'].includes(qs.get('mode'))) el('mode').value=qs.get('mode');
  else if (!blind && matchMedia('(min-width: 760px)').matches) el('mode').value='pair';
  const phaseButtons = [...document.querySelectorAll('[data-phase]')];
  const limit = (v,lo,hi) => Math.max(lo,Math.min(v,hi));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const scene = createScene(canvas);
  let referenceScene;
  let t=0, zoom=1, pan=0, yaw=0, playing=false, started=0, raf=0;
  el('labels').checked=!blind;
  function render() {
    const words=text[lang], name=el('structure').value;
    const labeled=!blind && el('labels').checked;
    const mode = el('mode').value;
    const paired = mode === 'pair';
    el('views').classList.toggle('paired', paired);
    el('views').classList.toggle('labeled', labeled);
    el('reference').hidden = !paired;
    el('pairTitles').hidden = !paired || blind;
    el('views').style.filter = el('color').checked ? 'none' : 'grayscale(1)';
    const state = {tone:el("tone").value,layer:el("layer").value,t, zoom, pan, yaw, glass:Number(el('glass').value)/100, color:el('color').checked, structure:labeled?name:''};
    if (paired) {
      referenceScene ??= createScene(el('comparison'));
      referenceScene.draw({...state, mode:'healthy'});
    }
    const anchor = scene.draw({...state, mode:paired?'case':mode});
    const show=labeled && anchor && Number.isFinite(anchor.x) && Number.isFinite(anchor.y) && anchor.x>=0 && anchor.x<=canvas.clientWidth && anchor.y>=0 && anchor.y<=canvas.clientHeight;
    el('tag').hidden=!show; document.querySelector('.leader').style.visibility=show?'visible':'hidden';
    if(show) {
      anchor.y+=canvas.offsetTop;
      const tag=el('tag'); tag.textContent=anchor.site ? words.phases[0] : words.names[name];
      const left=6;
      const top=3;
      tag.style.left=left+'px';tag.style.top=top+'px';
      const tip=top+(anchor.y>top?tag.offsetHeight:0);
      el('leader').setAttribute('d', 'M '+anchor.x+' '+anchor.y+' L '+(left+tag.offsetWidth/2)+' '+tip);
      el('dot').setAttribute('cx',anchor.x);el('dot').setAttribute('cy',anchor.y);
    }
    el('timeline').value=Math.round(t*1000);
    el('time').textContent=(t*10).toLocaleString(lang,{minimumFractionDigits:1,maximumFractionDigits:1})+' / 10 s';
    el('play').textContent=playing?words.pause:words.play;
    const active=phaseButtons.filter(b=>Number(b.dataset.phase)<=t).at(-1);
    phaseButtons.forEach(b=>b.setAttribute('aria-current',String(b===active)));
    Object.assign(document.body.dataset,{playing:String(playing),time:String(t),zoom:String(zoom),pan:String(pan),yaw:String(yaw)});
  }
  function advance(now) {
    t=limit((now-started)/10000,0,1);
    if(t===1) playing=false;
    render(); if(playing) raf=requestAnimationFrame(advance);
  }
  function pause(){cancelAnimationFrame(raf);playing=false;render()}
  function play(){if(playing)return;if(t>=1)t=0;playing=true;started=performance.now()-t*10000;render();raf=requestAnimationFrame(advance)}
  function seek(value){cancelAnimationFrame(raf);playing=false;t=limit(Number(value),0,1);render()}
  function reset(){zoom=1;pan=0;yaw=0;render()}
  function translate(){
    const words=text[lang];document.documentElement.lang=lang;document.querySelector("meta[name=description]").content=words.question;document.title=lang==='tr'?'Atopik dermatit':'Atopic dermatitis';
    document.querySelectorAll('[data-i]').forEach(n=>n.textContent=words[n.dataset.i]);
    phaseButtons.forEach((b,i)=>b.textContent=words.phases[i]);
    document.querySelector('.phases').setAttribute('aria-label',words.phase);
    for(const [id,key] of [['skin','canvas'],['comparison','healthy'],['timeline','timeline'],['glass','glass']])el(id).setAttribute('aria-label',words[key]);
    for(const o of el('structure').options)o.textContent=words.names[o.value];
    const other=lang==='tr'?'en':'tr';el('language').textContent=other.toUpperCase();el('language').lang=other;el('language').setAttribute('aria-label',other==='en'?'English':'Türkçe');
    render();
  }
  el('language').onclick=()=>{lang=lang==='tr'?'en':'tr';translate()};
  el('play').onclick=()=>playing?pause():play();el('restart').onclick=()=>seek(0);el('reset').onclick=reset;
  el('timeline').oninput=e=>seek(e.target.value/1000);
  phaseButtons.forEach((b,i)=>b.onclick=()=>seek([0,.38,.72,.93][i]));
  el('structure').addEventListener('input',()=>{
    if(!blind)el('labels').checked=true;
    if(!playing && t<.34)seek(.38);
    else render();
  });
  for(const id of ['mode','labels','color','glass','tone','layer'])el(id).addEventListener('input',render);
  const gestures = el('views');
  gestures.addEventListener('wheel',e=>{e.preventDefault();zoom=limit(zoom*Math.exp(-e.deltaY*.0015),.7,3);render()},{passive:false});
  const pointers=new Map();
  const distance=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
  gestures.onpointerdown=e=>{gestures.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})};
  gestures.onpointermove=e=>{
    const prev=pointers.get(e.pointerId);if(!prev)return;
    const before=pointers.size===2?distance():0;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(before>1) zoom=limit(zoom*distance()/before,.7,3);
    else {yaw=limit(yaw+(e.clientX-prev.x)*.004,-.45,.45);pan=limit(pan+e.clientY-prev.y,-canvas.clientHeight*.4,canvas.clientHeight*.4)}
    render();
  };
  gestures.onlostpointercapture=e=>pointers.delete(e.pointerId);
  canvas.onkeydown=e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','=','-','Home'].includes(e.key))return;e.preventDefault();
    if(e.key==='Home')return reset();
    if(e.key==='ArrowUp'||e.key==='ArrowDown')pan=limit(pan+(e.key==='ArrowUp'?-10:10),-canvas.clientHeight*.4,canvas.clientHeight*.4);
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw=limit(yaw+(e.key==='ArrowLeft'?-.05:.05),-.45,.45);
    else zoom=limit(zoom*(e.key==='-'?.9:1.1),.7,3);render()};
  window.modelPlayer={seek,play,pause};translate();new ResizeObserver(render).observe(canvas);
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden && playing)started=performance.now()-t*10000; });
  reduced.addEventListener('change',e=>{ if(e.matches)pause(); });
  if(!reduced.matches && qs.get('autoplay')!=='0')play();
})();
