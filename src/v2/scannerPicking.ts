import { DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, OrthographicCamera, Raycaster, Vector2, Vector3 } from 'three';
import { type AnatomySurface, BODY_HEART_SCALE, BODY_HEART_CENTER, type Point } from '../anatomy/geometry';
import { organPieces } from './organGeometry';
import type { OrganId } from './organCatalog';

export interface BodyCameraSettings {
  angle: number; zoom: number; focused: boolean; focus: Point;
  framing?: readonly [width: number, height: number];
  verticalPan?: number;
}

export function positionBodyCamera(camera: OrthographicCamera, width: number, height: number, settings: BodyCameraSettings) {
  const aspect = width / Math.max(1,height);
  const [widthToFrame,heightToFrame] = settings.framing ?? [3,3.6];
  const span = (settings.focused ? Math.max(heightToFrame,widthToFrame/aspect) : Math.max(12.75,11.3/aspect)) / settings.zoom;
  const center = settings.focused ? settings.focus : [0,-2.25,0];
  const radians = MathUtils.degToRad(settings.angle);
  const x=center[0]*Math.cos(radians)+center[2]*Math.sin(radians);
  const z=center[2]*Math.cos(radians)-center[0]*Math.sin(radians);
  camera.left=-span*aspect/2; camera.right=-camera.left;
  camera.top=span/2; camera.bottom=-camera.top;
  camera.position.set(x,center[1]+(settings.focused ? .8 : 3.1),z+19);
  camera.lookAt(x,center[1],z);
  const pan = (settings.verticalPan ?? 0) * span * settings.zoom;
  camera.position.addScaledVector(new Vector3(0, 1, 0).applyQuaternion(camera.quaternion), pan);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

export function canvasProjection(width:number, height:number, settings:BodyCameraSettings) {
  const camera = new OrthographicCamera(-1,1,1,-1,.1,75);
  positionBodyCamera(camera,width,height,settings);
  const axis=new Vector3(0,1,0);
  const v=new Vector3();
  const radians=MathUtils.degToRad(settings.angle);
  return {
    unit: height/(camera.top-camera.bottom),
    project: (x:number,y:number,z:number):Point=>{
      v.set(x,y,z).applyAxisAngle(axis,radians);
      const depth=v.z;
      v.project(camera);
      return [(v.x+1)*width/2,(1-v.y)*height/2,depth];
    },
  };
}

// CPU picking uses the same indexed triangles in WebGL and Canvas2D. Only the organ meshes participate.
export function makePickGroup(heart: AnatomySurface[]) {
  const group=new Group();
  const material=new MeshBasicMaterial({side:DoubleSide});
  for(const {id,geometry} of organPieces){
    const mesh=new Mesh(geometry,material);
    mesh.userData.organ=id;
    group.add(mesh);
  }
  for(const {geometry} of heart){
    const mesh=new Mesh(geometry,material);
    mesh.userData.organ='heart';
    mesh.scale.setScalar(BODY_HEART_SCALE);
    mesh.position.set(...BODY_HEART_CENTER);
    group.add(mesh);
  }
  return group;
}

export function pickOrgan(group: Group, camera: OrthographicCamera, x:number, y:number, visible?:readonly OrganId[]):OrganId|undefined {
  const ray = new Raycaster();
  ray.setFromCamera(new Vector2(x,y),camera);
  group.updateMatrixWorld(true);
  const meshes = visible ? group.children.filter(mesh=>visible.includes(mesh.userData.organ as OrganId)) : group.children;
  return ray.intersectObjects(meshes,false)[0]?.object.userData.organ as OrganId | undefined;
}

export function watchOrganGesture(canvas:HTMLCanvasElement, pick:(x:number,y:number)=>OrganId|undefined, select:(id:OrganId)=>void, hover:(id?:OrganId)=>void){
  let press:{ pointer:number; x:number; y:number }|undefined;
  const clearHover=()=>hover();
  const organAt=(e:PointerEvent)=>{
    const rect=canvas.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width, y=(e.clientY-rect.top)/rect.height;
    if(x<0||x>1||y<0||y>1)return;
    return pick(2*x-1,1-2*y);
  };
  const hoverAt=(e:PointerEvent)=>{
    if(e.pointerType!=='touch' && e.buttons===0)hover(organAt(e));
  };
  const down=(e:PointerEvent)=>{
    clearHover();
    if(e.isPrimary && e.button===0)press={pointer:e.pointerId,x:e.clientX,y:e.clientY};
    else press=undefined;
  };
  const move=(e:PointerEvent)=>{
    if(press?.pointer===e.pointerId && Math.hypot(e.clientX-press.x,e.clientY-press.y)>6)press=undefined;
  };
  const cancel=()=>{press=undefined;};
  const up=(e:PointerEvent)=>{
    if(press?.pointer!==e.pointerId)return;
    move(e);
    if(!press)return;
    press=undefined;
    const organ=organAt(e);
    if(organ)select(organ);
  };
  canvas.addEventListener('pointerdown',down);
  canvas.addEventListener('pointermove',hoverAt);
  canvas.addEventListener('pointerleave',clearHover);
  window.addEventListener('pointermove',move,true);
  window.addEventListener('pointerup',up,true);
  window.addEventListener('pointercancel',cancel,true);
  window.addEventListener('blur',cancel);
  canvas.dataset.organPicking='ready';
  return ()=>{
    delete canvas.dataset.organPicking;
    canvas.removeEventListener('pointerdown',down);
    canvas.removeEventListener('pointermove',hoverAt);
    canvas.removeEventListener('pointerleave',clearHover);
    window.removeEventListener('pointermove',move,true); window.removeEventListener('pointerup',up,true);
    window.removeEventListener('pointercancel',cancel,true); window.removeEventListener('blur',cancel);
  };
}
