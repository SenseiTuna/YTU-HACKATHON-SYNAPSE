import assert from 'node:assert/strict';
import test from 'node:test';
import { Raycaster, Vector3 } from 'three';
import { createValve } from '../src/models/bicuspid-aortic-valve/scene.ts';

// Sample the actual tissue meshes from the aortic side, independently of the clock labels.
for (const diseased of [false, true]) {
  test((diseased ? 'bicuspid' : 'tricuspid') + ' leaflets open centrally and re-cover the lumen at the terminal hold', () => {
    const valve = createValve(diseased);
    const tissue = valve.group.children.filter(part => part.material?.vertexColors);
    assert.equal(tissue.length, diseased ? 2 : 3);
    const probe = new Raycaster();
    const covered = (x, y) => {
      probe.set(new Vector3(x, y, 3), new Vector3(0, 0, -1));
      return probe.intersectObjects(tissue, false).length > 0;
    };
    for (const time of [0, 0.42, 0.83, 1]) {
      valve.update(time);
      valve.group.updateMatrixWorld(true);
      for (const sheet of tissue) sheet.geometry.computeBoundingSphere();
      if (time === 0.42) {
        assert.equal(covered(0.07, -0.16), false);
        // Opposite sides of the broad fused leaflet's free margin in systole.
        assert.equal(covered(0.04, 0.72), diseased);
      } else {
        for (const x of [-0.76, -0.34, 0.07, 0.48, 0.88]) {
          for (const y of [-0.77, -0.37, 0.09, 0.53, 0.93]) assert(covered(x, y));
        }
      }
    }
  });
}
