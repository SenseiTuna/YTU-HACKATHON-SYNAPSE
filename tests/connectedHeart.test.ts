import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Vector3, type BufferGeometry } from 'three';
import { beatScale, BODY_HEART_CENTER, BODY_HEART_SCALE, thoracicPorts } from '../src/anatomy/geometry.ts';
import { buildThoracicVessels, thoracicVesselPaths } from '../src/v2/connectedHeart.ts';

function ringCenter(geometry: BufferGeometry, sides: number, first: boolean, scale: readonly number[]) {
  const attribute = geometry.getAttribute('position');
  const start = first ? 0 : attribute.count - sides;
  const center = new Vector3();
  for (let i=start; i<start+sides; i++) center.add(new Vector3().fromBufferAttribute(attribute,i));
  center.divideScalar(sides);
  return center.multiply(new Vector3(scale[0],scale[1],scale[2])).multiplyScalar(BODY_HEART_SCALE).add(new Vector3(...BODY_HEART_CENTER));
}

test('Kardiyak kökler odacıkla atarken göğüs ve akciğer uçları iki çizim çözünürlüğünde sabit kalır', () => {
  for (const coarse of [true,false]) {
    const model = buildThoracicVessels(coarse);
    const sides = coarse ? 8 : 16;
    for (let frame=0; frame<=24; frame++) {
      const scale = beatScale(frame/24);
      model.pose(scale);
      for (const [i, path] of thoracicVesselPaths.entries()) {
        const geometry = model.surfaces[i].geometry;
        for (const first of [true,false]) {
          const expected = new Vector3(...(first ? path.points[0] : path.points.at(-1)!));
          const heart = new Vector3(...BODY_HEART_CENTER);
          if (path.attachment==='epicardium' || (first && path.attachment==='chamber')) {
            expected.sub(heart).multiply(new Vector3(...scale)).add(heart);
          }
          assert.ok(ringCenter(geometry,sides,first,scale).distanceTo(expected)<1e-5,
            path.name+' ring '+first+' at frame '+frame);
        }
      }
    }
  }
});

test('Aort ve kaval damarlar periferik ağın on bağlantı noktasından geçer, pulmoner venler dört ayrı ağızdan döner', () => {
  const points = thoracicVesselPaths.flatMap(path => path.points);
  for (const port of Object.values(thoracicPorts)) assert.ok(points.includes(port));
  const veins = thoracicVesselPaths.filter(path => path.name.startsWith('V. pulmonalis'));
  assert.equal(veins.length,4);
  assert.equal(new Set(veins.map(path => path.points[0].join(','))).size,4);
  assert.ok(veins.every(path => path.points[0][2] < BODY_HEART_CENTER[2]));
});
