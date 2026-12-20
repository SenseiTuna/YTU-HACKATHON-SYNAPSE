import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {V,ink,mesh,oval,cord,buildLabyrinth,posterior,centrelines} from './labyrinth.js';
import {sensor,closeup,maculaWindow} from './ampulla.js';
import {headAt,down,nose,arc,neck,grainAt} from './motion.js';

// Orient the gravity vector vertically in the image before applying yaw.
const cameraBasis=new T.Quaternion().setFromAxisAngle(V(0,1,0),-.628)
  .multiply(new T.Quaternion().setFromUnitVectors(down,V(0,-1,0)));
const up=down.clone().negate(), back=nose.clone().negate();
const skull=new T.Quaternion().setFromRotationMatrix(
  new T.Matrix4().makeBasis(back,up,back.clone().cross(up)));
const toWorld=(q,v)=>v.clone().applyQuaternion(q);
const samples=centrelines.flatMap(fn=>Array.from({length:61},(_,i)=>fn(i/60)));
samples.push(V(-.58,-.62,.69),V(-.27,-.84,-.44),V(-.76,-.715,-.94));

// The small head is a direction key. The arrow belongs to the gravity
// frame and is not a child of either moving head or labyrinth.
function directionKey(parent){
  const rig=new T.Group(),mount=new T.Group(),head=new T.Group();
  parent.add(rig);
  rig.add(mount);mount.add(head);
  head.quaternion.copy(skull);
  const profile=[[-.092,-.364],[-.309,-.352],[-.403,-.323],[-.401,-.246],
    [-.428,-.214],[-.399,-.171],[-.412,-.132],[-.52,-.102],[-.403,.076],[-.422,.208],
    [-.345,.43],[-.132,.558],[.156,.534],[.362,.402],[.439,.13],[.36,-.096],
    [.26,-.257],[.246,-.499],[-.055,-.5],[-.092,-.364]];
  const fill=new T.Shape(profile.map(p=>new T.Vector2(...p)));
  const shape=mesh(head,new T.ShapeGeometry(fill),ink(0x17384b));
  shape.position.z=-.022;
  cord(head,profile,.014,ink(0xabcede),100);
  cord(head,[[-.351,.105],[-.29,.127],[-.229,.107]],.013,ink(0xabcede));
  cord(head,[[.068,-.121],[.164,.047],[.118,.121],[.008,.099],[.003,.024]],.018,ink(0xa4cedc));
  oval(head,V(.058,.014,.038),[.041,.041,.041],ink(0xffd373));
  const pin=ink(0x8cfadf);
  cord(head,[[.058,.15,.01],[.058,.698,.01]],.011,pin);
  mesh(head,new T.ConeGeometry(.043,.116,16),pin).position.set(.058,.71,.01);
  const gravity=new T.Group();
  rig.add(gravity);
  const gold=ink(0xffcc82);
  mesh(gravity,new T.CylinderGeometry(.022,.022,.875,14),gold).position.y=.062;
  mesh(gravity,new T.ConeGeometry(.095,.216,20),gold).position.y=.463;
  return {rig,head:mount,gravity};
}

