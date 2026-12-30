import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import test, { type TestContext } from 'node:test';
import {
  Group, InstancedMesh, Line, Mesh, Points, Raycaster, Vector3,
  type BufferGeometry, type Material, type MeshStandardMaterial,
} from 'three';
import { organCases } from '../src/v2/organCatalog.ts';
import { pathologyCases } from '../src/systems/pathology/cases.ts';
import { loadSurfaces } from '../src/systems/pathology/load.ts';
import { skinRegion } from '../src/systems/pathology/skinRegion.ts';
import { surfaceMaterial } from '../src/systems/pathology/surface.ts';
import type { Mechanism } from '../src/systems/pathology/mechanisms/types.ts';
import type { TextPair } from '../src/systems/pathology/types.ts';

const directory = new URL('../src/systems/pathology/mechanisms/', import.meta.url);
const ids = organCases.map(c => c.id).sort();
// These cases pair regional reference anatomy with a separate animated mechanism.
const regionalIds = [
  'acl-tear',
  'acute-bronchiolitis',
  'acute-otitis-media', 'adenoid-hypertrophy', 'allergic-rhinitis', 'anterior-shoulder-dislocation',
  'bicuspid-aortic-valve', 'bronchiectasis', 'colorectal-adenocarcinoma',
  'gastritis-ulcer', 'gout', 'hashimoto-hypothyroidism', 'hypertrophic-pyloric-stenosis',
  'nonspecific-low-back-pain', 'posterior-canal-bppv',
  'tension-type-headache', 'tympanic-membrane-perforation', 'uti',
];

test('regional studies have separate mechanisms at the relevant scale', () => {
  assert.deepEqual(Object.keys(pathologyCases).filter(id => pathologyCases[id].kind === 'location').sort(), regionalIds);
  const files = new Set(readdirSync(directory));
  for (const id of regionalIds) assert.ok(files.has(id + '.ts'), id);
});

test('all primary atlas cases have dedicated mechanism modules', () => {
  assert.equal(ids.length, 113);
  assert.deepEqual(Object.keys(pathologyCases).sort(), ids);
  const modules = readdirSync(directory).filter(f => f.endsWith('.ts') && Object.hasOwn(pathologyCases, f.slice(0, -3)));
  assert.deepEqual(modules.sort(), ids.map(id => id + '.ts').sort());
});

function pair(value: TextPair, label: string) {
  assert.ok(Array.isArray(value) && value.length === 2 &&
    value.every(s => typeof s === 'string' && s.trim().length), label);
}

function vector(value: number[], label: string) {
  assert.ok(Array.isArray(value) && value.length === 3 && value.every(Number.isFinite), label);
}

function checkContract(id: string, m: Mechanism) {
  assert.ok(m && typeof m.build === 'function', 'expected export const mechanism');
  assert.ok(m.kind === 'change' || m.kind === 'function');
  assert.ok(m.atlas === undefined || typeof m.atlas === 'boolean');
  pair(m.title, 'title');
  pair(m.note, 'note');
  assert.notEqual(m.note[0].trim(), m.note[1].trim(), 'untranslated note');
  assert.ok(Array.isArray(m.sources) && m.sources.length > 0, 'missing sources');
  for (const source of m.sources) {
    pair(source, 'publisher and URL');
    assert.equal(new URL(source[1]).protocol, 'https:');
  }
  vector(m.center, 'center');
  vector(m.eye, 'eye');
  assert.ok(Math.hypot(...m.eye) > 0, 'zero camera direction');
  assert.ok(m.size.length === 2 && m.size.every(s => Number.isFinite(s) && s > 0), 'invalid field of view');
  const eye = new Vector3(...m.eye).normalize();
  // Match the orthographic camera (including views from above or below).
  const vertical = Math.abs(eye.y) > .98 ? new Vector3(0, 0, eye.y > 0 ? -1 : 1) : new Vector3(0, 1, 0);
  const right = vertical.cross(eye).normalize();
  const up = eye.clone().cross(right);
  const span = Math.hypot(...m.size);
  assert.equal(m.steps.length, 5, 'expected five inspectable stages');
  assert.equal(m.steps[0].at, 0);
  assert.equal(m.steps.at(-1)!.at, 1);
  m.steps.forEach((step, i) => {
    assert.ok(Number.isFinite(step.at) && (!i || step.at > m.steps[i-1].at), 'unordered stage ' + i);
    pair(step.title, 'stage title ' + i);
    pair(step.text, 'stage explanation ' + i);
    assert.notEqual(step.text[0].trim(), step.text[1].trim(), 'untranslated explanation ' + i);
    if (i) {
      const previous = m.steps[i-1];
      for (const lang of [0, 1]) {
        assert.ok(step.title[lang].trim() !== previous.title[lang].trim() ||
          step.text[lang].trim() !== previous.text[lang].trim(), 'repeated stage description ' + i);
      }
    }
    assert.ok(step.point, 'missing pinpoint at stage ' + i);
    if (step.point !== undefined) {
      vector(step.point, 'pinpoint ' + i);
      const point = new Vector3(...step.point).sub(new Vector3(...m.center));
      const depth = 3 * span - point.dot(eye);
      assert.ok(depth > .0005 * span && depth < 16 * span, 'pinpoint clipped at stage ' + i);
      assert.ok(Math.abs(point.dot(right)) <= m.size[0] * .55 && Math.abs(point.dot(up)) <= m.size[1] * .55,
        'pinpoint outside initial frame at stage ' + i);
    }
  });
}

