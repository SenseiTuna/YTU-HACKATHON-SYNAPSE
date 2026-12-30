import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, InstancedMesh, Matrix4, Mesh, Raycaster, Vector3 } from 'three';
import { mechanism as reflux } from '../src/systems/pathology/mechanisms/gerd.ts';
import { mechanism as obstruction } from '../src/systems/pathology/mechanisms/bowel-obstruction.ts';
import { mechanism as appendix } from '../src/systems/pathology/mechanisms/acute-appendicitis.ts';
import { mechanism as diabetes } from '../src/systems/pathology/mechanisms/type-2-diabetes.ts';
import { mechanism as cholesterol } from '../src/systems/pathology/mechanisms/primary-hypercholesterolemia.ts';
import type { Mechanism } from '../src/systems/pathology/mechanisms/types.ts';

function study(model: Mechanism) {
  const root = new Group();
  const pose = model.build(root, new Map());
  const tissue = root.children.find(o => o instanceof Mesh && !(o instanceof InstancedMesh));
  const particles = root.children.find(o => o instanceof InstancedMesh);
  assert.ok(tissue instanceof Mesh && particles instanceof InstancedMesh);
  const centers = (radius: number) => {
    const matrix = new Matrix4(), matches: Vector3[] = [];
    for (let i = 0; i < particles.count; i++) {
      particles.getMatrixAt(i, matrix);
      if (Math.abs(matrix.getMaxScaleOnAxis() - radius) < 1e-5) {
        matches.push(new Vector3().setFromMatrixPosition(matrix));
      }
    }
    return matches;
  };
  return { pose, tissue, centers };
}

test('reflux cutaway fits the declared width including both diaphragm margins', () => {
  const { pose, tissue } = study(reflux);
  const right = new Vector3(0, 1, 0).cross(new Vector3(...reflux.eye)).normalize();
  const origin = new Vector3(...reflux.center), point = new Vector3();
  const positions = tissue.geometry.getAttribute('position');
  for (let i = 0; i <= 20; i++) {
    pose(i / 20);
    let extent = 0;
    for (let j = 0; j < positions.count; j++) {
      point.fromBufferAttribute(positions, j).sub(origin);
      extent = Math.max(extent, Math.abs(point.dot(right)));
    }
    assert.ok(2 * extent <= reflux.size[0], 'clipped at ' + i / 20);
  }
});

test('digestive wall markers sit on the visible surface, including depth', () => {
  for (const [model, indices] of [[reflux, [4]], [obstruction, [4]], [appendix, [0, 4]]] as const) {
    const { pose, tissue } = study(model);
    const eye = new Vector3(...model.eye).normalize();
    for (const index of indices) {
      const { at, point, title } = model.steps[index];
      pose(at);
      const target = new Vector3(...point!);
      const ray = new Raycaster(target.clone().addScaledVector(eye, 10), eye.clone().negate());
      const [hit] = ray.intersectObject(tissue);
      assert.ok(hit && target.distanceTo(hit.point) < .002, title[0]);
    }
  }
});

test('glucose and LDL markers are centered on the particles they describe', () => {
  for (const [model, anchors] of [
    [diabetes, [[0, .082], [4, .082]]],
    [cholesterol, [[0, .184], [1, .184], [4, .124]]],
  ] as const) {
    const { pose, centers } = study(model);
    for (const [index, radius] of anchors) {
      const { at, point, title } = model.steps[index];
      pose(at);
      const target = new Vector3(...point!);
      assert.ok(centers(radius).some(p => p.distanceTo(target) < 1e-5), title[0]);
    }
  }
});

test('the tracked LDL crosses a visible gap between endothelial cells', () => {
  const { pose, tissue, centers } = study(cholesterol);
  const positions = tissue.geometry.getAttribute('position');
  const endothelium: Vector3[] = [];
  for (let i = 0; i < positions.count; i++) {
    const p = new Vector3().fromBufferAttribute(positions, i);
    if (p.y > 1 && p.y < 1.22) endothelium.push(p);
  }
  const axis = new Vector3(...cholesterol.eye).normalize();
  let crossings = 0;
  for (let i = 0; i <= 30; i++) {
    pose(i / 100);
    const [ldl] = centers(.184);
    assert.ok(ldl);
    if (Math.abs(ldl.y - 1.116) > .18) continue;
    crossings++;
    // Check both boundaries and the projected clearance, including the surface features.
    const sides = endothelium.map(p => p.clone().sub(ldl).projectOnPlane(axis).x);
    assert.ok(sides.some(x => x < 0) && sides.some(x => x > 0));
    assert.ok(sides.every(x => Math.abs(x) > .196), 'overlap at ' + i / 100);
  }
  assert.ok(crossings >= 3);
});
