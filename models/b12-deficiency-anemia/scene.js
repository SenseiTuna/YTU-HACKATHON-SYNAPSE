import * as T from 'three';
import {createPairViewer} from '../comparison/scene.js';
import {trabecularGeometry} from '../../src/models/osteoporosis/trabeculae.ts';
import {makeDigestion} from './digestion.js';
import {makeCells} from './cells.js';

// The zoom starts in an intertrabecular space. This section reuses the
// healthy vertebral lattice at a lower sampling resolution on both sides.
export function makeMarrowSection() {
  const group=new T.Group();
  const lattice=new T.Mesh(trabecularGeometry(false,42),
    new T.MeshStandardMaterial({vertexColors:true,roughness:.83}));
  lattice.position.x=.68;
  const bed=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.MeshStandardMaterial({roughness:.62}),210);
  const transform=new T.Matrix4();
  const centers=[];
  for(let i=0;i<bed.count;i++) {
    const a=i*2.39996,r=Math.sqrt(i/bed.count);
    const x=.652*r*Math.cos(a),y=.538*r*Math.sin(a);
    const z=.09+.04*Math.sin(49*i);
    const d=.066+.016*Math.sin(i*17);
    transform.makeScale(d,d,.084).setPosition(x,y,z);
    bed.setMatrixAt(i,transform);
    centers.push(new T.Vector3(x,y,z+.084));
  }
  group.add(lattice,bed);
  group.scale.setScalar(2.84);
  // Choose a visible patch of marrow close to the centre of the section.
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,-1));
  lattice.updateMatrixWorld();
  const target=centers.find(p=>{
    ray.ray.origin.copy(p).setZ(1);
    ray.far=1-p.z;
    return !ray.intersectObject(lattice).length;
  })??centers[0];
  function update(mono) {
    bed.material.color.setHex(mono?0x848484:0xc34e62);
    lattice.material.color.setHex(mono?0xe1e1e1:0xe6dbbb);
  }
  return {group,point:target.clone().multiplyScalar(group.scale.x),update};
}

function litScene(object) {
  const scene=new T.Scene();
  const key=new T.DirectionalLight(0xffffff,2.2);
  key.position.set(-4,6,9);
  const rim=new T.DirectionalLight(0xffffff,1);
  rim.position.set(4,1,-4);
  scene.add(object,new T.HemisphereLight(0xffffff,0xbababa,1.4),key,rim);
  return scene;
}

export function createViewer(canvas) {
  const section=makeMarrowSection();
  const specimens=[0,1].map(variant=>{
    const gut=makeDigestion(variant);
    const blood=makeCells(variant);
    const outer=new T.Group();
    // A cut to a separate bone specimen precedes the microscope aperture.
    // Never zoom from the intestinal wall into a marrow cell.
    const bone=section.group.clone();
    outer.add(gut.group,bone);
    const macro={
      group:outer,targets:{...gut.targets,marrow:section.point},
      update({view}) {
        bone.visible=view.bone;
        gut.group.visible=!view.bone;
        if(view.bone)section.update(view.mono);
        else gut.update(view);
      },
    };
    const inner=new T.Group();
    inner.add(blood.marrow,blood.smear);
    const micro={
      group:inner,targets:blood.targets,
      update(view) {
        blood.marrow.visible=view.chapter<3;
        blood.smear.visible=view.chapter===3;
        blood.update(view);
      },
    };
    return {variant,macro,scene:litScene(outer),micro,cells:litScene(inner)};
  });
  return createPairViewer(canvas,{
    specimens,
    showRing:v=>v.bone,
    showMarker:v=>v.reveal===1,
    point:(v,s)=>s.micro.targets[v.focus]??s.micro.targets.erythroblast,
  });
}
