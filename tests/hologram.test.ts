import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OrthographicCamera, Vector3 } from 'three';
import { buildBody, frameAnatomy } from '../src/anatomy/geometry.ts';
import { getHeartLessonGeometry, sampleHeartFlow } from '../src/anatomy/heartInteriorGeometry.ts';
import { cases } from '../src/atlas/data.ts';

test('T-pozunun elleri ve ayakları başlangıç ölçeğinde kadraja sığar', () => {
  const body = buildBody();
  const bounds = body.surfaces.map((geometry) => {
    geometry.computeBoundingBox();
    return geometry.boundingBox!;
  });
  const axis = new Vector3(0, 1, 0);
  const point = new Vector3();
  const camera = new OrthographicCamera();
  for (const [width, height] of [[820, 420], [360, 320], [320, 540]]) {
    frameAnatomy(camera, width, height, 'body', 1);
    for (const box of bounds) {
      for (const corner of [box.min, box.max]) {
        for (const angle of [0, Math.PI / 4, Math.PI / 2, Math.PI]) {
          point.copy(corner).applyAxisAngle(axis, angle).project(camera);
          assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1);
        }
      }
    }
  }
  assert.ok(body.arteries.getAttribute('position').count > 0);
  assert.ok(body.veins.getAttribute('position').count > 0);
});

test('3B kalp tahminden sonra doğru kapak açıklığını ve yönlü akışları üretir', () => {
  assert.equal(getHeartLessonGeometry().flows.length, 0);
  for (const item of cases) for (const phase of ['filling', 'pumping'] as const) {
    const hidden = getHeartLessonGeometry({ caseId: item.id, phase, revealed: false });
    assert.equal(hidden.flows.length, 0);
    assert.ok(hidden.valves.every((valve) => valve.state === 'neutral'));
    const visible = getHeartLessonGeometry({ caseId: item.id, phase, revealed: true });
    assert.deepEqual(visible.flows.map((flow) => flow.id), item.flows[phase]);
    for (const flow of visible.flows) {
      const start = sampleHeartFlow(flow, 0).point;
      const end = sampleHeartFlow(flow, 1).point;
      assert.equal(end[1] > start[1], flow.id !== 'atrium-to-ventricle');
      assert.equal(flow.dashed, flow.id === 'ventricle-to-atrium');
    }
  }
  function aorticOpening(caseId: 'normal' | 'aortic') {
    return getHeartLessonGeometry({ caseId, phase: 'pumping', revealed: true }).valves.find((valve) => valve.id === 'aortic')!.opening;
  }
  assert.ok(aorticOpening('aortic') < aorticOpening('normal'));
});
