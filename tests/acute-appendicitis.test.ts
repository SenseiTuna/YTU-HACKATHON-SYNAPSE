import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3, type Mesh } from 'three';
import { createSpecimen } from '../src/models/acute-appendicitis/scene.ts';

// Measure projected cut geometry at the same x on each of the two routes.
function sampleSpan(mesh:Mesh, x:number, low:number, high:number) {
  const probe = new Raycaster();
  const direction = new Vector3(0,0,-1);
  const occupied = [];
  mesh.geometry.computeBoundingSphere();
  mesh.updateMatrixWorld(true);
  for (let y = low; y <= high; y += 0.01) {
    probe.set(new Vector3(x,y,2), direction);
    if (probe.intersectObject(mesh, false).length) occupied.push(y);
  }
  assert(occupied.length > 0);
  return occupied.at(-1)! - occupied[0];
}

test('only the obstructed blind branch retains secretion, expands and then thickens', () => {
  const subject = createSpecimen(true);
  const node = (name:string) => subject.group.getObjectByName(name) as Mesh;
  const lumen = node('connected-lumen-floor'), wall = node('bowel-wall');
  const branch = (mesh:Mesh) => sampleSpan(mesh, 0.96, -1.85, -0.43);
  const ileum = () => sampleSpan(lumen, 0.96, 0.15, 1.4);

  const base = branch(lumen), patent = ileum();
  subject.update(0.24);
  assert(node('fecalith').visible);
  assert(!node('appendix-drainage').visible);
  assert(!node('pooled-secretion').visible);
  subject.update(0.45);
  assert(node('pooled-secretion').visible);
  assert.equal(branch(lumen), base);
  subject.update(0.65);
  const dilated = branch(lumen), beforeEdema = branch(wall);
  assert(dilated > base);
  subject.update(1);
  assert.equal(branch(lumen), dilated);
  assert(branch(wall) > beforeEdema);
  assert.equal(ileum(), patent);
  assert(node('inflammatory-strands').visible);
  assert(node('ileum-flow').visible);
  subject.update(0);
  assert(!node('fecalith').visible && node('appendix-drainage').visible);
  assert.equal(branch(lumen), base);
});

test('reference keeps open drainage and both specimens show the same ileal transit', () => {
  const reference = createSpecimen(false), subject = createSpecimen(true);
  for (const t of [0, 0.24, 0.45, 0.65, 0.82, 1]) {
    reference.update(t); subject.update(t);
    assert(reference.group.getObjectByName('appendix-drainage')!.visible);
    assert(!reference.group.getObjectByName('fecalith')!.visible);
    const positions = (specimen:typeof subject) =>
      specimen.group.getObjectByName('ileum-flow')!.children.map(marker => marker.position.toArray());
    assert.deepEqual(positions(subject), positions(reference));
  }
});

test('the reference outlet has a continuous open cut and the fecalith covers its throat', () => {
  const normal = createSpecimen(false), obstructed = createSpecimen(true);
  obstructed.update(0.25);
  const points = [[-.12,-.70],[0,-.72],[.08,-.735],[.12,-.737],[.18,-.76],[.26,-.79],[.4,-.85],[.7,-.99],[1,-1.10]];
  normal.group.updateMatrixWorld(true);
  obstructed.group.updateMatrixWorld(true);
  const ray = new Raycaster();
  for (const [x,y] of points) {
    ray.set(new Vector3(x,y,3), new Vector3(0,0,-1));
    assert.equal(ray.intersectObject(normal.group.getObjectByName('bowel-wall')!).length, 0);
    assert(ray.intersectObject(normal.group.getObjectByName('connected-lumen-floor')!).length);
  }
  // Probe the full exposed depth of the outlet in the frontal cut.
  for (let y=-.87; y<=-.58; y+=.008) {
    ray.set(new Vector3(.12,y,3),new Vector3(0,0,-1));
    const onWall = ray.intersectObject(normal.group.getObjectByName('bowel-wall')!).length;
    const inCavity = ray.intersectObject(normal.group.getObjectByName('connected-lumen-floor')!).length;
    if (inCavity && !onWall) assert(ray.intersectObject(obstructed.group.getObjectByName('fecalith')!).length);
  }
});
