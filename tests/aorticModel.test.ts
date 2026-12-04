import assert from 'node:assert/strict';
import test from 'node:test';
import { flowPoint, leaflets, openingAt } from '../src/models/aortic/aorticGeometry.ts';
import type { BufferAttribute } from 'three';

// The final mesh row is the free margin, in commissure-to-commissure order.
function margin(attribute: BufferAttribute, columns: number) {
  return Array.from({ length: columns + 1 }, (_, i) => {
    const index = attribute.count - columns - 1 + i;
    return [attribute.getX(index), attribute.getY(index), attribute.getZ(index)];
  });
}

test('three seams coapt in diastole and only the leaflet opening changes at peak', () => {
  const areas: number[] = [];
  for (const variant of ['healthy', 'diseased'] as const) {
    const cusps = leaflets(variant);
    const closed = cusps.map(({ sheet }) => margin(sheet.getAttribute('position') as BufferAttribute, 80));
    closed.forEach((edge, i) => {
      for (let j = 40; j <= 80; j++) {
        const a = edge[j], b = closed[(i + 1) % 3][80 - j];
        assert.ok(Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]) < 0.00001);
      }
    });
    const contour = cusps.flatMap(({ sheet }) =>
      margin(sheet.morphAttributes.position[0] as BufferAttribute, 80));
    const doubleArea = contour.reduce((sum, [x,,z], i) => {
      const next = contour[(i + 1) % contour.length];
      return sum + x * next[2] - z * next[0];
    }, 0);
    areas.push(Math.abs(doubleArea) / 2);
    for (const {sheet, edge} of cusps) { sheet.dispose(); edge.dispose(); }
  }
  assert.ok(areas[1] > 0 && areas[0] > 2 * areas[1]);
  assert.equal(openingAt(0), 0);
  assert.equal(openingAt(0.5), 1);
  assert.equal(openingAt(1), 0);
});

test('an ejected packet goes from ventricle to aorta and passes a narrower throat', () => {
  const widths: number[] = [];
  for (const variant of ['healthy', 'diseased'] as const) {
    const throat: number[] = [];
    for (let lane = 0; lane < 10; lane++) {
      let previousY = -Infinity;
      for (let frame = 0; frame <= 100; frame++) {
        const point = flowPoint(frame / 100, lane, variant, 1);
        assert.ok(point.y > previousY);
        if (point.y >= 0 && point.y <= 0.25) throat.push(Math.hypot(point.x, point.z));
        previousY = point.y;
      }
    }
    widths.push(Math.max(...throat));
  }
  assert.ok(widths[1] > 0 && widths[1] < widths[0] / 2);
});
