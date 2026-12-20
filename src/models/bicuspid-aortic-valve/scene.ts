import * as THREE from 'three';

// The valve is viewed from the ascending aorta (+Z); all sizes are illustrative.
const R = 1.5;
const TAU = 2 * Math.PI;
const COLS = 96;
const ROWS = 36;
const polar = (a: number, r: number, z: number) => new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), z);
const ease = (x: number) => { const v = THREE.MathUtils.clamp(x, 0, 1); return v * v * (3 - 2 * v); };

function openingAt(t: number) {
  const p = THREE.MathUtils.clamp(t, 0, 1);
  if (p < 0.12) return 0;
  if (p < 0.35) return ease((p - 0.12) / 0.23);
  if (p < 0.50) return 1;
  if (p < 0.78) return 1 - ease((p - 0.50) / 0.28);
  return 0;
}

type Cusp = { start: number; end: number; fused: boolean };
const healthy: Cusp[] = Array.from({ length: 3 }, (_, i) => ({ start: Math.PI / 6 + i * TAU / 3, end: Math.PI / 6 + (i + 1) * TAU / 3, fused: false }));
// Two true commissures delimit the large R-L fused cusp and the smaller non-coronary cusp.
const bicuspid: Cusp[] = [
  { start: -Math.PI / 9, end: 10 * Math.PI / 9, fused: true },
  { start: 10 * Math.PI / 9, end: 17 * Math.PI / 9, fused: false },
];

function point(cusp: Cusp, isBicuspid: boolean, u: number, v: number, open: number) {
  const a = THREE.MathUtils.lerp(cusp.start, cusp.end, u);
  const wave = Math.sin(Math.PI * u);
  const base = polar(a, R, 0.12 - 0.42 * wave);
  let closed: THREE.Vector3;
  if (isBicuspid) {
    // Both leaflets share the identical straight line between the two commissures.
    closed = polar(cusp.start, R, 0.12).lerp(polar(cusp.end, R, 0.12), u);
    closed.z += 0.10 * wave;
  } else {
    // Each adjacent pair shares one arm of the Y-shaped coaptation line.
    const side = u < 0.5 ? cusp.start : cusp.end;
    const f = Math.abs(2 * u - 1);
    closed = polar(side, R * f, 0.22 - 0.10 * f);
  }
  let opened: THREE.Vector3;
  if (isBicuspid) {
    // Opposing half-ellipses share the commissural axis: broad, elongated systolic orifice.
    const x = (cusp.fused ? 1 : -1) * R * Math.cos(Math.PI / 9) * Math.cos(Math.PI * u);
    const y = -R * Math.sin(Math.PI / 9) + (cusp.fused ? 1 : -1) * 0.93 * wave;
    opened = new THREE.Vector3(x, y, 0.12 + 0.29 * wave);
  } else {
    // Bow each commissure-to-commissure chord gently outward, keeping a triangular lumen.
    const chord = polar(cusp.start, R, 0.12).lerp(polar(cusp.end, R, 0.12), u);
    opened = chord.lerp(polar(a, R - 0.23 * wave, 0.12), 0.36);
    opened.z = 0.12 + 0.29 * wave;
  }
  const edge = closed.lerp(opened, open);
  const result = base.lerp(edge, v);
  // A shallow pocket gives the sheet a visible three-dimensional semilunar profile.
  result.z -= 0.16 * Math.sin(Math.PI * v) * wave * (1 - 0.38 * open);
  return result;
}

function makeSheet(cusp: Cusp, isBicuspid: boolean) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array((COLS + 1) * (ROWS + 1) * 3);
  const colors = new Float32Array(positions.length);
  const closedPositions = new Float32Array(positions.length);
  const openPositions = new Float32Array(positions.length);
  const indices: number[] = [];
  const baseColor = new THREE.Color('#4f968c');
  const edgeColor = new THREE.Color('#c1e2c9');
  for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
    const u = i / COLS, v = j / ROWS, k = (j * (COLS + 1) + i) * 3;
    const closedPoint = point(cusp, isBicuspid, u, v, 0);
    const openPoint = point(cusp, isBicuspid, u, v, 1);
    closedPositions.set(closedPoint.toArray(), k);
    openPositions.set(openPoint.toArray(), k);
    const fibers = Math.sin(58 * u + 5 * Math.sin(5 * v)) * 0.025 + Math.sin(72 * v + 8 * u) * 0.015;
    const c = baseColor.clone().lerp(edgeColor, 0.18 + 0.38 * v + 0.13 * Math.sin(Math.PI * u)).multiplyScalar(1 + fibers);
    colors[k] = c.r; colors[k + 1] = c.g; colors[k + 2] = c.b;
    if (i < COLS && j < ROWS) {
      const a = j * (COLS + 1) + i, b = a + COLS + 1;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.53, metalness: 0.06 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, update(open: number) {
    const attr = geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < positions.length; i++) positions[i] = closedPositions[i] + (openPositions[i] - closedPositions[i]) * open;
    attr.needsUpdate = true;
    geometry.computeVertexNormals();
  } };
}

