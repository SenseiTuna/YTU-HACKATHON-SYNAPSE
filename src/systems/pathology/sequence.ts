import {
  BufferGeometry, DirectionalLight, Group, HemisphereLight, InstancedMesh, Material,
  Mesh, OrthographicCamera, Scene, Texture, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { surfaceMaterial } from './surface.ts';
import type { Surface } from './load.ts';
import { skinRegion } from './skinRegion.ts';
import type { Study, XYZ } from './types.ts';
import type { Mechanism } from './mechanisms/types.ts';

function free(root:Group, parts:Mesh[]) {
  const geometries=new Set<BufferGeometry>(),materials=new Set<Material>(),textures=new Set<Texture>();
  const collect=(obj:Mesh)=>{
    geometries.add(obj.geometry);
    for(const m of Array.isArray(obj.material)?obj.material:[obj.material])materials.add(m);
  };
  root.traverse(obj=>{
    if(obj instanceof InstancedMesh)obj.dispose();
    if('geometry' in obj&&'material' in obj)collect(obj as Mesh);
  });
  parts.forEach(collect);
  for(const m of materials) {
    for(const field of Object.values(m))if(field instanceof Texture)textures.add(field);
    m.dispose();
  }
  textures.forEach(map=>map.dispose());
  geometries.forEach(g=>g.dispose());
}

// A detail scene can use the same source triangles as its anatomical context,
// or a separate scale for structures smaller than the reference resolution.
export function createSequence(canvas:HTMLCanvasElement, model:Mechanism, study:Study, data:Surface[],
  notify:(t:number)=>void, lost:()=>void, pin?:HTMLElement|null) {
  const root=new Group(), scene=new Scene();
  const parts=data.map(({id,group,geometry})=>{
    const tissue=study.groups[group];
    if(tissue.skinRegion)skinRegion(geometry,tissue.skinRegion);
    geometry.setAttribute('restPosition',geometry.getAttribute('position'));
    const material=surfaceMaterial(tissue.tissue);
    material.vertexColors=false;
    const mesh=new Mesh(geometry,material);
    mesh.name=id;
    return mesh;
  });
  const originals=parts.map(p=>p.material);
  let pose:(progress:number)=>void;
  try{
    pose=model.build(root,new Map(parts.map(p=>[p.name,p])));
    pose(0);
  } catch(e){
    free(root,parts);
    throw e;
  } finally {
    originals.forEach((m,i)=>{if(m!==parts[i].material)m.dispose()});
  }
  scene.add(root);
  const span=Math.hypot(...model.size);
  const home=new Vector3(...model.center);
  const axis=new Vector3(...model.eye).normalize();
  const camera=new OrthographicCamera(-1,1,1,-1,span*.0005,span*16);
  if(Math.abs(axis.y)>.98)camera.up.set(0,0,axis.y>0?-1:1);
  scene.add(camera);
  camera.add(new HemisphereLight(0xfff7f4,0xc6b0b2,1.04));
  for(const [color,intensity,x,y,z] of [[0xfff0df,2.22,-3,5,5],[0xcbe3ff,.82,4,-1,3],[0xe0f5ff,1.46,3,2,-4]]) {
    const light=new DirectionalLight(color,intensity);
    light.position.set(x,y,z);
    camera.add(light,light.target);
  }
  const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  const controls=new OrbitControls(camera,canvas);
  controls.zoomSpeed=.8;
  controls.minZoom=.5;controls.maxZoom=14;controls.screenSpacePanning=true;
  let w=0,h=0,frame=0,started=false,disposed=false,playing=false,rate=1;
  let value=0, previous=0, dirty=true, target:XYZ|undefined;
  const cursor=new Vector3();
  function invalidate(){
    dirty=true;
    if(!disposed&&!frame)frame=requestAnimationFrame(draw);
  }
  function fit(reset:boolean) {
    const dir=reset?axis:camera.position.clone().sub(controls.target).normalize();
    controls.target.copy(home);
    camera.position.copy(home).addScaledVector(dir,span*3);
    if(reset)camera.zoom=1;
    camera.lookAt(home);controls.update();
    invalidate();
  }
  function resize(){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height||(width===w&&height===h))return;
    w=width;h=height;
    const aspect=w/h;
    const half=Math.max(model.size[1],model.size[0]/aspect)*(w<=450?.594:.55);
    camera.left=-half*aspect;camera.right=half*aspect;
    camera.top=half;camera.bottom=-half;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8,Math.sqrt(1700000/(w*h))));
    renderer.setSize(w,h,false);
    invalidate();
  }
  function draw(now:number) {
    frame=0;
    if(disposed||!w)return;
    const delta=previous?Math.min(100,now-previous):0;
    if(playing&&previous&&delta<30&&!dirty){frame=requestAnimationFrame(draw);return}
    previous=now;dirty=false;
    if(playing&&started&&delta>0) {
      value=Math.min(1,value+delta*rate/(model.steps.length*3500));
      if(value===1)playing=false;
      pose(value);
      notify(value);
    }
    renderer.render(scene,camera);
    if(pin) {
      if(target) {
        cursor.set(...target).project(camera);
        pin.hidden=Math.abs(cursor.x)>.97||Math.abs(cursor.y)>.97||Math.abs(cursor.z)>1;
        pin.style.left=((cursor.x+1)*50)+'%';
        pin.style.top=((1-cursor.y)*50)+'%';
      } else pin.hidden=true;
    }
    if(playing&&started&&!frame)frame=requestAnimationFrame(draw);
  }
  function set(t:number) {value=Math.min(1,Math.max(0,t));pose(value);previous=0;notify(value);invalidate()}
  function zoom(factor:number) {
    camera.zoom=Math.min(controls.maxZoom,Math.max(controls.minZoom,camera.zoom*factor));
    camera.updateProjectionMatrix();invalidate();
  }
  function move(shift:Vector3){controls.target.add(shift);camera.position.add(shift);controls.update();invalidate()}
  function contextLost(e:Event){e.preventDefault();lost()}
  const observer=new ResizeObserver(resize);
  const intersection=new IntersectionObserver(([entry])=>{
    // Defer autoplay until the model enters the viewport. Once started,
    // a single pass must finish even when the reader scrolls to the caption.
    if(!entry.isIntersecting)return;
    started=true;previous=0;intersection.disconnect();invalidate();
  });
  observer.observe(canvas);intersection.observe(canvas);
  canvas.addEventListener('webglcontextlost',contextLost);
  controls.addEventListener('change',invalidate);
  resize();fit(true);
  return {
    zoom,
    reset(){fit(true);camera.updateProjectionMatrix()},
    pan(x:number,y:number){move(new Vector3(x*camera.right,y*camera.top,0).applyQuaternion(camera.quaternion).multiplyScalar(.2/camera.zoom))},
    point(at?:XYZ){target=at;invalidate()},
    center(at:XYZ){
      move(new Vector3(...at).sub(controls.target));
      zoom(1.85/camera.zoom);
    },
    seek(t:number){playing=false;set(t)},
    animate(on:boolean,automatic=false){
      if(!automatic){started=true;intersection.disconnect()}
      if(on&&value===1)set(0);
      previous=0;playing=on;invalidate();
    },
    speed(n:number){rate=n},
    dispose(){
      disposed=true;cancelAnimationFrame(frame);
      observer.disconnect();intersection.disconnect();
      controls.removeEventListener('change',invalidate);
      controls.dispose();
      canvas.removeEventListener('webglcontextlost',contextLost);
      free(root,parts);renderer.dispose();
      if(!canvas.isConnected)renderer.forceContextLoss();
    }
  };
}
export type SequenceEngine=ReturnType<typeof createSequence>;
