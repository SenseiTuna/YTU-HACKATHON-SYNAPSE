import {
  Box3, DirectionalLight, FrontSide, MeshStandardMaterial, HemisphereLight, Mesh, OrthographicCamera, Plane, Raycaster,
  Scene, Vector2, Vector3, WebGLRenderer, type Material,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Study } from './types.ts';
import type { Surface } from './load.ts';
import { skinRegion } from './skinRegion.ts';
import { groupBounds, specimenMesh } from './deform.ts';
import { surfaceMaterial } from './surface.ts';
import { buildOverlays } from './overlays.ts';

export function createSpecimen(
  canvas:HTMLCanvasElement, study:Study, data:Surface[],
  pick:(index:number)=>void, lost:()=>void, id?:string,
) {
  const scene=new Scene();
  for(const surface of data) {
    const region=study.groups[surface.group].skinRegion;
    if(region)skinRegion(surface.geometry,region);
  }
  const boxes=groupBounds(study,data);
  const whole=boxes.reduce((box,b)=>box.union(b),new Box3());
  const span=whole.getSize(new Vector3()).length();
  const axis=new Vector3(...study.eye).normalize();
  const camera=new OrthographicCamera(-1,1,1,-1,span*.001,span*20);
  if(Math.abs(axis.y)>.98) camera.up.set(0,0,axis.y>0?-1:1);
  scene.add(camera);
  camera.add(new HemisphereLight(0xfff8f2,0xc8a99b,1.2));
  for(const [color,intensity,x,y,z] of [[0xfff0df,2.4,-3,5,5],[0xcbe3ff,.82,4,-1,3],[0xd6edff,1.35,3,2,-4]]) {
    const light=new DirectionalLight(color,intensity);
    light.position.set(x,y,z);
    camera.add(light,light.target);
  }
  const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  const controls=new OrbitControls(camera,canvas);
  controls.zoomSpeed=.82;
  controls.minZoom=.55;
  controls.maxZoom=18;
  controls.screenSpacePanning=true;
  const surfaces=data.map(s=>{
    const m=surfaceMaterial(study.groups[s.group].tissue);
    const obj=specimenMesh(s,m,boxes[s.group],study.effects.filter(e=>e.group===s.group));
    scene.add(obj);
    return obj;
  });
  const overlayGroup=new Scene();
  scene.add(overlayGroup);
  const overlays=buildOverlays(overlayGroup,study);
  // Keep the reference lung envelope at its unmodified vertex positions as
  // the affected lobes retract. It has no independent anatomical thickness.
  const envelope:Mesh<Mesh['geometry'],MeshStandardMaterial>[]=[];
  if(id==='pneumothorax') {
    for(const surface of surfaces) {
      if(study.groups[surface.userData.group].tissue!=='lung')continue;
      const ghost=new Mesh(surface.geometry,new MeshStandardMaterial({
        vertexColors:true,color:0x9bddf2,metalness:0,roughness:.62,transparent:true,depthWrite:false
      }));
      ghost.renderOrder=4;
      scene.add(ghost);envelope.push(ghost);
    }
  }
  function project(on:boolean) {
    overlayGroup.traverse(child=>{
      if(!(child instanceof Mesh))return;
      const m=child.material;
      const original=child.userData.original??={
        order:child.renderOrder,depthTest:m.depthTest,depthWrite:m.depthWrite,transparent:m.transparent
      };
      m.depthTest=on?false:original.depthTest;
      m.depthWrite=on?false:original.depthWrite;
      m.transparent=on||original.transparent;
      child.renderOrder=on?10+original.order:original.order;
      m.needsUpdate=true;
    });
    renderSoon();
  }
  const plane=new Plane();
  let cut=0, selected=-1, isolate=false, phase=1, time=1.5;
  let frame=0, dirty=true, disposed=false, visible=true, width=0, height=0;
  let running=false,last=0,canResume=false;
  let progress:((value:number)=>void)|undefined;
  function style() {
    overlayGroup.visible=!isolate;
    for(const obj of surfaces) {
      const i=obj.userData.group;
      const m=obj.material;
      const opacity=study.groups[i].opacity??1;
      obj.visible=!isolate || selected===-1 || selected===i;
      m.opacity=selected===-1?opacity:selected===i?1:Math.min(.12,opacity*.32);
      m.transparent=m.opacity<.999;
      m.depthWrite=!m.transparent;
      // Avoid drawing both layers of a translucent closed surface on top of
      // one another. Retain two-sided views for the opaque cut sections.
      if(m.userData.side===undefined)m.userData.side=m.side;
      m.side=m.transparent?FrontSide:m.userData.side;
      obj.renderOrder=m.transparent?(m.opacity<.25?3:2):0;
      m.needsUpdate=true;
    }
    renderSoon();
  }
  function fit(index=-1,reset=false,overview=false) {
    const box=index<0?whole:boxes[index];
    const target=!overview&&index<0&&study.target?new Vector3(...study.target):box.getCenter(new Vector3());
    const dir=reset?axis:camera.position.clone().sub(controls.target).normalize();
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(dir,span*3);
    camera.lookAt(target);
    // Frame projected vertices instead of box corners for oblique long bones.
    const inv=camera.quaternion.clone().invert(), p=new Vector3();
    const aspect=width/height;
    let halfHeight=span*.002;
    function include(x:number,y:number,z:number){
      p.set(x,y,z).sub(target).applyQuaternion(inv);
      halfHeight=Math.max(halfHeight,Math.abs(p.y),Math.abs(p.x)/aspect);
    }
    for(const obj of surfaces) {
      if(index>=0 && index!==obj.userData.group)continue;
      const geo=obj.geometry;
      for(const attr of [geo.getAttribute('position'),geo.morphAttributes.position?.[0]]) {
        if(!attr)continue;
        const coords=attr.array;
        for(let i=0;i<coords.length;i+=3) include(coords[i],coords[i+1],coords[i+2]);
      }
    }
    if(index<0) for(const path of study.paths??[]) for(const pt of path.points) include(...pt);
    halfHeight*=(width<450?1.25:1.13)/(!overview&&index<0?study.zoom??1:1);
    camera.zoom=1;
    camera.top=halfHeight;camera.bottom=-halfHeight;
    camera.left=-halfHeight*aspect;camera.right=halfHeight*aspect;
    camera.updateProjectionMatrix();
    controls.update();
    renderSoon();
  }
  function size(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||(width===w&&height===h))return;
    const first=!width;
    width=w;height=h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75,Math.sqrt(1650000/(w*h))));
    renderer.setSize(w,h,false);
    fit(selected,first);
  }
  function renderSoon() {
    dirty=true;
    if(!disposed && visible && !frame)frame=requestAnimationFrame(render);
  }
  function render(now:number){
    frame=0;
    if(!visible||disposed||!width)return;
    const dt=last?Math.min((now-last)/1000,.08):0;
    if(running && dt<.03 && !dirty) {frame=requestAnimationFrame(render);return}
    dirty=false;last=now;
    if(running) {
      time+=dt;
      const t=(time%9)/9;
      const u=Math.min(1,Math.max(0,Math.min((t-.07)/.46,(1-t)/.17)));
      phase=u*u*(3-2*u);
      progress?.(phase);
    }
    if(cut>0) {
      const v=camera.getWorldDirection(new Vector3());
      const b=selected<0?whole:boxes[selected];
      const radius=b.getSize(new Vector3()).multiply(v);
      const extent=(Math.abs(radius.x)+Math.abs(radius.y)+Math.abs(radius.z))*.5;
      plane.setFromNormalAndCoplanarPoint(v,b.getCenter(new Vector3()).addScaledVector(v,(cut*2-1)*extent));
    }
    for(const obj of surfaces) {
      const w=obj.morphTargetInfluences;
      if(w?.length) {
        w[0]=phase;
        if(w.length>1)w[1]=phase*(.5-.5*Math.cos(time*2*Math.PI));
      }
    }
    for(const ghost of envelope) {
      ghost.visible=selected<0&&phase>.01;
      ghost.material.opacity=.19*phase;
    }
    overlays(phase,time);
    renderer.render(scene,camera);
    if(running)frame=requestAnimationFrame(render);
  }
  const pointer=new Vector2(), start=new Vector2();
  const ray=new Raycaster();
  let multiple=false;
  function press(e:PointerEvent) {
    multiple=!e.isPrimary;
    start.set(e.clientX,e.clientY);
  }
  function click(e:PointerEvent) {
    if(multiple || !e.isPrimary || e.button!==0 || start.distanceTo(pointer.set(e.clientX,e.clientY))>5)return;
    const rect=canvas.getBoundingClientRect();
    pointer.set((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height);
    ray.setFromCamera(pointer,camera);
    const hits=ray.intersectObjects(surfaces,false).filter(h=>h.object.visible&&(!cut||plane.distanceToPoint(h.point)>=0));
    const target=hits.find(h=>(h.object as typeof surfaces[number]).material.opacity>=.4)??hits[0];
    if(target)pick(target.object.userData.group);
  }
  function contextLost(e:Event){e.preventDefault();lost()}
  canvas.addEventListener('pointerdown',press);
  canvas.addEventListener('pointerup',click);
  canvas.addEventListener('webglcontextlost',contextLost);
  controls.addEventListener('change',renderSoon);
  const resize=new ResizeObserver(size);
  const view=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible){last=0;renderSoon()}
  });
  resize.observe(canvas);view.observe(canvas);
  style();size();
  return {
    project,
    overview(){fit(-1,false,true)},
    animate(on:boolean,update?:(phase:number)=>void) {
      running=on;last=0;
      if(on) {
        if(!canResume) {
          // Invert smoothstep so play continues from a scrubbed frame.
          const u=.5-Math.sin(Math.asin(1-2*phase)/3);
          time=phase===1?0:9*(.07+.46*u);
          canResume=true;
        }
        progress=update;
      }
      renderSoon();
    },
    seek(value:number){running=false;canResume=false;phase=value;time=1.5*phase;renderSoon()},
    select(index:number,alone:boolean){
      selected=index;isolate=alone;style();fit(index,index<0);
    },
    isolate(value:boolean){isolate=value;style()},
    section(value:number){cut=value;renderer.clippingPlanes=cut?[plane]:[];renderSoon()},
    zoom(factor:number){camera.zoom=Math.max(controls.minZoom,Math.min(controls.maxZoom,camera.zoom*factor));camera.updateProjectionMatrix();renderSoon()},
    pan(x:number,y:number) {
      const shift=new Vector3(x*camera.right,y*camera.top,0).applyQuaternion(camera.quaternion).multiplyScalar(.2/camera.zoom);
      controls.target.add(shift);camera.position.add(shift);controls.update();renderSoon();
    },
    dispose(){
      disposed=true;
      cancelAnimationFrame(frame);
      controls.dispose();resize.disconnect();view.disconnect();
      canvas.removeEventListener('pointerdown',press);
      canvas.removeEventListener('pointerup',click);
      canvas.removeEventListener('webglcontextlost',contextLost);
      const paints=new Set<Material>();
      scene.traverse(obj=>{
        if(obj instanceof Mesh) {obj.geometry.dispose();paints.add(obj.material)}
      });
      paints.forEach(p=>p.dispose());
      renderer.dispose();
      // Lose only a discarded canvas, never an active canvas reused by React.
      if(!canvas.isConnected)renderer.forceContextLoss();
    }
  };
}
export type Specimen=ReturnType<typeof createSpecimen>;
