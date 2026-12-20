import {test} from 'node:test';
import assert from 'node:assert/strict';
import {InstancedMesh, Mesh, Raycaster, Vector3, type Group} from 'three';
import {makeNose} from '../models/allergic-rhinitis/nose.js';
import {makeMucosa} from '../models/allergic-rhinitis/mucosa.js';
import {en, tr, frameAt, positions} from '../models/allergic-rhinitis/narrative.js';
import {makeArm} from '../models/secondary-lymphedema/arm.js';

// Use deformed world-space vertices, not geometry.boundingBox (which can
// include both morph endpoints, even when the animation is at rest).
function surfaces(group:Group,name:string) {
  group.updateMatrixWorld(true);
  const meshes=group.getObjectsByProperty('name',name);
  assert.ok(meshes.length,name);
  return meshes.map(mesh=>{
    assert.ok(mesh instanceof Mesh);
    const p=new Vector3();
    const xyz=new Float32Array(3*mesh.geometry.attributes.position.count);
    for(let i=0;i<xyz.length/3;i++)mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).toArray(xyz,3*i);
    return xyz;
  });
}

function instances(group:Group,name:string) {
  const mesh=group.getObjectByName(name);
  assert.ok(mesh instanceof InstancedMesh,name);
  const matrices=mesh.instanceMatrix.array.slice();
  assert.ok(matrices.every(Number.isFinite),name);
  return matrices;
}

function front(group:Group,name:string,point:Vector3) {
  group.updateMatrixWorld(true);
  const ray=new Raycaster(point.clone().setZ(5),new Vector3(0,0,-1));
  const hit=ray.intersectObjects(group.getObjectsByProperty('name',name))[0];
  assert.ok(hit,name);
  return hit.point.z;
}

test('rhinitis advances from exposure to secretion in order and keeps each focus in its specimen',()=>{
  const nose=makeNose(1),cell=makeMucosa(1);
  for(const [focus,t] of Object.entries(positions)){
    const f=frameAt(t);
    assert.equal(f.focus,focus);
    const target=(f.reveal===1?cell:nose).targets[focus];
    assert.ok(target instanceof Vector3 && target.toArray().every(Number.isFinite));
    for(const labels of [en.labels,tr.labels])assert.ok(labels[focus]?.[2]);
  }
  for(let i=0;i<=1000;i++){
    const f=frameAt(i/1000);
    const progress=[1,f.exposure,f.contact,f.release,f.leak,f.swelling,f.wetness,0];
    assert.ok(progress.every((value,k)=>!k || value<=progress[k-1]));
    if(f.reveal<1)assert.ok(nose.targets[f.depot]);
    if(f.contact>0 && f.leak<1)assert.equal(f.reveal,1);
  }
  assert.equal(frameAt(1).wetness,1);
  assert.equal(frameAt(1).reveal,0);
});

test('both inferior nasal passages narrow by mucosal swelling around fixed bony scrolls',()=>{
  const [control,patient]=[0,1].map(makeNose);
  const bone=surfaces(control.group,'Inferior concha');
  const septum=surfaces(control.group,'Septum nasi');
  const lining=(group:Group)=>surfaces(group,'Inferior mucosa');
  const start=lining(control.group);
  const clearance=(xyz:Float32Array)=>{
    let closest=Infinity;
    for(let i=0;i<xyz.length;i+=3)closest=Math.min(closest,Math.abs(xyz[i]));
    return closest;
  };
  assert.equal(start.length,2);
  assert.deepEqual(lining(patient.group),start);
  let previous=start.map(clearance);
  for(const swelling of [.25,.50,.75,1]){
    patient.update({swelling});
    const next=lining(patient.group).map(clearance);
    for(const [i,value] of next.entries())assert.ok(value>0 && value<previous[i]);
    previous=next;
    front(patient.group,'Inferior mucosa',patient.targets.mucosa);
    assert.deepEqual(surfaces(patient.group,'Inferior concha'),bone);
    assert.deepEqual(surfaces(patient.group,'Septum nasi'),septum);
  }
  for(const specimen of [control,patient]){
    specimen.update(frameAt(1));
    const drops=specimen.group.getObjectsByProperty('name','Serous secretion');
    assert.ok(drops.length && drops.every(d=>d.visible===(specimen===patient)));
  }
  assert.deepEqual(lining(control.group),start);
  assert.ok(patient.targets.mucosa.x<control.targets.mucosa.x);
  patient.update(frameAt(0));
  assert.deepEqual(lining(patient.group),start);
  assert.deepEqual(patient.targets.mucosa,control.targets.mucosa);
});

