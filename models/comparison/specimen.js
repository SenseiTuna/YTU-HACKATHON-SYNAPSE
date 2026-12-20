import * as T from 'three';
import {createPairViewer} from './scene.js';
import {startComparison} from './player.js';
import template from './specimen.html?raw';

export function ramp(t,a,b) {
  return T.MathUtils.smoothstep(t,a,b);
}

const controls={
  tr:{
    ref:'Referans',case:'Vaka',pair:'Karşılaştır',view:'Görünüm',depot:'Yapı',auto:'Başlangıç',
    glass:'Saydamlık',labels:'Etiket',color:'Renk',play:'Oynat',pause:'Duraklat',restart:'Başa al',
    language:'English',phases:'Evre',timeline:'Zaman',in:'Yakınlaştır',out:'Uzaklaştır',reset:'Görünümü sıfırla',
    loading:'Kesit hazırlanıyor…',factors:'Mekanizma',fail:'3B görünüm başlatılamadı. Atlasta sessiz kaydı açabilirsin.',
    hint:'Döndürmek için sürükle. Tekerlekle veya iki parmakla yakınlaştırdıktan sonra kesiti sürükleyerek kaydır.',
  },
  en:{
    ref:'Reference',case:'Case',pair:'Compare',view:'View',depot:'Structure',auto:'Start',
    glass:'Transparency',labels:'Labels',color:'Color',play:'Play',pause:'Pause',restart:'Restart',
    language:'Türkçe',phases:'Stage',timeline:'Time',in:'Zoom in',out:'Zoom out',reset:'Reset view',
    loading:'Preparing section…',factors:'Mechanism',fail:'3D view unavailable. Open the silent recording in the atlas.',
    hint:'Drag to rotate. Pinch or use the mouse wheel to zoom, then drag to pan.',
  },
};

function light(group) {
  const scene=new T.Scene();
  const key=new T.DirectionalLight(0xffffff,2.2);
  key.position.set(-4,6,9);
  const rim=new T.DirectionalLight(0xffffff,1);
  rim.position.set(4,1,-4);
  scene.add(group,new T.HemisphereLight(0xffffff,0xbababa,1.4),key,rim);
  return scene;
}

export function presentCase({makeMacro,makeMicro,plan}) {
  const {positions,chapters,seconds,frameAt,links}=plan;
  // Static markup only. Labels and links are local, bilingual case data.
  document.getElementById('root').innerHTML=template;
  document.querySelectorAll('.references a').forEach((a,i)=>{a.href=links[i];});
  const selection=document.getElementById('structure');
  for(const key of Object.keys(positions))selection.add(new Option('',key));
  function dictionary(language) {
    const data=plan[language];
    const [section,stores,sample,growth]=data.phases;
    const [biology,environment,social]=data.topics;
    return {...data,...controls[language],choices:data.labels,section,stores,sample,growth,biology,environment,social};
  }
  function createViewer(canvas) {
    const specimens=[0,1].map(variant=>{
      const outer=makeMacro(variant),micro=makeMicro(variant);
      const macro={...outer,update:({view})=>outer.update(view)};
      return {variant,macro,micro,scene:light(macro.group),cells:light(micro.group)};
    });
    return createPairViewer(canvas,{
      specimens,
      showRing:v=>v.approach>0 && v.reveal<.05,
      showMarker:v=>!v.approach||v.reveal===1,
      point:(v,s)=>s.micro.targets[v.focus]??s.micro.targets[plan.entry],
    });
  }
  function describe({frame,dict,panes,mono,mode,$,write}) {
    const {focus,chapter,reveal}=frame;
    panes.forEach((pane,i)=>write(pane.querySelector('.scale'),dict.scales[chapter][i]));
    const [,name,caseText,healthyText]=dict.choices[focus];
    $('anatomy').parentElement.dataset.tone=mono?'neutral':reveal===1?'cell':chapter===3?'inside':'under';
    write($('anatomy'),name);
    write($('description'),mode==='ref' && healthyText ? healthyText : caseText);
    for(const option of selection.options)if(dict.choices[option.value])write(option,dict.choices[option.value][0]);
    selection.value=focus;
  }
  startComparison({
    panWhenZoomed:true,createViewer,seconds,chapters,frameAt,tr:dictionary('tr'),en:dictionary('en'),describe,
    selectionTime:key=>positions[key]??0,
    tapTime:t=>chapters.find(x=>x>t+.001)??(t<1?1:0),
  });
}
