import assert from 'node:assert/strict';
import test from 'node:test';
import { SphereGeometry, TubeGeometry, type BufferGeometry, type CatmullRomCurve3 } from 'three';
import { atlasReference } from '../src/systems/caseReferences.ts';
import { organFor } from '../src/systems/catalog.ts';
import { findNamedCase } from '../src/v2/caseMatching.ts';
import { addExpansionGeometry, ampulla, nasopharynx } from '../src/v2/expansionGeometry.ts';
import { organCases, organs, type OrganId } from '../src/v2/organCatalog.ts';
import { organFocus, organPieces } from '../src/v2/organGeometry.ts';
import { findCaseScene, readAtlasScene } from '../src/v2/scenePresets.ts';

const pieces: { id: OrganId; geometry: BufferGeometry; detail: boolean }[] = [];
addExpansionGeometry((id, geometry, detail = false) => pieces.push({ id, geometry, detail }));
function tubes(target: OrganId) {
  return pieces.flatMap(({ id, geometry }) => id === target && geometry instanceof TubeGeometry
    ? [{ path: geometry.parameters.path as CatmullRomCurve3, radius: geometry.parameters.radius }] : []);
}

test('the adult atlas has 28 crowns, eight carpal bones and nine flexor tendons per wrist', () => {
  const solids = pieces.filter(p => !p.detail && p.geometry instanceof SphereGeometry);
  assert.equal(solids.filter(p => p.id === 'teeth').length, 28);
  for (const side of [-1, 1]) {
    const bones = solids.filter(p => p.id === 'wrist' && Math.sign(p.geometry.getAttribute('position').getX(0)) === side);
    assert.equal(bones.length, 8);
    const tunnel = tubes('wrist').filter(({ path }) => side * path.points[0].x > 0);
    assert.equal(tunnel.filter(t => t.radius === .008).length, 9);
    assert.equal(tunnel.filter(t => t.radius === .011).length, 1);
  }
});

test('paired auditory and nasal passages reach the nasopharynx, pancreatic duct reaches the ampulla', () => {
  const reaches = (id: OrganId, target: number[]) =>
    tubes(id).some(t => t.path.points.at(-1)!.toArray().every((v, i) => v === target[i]));
  for (const side of [-1, 1]) {
    assert.ok(reaches('ears', nasopharynx(side)));
    assert.ok(reaches('nose', nasopharynx(side)));
  }
  assert.ok(reaches('pancreas', ampulla));
});

test('organ targets have finite geometry and paired shoulder and elbow studies focus on the right', () => {
  for (const { id } of organs) {
    assert.ok(organFocus[id].every(Number.isFinite), id);
    if (id === 'heart') continue; // Dedicated animated mesh.
    const meshes = organPieces.filter(p => p.id === id);
    assert.ok(meshes.length, id);
    for (const { geometry } of meshes) assert.ok(geometry.getAttribute('position').array.every(Number.isFinite), id);
  }
  assert.ok(organFocus.shoulder[0] < 0 && organFocus.elbow[0] < 0);
});

test('retina, retinaculum and metacarpals do not share a search target', () => {
  const organ = (name: string) => organFor({ id: 'test', name, elements: ['test'] });
  assert.equal(organ('Flexor retinaculum of wrist'), 'wrist');
  assert.equal(organ('Retina'), 'eyes');
  assert.notEqual(organ('Retinaculum'), 'eyes');
  assert.notEqual(organ('Second metacarpal bone'), 'wrist');
});

test('scene links respect the requested site in both languages', () => {
  for (const term of ['piyelonefrit', 'pyelonefrit', 'BÖBREK ENFEKSİYONU', 'kidney infection', 'pyelonephritis']) {
    assert.equal(findNamedCase(term)?.id, 'uti', term);
    assert.equal(findCaseScene('uti', term)?.href, '#atlas/organ/kidneys/uti?sahne=uti-kidney');
  }
  assert.equal(findCaseScene('uti', 'sistit')?.href, '#atlas/organ/bladder/uti?sahne=uti-bladder');
  assert.equal(findCaseScene('vesicoureteral-reflux', 'üst sistem')?.route, '#atlas/organ/kidneys/vesicoureteral-reflux');
  assert.equal(findCaseScene('ibs', 'duyarlılık')?.params?.view, 'sensation');
  for (const term of ['İBS viseral duyarlılık', 'IBS visceral hypersensitivity']) {
    assert.equal(findCaseScene(findNamedCase(term)!.id, term)?.id, 'ibs-sensation');
  }
  for (const term of ['paralitik ileus', 'paralytic ileus']) {
    assert.equal(findCaseScene(findNamedCase(term)!.id, term)?.params?.variant, 'ileus');
  }
  assert.equal(findCaseScene('radiculopathy', 'servikal')?.params?.region, 'cervical');
  for (const term of ['servikal radikülopati', 'cervical radiculopathy']) {
    assert.equal(findNamedCase(term)?.id, 'radiculopathy');
    assert.equal(findCaseScene('radiculopathy', term)?.id, 'radiculopathy-cervical');
  }
  for (const term of ['koledok taşı', 'common bile duct stone', 'choledocholithiasis']) {
    assert.equal(findNamedCase(term)?.id, 'gallstones');
    assert.equal(findCaseScene('gallstones', term)?.id, 'gallstones-common');
  }
  assert.equal(readAtlasScene('uti', 'kidneys', null)?.id, 'uti-kidney');
  assert.equal(readAtlasScene('uti', 'bladder', null), undefined);
  assert.equal(readAtlasScene('uti', 'kidneys', 'uti-bladder')?.id, 'uti-bladder');
  assert.equal(readAtlasScene('vesicoureteral-reflux', 'kidneys', 'uti-kidney')?.id, 'vesicoureteral-reflux-upper');
  for (const { id } of organCases) assert.equal(findCaseScene(id)?.model, id);
});

test('normal comparison uses a matching anatomical region', () => {
  const ref = (id: string) => atlasReference(undefined, undefined, id);
  assert.deepEqual(ref('gallstones'), {region: 'liver-female', mesh: 'HRAF0527'});
  assert.deepEqual(ref('vesicoureteral-reflux'), {region: 'urinary', mesh: 'HRAF0614'});
  assert.deepEqual(ref('chronic-kidney-disease'), {region: 'urinary', mesh: 'HRAF0553'});
  assert.deepEqual(ref('orthostatic-hypotension'), {region: 'heart', mesh: 'HRAF0715'});
  assert.notEqual(ref('atherosclerosis')?.region, 'aorta'); // Current study includes only the thoracic aorta.
});
