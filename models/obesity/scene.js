import * as T from 'three';
import {makeAbdomen} from './abdomen.js';
import {makeCells} from './cells.js';

function specimen(variant) {
  const macro = makeAbdomen(variant);
  const micro = makeCells(variant);
  const scene = new T.Scene();
  const cells = new T.Scene();
  const key = new T.DirectionalLight(0xfff3e8, 1.95);
  const rim = new T.DirectionalLight(0xa2dafa, .93);
  key.position.set(-4, 5, 7);
  rim.position.set(6, -3, 3);
  scene.add(macro.group, new T.HemisphereLight(0xe9f9ff, 0xb7acba, 1.12), key, rim);
  cells.add(micro.group);
  return {macro, micro, scene, cells};
}

export function createViewer(canvas) {
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true, stencil:true});
  const camera = new T.OrthographicCamera(-3, 3, 2, -2, .1, 40);
  camera.position.z = 12;
  renderer.autoClear = false;
  const specimens = [specimen(0), specimen(1)];
  const ink = new T.Color(getComputedStyle(canvas).getPropertyValue('--bg').trim());
  // A stencil opens at the matching sampling point, keeping the origin visible
  // around the growing microscope field. No texture copies or second WebGL context.
  const aperture = new T.Mesh(new T.CircleGeometry(1,96), new T.MeshBasicMaterial({
    color:ink, depthTest:false, depthWrite:false, stencilWrite:true,
    stencilFunc:T.AlwaysStencilFunc, stencilRef:1, stencilZPass:T.ReplaceStencilOp,
  }));
  const mask = new T.Scene();
  mask.add(aperture);
  // The circle follows the biopsy site even in unlabelled playback. A fixed
  // reticle behind each specimen separates growth from changes in camera scale.
  const pointer = new T.Scene();
  const ring = new T.Mesh(new T.RingGeometry(.107,.129,52),
    new T.MeshBasicMaterial({color:0xf2fffc,depthTest:false}));
  const rim = new T.Mesh(new T.RingGeometry(.093,.143,52),
    new T.MeshBasicMaterial({color:ink,depthTest:false}));
  rim.renderOrder=-1;
  pointer.add(ring,rim);
  const marks=[];
  for(let k=-10;k<=10;k++) {
    const x=k/4, y=-2.01;
    marks.push(x,y,-2,x,y+(k%4===0?.115:.052),-2);
  }
  const ticks=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(marks,3)),
    new T.LineBasicMaterial({color:0x83aab2}));
  const scale = new T.Scene();
  scale.add(ticks);
  for (const {micro} of specimens) micro.group.traverse(node=>{
    if (!node.isMesh) return;
    node.material.stencilFunc = T.EqualStencilFunc;
    node.material.stencilRef = 1;
  });
  let width=0, height=0;
  const at = new T.Vector3();
  function render(view, screen, sample, widthPx, heightPx, x, y) {
    const {macro,micro,scene,cells} = sample;
    const {open,growth,reveal,approach,depot,glass,mono,pan,zoom,yaw,chapter} = view;
    const ratio = widthPx / heightPx;
    const halfH = Math.max(2.3, 3.04/ratio) / zoom;
    const halfW = ratio * halfH;
    camera.left=-halfW; camera.right=halfW;
    camera.bottom=-halfH; camera.top=halfH;
    camera.updateProjectionMatrix();
    renderer.setViewport(x,y,widthPx,heightPx);
    renderer.setScissor(x,y,widthPx,heightPx);
    renderer.clear();
    const yShift = pan * halfH * 2;
    if (reveal < 1) {
      macro.update({open,glass,depot:chapter>0?depot:null,mono});
      const body=macro.group;
      body.rotation.set(-.16*(1-open),yaw,0);
      body.scale.setScalar(.97+.03*open+.35*approach);
      body.position.set(0,0,0);
      at.copy(macro.targets[depot]).applyQuaternion(body.quaternion).multiplyScalar(body.scale.x);
      body.position.set(-at.x*approach,yShift-at.y*approach,0);
      at.add(body.position);
      renderer.render(scene,camera);
      if (chapter===2 && reveal<.05) {
        ring.position.copy(at);
        rim.position.copy(at);
        ring.scale.setScalar(1.43-approach*.35);
        rim.scale.copy(ring.scale);
        renderer.render(pointer,camera);
      }
    }
    if (reveal > 0) {
      const clipped = reveal<1;
      if (clipped) {
        aperture.position.set(at.x,at.y,0);
        aperture.scale.setScalar(reveal * (Math.hypot(halfH,halfW) + Math.hypot(at.x,at.y)));
        renderer.render(mask,camera);
        renderer.clearDepth();
      }
      micro.update({growth,glass,depot,mono});
      const tissue=micro.group;
      tissue.position.y=yShift;
      tissue.rotation.y=yaw;
      for (const child of tissue.children) child.material.stencilWrite=clipped;
      renderer.render(cells,camera);
      if (!clipped) {
        ticks.position.y=yShift;
        renderer.render(scale,camera);
      }
      if (reveal>=.5) {
        at.copy(view.focus==='nucleus'?micro.targets.nucleus:micro.targets.cell);
        tissue.localToWorld(at);
      }
    }
    if (!screen) return;
    const mark = screen.querySelector('.marker');
    const px = (1+at.x/halfW)*.5, py = (1-at.y/halfH)*.5;
    mark.hidden = chapter===0 || px<0 || px>1 || py<0 || py>1 || (chapter===2 && reveal<1);
    mark.style.left=100*px+'%';
    mark.style.top=100*py+'%';
  }

  const panels=[];
  const paint=(view,panes)=>{
    panels.length=0;
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!w || !h) return;
    if(w!==width || h!==height) {
      width=w; height=h;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(1800000/(w*h))));
      renderer.setSize(w,h,false);
    }
    renderer.setScissorTest(true);
    const duo=view.mode==='pair';
    const vertical=duo && matchMedia('(max-width:600px)').matches;
    const splitW=duo&&!vertical ? Math.floor(w/2) : w;
    const splitH=vertical ? Math.floor(h/2) : h;
    function panel(i,sw,sh,x,y) {
      render(view,panes[i],specimens[i],sw,sh,x,y);
      if (view.open===1 && !view.reveal) {
        panels.push({x,y,sw,sh,camera:camera.clone(),sample:specimens[i]});
      }
    }
    if (view.mode!=='case') panel(0,splitW,splitH,0,h-splitH);
    if (view.mode!=='ref') {
      const left=duo&&!vertical ? splitW : 0;
      panel(1,w-left,vertical?h-splitH:h,left,0);
    }
    renderer.setScissorTest(false);
  };
  paint.pick=(x,y)=>{
    const ray=new T.Raycaster();
    for(const p of panels) {
      const u=(x-p.x)/p.sw, v=(height-y-p.y)/p.sh;
      if(u<0||v<0||u>1||v>1) continue;
      ray.setFromCamera({x:u*2-1,y:v*2-1},p.camera);
      const surfaces=p.sample.macro.group.children.filter(mesh=>mesh.name in p.sample.macro.targets||mesh.name==='anatomy');
      const hit=ray.intersectObjects(surfaces,false)[0]?.object.name;
      if (hit && Object.hasOwn(p.sample.macro.targets,hit))return hit;
    }
  };
  return paint;
}
