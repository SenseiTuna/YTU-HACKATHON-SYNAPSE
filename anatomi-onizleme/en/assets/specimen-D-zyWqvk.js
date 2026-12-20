import{s as R,c as C}from"./player-BmFOsbnQ.js";import{w as D,x as g,H as O}from"./three.module-C5Qs0Ch2.js";const P=`<header><h1 data-i="title"></h1><button id="lang" lang="en" aria-label="English">EN</button></header>
  <div class="viewer" aria-busy="true">
    <canvas id="plate" tabindex="0" aria-label="3B kesit"></canvas>
    <div id="margin"></div>
    <div id="status" role="status" hidden></div>
  </div>
  <div class="deck">
    <div id="phases" role="group" aria-label="Evre">
      <button data-i="section"></button><button data-i="stores"></button>
      <button data-i="sample"></button><button data-i="growth"></button>
    </div>
    <div class="transport">
      <div id="tools">
        <button id="in" aria-label="Yakınlaştır"><svg viewBox="0 0 24 24"><path d="M4 12h16M12 4v16"/></svg></button>
        <button id="out" aria-label="Uzaklaştır"><svg viewBox="0 0 24 24"><path d="M4 12h16"/></svg></button>
        <button id="reset" aria-label="Görünümü sıfırla"><svg viewBox="0 0 24 24"><path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/><circle cx="12" cy="12" r="3"/></svg></button>
      </div>
      <button id="play">Oynat</button>
      <button id="restart" aria-label="Başa al"><svg viewBox="0 0 24 24"><path d="M4 5v6h6M4 11a8 8 0 1 1 2 7"/></svg></button>
      <input type="range" id="timeline" min="0" max="1000" value="0" aria-label="Zaman">
      <output id="time" aria-live="off">0:00 / 0:18</output>
    </div>
    <div class="explain" aria-live="polite" aria-atomic="true">
      <strong id="anatomy"></strong>
      <span id="description"></span>
    </div>
    <div class="selectors">
      <label><span data-i="depot"></span>
        <select id="structure">
          <option value="auto" data-i="auto"></option>
          </select>
      </label>
      <label><span data-i="view"></span>
        <select id="view"><option value="pair" data-i="pair"></option><option value="ref" data-i="ref"></option><option value="case" data-i="case"></option></select>
      </label>
      <label><span data-i="glass"></span><input id="glass" type="range" min="0" max="100" value="23"></label>
      <label><input id="labels" type="checkbox" checked><span data-i="labels"></span></label>
      <label><input id="color" type="checkbox" checked><span data-i="color"></span></label>
    </div>
    <details id="energy">
      <summary data-i="energy"></summary>
      <div class="contexts" role="group" aria-label="Mekanizma">
        <button data-i="biology"></button>
        <button data-i="environment"></button>
        <button data-i="social"></button>
      </div>
      <p id="context" aria-live="polite"></p>
      <p data-i="limit"></p>
      <div class="references">
        <a id="brain" target="_blank" rel="noopener noreferrer" data-i="brain"></a>
        <a target="_blank" rel="noopener noreferrer" data-i="r1"></a>
        <a target="_blank" rel="noopener noreferrer" data-i="r2"></a>
        <a target="_blank" rel="noopener noreferrer" data-i="r3"></a>
      </div>
    </details>
    <p id="hint" data-i="hint"></p>
  </div>
`,Z={tr:{ref:"Referans",case:"Vaka",pair:"Karşılaştır",view:"Görünüm",depot:"Yapı",auto:"Başlangıç",glass:"Saydamlık",labels:"Etiket",color:"Renk",play:"Oynat",pause:"Duraklat",restart:"Başa al",language:"English",phases:"Evre",timeline:"Zaman",in:"Yakınlaştır",out:"Uzaklaştır",reset:"Görünümü sıfırla",loading:"Kesit hazırlanıyor…",factors:"Mekanizma",fail:"3B görünüm başlatılamadı. Atlasta sessiz kaydı açabilirsin.",hint:"Döndürmek için sürükle. Tekerlekle veya iki parmakla yakınlaştırdıktan sonra kesiti sürükleyerek kaydır."},en:{ref:"Reference",case:"Case",pair:"Compare",view:"View",depot:"Structure",auto:"Start",glass:"Transparency",labels:"Labels",color:"Color",play:"Play",pause:"Pause",restart:"Restart",language:"Türkçe",phases:"Stage",timeline:"Time",in:"Zoom in",out:"Zoom out",reset:"Reset view",loading:"Preparing section…",factors:"Mechanism",fail:"3D view unavailable. Open the silent recording in the atlas.",hint:"Drag to rotate. Pinch or use the mouse wheel to zoom, then drag to pan."}};function k(b){const d=new D,r=new g(16777215,2.2);r.position.set(-4,6,9);const l=new g(16777215,1);return l.position.set(4,1,-4),d.add(b,new O(16777215,12237498,1.4),r,l),d}function V({makeMacro:b,makeMicro:d,plan:r}){const{positions:l,chapters:v,seconds:y,frameAt:w,links:x}=r;document.getElementById("root").innerHTML=P,document.querySelectorAll(".references a").forEach((a,e)=>{a.href=x[e]});const m=document.getElementById("structure");for(const a of Object.keys(l))m.add(new Option("",a));function h(a){const e=r[a],[t,n,s,i]=e.phases,[o,p,u]=e.topics;return{...e,...Z[a],choices:e.labels,section:t,stores:n,sample:s,growth:i,biology:o,environment:p,social:u}}function M(a){const e=[0,1].map(t=>{const n=b(t),s=d(t),i={...n,update:({view:o})=>n.update(o)};return{variant:t,macro:i,micro:s,scene:k(i.group),cells:k(s.group)}});return C(a,{specimens:e,showRing:t=>t.approach>0&&t.reveal<.05,showMarker:t=>!t.approach||t.reveal===1,point:(t,n)=>n.micro.targets[t.focus]??n.micro.targets[r.entry]})}function B({frame:a,dict:e,panes:t,mono:n,mode:s,$:i,write:o}){const{focus:p,chapter:u,reveal:E}=a;t.forEach((c,S)=>o(c.querySelector(".scale"),e.scales[u][S]));const[,T,z,f]=e.choices[p];i("anatomy").parentElement.dataset.tone=n?"neutral":E===1?"cell":u===3?"inside":"under",o(i("anatomy"),T),o(i("description"),s==="ref"&&f?f:z);for(const c of m.options)e.choices[c.value]&&o(c,e.choices[c.value][0]);m.value=p}R({panWhenZoomed:!0,createViewer:M,seconds:y,chapters:v,frameAt:w,tr:h("tr"),en:h("en"),describe:B,selectionTime:a=>l[a]??0,tapTime:a=>v.find(e=>e>a+.001)??(a<1?1:0)})}export{V as p};