export function specimen(affected,aspect){
  const scene=new T.Scene(),group=new T.Group(),ear=new T.Group(),targets={};
  const opacity={value:.4};
  const model=buildLabyrinth(ear,affected,opacity);
  const bulb=sensor(ear), enlargement=closeup(group,opacity), key=directionKey(group);
  const patchView=maculaWindow(group,affected,opacity);
  const light=new T.DirectionalLight(0xfff1d3,2.35);
  light.position.set(-3,5,6);
  scene.add(group,light,new T.HemisphereLight(0xe8f9ff,0x92bdff,1.68));
  group.add(ear);
  const line=mesh(group,new T.CylinderGeometry(.008,.008,1,6),ink(0x9cd3d5));
  const ring=mesh(group,new T.RingGeometry(.365,.387,64),ink(0xaffeee),'ampulla');
  const macro={group,targets,update({view:v}){
    const {t,theta,pressure,flow,travel,baseline,common,zoom,yaw}=v;
    const response=baseline+(affected?pressure:0);
    const fluid=baseline+(affected?flow:0);
    const shift=common+(affected?travel:0);
    model.move(v,fluid,shift);
    const dome=bulb.update(response);
    const spot=enlargement.update(response,fluid,shift);
    opacity.value=v.glass;
    const ratio=aspect(v),h=Math.max(4.6,6.08/ratio),w=h*ratio;
    const q=headAt(t),basis=cameraBasis.clone().multiply(q);
    const box=new T.Box3().setFromPoints(samples.map(s=>toWorld(basis,s)));
    const size=box.getSize(V());
    const s=Math.min(h*.88/(size.y+.45),w*.716/(size.x+.42))*(.89+.11*v.approachEar);
    ear.quaternion.copy(basis);
    ear.scale.setScalar(s);
    ear.position.copy(box.getCenter(V())).multiplyScalar(-s).add(V(.113*w,0,0));
    ear.updateMatrix();
    const local=p=>p.clone().applyMatrix4(ear.matrix);
    // Position the inset in a clear part of each panel. Undo the shared
    // viewer's pan and zoom only for its mount, not its orientation.
    const yawQ=new T.Quaternion().setFromAxisAngle(V(0,1,0),yaw);
    const inverse=yawQ.clone().invert();
    const anchor=(x,y,z)=>V((x-(v.panX||0))*w/zoom,(y-v.pan)*h/zoom,z).applyQuaternion(inverse);
    const scale=Math.min(.165*w,.234*h)/zoom;
    key.rig.position.copy(anchor(-.310,.235,3.2));
    key.rig.scale.setScalar(scale);
    key.head.quaternion.copy(basis);
    key.gravity.position.copy(V(-.83,0,0).applyQuaternion(inverse));
    key.gravity.quaternion.setFromUnitVectors(V(0,1,0),toWorld(inverse,V(0,-1,0)));
    const factor=v.macula+v.inside;
    const lens=v.macula?patchView:enlargement.lens;
    patchView.visible=v.macula>.001;
    enlargement.lens.visible=v.inside>.001;
    const radius=Math.min(.154*w,.226*h)*factor/zoom;
    lens.scale.setScalar(radius/.58);
    lens.position.copy(anchor(-.324,-.185,3.3));
    const d=V(1,0,0).applyAxisAngle(V(0,0,1),v.macula?-.12:neck).applyQuaternion(basis).applyQuaternion(yawQ);
    lens.quaternion.copy(inverse).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),Math.atan2(d.y,d.x)));
    lens.updateMatrix();
    const amp=local(arc(neck));
    targets.utricle=local(model.patch.position);
    const source=v.macula?targets.utricle:amp;
    ring.visible=factor>.005;
    ring.position.copy(source);
    ring.quaternion.copy(inverse);
    ring.scale.setScalar(factor*s);
    line.visible=lens.visible;
    if(line.visible){
      const delta=source.clone().sub(lens.position);
      const length=Math.hypot(...delta.clone().applyQuaternion(yawQ).toArray().slice(0,2));
      const a=radius/length,b=1-.377*s/length;
      line.visible=b>a;
      line.position.copy(lens.position).addScaledVector(delta,(a+b)/2);
      line.scale.y=delta.length()*(b-a);
      line.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());
    }
    targets.posterior=local(posterior(.58));
    targets.otoconia=affected?local(grainAt(6,theta)):targets.utricle;
    targets.endolymph=local(arc(theta+.48));
    targets.ampulla=amp;
    targets.cupula=enlargement.lens.visible?spot.applyMatrix4(lens.matrix):local(dome.applyQuaternion(bulb.group.quaternion).add(arc(neck)));
    targets.recovery=targets.cupula;
    macro.state={ear,key,lens,model,fluid,response};
  }};
  return {scene,macro,micro:{group:new T.Group()}};
}

function pick(x,y,height,panels) {
  for(const p of panels){
    const u=(x-p.x)/p.sw,v=(height-y-p.y)/p.sh;
    if(u<0||u>1||v<0||v>1)continue;
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(2*u-1,2*v-1),p.camera);
    const hit=ray.intersectObject(p.sample.macro.group,true).filter(({object})=>{
      for(let a=object;a;a=a.parent)if(!a.visible)return false;
      return object.userData.part;
    });
    const first=hit.find(h=>['cupula','otoconia'].includes(h.object.userData.part))??hit[0];
    return first?.object.userData.part;
  }
}

export function createViewer(canvas){
  const aspect=v=>canvas.clientWidth/canvas.clientHeight*(v.mode!=='pair'?1:matchMedia('(max-width:600px)').matches?2:.5);
  return createPairViewer(canvas,{
    specimens:[specimen(false,aspect),specimen(true,aspect)],pick,
    showRing:()=>false,showMarker:v=>v.labels&&v.focus!=='recovery'
  });
}
