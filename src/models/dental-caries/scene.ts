import * as THREE from 'three';

/** The cross-section faces +Z; the same coordinates are used in both views. */
export const anchors: [number, number, number][] = [
  [-0.79, -0.7, 0.29], [0.80, 1.91, 0.39], [0.82, 0.35, 0.46],
  [0.13, -0.47, 0.5], [0, 1.55, 0.55],
];
export const fissureFocus: [number, number, number] = [0, 1.35, 0.4];

const topY = (x: number) => 1.52 + 0.58 * (1 - Math.exp(-Math.pow(x / 0.38, 2))) - 0.16 * Math.pow(Math.abs(x) / 1.25, 4);
const mat = (color: number, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.08, ...extra });
const enamel = mat(0xbee9e5, { roughness: 0.23, metalness: 0.12, transparent: true, opacity: 0.92 });
const dentin = mat(0x98bdb2, { roughness: 0.68 });
const pulpMat = mat(0xaa8dbb, { roughness: 0.6, emissive: 0x281d31, emissiveIntensity: 0.3 });
const rootMat = mat(0x718f87, { roughness: 0.75 });
const lineMat = new THREE.LineBasicMaterial({ color: 0xd4fff2, transparent: true, opacity: 0.7 });
const lesionMat = mat(0xe1dcb7, { roughness: 0.95 });
const darkMat = mat(0x303b36, { roughness: 1 });
const plaqueMat = mat(0xb8d9a6, { roughness: 0.95 });
const acidMat = mat(0xf1c77e, { emissive: 0x765320, emissiveIntensity: 0.35 });
const mineralMat = mat(0xc7f7e8, { emissive: 0x497f71, emissiveIntensity: 0.3 });

function outline(depth: number, crownOnly = false) {
  const s = new THREE.Shape();
  const top = (x: number) => surfaceY(x, depth);
  s.moveTo(-1.19, top(-1.19));
  for (let i = 1; i <= 96; i++) { const x = -1.19 + i * 2.38 / 96; s.lineTo(x, top(x)); }
  if (crownOnly) {
    s.bezierCurveTo(1.27, 1.45, 1.16, 0.91, 1.02, 0.64);
    s.bezierCurveTo(0.54, 0.48, -0.54, 0.48, -1.02, 0.64);
    s.bezierCurveTo(-1.16, 0.91, -1.27, 1.45, -1.19, top(-1.19));
  } else {
    s.bezierCurveTo(1.28, 1.36, 1.14, 0.77, 1.02, 0.49);
    s.bezierCurveTo(0.99, -0.18, 0.93, -1.43, 0.72, -2.2);
    s.bezierCurveTo(0.67, -2.48, 0.48, -2.51, 0.37, -2.27);
    s.bezierCurveTo(0.23, -1.91, 0.18, -1.55, 0, -1.30);
    s.bezierCurveTo(-0.18, -1.55, -0.23, -1.91, -0.37, -2.27);
    s.bezierCurveTo(-0.48, -2.51, -0.67, -2.48, -0.72, -2.2);
    s.bezierCurveTo(-0.93, -1.43, -0.99, -0.18, -1.02, 0.49);
    s.bezierCurveTo(-1.14, 0.77, -1.28, 1.36, -1.19, top(-1.19));
  }
  return s;
}
// The dentino-enamel junction follows the cusps, rather than the neck.
const junctionY = (x: number) => topY(x) - (0.30 - 0.04 * Math.abs(x));
function surfaceY(x: number, depth: number) {
  if (depth <= 0 || Math.abs(x) >= 0.36) return topY(x);
  const u = x / 0.36;
  return topY(x) - depth * (1 - u * u) ** 2;
}
const cavityDepth = (diseased: boolean, t: number) => diseased && t >= .92 ? .78 : diseased && t >= .77 ? .22 : 0;
export const fissureFloor = (diseased: boolean, t: number) => surfaceY(0, cavityDepth(diseased,t));
function enamelHalf(side: -1 | 1, depth: number) {
  // Once the cavity reaches the junction, the shell is split at its true opening.
  let inner = 0;
  if (depth > 0.30) {
    let lo = 0, hi = 0.36;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (surfaceY(mid, depth) < junctionY(mid)) lo = mid; else hi = mid;
    }
    inner = hi;
  }
  const shape = new THREE.Shape();
  shape.moveTo(side * 1.19, topY(1.19));
  for (let i = 1; i <= 60; i++) {
    const x = 1.19 - (1.19 - inner) * i / 60;
    shape.lineTo(side * x, surfaceY(x, depth));
  }
  for (let i = 0; i <= 60; i++) {
    const x = inner + (1.0 - inner) * i / 60;
    shape.lineTo(side * x, junctionY(x));
  }
  shape.bezierCurveTo(side * 1.02, 1.38, side * 1.00, 0.94, side * 1.02, 0.64);
  shape.bezierCurveTo(side * 1.16, 0.91, side * 1.27, 1.45, side * 1.19, topY(1.19));
  return shape;
}
function slab(shape: THREE.Shape, material: THREE.Material, depth: number, z: number, bevel = 0.04) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 24 });
  const m = new THREE.Mesh(geometry, material); m.position.z = z; return m;
}
function ellipse(x: number, y: number, rx: number, ry: number, material: THREE.Material, z: number) {
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 40), material);
  mesh.position.set(x, y, z); mesh.scale.set(rx, ry, 1); return mesh;
}
function edge(points: THREE.Vector3[], material = lineMat) {
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material);
}

