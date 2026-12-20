import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const read = (path: string) => readFileSync(new URL('../' + path, import.meta.url));
type Part = { id: string; name: string; system: string; indexCount: number; vertexCount: number; bounds: number[] };
type Mesh = { meta: [number, number, number][]; data: string; credit: string };
const atlas: Part[] = JSON.parse(read('public/anatomy/female/index.json').toString()).parts;
const brain = gunzipSync(read('public/anatomy/female/brain.bin'));
const parts = new Map<number, Part & { offset: number }>();
let offset = 0;
for (const part of atlas.filter(p => p.system === 'brain')) {
  parts.set(Number(part.id.slice(4)), { ...part, offset });
  offset += 10 * part.vertexCount + (part.vertexCount > 65535 ? 4 : 2) * part.indexCount;
}
assert.equal(offset, brain.length);

const selections = [
  { path: 'src/models/epilepsy/left.json', side: 'left', landmarks: [151, 152] },
  { path: 'models/migraine-with-aura/right.json', side: 'right', landmarks: [294] },
  { path: 'src/models/parkinson/nuclei.json', side: '', landmarks: [76, 79, 176, 211, 214, 310] },
];

for (const { path, side, landmarks } of selections) {
  test(path + ' preserves HRA laterality, anatomical landmarks and selected triangles', () => {
    const selection: Mesh = JSON.parse(read(path).toString());
    assert.match(selection.credit, /HuBMAP/);
    assert.match(selection.credit, /CC BY 4.0/);
    const ids = selection.meta.map(([id]) => id);
    assert.equal(new Set(ids).size, ids.length);
    for (const id of landmarks) assert.ok(ids.includes(id), 'Missing ' + parts.get(id)?.name);
    const data = gunzipSync(Buffer.from(selection.data, 'base64'));
    let cursor = 0;
    // The scene's signed 0.01 mm coordinates are relative to this common
    // origin in the already oriented reference body (+X is patient left).
    const origin = [0, 1580, -70];
    for (const [id, vertices, indices] of selection.meta) {
      const p = parts.get(id);
      assert.ok(p, 'Unknown HRA part ' + id);
      if (side) assert.ok(p.name.endsWith('(' + side + ')'), p.name);
      if (path.endsWith('/nuclei.json') && ((id >= 133 && id <= 174) || (id >= 266 && id <= 307))) {
        // Parkinson uses the original cortical triangles intersecting a
        // 7.5 mm coronal slab. Other surfaces are checked whole below.
        const remap = new Map<number, number>();
        const coord = (i: number, k: number) => {
          const unit = brain.readUInt16LE(p.offset + 6*i + 2*k) / 65535;
          return Math.round(100 * (1000 * (p.bounds[k] + unit * (p.bounds[k+3]-p.bounds[k])) - origin[k])) + 0; // Int16 has a single encoding for zero.
        };
        let original = 0, packed = 0, count = 0;
        for (let i = 0; i < p.indexCount; i += 3) {
          const face = [0, 1, 2].map(k =>
            original = (original + brain.readUInt16LE(p.offset + 10*p.vertexCount + 2*(i+k))) & 65535);
          const z = face.map(v => coord(v, 2));
          if (Math.max(...z) < -750 || Math.min(...z) > 0) continue;
          for (const v of face) {
            if (!remap.has(v)) {
              const idx = remap.size;
              remap.set(v, idx);
              for (let k = 0; k < 3; k++) {
                assert.equal(data.readInt16LE(cursor + 6*idx + 2*k), coord(v, k), p.name);
              }
            }
            packed = (packed + data.readUInt16LE(cursor + 6*vertices + 2*count++)) & 65535;
            assert.equal(packed, remap.get(v), p.name);
          }
        }
        assert.equal(remap.size, vertices);
        assert.equal(count, indices);
        cursor += 6*vertices + 2*indices;
        continue;
      }
      assert.equal(p.vertexCount, vertices, p.name);
      assert.equal(p.indexCount, indices, p.name);
      assert.ok(vertices <= 65535 && indices % 3 === 0);
      let maxError = 0;
      for (let i = 0; i < vertices * 3; i++) {
        const k = i % 3;
        const unit = brain.readUInt16LE(p.offset + 2 * i) / 65535;
        const reference = 1000 * (p.bounds[k] + unit * (p.bounds[k + 3] - p.bounds[k]));
        const actual = origin[k] + data.readInt16LE(cursor + 2 * i) / 100;
        maxError = Math.max(maxError, Math.abs(actual - reference));
      }
      assert.ok(maxError <= .005001, p.name + ' coordinate error in mm ' + maxError);
      cursor += 6 * vertices;
      const start = p.offset + 10 * vertices;
      // Compare delta-coded triangle indices, not just counts or centroids.
      assert.ok(data.subarray(cursor, cursor + 2 * indices).equals(brain.subarray(start, start + 2 * indices)), p.name);
      cursor += 2 * indices;
    }
    assert.equal(cursor, data.length);
  });
}

test('The marrow window uses the complete right femur and its distal joint surfaces', () => {
  const { meshes, credit } = JSON.parse(read('models/iron-deficiency-anemia/femur.json').toString());
  assert.match(credit, /CC BY 4\.0/);
  const ids = meshes.map((p: Part) => p.id).sort();
  assert.deepEqual(ids, Array.from({ length: 16 }, (_, i) => 'HRAF0' + (911 + i)));
  for (const system of ['skeletal', 'connective']) {
    const layer = gunzipSync(read('public/anatomy/female/' + system + '.bin'));
    let start = 0;
    for (const part of atlas.filter(p => p.system === system)) {
      const n = part.vertexCount;
      const end = start + 10 * n + (n > 65535 ? 4 : 2) * part.indexCount;
      if (ids.includes(part.id)) {
        const { data, ...metadata } = meshes.find((p: Part) => p.id === part.id);
        assert.deepEqual(metadata, part);
        assert.ok(part.bounds[3] < 0, 'Right femur must lie on the anatomical right');
        assert.deepEqual(Buffer.from(data, 'base64'), Buffer.concat([
          layer.subarray(start, start + 6 * n), layer.subarray(start + 10 * n, end),
        ]));
      }
      start = end;
    }
    assert.equal(start, layer.length);
  }
});
