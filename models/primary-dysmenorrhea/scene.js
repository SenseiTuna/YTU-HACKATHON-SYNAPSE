import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {makePelvis} from './pelvis.js';
import {makeUterus,section} from './uterus.js';
import {makeMuscle} from './muscle.js';
import {V,PI,lit,sin,smooth,curve} from './surfaces.js';

// An independent testimonial pictogram, kept outside the cut and facing
// the viewer. Nothing attached to the organ represents pain intensity.
function reportSymbol() {
  const label=new T.Group();
  label.name='Reported location';
  const ink=new T.MeshBasicMaterial({color:0xb5d7dc});
  const warm=new T.MeshBasicMaterial({color:0xffb475});
  function stroke(points,r,mat=ink) {
    label.add(new T.Mesh(new T.TubeGeometry(curve(points),points.length*5,r,8),mat));
  }
  const shape=new T.Shape();
  shape.moveTo(-.67,.04);
  shape.bezierCurveTo(-.67,.99,.67,.99,.67,.04);
  shape.bezierCurveTo(.67,-.33,.5,-.54,.278,-.64);
  shape.lineTo(.405,-.9);
  shape.lineTo(.026,-.694);
  shape.bezierCurveTo(-.32,-.69,-.67,-.49,-.67,.04);
  const ground=new T.Mesh(new T.ShapeGeometry(shape,48),new T.MeshBasicMaterial({color:0x122534}));
  ground.position.z=-.08;
  label.add(ground);
  stroke(shape.getPoints(30).map(p=>[p.x,p.y]),.019);
  const head=new T.Mesh(new T.SphereGeometry(.117,24,16),ink);
  head.position.set(0,.462,0);
  head.scale.y=1.17;
  label.add(head);
  for(const side of [-1,1]){
    const mirror=path=>path.map(([x,y])=>[side*x,y]);
    stroke(mirror([[.21,-.504],[.196,-.291],[.183,-.058],[.22,.137]]),.021);
    stroke(mirror([[0,.28],[.24,.24],[.335,.058],[.352,-.178],[.247,-.25],[.086,-.283]]),.033);
    stroke(mirror([[.443,-.07],[.52,-.147],[.447,-.197],[.512,-.267]]),.018,warm);
  }
  const site=new T.Mesh(new T.TorusGeometry(.111,.027,10,40),warm);
  site.position.set(0,-.232,.04);
  label.add(site);
  return label;
}

function makeSpecimen(variant) {
  const group=new T.Group(),model=new T.Group();
  const pelvis=makePelvis(),uterus=makeUterus(variant),micro=makeMuscle(variant);
  group.add(model);
  model.add(...pelvis,uterus.group);
  const region=reportSymbol();
  group.add(region);
  const targets={...Object.fromEntries(Object.keys(uterus.targets).map(k=>[k,new V()])),pelvis:new V()};
  const pg=new T.InstancedMesh(new T.TorusGeometry(.041,.013,7,16),
    new T.MeshBasicMaterial({color:0xffdb66}),variant?8:3);
  pg.frustumCulled=false;
  pg.name='Prostaglandin symbols';
  uterus.group.add(pg);
  const temp=new T.Object3D();
  function update({view}) {
    const {magnify,report,t,yaw}=view;
    uterus.update(view);
    pelvis[2].material.uniforms.opacity.value=view.glass;
    const size=1+.48*magnify-.16*report;
    model.scale.setScalar(size);
    model.position.set(.33*magnify-.74*report,-.71*magnify,0);
    // Keep the two sagittal sections registered even when only the case
    // carries the separate pain report.
    region.visible=Boolean(variant&&report>0);
    region.position.set(2.27,.047,1.53).applyAxisAngle(new V(0,1,0),-yaw);
    region.rotation.y=-yaw;
    const sizeOfReport=smooth(report,.46,1);
    region.scale.set(-sizeOfReport,sizeOfReport,sizeOfReport);
    const amount=smooth(t,.195,.235)*(1-smooth(t,.395,.446));
    pg.visible=amount>0;
    if(pg.visible){
      for(let i=0;i<pg.count;i++){
        const a=(t*7+i*.382)%1;
        temp.position.copy(uterus.here(.45+.31*i/pg.count,-1,.16+.58*a,.142));
        temp.scale.setScalar(amount*sin(PI*a));
        temp.updateMatrix();
        pg.setMatrixAt(i,temp.matrix);
      }
      pg.instanceMatrix.needsUpdate=true;
    }
    for(const key in uterus.targets)
      targets[key].copy(uterus.targets[key]).multiplyScalar(size).add(model.position);
    targets.pelvis.copy(section(.36,1,.36));
  }
  const macro={group,targets,update};
  return {variant,macro,scene:lit(group),micro,cells:lit(micro.group)};
}

function pick(x,y,height,panels) {
  for(const panel of panels){
    const {x:l,y:b,sw,sh,camera,sample}=panel;
    const px=(x-l)/sw,py=(height-y-b)/sh;
    if(px<0||px>1||py<0||py>1)continue;
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(2*px-1,2*py-1),camera);
    const hit=ray.intersectObject(sample.macro.group,true).find(h=>h.object.userData.key);
    if(hit){
      const {key,level}=hit.object.userData;
      if((key==='endometrium'||key==='myometrium')&&level[hit.face.a]<.3)return 'uterus';
      return key;
    }
  }
}

export function createViewer(canvas) {
  const specimens=[makeSpecimen(0),makeSpecimen(1)];
  return createPairViewer(canvas,{
    specimens,pick,
    showRing:v=>v.t>.405&&v.t<.49,
    showMarker:v=>v.focus!=='report'&&v.focus!=='pelvis'&&(v.reveal===1||v.reveal===0&&v.t<.405),
    point:(v,s)=>s.micro.targets[v.focus]??s.micro.targets.vessel,
  });
}