test('only pre-sensitised tissue releases mediators, then leaks fluid with erythrocytes retained',()=>{
  const [control,patient]=[0,1].map(makeMucosa);
  for(const specimen of [control,patient]){
    const active=specimen===patient;
    const get=(name:string)=>specimen.group.getObjectByName(name);
    const pollen=surfaces(specimen.group,'Pollen');
    const red=surfaces(specimen.group,'Erythrocyte');
    const granules=()=>instances(specimen.group,'Mast cell granules');
    const initial=granules();
    const opening=()=>get('Postcapillary venule').material.uniforms.opening.value;
    assert.equal(get('Pollen-specific IgE').visible,active);
    specimen.update(frameAt(positions.ige));
    assert.deepEqual(granules(),initial);
    assert.equal(get('Soluble pollen allergen').scale.x>.5,active);
    specimen.update(frameAt(.46));
    assert.equal(opening(),0);
    assert.equal(get('Interstitial fluid').visible,false);
    const inMotion=(name:string)=>instances(specimen.group,name).some((v,i)=>i%16===0 && Math.abs(v)>.01);
    assert.equal(inMotion('Released mediators'),active);
    assert.equal(inMotion('Plasma flux'),false);
    specimen.update(frameAt(.568));
    assert.equal(inMotion('Plasma flux'),active);
    specimen.update(frameAt(positions.vessel));
    assert.equal(opening()>0,active);
    assert.equal(get('Interstitial fluid').visible,active);
    assert.deepEqual(surfaces(specimen.group,'Erythrocyte'),red);
    assert.deepEqual(surfaces(specimen.group,'Pollen'),pollen);
    if(active)assert.notDeepEqual(granules(),initial);
    else assert.deepEqual(granules(),initial);
    specimen.update(frameAt(0));
    assert.deepEqual(granules(),initial);
    assert.equal(opening(),0);
    assert.equal(get('Interstitial fluid').visible,false);
  }
});

test('axillary interruption spares the vein and some collectors while hand and forearm swell',()=>{
  const [control,patient]=[0,1].map(makeArm);
  const skin='Skin and subcutaneous tissue';
  const landmarks=[control.targets.hand,control.targets.forearm];
  const thickness=(group:Group)=>landmarks.map(p=>front(group,skin,p));
  const vein=surfaces(control.group,'Axillary vein');
  const start=thickness(control.group);
  const tracer=(group:Group)=>instances(group,'Directional tracers');
  const baseline=tracer(control.group);
  assert.deepEqual(thickness(patient.group),start);
  const removed=['Interrupted collectors','Dissected axillary lymph nodes'];
  for(const drainage of [0,.5,1]){
    patient.update({t:.4,drainage});
    for(const name of removed){
      const layer=patient.group.getObjectByName(name);
      assert.equal(layer.visible,drainage<1);
      assert.equal(layer.material.opacity,1-drainage);
    }
    assert.deepEqual(thickness(patient.group),start);
  }
  let previous=start;
  for(const edema of [.25,.5,.75,1]){
    const state={t:.5+edema/2,drainage:1,edema,fibrosis:edema,mono:true};
    control.update(state);
    patient.update(state);
    assert.deepEqual(thickness(control.group),start);
    const next=thickness(patient.group);
    assert.ok(next.every((z,i)=>z>previous[i]));
    previous=next;
    for(const name of [...removed,'Preserved lymph nodes','Lymphatic collectors','Axillary vein']){
      assert.equal(control.group.getObjectByName(name).visible,true);
      assert.equal(patient.group.getObjectByName(name).visible,!removed.includes(name));
    }
    assert.deepEqual(surfaces(patient.group,'Axillary vein'),vein);
    assert.notDeepEqual(tracer(patient.group),tracer(control.group));
  }
  patient.update({});
  assert.deepEqual(thickness(patient.group),start);
  assert.deepEqual(tracer(patient.group),baseline);
  for(const name of removed)assert.equal(patient.group.getObjectByName(name).visible,true);
});