/** A deliberately schematic, cut-open molar and its independent disease timeline. */
export function createTooth(diseased: boolean): { group: THREE.Group; update(t: number): void } {
  const group = new THREE.Group();
  const body = new THREE.Group(); group.add(body);
  const events = new THREE.Group(); group.add(events);
  let currentDepth = -1;
  function rebuild(depth: number) {
    while (body.children.length) { const obj = body.children[0]; body.remove(obj); obj.traverse(o => { if (o instanceof THREE.Mesh || o instanceof THREE.Line) o.geometry.dispose(); }); }
    body.add(slab(outline(depth), rootMat, 0.30, -0.22, 0.14));
    body.add(slab(outline(depth), dentin, 0.08, 0.20, 0.015));
    body.add(slab(enamelHalf(-1, depth), enamel, 0.075, 0.295, 0.012));
    body.add(slab(enamelHalf(1, depth), enamel, 0.075, 0.295, 0.012));
    const pulp = new THREE.Shape();
    pulp.moveTo(-0.46, 0.22); pulp.bezierCurveTo(-0.39, 0.48, -0.26, 0.42, -0.22, 0.23);
    pulp.bezierCurveTo(-0.11, 0.31, 0.11, 0.31, 0.22, 0.23);
    pulp.bezierCurveTo(0.26, 0.42, 0.39, 0.48, 0.46, 0.22);
    pulp.bezierCurveTo(0.46, -0.16, 0.28, -0.42, 0.21, -0.73);
    pulp.bezierCurveTo(0.18, -1.07, 0.30, -1.55, 0.42, -2.02);
    pulp.bezierCurveTo(0.25, -1.70, 0.11, -1.21, 0, -1.03);
    pulp.bezierCurveTo(-0.11, -1.21, -0.25, -1.70, -0.42, -2.02);
    pulp.bezierCurveTo(-0.30, -1.55, -0.18, -1.07, -0.21, -0.73);
    pulp.bezierCurveTo(-0.28, -0.42, -0.46, -0.16, -0.46, 0.22);
    body.add(slab(pulp, pulpMat, 0.045, 0.31, 0.012));
  }
  const patch = new THREE.Group(); events.add(patch);
  // Bend the subsurface lesion with the fissure so that even its lateral
  // edges remain between the intact surface and the dentino-enamel junction.
  const lesion = ellipse(0, 1.35, 0.18, 0.11, lesionMat, 0.41);
  const nodes = lesion.geometry.getAttribute('position');
  for(let j=0;j<nodes.count;j++){
    const x = nodes.getX(j)*.18;
    nodes.setY(j, nodes.getY(j)+(topY(x)-topY(0))/.11);
  }
  patch.add(lesion);
  const poreMat = new THREE.MeshBasicMaterial({ color: 0x485a51 });
  for (let i = 0; i < 30; i++) {
    const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 30);
    const x = Math.cos(a) * r * 0.14;
    patch.add(ellipse(x, 1.35 + topY(x) - topY(0) + Math.sin(a) * r * 0.075, 0.012 + (i % 3) * 0.004, 0.015 + (i % 2) * 0.004, poreMat, 0.425));
  }
  // Surface cap makes the early lesion visibly subsurface and intact.
  const capPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) { const x = -0.32 + i * 0.64 / 24; capPts.push(new THREE.Vector3(x, topY(x) + 0.012, 0.44)); }
  const cap = edge(capPts, new THREE.LineBasicMaterial({ color: 0xf0fff3 })); events.add(cap);
  const spread = new THREE.Group(); events.add(spread);
  // Limit the dentin stain to the exposed floor below the enamel junction.
  const exposed = .22;
  const stain = new THREE.Shape();
  for (let i = 0; i <= 40; i++) {
    const x = exposed * (i / 20 - 1);
    const y = surfaceY(x, 0.78) - 0.025;
    if (!i) stain.moveTo(x, y); else stain.lineTo(x, y);
  }
  for (let i = 40; i >= 0; i--) {
    const x = exposed * (i / 20 - 1);
    const y = surfaceY(x, 0.78) - 0.17 - 0.025 * Math.cos(x * 24);
    stain.lineTo(x, y);
  }
  spread.add(new THREE.Mesh(new THREE.ShapeGeometry(stain), darkMat));
  spread.position.z = 0.405;
  for (let i = 0; i < 12; i++) {
    const x = -.19 + (i % 6) * .076;
    spread.add(ellipse(x, surfaceY(x, 0.78) - 0.07 - Math.floor(i / 6) * 0.055, 0.017, 0.014, lesionMat, 0.012));
  }
  const plaque = new THREE.Group(); events.add(plaque);
  const sphere = new THREE.SphereGeometry(1, 12, 8);
  for (let i = 0; i < 28; i++) {
    const x = -0.35 + (i % 7) * 0.115 + (Math.floor(i / 7) % 2) * 0.035;
    const dot = new THREE.Mesh(sphere, plaqueMat); dot.position.set(x, topY(x) + 0.06 + Math.floor(i / 7) * 0.065, 0.21 + (i % 3) * 0.095); dot.scale.setScalar(0.045 + (i % 3) * 0.008); plaque.add(dot);
  }
  const arrows = new THREE.Group(); events.add(arrows);
  const coneGeo = new THREE.ConeGeometry(0.06, 0.12, 8);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.20;
    arrows.add(edge([new THREE.Vector3(x, 1.99, 0.53), new THREE.Vector3(x, 1.75, 0.53)], new THREE.LineBasicMaterial({ color: 0xffdba1 })));
    const tip = new THREE.Mesh(coneGeo, acidMat); tip.position.set(x, 1.72, 0.53); tip.rotation.z = Math.PI; arrows.add(tip);
  }
  const minerals = new THREE.Group(); events.add(minerals);
  for (let i = 0; i < 7; i++) {
    const dot = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), mineralMat);
    dot.position.set(-0.3 + i * 0.1, 1.74 + (i % 2) * 0.1, 0.52); minerals.add(dot);
  }
  // A neutral tracer shows access to the interior; it is a symbolic path, not a microbe.
  const tracer = new THREE.Group(); events.add(tracer);
  const tracerMaterial = new THREE.MeshBasicMaterial({ color: 0xe4fbff });
  for (let i = 0; i < 7; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), tracerMaterial);
    dot.position.set(0.05, 2.25 - i * (diseased ? 0.26 : 0.085), 0.55);
    tracer.add(dot);
  }
  function update(t: number) {
    t = THREE.MathUtils.clamp(t, 0, 1);
    const depth = cavityDepth(diseased,t);
    if (depth !== currentDepth) { rebuild(depth); currentDepth = depth; }
    plaque.visible = diseased && t >= 0.12 && t < 0.77;
    arrows.visible = diseased && ((t >= 0.23 && t < 0.35) || (t >= 0.47 && t < 0.60));
    minerals.visible = diseased && t >= 0.35 && t < 0.47;
    patch.visible = diseased && t >= 0.23 && t < 0.77;
    // Keep pores on the cut face while their footprint grows and partially recovers.
    const ease = THREE.MathUtils.smoothstep;
    const footprint = 0.20 + 0.57 * ease(t, 0.23, 0.34)
      - 0.36 * ease(t, 0.35, 0.46) + 0.59 * ease(t, 0.47, 0.60);
    patch.scale.set(footprint, footprint, 1);
    patch.position.y = 1.35 * (1 - footprint);
    cap.visible = diseased && t >= 0.23 && t < 0.77;
    spread.visible = diseased && t >= 0.92;
    tracer.visible = t >= 0.92;
    // Motion is tied to timeline position, so scrubbing and the terminal frame are deterministic.
    arrows.position.y = -0.07 * Math.sin((t % 0.12) / 0.12 * Math.PI);
    minerals.position.y = -0.10 * Math.sin((t - 0.35) / 0.12 * Math.PI);
    tracer.children.forEach((dot, i) => {
      const phase = Math.min(1, Math.max(0, (t - 0.92) / 0.08));
      const limit = surfaceY(0.05, depth) + 0.03;
      const along = (i + 1) / tracer.children.length;
      dot.position.y = THREE.MathUtils.lerp(2.25, limit, along * THREE.MathUtils.smoothstep(phase, 0, 0.8));
    });
  }
  update(0);
  return { group, update };
}
