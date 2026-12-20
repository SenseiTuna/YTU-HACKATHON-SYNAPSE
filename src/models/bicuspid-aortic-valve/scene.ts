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
const healthy: Cusp[] = Array.from({ length: 3 }, (_, i) => ({ start: -Math.PI / 6 + i * TAU / 3, end: -Math.PI / 6 + (i + 1) * TAU / 3, fused: false }));
// Two true commissures delimit the large R-L fused cusp and the smaller non-coronary cusp.
const bicuspid: Cusp[] = [
  { start: -Math.PI / 9, end: 10 * Math.PI / 9, fused: true },
  { start: 10 * Math.PI / 9, end: 17 * Math.PI / 9, fused: false },
];

function point(cusp: Cusp, isBicuspid: boolean, u: number, v: number, open: number) {
  const a = THREE.MathUtils.lerp(cusp.start, cusp.end, u);
  const wave = Math.sin(Math.PI * u);
  const base = polar(a, R, hinge(a,isBicuspid).z);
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
  // Fibrous thickening follows the fused leaflet, below the free edge.
  if (cusp.fused) result.z += .074 * Math.exp(-(((u-.5)/.028)**2)) * Math.sin(Math.PI*v);
  result.z += .009 * Math.sin(22*u+3*v) * Math.sin(Math.PI*v) * wave;
  return result;
}

function makeSheet(cusp: Cusp, isBicuspid: boolean) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array((COLS + 1) * (ROWS + 1) * 3);
  const colors = new Float32Array(positions.length);
  const closedPositions = new Float32Array(positions.length);
  const openPositions = new Float32Array(positions.length);
  const indices: number[] = [];
  const baseColor = new THREE.Color('#b87855');
  const edgeColor = new THREE.Color('#ffe1b6');
  for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
    const u = i / COLS, v = j / ROWS, k = (j * (COLS + 1) + i) * 3;
    const closedPoint = point(cusp, isBicuspid, u, v, 0);
    const openPoint = point(cusp, isBicuspid, u, v, 1);
    closedPositions.set(closedPoint.toArray(), k);
    openPositions.set(openPoint.toArray(), k);
    const fibers = Math.sin(58 * u + 5 * Math.sin(5 * v)) * 0.035 + Math.sin(92 * v + 6 * Math.sin(Math.PI * u)) * 0.04;
    const c = baseColor.clone().lerp(edgeColor, 0.07 + 0.54 * v + 0.14 * Math.sin(Math.PI * u) + (v > .91 ? .15 : 0)).multiplyScalar(1 + fibers);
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
function makeCord(sample: (u: number, open: number) => THREE.Vector3, radius: number, color: string, taper = false) {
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
      const thickness = radius * (taper ? 1 - .8*u : .83 + .5 * Math.exp(-(((u-.5)/.055)**2)));
      const tangent = sample(Math.min(1, u + 0.002), open).sub(sample(Math.max(0, u - 0.002), open)).normalize();
      const normal = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
      if (normal.lengthSq() < 0.01) normal.set(1, 0, 0);
      const binormal = new THREE.Vector3().crossVectors(tangent, normal).normalize();
      for (let j = 0; j <= sides; j++) {
        const a = TAU * j / sides;
        const q = p.clone().addScaledVector(normal, thickness * Math.cos(a)).addScaledVector(binormal, thickness * Math.sin(a));
        attr.setXYZ(i * (sides + 1) + j, q.x, q.y, q.z);
      }
    }
    attr.needsUpdate = true;
    geometry.computeVertexNormals();
  } };
}

// Section through the three aortic sinuses from the ventricular base to the
// truncated upper sinus. The ridge between the coronary sinuses is lower
// where the R/L cusp is fused. It does not reach commissural height.
function hinge(a: number, fused: boolean) {
  // From the anterior commissure (or raphe) to either lateral commissure.
  const half = fused ? 11 * Math.PI / 18 : 2 * Math.PI / 3;
  const d = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)));
  const f = d < half ? d / half : (d - half) / (2 * (Math.PI - half));
  const arch = Math.sin(Math.PI * f);
  const base = .12 - .5 * arch;
  return { z: base - (fused ? .22 * Math.max(0, 1 - d / .46) ** 2 : 0), arch };
}