// Run the actual layer decoder, with fetch restricted to the local atlas.
async function atlasMeshes(t: TestContext, id: string) {
  const study = pathologyCases[id];
  const root = new URL('../public/anatomy/', import.meta.url);
  const layers = Object.fromEntries(readdirSync(new URL(study.body + '/', root)).filter(f => f.endsWith('.bin')).map(f => {
    const path = study.body + '/' + f;
    return [path, {size: statSync(new URL(path, root)).size}];
  }));
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    assert.ok(new URL(url).href.startsWith(root.href));
    return new Response(Uint8Array.from(readFileSync(new URL(url))));
  });
  const data = await loadSurfaces(study, new AbortController().signal, {root: root.href, layers, packed: false, studies: {}});
  const parts = new Map<string, Mesh>();
  for (const {id, geometry, group} of data) {
    const tissue = study.groups[group];
    if (tissue.skinRegion) skinRegion(geometry, tissue.skinRegion);
    geometry.setAttribute('restPosition', geometry.getAttribute('position'));
    const material = surfaceMaterial(tissue.tissue);
    material.vertexColors = false;
    t.after(() => material.dispose());
    const mesh = new Mesh(geometry, material);
    mesh.name = id;
    parts.set(id, mesh);
  }
  assert.deepEqual([...parts.keys()], study.groups.flatMap(group => group.ids));
  return parts;
}

// Compare render state, not Three's UUIDs or buffer version counters. Hashing
// raw bytes catches in-place edits without retaining a full copy of each pose.
function snapshot(root: Group, at: number) {
  const hash = createHash('sha256');
  const seen = new Map<BufferGeometry, number>();
  let drawn = 0;
  function append(...values: unknown[]) {
    hash.update(JSON.stringify(values, (_, x) => {
      if (typeof x === 'number' && !Number.isFinite(x)) assert.fail('non-finite render state at ' + at);
      return x;
    }));
  }
  function buffer(array: ArrayLike<number> & ArrayBufferView) {
    if (array instanceof Float32Array || array instanceof Float64Array) {
      for (let i = 0; i < array.length; i++) {
        if (!Number.isFinite(array[i])) assert.fail('non-finite attribute at ' + at);
      }
    }
    hash.update(Buffer.from(array.buffer, array.byteOffset, array.byteLength));
  }
  root.updateMatrixWorld(true);
  root.traverseVisible(node => {
    if (!(node instanceof Mesh || node instanceof Line || node instanceof Points)) return;
    const g: BufferGeometry = node.geometry;
    const materials: Material[] = Array.isArray(node.material) ? node.material : [node.material];
    const pos = g.getAttribute('position');
    assert.ok(pos && pos.itemSize === 3 && pos.count > 0, 'missing vertex positions at ' + at);
    const {start, count} = g.drawRange;
    const available = g.index?.count ?? pos.count;
    assert.ok(Number.isFinite(start) && start >= 0 && count >= 0, 'invalid draw range');
    if (materials.some(m => m.visible && m.opacity > 0) && start < available && count > 0 &&
        (!(node instanceof InstancedMesh) || node.count > 0)) drawn++;
    append(node.type, node.matrixWorld.elements, node.morphTargetInfluences, node.renderOrder,
      start, count === Infinity ? 'all' : count, pos.count, available);
    if (node instanceof InstancedMesh) {
      assert.ok(Number.isInteger(node.count) && node.count >= 0 && node.count <= node.instanceMatrix.count);
      append(node.count);
      buffer(node.instanceMatrix.array);
      if (node.instanceColor) buffer(node.instanceColor.array);
    }
    for (const material of materials) {
      const m = material as MeshStandardMaterial;
      append(m.type, m.visible, m.opacity, m.transparent, m.color?.toArray(), m.emissive?.toArray(),
        m.emissiveIntensity, m.roughness, m.metalness, m.depthWrite, m.depthTest, m.side);
    }
    append(seen.get(g) ?? seen.size);
    if (seen.has(g)) return;
    seen.set(g, seen.size);
    if (g.index) {
      const index = g.index.array;
      for (let i = 0; i < index.length; i++) {
        if (index[i] >= pos.count) assert.fail('vertex index out of bounds at ' + at);
      }
      buffer(index);
    }
    for (const attr of Object.values(g.attributes)) buffer(attr.array);
    for (const targets of Object.values(g.morphAttributes)) for (const attr of targets ?? []) buffer(attr.array);
  });
  assert.ok(drawn > 0, 'empty scene at ' + at);
  return hash.digest('hex');
}

