import * as T from 'three';

export function createPairViewer(canvas,{specimens,inset,point,showMarker,showRing,scalebar=false,pick}) {
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true, stencil:true});
  const camera = new T.OrthographicCamera(-3, 3, 2, -2, .1, 40);
  camera.position.z = 12;
  renderer.autoClear = false;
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
    const {open,reveal,approach,depot,glass,mono,pan,zoom,yaw,chapter} = view;
    const ratio = widthPx / heightPx;
    const halfH = Math.max(2.3, 3.04/ratio) / zoom;
    const halfW = ratio * halfH;
    camera.left=-halfW; camera.right=halfW;
    camera.bottom=-halfH; camera.top=halfH;
    camera.updateProjectionMatrix();
    renderer.setViewport(x,y,widthPx,heightPx);
    renderer.setScissor(x,y,widthPx,heightPx);
    renderer.clear();
    const xShift = (view.panX??0) * halfW * 2;
    const yShift = pan * halfH * 2;
    if (reveal < 1) {
      macro.update({open,glass,depot:chapter>0?depot:null,mono,view});
      const body=macro.group;
      body.rotation.set(-.16*(1-open),yaw,0);
      body.scale.setScalar(.97+.03*open+.35*approach);
      body.position.set(0,0,0);
      at.copy(macro.targets[depot]).applyQuaternion(body.quaternion).multiplyScalar(body.scale.x);
      body.position.set(xShift-at.x*approach,yShift-at.y*approach,0);
      at.add(body.position);
      renderer.render(scene,camera);
      if (showRing(view) && reveal<.05) {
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
      micro.update(view);
      const tissue=micro.group;
      tissue.position.set(xShift,yShift,0);
      tissue.rotation.y=yaw;
      tissue.traverse(node=>{if(node.isMesh)node.material.stencilWrite=clipped;});
      renderer.render(cells,camera);
      if (!clipped && scalebar) {
        ticks.position.y=yShift;
        renderer.render(scale,camera);
      }
      if (reveal>=.5) {
        at.copy(point(view,sample));
        tissue.localToWorld(at);
      }
    }
    if (!screen) return;
    const mark = screen.querySelector('.marker');
    const px = (1+at.x/halfW)*.5*(widthPx/(sample.fullWidth||widthPx)), py = (1-at.y/halfH)*.5;
    mark.hidden = !showMarker(view,sample) || px<0 || px>1 || py<0 || py>1;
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
      const bar=inset ? Math.round(Math.min(sw*.21,sh*.32)) : 0;
      specimens[i].fullWidth=sw;
      render(view,panes[i],specimens[i],sw-bar,sh,x,y);
      if (bar) inset(renderer,view,i,x+sw-bar,y,bar,sh);
      if (pick && view.open===1 && !view.reveal) {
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
  if(pick)paint.pick=(x,y)=>pick(x,y,height,panels);
  return paint;
}