function rootWall(fused: boolean) {
  const wall = new THREE.Group();
  const positions: number[] = [], colors: number[] = [], triangles: number[] = [];
  const makeVertex = (p: THREE.Vector3, color: string, value = 1) => {
    positions.push(...p.toArray());
    colors.push(...new THREE.Color(color).multiplyScalar(value).toArray());
    return positions.length / 3 - 1;
  };
  const quad = (a: number,b: number,c: number,d: number) => triangles.push(a,b,c,b,d,c);
  const n = 240, m = 40, top = .60;
  const angle = (i: number) => TAU * i / n;
  const at = (i: number, j: number, outer = false) => {
    const a = angle(i), {z,arch} = hinge(a,fused);
    const v = j/m;
    const fullness = .079 + .314 * arch ** 1.45;
    const r = R + fullness * (v + .093 * Math.sin(Math.PI * v)) + (outer ? .115 : 0);
    return polar(a, r, z+(top-z)*v);
  };
  const holes = [21,99];
  const stride = n+1, count = (m+1)*stride;
  for (const outer of [false,true]) {
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const v = j/m, a = angle(i);
      const k = makeVertex(at(i,j,outer), outer ? '#9a5650' : '#cd8d7c',
        (.57 + .42*v) * (1 + .027 * Math.sin(34*a+12*v) + .016*Math.sin(20*j+a)));
      if (i === n || j === m || holes.some(x=>i>=x-4 && i<x+4 && j>=14 && j<28)) continue;
      if (outer) quad(k,k+1,k+stride,k+stride+1);
      else quad(k,k+stride,k+1,k+stride+1);
    }
  }
  // The cut edge has its own normals and a visible pale medial layer.
  for (const end of [0,m]) {
    let last = -1;
    for (let i = 0; i <= n; i++) {
      const inner = at(i,end), outer = at(i,end,true);
      const k = makeVertex(inner, '#cb8071');
      makeVertex(inner.clone().lerp(outer,.26),'#edbd9a');
      makeVertex(inner.clone().lerp(outer,.8),'#d89979');
      makeVertex(outer,'#ad6955');
      if (last >= 0) for (let l = 0; l < 3; l++) quad(last+l,last+l+1,k+l,k+l+1);
      last = k;
    }
  }
  // Bridge each rectangular excision to a rounded ostial lip and a patent
  // oblique lumen through the wall. The non-coronary sinus is uninterrupted.
  for (const x of holes) {
    const boundary: [number,number][] = [];
    for (let i = -4; i < 4; i++) boundary.push([i,-7]);
    for (let j = -7; j < 7; j++) boundary.push([4,j]);
    for (let i = 4; i > -4; i--) boundary.push([i,7]);
    for (let j = 7; j > -7; j--) boundary.push([-4,j]);
    const rows = boundary.map(([i,j]) => {
      const start = (x+i)+(21+j)*stride;
      const theta = Math.atan2(j/7,i/4);
      const u = x + 2.9*Math.cos(theta), v = 21 + 5.7*Math.sin(theta);
      const edge = at(u,v), radial = polar(angle(u),1,0);
      const lip = edge.clone().addScaledVector(radial,-.018);
      lip.z += .013;
      const bore = edge.clone().lerp(at(x,21),.13);
      const far = bore.clone().addScaledVector(radial,.14);
      far.z -= .063;
      return [start,makeVertex(lip,'#f7c9a1'),makeVertex(bore,'#884638'),
        makeVertex(far,'#482123'),start+count];
    });
    rows.forEach((r,i) => {
      const next = rows[(i+1)%rows.length];
      for (let j=0;j<r.length-1;j++) quad(r[j],r[j+1],next[j],next[j+1]);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(triangles);
  g.computeVertexNormals();
  wall.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors:true, side:THREE.DoubleSide,roughness:.64})));
  for (const {start} of fused ? bicuspid : healthy) {
    const pillar = new THREE.Mesh(new THREE.SphereGeometry(1,16,16),
      new THREE.MeshStandardMaterial({color:'#e8b794',roughness:.63}));
    pillar.scale.set(.05,.074,.195);
    pillar.rotation.z = start;
    pillar.position.copy(polar(start,R+.012,.123));
    wall.add(pillar);
  }
  return wall;
}

export function createValve(diseased: boolean): { group: THREE.Group; update(t: number): void } {
  const group = new THREE.Group();
  const animated: { update(open: number): void }[] = [];
  group.add(rootWall(diseased));
  for (const cusp of diseased ? bicuspid : healthy) {
    const sheet = makeSheet(cusp, diseased); group.add(sheet.mesh); animated.push(sheet);
    const edge = makeCord((u, o) => point(cusp, diseased, u, 1, o), 0.019, '#fff0c6'); group.add(edge.mesh); animated.push(edge);
    if (cusp.fused) {
      // A low ridge ends before the free margin and follows its host tissue throughout motion.
      const raphe = makeCord((u, o) => {
        const p = point(cusp, true, 0.5, 0.01 + 0.78 * u, o);
        p.z += 0.018;
        return p;
      }, 0.055, '#bd7339', true);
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
  const cuspAnchor = point(cusp, diseased, diseased ? .32 : .5, 0.56, open);
  const rapheAnchor = point(bicuspid[0], true, 0.5, 0.46, open);
  return [
    [0, 0, 0.22],
    [cuspAnchor.x, cuspAnchor.y, cuspAnchor.z],
    diseased ? [1.41, -0.51, 0.12] : [1.30, -0.75, 0.12],
    [1.77, 0, 0.60],
    [rapheAnchor.x, rapheAnchor.y, rapheAnchor.z + 0.018],
    polar(21*TAU/240,1.74,.14).toArray(),
    polar(99*TAU/240,1.74,.14).toArray(),
    [0,-1.77,.1],
  ];
}