// Match the initial orthographic view. A marker can be inside the frustum
// yet point between two particles, or just beyond a moving surface.
function checkTarget(id: string, model: Mechanism, root: Group, stage: number) {
  const eye = new Vector3(...model.eye).normalize();
  const point = new Vector3(...model.steps[stage].point!);
  const span = Math.hypot(...model.size);
  const meshes: Mesh[] = [];
  root.traverseVisible(node => {
    if (!(node instanceof Mesh)) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    if (!materials.some(m => m.visible && m.opacity > 0)) return;
    if (node instanceof InstancedMesh) node.computeBoundingSphere();
    else node.geometry.computeBoundingSphere();
    meshes.push(node);
  });
  const ray = new Raycaster(point.addScaledVector(eye, span * 3), eye.clone().negate(), 0, span * 16);
  const hit = () => meshes.some(mesh => ray.intersectObject(mesh, false).length > 0);
  if (id === 'allergic-rhinitis' && stage === 0) {
    // This stage marks air in the patent nasal passage between the two walls.
    assert.ok(!hit(), 'the nasal passage should initially be open');
    const across = new Vector3(0, 1, 0).cross(eye).normalize();
    for (const side of [-1, 1]) {
      const wall = [.03, .04, .05, .06, .07].some(offset => {
        ray.ray.origin.copy(point).addScaledVector(across, side * model.size[0] * offset);
        return hit();
      });
      assert.ok(wall, 'missing nasal wall beside the open passage');
    }
    return;
  }
  assert.ok(hit(), id + ' marker misses the model at stage ' + (stage + 1));
}

for (const id of ids) {
  test(id + ' has five distinct bilingual stages and reproducible animation after backward seeks', async t => {
    const {mechanism}: {mechanism: Mechanism} = await import(new URL(id + '.ts', directory).href);
    checkContract(id, mechanism);
    const root = new Group();
    const parts = mechanism.atlas ? await atlasMeshes(t, id) : new Map<string, Mesh>();
    const pose = mechanism.build(root, parts);
    assert.equal(typeof pose, 'function');
    const frame = (at: number) => { pose(at); return snapshot(root, at); };
    const expected = new Map<number, string>();
    mechanism.steps.forEach(({at}, i, steps) => {
      if (i) frame((steps[i-1].at + at) / 2);
      const current = frame(at);
      checkTarget(id, mechanism, root, i);
      if (i) assert.notEqual(current, expected.get(steps[i-1].at), 'unchanged scene at stage ' + (i + 1));
      expected.set(at, current);
    });
    for (const {at} of [...mechanism.steps].reverse()) {
      assert.equal(frame(at), expected.get(at), 'stale pose after seeking back to ' + at);
    }
    assert.equal(frame(1), expected.get(1), 'final pose changed after replay');
  });
}
