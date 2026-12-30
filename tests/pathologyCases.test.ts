import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { organCases } from '../src/v2/organCatalog.ts';
import type { Body, Catalog, Part } from '../src/systems/catalog.ts';
import { unpack } from '../src/systems/geometry.ts';
import { variants } from '../src/systems/pathology/variants.ts';
import { pathologyCases } from '../src/systems/pathology/cases.ts';
import { cases as g01 } from '../src/systems/pathology/g01.ts';
import { cases as g02 } from '../src/systems/pathology/g02.ts';
import { cases as g03 } from '../src/systems/pathology/g03.ts';
import { cases as g04 } from '../src/systems/pathology/g04.ts';
import { cases as g05 } from '../src/systems/pathology/g05.ts';
import { cases as g06 } from '../src/systems/pathology/g06.ts';
import type { Study, TextPair, XYZ } from '../src/systems/pathology/types.ts';

const studies: Record<string, Study> = {...pathologyCases, ...variants};
const read = (body: Body, file: string) => readFileSync(new URL('../public/anatomy/' + body + '/' + file, import.meta.url));
const catalog = (body: Body): Catalog => JSON.parse(read(body, 'index.json').toString());
const parts = (body: Body) => new Map(catalog(body).parts.map(p => [p.id, p]));
const catalogs = { female: parts('female'), male: parts('male') };

test('every disease has one study, without silent overwrites between systems', () => {
  const assigned = [g01, g02, g03, g04, g05, g06].flatMap(group => Object.keys(group));
  const expected = organCases.map(c => c.id).sort();
  assert.equal(new Set(assigned).size, assigned.length);
  assert.deepEqual(assigned.sort(), expected);
  assert.deepEqual(Object.keys(pathologyCases).sort(), expected);
  assert.deepEqual(Object.keys(variants).sort(), ['radiculopathy-cervical','uti-kidney','vesicoureteral-reflux-upper']);
  assert.equal(Object.keys(studies).length, expected.length+3);
});

function bilingual(pair: TextPair, label: string) {
  assert.equal(pair.length, 2, label);
  for (const text of pair) assert.ok(typeof text === 'string' && text.trim().length, label);
}
function vector(v: XYZ, label: string) {
  assert.ok(v.length === 3 && v.every(Number.isFinite), label);
}
function radius(v: XYZ, label: string) {
  vector(v, label);
  assert.ok(v.every(r => r > 0), label);
}
const hex = /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i;

test('each study uses one source body, unique meshes and a valid initial view', () => {
  for (const [id, s] of Object.entries(studies)) {
    assert.ok(s.body === 'female' || s.body === 'male', id);
    assert.ok(['change', 'function', 'location'].includes(s.kind), id);
    assert.ok(Number.isInteger(s.focus) && s.groups[s.focus], id);
    vector(s.eye, id);
    assert.ok(Math.hypot(...s.eye) > 0, id);
    if (s.target) vector(s.target, id);
    if (s.zoom !== undefined) assert.ok(Number.isFinite(s.zoom) && s.zoom > 0, id);
    bilingual(s.note, id);
    const source = new URL(s.source);
    assert.equal(source.protocol, 'https:', id);
    const ids = new Set<string>();
    for (const group of s.groups) {
      bilingual(group.name, id);
      assert.ok(group.ids.length > 0, id);
      const opacity = group.opacity ?? 1;
      assert.ok(opacity > 0 && opacity <= 1, id);
      for (const mesh of group.ids) {
        assert.ok(catalogs[s.body].has(mesh), id + ' missing ' + s.body + '/' + mesh);
        assert.ok(!ids.has(mesh), id + ' duplicate ' + mesh);
        ids.add(mesh);
      }
    }
  }
});

test('paths, nodules and surface changes have finite coordinates and nondegenerate dimensions', () => {
  for (const [id, s] of Object.entries(studies)) {
    for (const effect of s.effects) {
      assert.ok(Number.isInteger(effect.group) && s.groups[effect.group], id);
      if (effect.center) vector(effect.center, id);
      if (effect.radius) radius(effect.radius, id);
      if (effect.shift) vector(effect.shift, id);
      if (effect.scale) {
        vector(effect.scale, id);
        assert.ok(effect.scale.every(component => component > -1), id);
      }
      if (effect.color) assert.match(effect.color, hex, id);
      if (effect.pulse !== undefined) assert.ok(Number.isFinite(effect.pulse), id);
      if (effect.strength !== undefined) assert.ok(effect.strength >= 0 && effect.strength <= 1, id);
    }
    for (const path of s.paths ?? []) {
      assert.ok(path.points.length >= 2 && Number.isFinite(path.radius) && path.radius > 0, id);
      path.points.forEach(p => vector(p, id));
      assert.ok(path.points.some(p => p.some((x, k) => x !== path.points[0][k])), id);
      assert.match(path.color, hex, id);
    }
    for (const nodule of s.nodules ?? []) {
      vector(nodule.center, id);
      radius(nodule.radius, id);
      assert.match(nodule.color, hex, id);
    }
  }
});

// A region may span disconnected parts. Its box alone does not guarantee
// that a per-vertex mask touches even one rendered point.
function midpoint(parts: Part[]): number[] {
  return [0, 1, 2].map(k => (
    Math.min(...parts.map(p => p.bounds[k])) + Math.max(...parts.map(p => p.bounds[k + 3]))
  ) / 2);
}

test('localized effects reach a real atlas vertex in their intended group', () => {
  for (const body of ['female', 'male'] as const) {
    const catalog = catalogs[body];
    const masks = Object.entries(studies).filter(([, s]) => s.body === body)
      .flatMap(([id, s]) => s.effects.flatMap((effect, i) => {
        if (!effect.radius) return [];
        const group = s.groups[effect.group];
        const center = effect.center ?? midpoint(group.ids.map(key => catalog.get(key)!));
        return [{ name: id + ' effect ' + i, ids: group.ids, radius: effect.radius, center, hit: false }];
      }));
    const systems = new Set(masks.flatMap(m => m.ids.map(id => catalog.get(id)!.system)));
    for (const system of systems) {
      const members = [...catalog.values()].filter(p => p.system === system);
      const bytes = gunzipSync(read(body, system + '.bin'));
      const { positions, spans } = unpack(members, Uint8Array.from(bytes).buffer);
      for (const { vertex, part } of spans) {
        for (const mask of masks) {
          if (mask.hit || !mask.ids.includes(part.id)) continue;
          const { center: c, radius: r } = mask;
          for (let i = vertex * 3; i < (vertex + part.vertexCount) * 3; i += 3) {
            const x = (positions[i] - c[0]) / r[0];
            const y = (positions[i + 1] - c[1]) / r[1];
            const z = (positions[i + 2] - c[2]) / r[2];
            if (x*x + y*y + z*z < 1) { mask.hit = true; break; }
          }
        }
      }
    }
    assert.deepEqual(masks.filter(m => !m.hit).map(m => m.name), []);
  }
});