// A small moving round cord emphasizes each actual free margin and the fused raphe.
function makeCord(sample: (u: number, open: number) => THREE.Vector3, radius: number, color: string) {
  const segments = 96, sides = 6;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array((segments + 1) * (sides + 1) * 3);
  const indices: number[] = [];
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + sides + 1;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.03 }));
  mesh.frustumCulled = false;
  return { mesh, update(open: number) {
    const attr = geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i <= segments; i++) {
      const u = i / segments, p = sample(u, open);
      const tangent = sample(Math.min(1, u + 0.002), open).sub(sample(Math.max(0, u - 0.002), open)).normalize();
      const normal = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
      if (normal.lengthSq() < 0.01) normal.set(1, 0, 0);
      const binormal = new THREE.Vector3().crossVectors(tangent, normal).normalize();
      for (let j = 0; j <= sides; j++) {
        const a = TAU * j / sides;
        const q = p.clone().addScaledVector(normal, radius * Math.cos(a)).addScaledVector(binormal, radius * Math.sin(a));
        attr.setXYZ(i * (sides + 1) + j, q.x, q.y, q.z);
      }
    }
    attr.needsUpdate = true;
    geometry.computeVertexNormals();
  } };
}

function ring(radius: number, z: number, color: string, tube = 0.018, opacity = 1) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 160), new THREE.MeshStandardMaterial({ color, transparent: opacity < 1, opacity, roughness: 0.42, metalness: 0.12 }));
  mesh.position.z = z;
  return mesh;
}

export function createValve(diseased: boolean): { group: THREE.Group; update(t: number): void } {
  const group = new THREE.Group();
  const animated: { update(open: number): void }[] = [];
  // Subtle transparent transected aortic wall, with three anatomical sinus bulges.
  const wall = new THREE.BufferGeometry(), wallPositions: number[] = [], wallIndices: number[] = [];
  const n = 144, m = 30;
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const z = -0.55 + 1.15 * j / m, a = TAU * i / n;
    const bulge = Math.exp(-(((z + 0.04) / 0.34) ** 2)) * (0.10 + 0.055 * Math.cos(3 * (a - Math.PI / 2)));
    const p = polar(a, R + 0.08 + bulge, z);
    wallPositions.push(p.x, p.y, p.z);
    if (i < n && j < m) { const k = j * (n + 1) + i, b = k + n + 1; wallIndices.push(k, k + 1, b, k + 1, b + 1, b); }
  }
  wall.setAttribute('position', new THREE.Float32BufferAttribute(wallPositions, 3));
  wall.setIndex(wallIndices); wall.computeVertexNormals();
  group.add(new THREE.Mesh(wall, new THREE.MeshStandardMaterial({ color: '#428b91', transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, roughness: 0.35 })));
  group.add(ring(1.58, 0.60, '#8ec4bc', 0.019, 0.8));
  group.add(ring(1.53, -0.55, '#5d9d9b', 0.025, 0.7));
  group.add(ring(R, 0.12, '#a5cbb8', 0.027));
  for (const cusp of diseased ? bicuspid : healthy) {
    const sheet = makeSheet(cusp, diseased); group.add(sheet.mesh); animated.push(sheet);
    const edge = makeCord((u, o) => point(cusp, diseased, u, 1, o), 0.012, '#d2ebd5'); group.add(edge.mesh); animated.push(edge);
    if (cusp.fused) {
      // A low ridge ends before the free margin and follows its host tissue throughout motion.
      const raphe = makeCord((u, o) => {
        const p = point(cusp, true, 0.5, 0.08 + 0.75 * u, o);
        p.z += 0.018;
        return p;
      }, 0.014, '#b5d8be');
      group.add(raphe.mesh); animated.push(raphe);
    }
  }
  let previousOpening = -1;
  const update = (t: number) => { const opening = openingAt(t); if (opening === previousOpening) return; previousOpening = opening; for (const part of animated) part.update(opening); };
  update(0);
  return { group, update };
}

/** Valve, cusp, commissure, ascending aorta, and raphe respectively. */
export function anchors(diseased: boolean, t = 0): [number, number, number][] {
  const cusp = diseased ? bicuspid[0] : healthy[0];
  const open = openingAt(t);
  const cuspAnchor = point(cusp, diseased, 0.5, 0.56, open);
  const rapheAnchor = point(bicuspid[0], true, 0.5, 0.46, open);
  return [
    [0, 0, 0.22],
    [cuspAnchor.x, cuspAnchor.y, cuspAnchor.z],
    diseased ? [1.41, -0.51, 0.12] : [1.30, 0.75, 0.12],
    [1.58, 0, 0.60],
    [rapheAnchor.x, rapheAnchor.y, rapheAnchor.z + 0.018],
  ];
}
