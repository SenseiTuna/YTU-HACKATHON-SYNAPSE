import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import {
  buildTargets, layers, nameOf, presetLayers, searchIndex, type Body, type Catalog,
} from '../src/systems/catalog.ts';
import { unpack } from '../src/systems/geometry.ts';

const read = (sex: Body, file: string) => readFileSync(new URL('../public/anatomy/' + sex + '/' + file, import.meta.url));
const data = (sex: Body): Catalog => JSON.parse(read(sex,'index.json').toString());
for (const sex of ['male','female'] as const) {
  test(sex + ': every offline mesh decodes, has valid local indices and a unique selectable identity', () => {
    const catalog = data(sex);
    const ids = new Set(catalog.parts.map(p=>p.id));
    const layerIds = [...new Set(catalog.parts.map(p=>p.system))];
    assert.equal(ids.size,sex === 'male' ? 2234 : 1220);
    assert.equal(layerIds.length,sex === 'male' ? 15 : 18);
    assert.equal(new Set(buildTargets(catalog).map(t=>t.id)).size,catalog.parts.length+catalog.groups.length);
    assert(catalog.groups.every(g=>g.elements.length > 1 && g.elements.every(id=>ids.has(id))));
    let triangles = 0;
    for (const layer of layerIds) {
      assert(layers.some(l=>l.id===layer), layer);
      const parts = catalog.parts.filter(p=>p.system===layer);
      const bytes = gunzipSync(read(sex,layer+'.bin'));
      const decoded = unpack(parts, Uint8Array.from(bytes).buffer);
      assert(decoded.positions.every(Number.isFinite));
      for (const {part,index,vertex} of decoded.spans) {
        assert(part.vertexCount>0 && part.indexCount>0 && part.indexCount%3===0);
        assert(decoded.indices.subarray(index,index+part.indexCount).every(i=>i>=vertex && i<vertex+part.vertexCount));
        triangles += part.indexCount / 3;
      }
    }
    assert.equal(triangles,sex==='male'?2288268:2765488);
    const organs = presetLayers(layerIds, 'organs');
    assert(!organs.includes('skeletal') && !organs.includes('muscular') && organs.includes('cardiac'));
    assert(!presetLayers(layerIds, 'torso').includes('pregnancy'));
  });
  test(sex + ': clinical links resolve to the expected anatomical structures in both languages', () => {
    const catalog = data(sex);
    const parts = new Map(catalog.parts.map(p=>[p.id,p]));
    const search = searchIndex(buildTargets(catalog),parts);
    for (const [term,organ] of [
      ['KALP','heart'], ['heart','heart'], ['beyin','brain'], ['brain','brain'], ['karaciger','liver'],
      ['Sol böbrek','kidneys'], ['mesane','bladder'], ['akciğer','lungs'], ['pankreas','pancreas'],
      ['aort','vessels'], ['trachea','airways'],
    ]) assert.equal(search(term)[0]?.organ,organ,term);
    const heart = search('kalp')[0];
    assert(heart.elements.length > 10);
    assert(heart.elements.every(id=>parts.get(id)!.bounds[1]<1.5));
    if(sex==='male') {
      assert(heart.elements.includes(catalog.parts.find(p=>p.name==='Wall of ventricle')!.id));
      assert.equal(search('FMA7088')[0].id,heart.id);
      assert.equal(search('Third ventricle')[0].organ,'brain');
      assert.equal(catalog.parts.find(p=>p.name==='Right tibialis anterior')!.system,'muscular');
      assert.equal(catalog.parts.find(p=>p.name==='Flexor retinaculum of left wrist')!.system,'connective');
    } else {
      assert.equal(search('rahim')[0].organ,'uterus');
      assert.equal(search('yumurtalık')[0].organ,'ovaries');
      assert.equal(nameOf('Femur (right)',false),'Sağ uyluk kemiği');
    }
    assert.equal(search('zzz-nonexistent').length,0);
  });
}
test('reject a truncated model before uploading any geometry', () => {
  assert.throws(()=>unpack(data('male').parts.slice(0,1),new ArrayBuffer(10)), /Incomplete/);
});
