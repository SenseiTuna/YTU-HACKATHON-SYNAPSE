import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {makeNeck} from './neck.js';
import {makeFollicles} from './follicles.js';

// A separate schematic shows blood-borne signals, not an anatomical connection.
// Each view has its own texture so a delayed GPU upload cannot mix the samples.
function feedback() {
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,2);
  camera.position.z=1;
  const diagrams=[0,1].map(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=240;canvas.height=680;
    const ctx=canvas.getContext('2d');
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    texture.generateMipmaps=false;
    texture.minFilter=T.LinearFilter;
    const scene=new T.Scene();
    scene.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:texture,depthTest:false})));
    return {ctx,texture,scene};
  });
  return (renderer,view,i,x,y,w,h)=>{
    const {ctx:c,texture,scene}=diagrams[i];
    const {mono,labels,english,t}=view;
    const up=1-i*view.reducedOutput, down=i*view.strongerStimulus;
    const green=mono?'#f0f0f0':'#87f5dc', gold=mono?'#cccccc':'#ffc36f';
    const organ=mono?'#bbbbbb':'#e39484';
    function path(d,fill,stroke,width=3) {
      const p=new Path2D(d);
      if(fill){c.fillStyle=fill;c.fill(p);}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
    }
    function text(msg,x,y,colour='#dbeae9') {
      if(!labels)return;
      c.fillStyle=colour;c.font='600 34px "Segoe UI",sans-serif';c.textAlign='center';c.fillText(msg,x,y,224);
    }
    c.fillStyle=mono?'#141414':'#0a1921';
    c.fillRect(0,0,240,680);
    c.fillStyle='#38515a';c.fillRect(0,0,3,680);
    text(english?'Pituitary':'Hipofiz',120,49);
    path('M122 74 Q125 95 109 108 C43 100 37 171 103 168 C117 168 138 162 152 165 C193 164 192 112 151 108 Q138 105 141 74Z',mono?'#bababa':'#b39adf','#e1d8e9');
    path('M128 109 Q157 135 126 165',null,'#584366');
    path('M55 522 C31 524 35 588 60 610 Q87 633 101 588 Q120 578 139 588 Q153 633 180 610 C205 588 209 524 185 522 Q157 514 139 564 Q120 576 101 564 Q83 514 55 522Z',organ,'#ffd7cb');
    text(english?'Thyroid':'Tiroid',120,659);
    text('TSH',62,218,green);
    text('T4',177,490,gold);
    c.globalAlpha=.33;
    path('M62 244 V484',null,green,4+down*9);
    path('M177 445 V205',null,gold,3+up*5);
    c.globalAlpha=1;
    path('M43 480 L62 506 L81 480Z',green);
    path('M158 208 L177 182 L196 208Z',gold);
    for(let k=0;k<8;k++) {
      const phase=(t*3.5+k/8)%1;
      const a=(k%2===0?1:down)*Math.min(1,phase*18,(1-phase)*18);
      if(!a)continue;
      c.beginPath();c.arc(62,238+234*phase,(9+down*2)*a,0,Math.PI*2);
      c.fillStyle=green;c.fill();
    }
    for(let k=0;k<4;k++) {
      const phase=(t*3.5+k/4)%1;
      const a=(k===0?1:up)*Math.min(1,phase*14,(1-phase)*14);
      if(!a)continue;
      c.save();c.translate(177,445-phase*224);c.scale(a,a);
      path('M0 -13 L12 0 L0 13 L-12 0Z',gold);c.restore();
    }
    texture.needsUpdate=true;
    const dh=Math.min(h,w*3.15);
    const bottom=y+Math.round((h-dh)/2);
    renderer.setScissor(x,bottom,w,dh);
    renderer.setViewport(x,bottom,w,dh);
    renderer.render(scene,camera);
  };
}

export function createViewer(canvas) {
  const macro=makeNeck(), scene=new T.Scene();
  const key=new T.DirectionalLight(0xfff3e8,1.95), rim=new T.DirectionalLight(0xa2dafa,.93);
  key.position.set(-4,5,7);rim.position.set(6,-3,3);
  scene.add(macro.group,new T.HemisphereLight(0xe9f9ff,0xb7acba,1.12),key,rim);
  const specimens=[0,1].map(variant=>{
    const micro=makeFollicles(variant);
    const cells=new T.Scene();
    cells.add(micro.group);
    return {variant,macro,scene,micro,cells};
  });
  return createPairViewer(canvas,{
    specimens,inset:feedback(),
    showRing:v=>v.depot==='follicle',
    showMarker:(v,s)=>v.focus!=='feedback'&&v.reveal===1&&
      (v.chapter===1||s.variant===1&&v.infiltration>.25),
    point:(v,s)=>s.micro.targets[v.focus]??s.micro.targets.colloid,
  });
}
