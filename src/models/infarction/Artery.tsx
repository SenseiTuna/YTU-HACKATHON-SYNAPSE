import { useLayoutEffect, useRef } from 'react';
import {
  BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute,
  InstancedMesh, Object3D, TubeGeometry, Vector3,
} from 'three';

interface ArteryProps {
  diseased: boolean;
  phase: number;
  beat: number;
}

type Point = [number, number, number];
type Surface = (u: number, v: number) => Point;
type Pigment = (u: number, v: number) => Color;

const tau = 2 * Math.PI;
const length = 1.36;
const tilt = 0.27;
const inner = 0.39;
const outer = 0.535;
const section = 1.46;

function smooth(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function grid(cols: number, rows: number, sample: Surface, pigment?: Pigment, morph?: Surface) {
  const points: number[] = [], indices: number[] = [], colors: number[] = [], opened: number[] = [];
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= cols; col++) {
      const u = col / cols, v = row / rows;
      points.push(...sample(u, v));
      if (pigment) pigment(u, v).toArray(colors, colors.length);
      if (morph) opened.push(...morph(u, v));
      if (row < rows && col < cols) {
        const a = row * (cols + 1) + col;
        indices.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1);
      }
    }
  }
  const mesh = new BufferGeometry();
  mesh.setAttribute('position', new Float32BufferAttribute(points, 3));
  if (pigment) mesh.setAttribute('color', new Float32BufferAttribute(colors, 3));
  if (morph) mesh.morphAttributes.position = [new Float32BufferAttribute(opened, 3)];
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  return mesh;
}

// The lips curl around the intact proximal/distal cuffs of the same vessel.
function cut(y: number) {
  return section * (1 - smooth(1, 1.27, Math.abs(y)));
}

function radius(y: number, theta: number, r: number) {
  return r * (1 + 0.026 * y + 0.012 * Math.cos(3 * theta - y * 1.4));
}

function ring(y: number, theta: number, r: number): Point {
  const actual = radius(y, theta, r);
  return [0.035 * Math.sin(y * 2.1) + actual * Math.sin(theta), y, actual * Math.cos(theta)];
}

function grain(base: string, u: number, v: number, intensity: number) {
  return new Color(base).multiplyScalar(1 + intensity * (
    Math.sin(36 * u + 5 * Math.sin(12 * v)) * 0.42 +
    Math.cos(105 * v + 18 * u) * 0.37 + Math.sin(106 * u - 170 * v) * 0.21
  ));
}

function vesselSheet(r: number, color: string, amount: number) {
  return grid(72, 78, (u, v) => {
    const y = length * (1 - 2 * v), opening = cut(y);
    return ring(y, opening + u * (tau - 2 * opening), r);
  }, (u, v) => grain(color, u, v, amount));
}

const arterialLining = vesselSheet(inner, '#286675', 0.15);
const adventitia = vesselSheet(outer, '#377986', 0.22);
const layers = [
  { a: inner, b: 0.409, color: '#b8e2cc' },
  { a: 0.409, b: 0.427, color: '#648a94' },
  { a: 0.427, b: 0.492, color: '#a28b9e' },
  { a: 0.492, b: 0.51, color: '#536679' },
  { a: 0.51, b: outer, color: '#96afa9' },
];
const cutFaces = layers.flatMap(({ a, b, color }) => [-1, 1].flatMap(side => [
  // Two freshly sectioned longitudinal lips, and the ends of each lamina.
  grid(4, 96, (u, v) => {
    const y = length * (1 - 2 * v);
    return ring(y, side * cut(y), a + u * (b - a));
  }, (u, v) => grain(color, u, v, 0.12)),
  grid(72, 2, (u, v) => ring(side * length, u * tau, a + v * (b - a)), () => new Color(color)),
]));

// Eccentric lipid pool and cap occupy the near, sectioned side of the intima.
// Their cut faces share a radial boundary with the wall and with each other.
const plaqueEnd = tau - section;
const plaqueLength = 0.69;
const capGauge = 0.036;

function plaqueArc(y: number) {
  return 1.06 * Math.sqrt(Math.max(0, 1 - (y / plaqueLength) ** 2));
}

function plaqueAngle(y: number, u: number) {
  return plaqueEnd - plaqueArc(y) * (1 - u);
}

function bulge(y: number, theta: number) {
  const axial = Math.max(0, 1 - (y / plaqueLength) ** 2);
  const radial = smooth(plaqueAngle(y, 0), plaqueEnd - 0.12 * plaqueArc(y) + 0.0001, theta);
  return 0.285 * axial ** 1.75 * radial;
}

function fissure(theta: number) {
  // Irregular, matching margins when the two flaps are in apposition.
  return 0.061 + 0.042 * Math.sin(13.8 * theta) + 0.019 * Math.cos(27 * theta);
}

function splitAt(theta: number) {
  return 0.171 * smooth(plaqueAngle(0, 0) + 0.17, plaqueEnd - 0.23, theta);
}

function poolDepth(y: number, theta: number) {
  // The exposed recess is intrinsically darker/deeper than the fibrous roof.
  // Before the tear the intact roof covers this portion of the lipid pool.
  const depth = bulge(y, theta) * 0.82;
  const cleft = 1 - smooth(0.055, 0.205, Math.abs(y - fissure(theta)));
  return depth - depth * cleft * splitAt(theta) * 1.92;
}

const coreSurface = grid(44, 60, (u, v) => {
  const y = (2 * v - 1) * plaqueLength, a = plaqueAngle(y, u);
  return ring(y, a, inner + 0.0006 - poolDepth(y, a));
}, (u, v) => grain('#845125', u, v, 0.44));

const coreFace = grid(20, 82, (u, v) => {
  const y = (2 * v - 1) * plaqueLength;
  return ring(y, plaqueEnd, inner + 0.002 - u * (0.002 + poolDepth(y, plaqueEnd)));
}, (u, v) => {
  const pockets = (0.5 + 0.5 * Math.sin(26 * u + 1.6 * Math.sin(48 * v)) * Math.cos(66 * v + 2.2 * Math.sin(29 * u))) ** 3;
  return new Color('#d1a65c').lerp(new Color('#f6d88a'), pockets * 0.76);
});

function capPoint(u: number, v: number, side: number, opened: number, face: boolean): Point {
  const cross = face ? 1 : u;
  const crackAngle = plaqueAngle(0.061, cross);
  const crack = fissure(crackAngle) + opened * side * splitAt(crackAngle);
  const y = crack + v * (side * plaqueLength - crack);
  const a = plaqueAngle(y, cross);
  const envelope = Math.max(0, 1 - v * 4.7) ** 2 * opened;
  const lift = envelope * splitAt(crackAngle) * (0.62 + 0.17 * Math.cos(a * 18 + side));
  const skin = capGauge * Math.min(1, 13 * bulge(y, a));
  const depth = bulge(y, a) * 0.82 + (skin + lift) * (face ? u : 1);
  return ring(y, a, inner + 0.0005 - depth);
}

const capSurfaces = [-1, 1].flatMap(side => {
  // The incision in the roof exposes the thickness of both margins and the
  // attachment of each curled lip. These faces close onto the pool beneath.
  function tornMargin(u: number, v: number, opened: number): Point {
    const top = capPoint(u, 0, side, opened, false);
    const a = plaqueAngle(top[1], u);
    const foot = ring(top[1], a, inner - poolDepth(top[1], a) + 0.0005);
    return [foot[0] + (top[0] - foot[0]) * v, top[1], foot[2] + (top[2] - foot[2]) * v];
  }
  return [
    ...[false, true].map(face => grid(face ? 5 : 48, 46,
      (u, v) => capPoint(u, v, side, 0, face),
      (u, v) => grain(face ? '#e8cea2' : '#cba885', u, v, 0.12),
      (u, v) => capPoint(u, v, side, 1, face))),
    grid(48, 6, (u, v) => tornMargin(u, v, 0), (u, v) => grain('#bc8d6e', u, v, 0.25),
      (u, v) => tornMargin(u, v, 1)),
  ];
});

const clotOrigin = ring(fissure(plaqueEnd), plaqueEnd, inner - poolDepth(fissure(plaqueEnd), plaqueEnd));

// The mature central band conforms to the residual lumen including its depth.
// All smaller stages dilate from the exposed lipid pool at the fissure.
function clotPoint(u: number, v: number): Point {
  const theta = u * tau, s = v * 2 - 1;
  const lobes = Math.sin(5 * theta + 4 * s) * Math.cos(6 * s - 2 * theta);
  const axialSize = 0.245 + 0.042 * Math.cos(3 * theta) + 0.018 * lobes;
  const y = clotOrigin[1] + s * axialSize;
  const end = Math.max(0, (Math.abs(s) - .54) / .46);
  const profile = Math.sqrt(Math.max(0, 1 - end ** 2));
  // Seat the waist against the exposed pool, including the space vacated by
  // the ruptured cap. Contact only with the former cap would leave a channel.
  const border = inner - poolDepth(y, theta);
  const cutSectorPlaque = theta > plaqueEnd ? poolDepth(y, plaqueEnd) * (1 - smooth(plaqueEnd, 5.62, theta)) : 0;
  // The coronally removed portion would contain the continuation of the plaque.
  const fullRadius = theta > plaqueEnd ? inner - cutSectorPlaque : border;
  return ring(y, theta, profile * (fullRadius - 0.018 * end * (1 - lobes)));
}

const clotSurface = grid(96, 52, clotPoint, (u, v) => {
  const folds = 0.5 + 0.5 * Math.sin(27 * u + 3 * Math.sin(19 * v)) * Math.cos(24 * v - 2 * Math.cos(27 * u));
  return grain('#9f3e58', u, v, 0.26).lerp(new Color('#cd646a'), folds ** 2 * 0.72);
});

function thread(points: Point[], width: number) {
  return new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p))), points.length * 2, width, 5, false);
}

// Short adherent fibrin strands follow the thrombus surface even while scrubbing.
const fibrin = Array.from({ length: 32 }, (_, i) => {
  const angle = ((i * 0.618034) % 1), start = 0.12 + ((i * 0.3743) % 0.54);
  const points: Point[] = Array.from({ length: 8 }, (_, j) => {
    const u = (angle + j * 0.005 + 0.012 * Math.sin(i + j * 0.53) + 1) % 1;
    const p = clotPoint(u, start + j / 34);
    return [p[0] + 0.002 * Math.sin(u * tau), p[1], p[2] + 0.002 * Math.cos(u * tau)];
  });
  return thread(points, 0.0028 + 0.001 * (i % 3));
});

const count = 27;

function Flow({ beat, growth, diseased }: { beat: number; growth: number; diseased: boolean }) {
  const cells = useRef<InstancedMesh>(null), trails = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!cells.current || !trails.current) return;
    const o = new Object3D();
    for (let i = 0; i < count; i++) {
      const lane = i % 3, offset = Math.floor(i / 3) / 9 + lane * 0.039;
      const distance = (offset + beat) % 1;
      const y = 1.29 - distance * 2.58;
      const divert = diseased ? Math.exp(-((y - 0.06) ** 2) / 0.16) : 0;
      const unimpeded = (lane - 1) * 0.104 + 0.018 * Math.sin(4 * y + lane)
        + divert * 0.18 + 0.035 * Math.sin(y * 2.1);
      const nearClot = 1 - smooth(0.04 + 0.30 * Math.sqrt(growth),
        0.16 + 0.30 * Math.sqrt(growth), Math.abs(y - clotOrigin[1]));
      const rightEdge = clotOrigin[0] + growth * (inner + 0.012 - clotOrigin[0]);
      const bypass = Math.max(unimpeded, rightEdge + 0.044 + (1 - growth) * lane * 0.038);
      const x = unimpeded + nearClot * (bypass - unimpeded);
      const stop = clotOrigin[1] + 0.24;
      const upstreamFade = smooth(stop - 0.03, stop + 0.11, y);
      const visibility = 1 - smooth(0.68, 1, growth) * (1 - upstreamFade);
      const clearance = 1 - smooth(inner - 0.06, inner - 0.027, x);
      const size = clearance * visibility * smooth(0, 0.05, distance) * (1 - smooth(0.95, 1, distance));
      o.position.set(x, y, 0.01 + lane * 0.024);
      o.rotation.set(0.18, 0.17 * lane, 0.18 * Math.sin(y * 3 + lane));
      o.scale.set(0.032 * size, 0.043 * size, 0.014 * size);
      o.updateMatrix();
      cells.current.setMatrixAt(i, o.matrix);
      o.position.y += 0.052;
      o.scale.set(0.006 * size, 0.053 * size, 0.005 * size);
      o.updateMatrix();
      trails.current.setMatrixAt(i, o.matrix);
    }
    cells.current.instanceMatrix.needsUpdate = trails.current.instanceMatrix.needsUpdate = true;
  }, [beat, diseased, growth]);
  return <group name="forward-flow">
    <instancedMesh ref={trails} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 5]} />
      <meshBasicMaterial color="#4eafac" transparent opacity={0.68} depthWrite={false} />
    </instancedMesh>
    <instancedMesh ref={cells} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 14, 9]} />
      <meshStandardMaterial color="#9cffe0" emissive="#368e79" emissiveIntensity={0.38} roughness={0.48} />
    </instancedMesh>
  </group>;
}

export function Artery({ diseased, phase, beat }: ArteryProps) {
  const rupture = diseased ? smooth(0.25, 0.36, phase) : 0;
  const growth = diseased ? 0.085 * smooth(0.345, 0.38, phase) + 0.915 * smooth(0.38, 0.56, phase) : 0;
  return <group name="lad-cutaway" rotation={[0.14, 0, tilt]}>
    <object3D name="lumen" position={[0.03, 0.64, 0.045]} />
    <group name="arterial-wall">
      {[arterialLining, adventitia, ...cutFaces].map((geometry, i) =>
        <mesh key={i} geometry={geometry}>
          <meshStandardMaterial vertexColors side={DoubleSide} roughness={i === 0 ? 0.5 : 0.73} />
        </mesh>)}
    </group>
    {diseased && <group name="plaque">
      {[coreSurface, coreFace].map((geometry, i) => <mesh key={i} geometry={geometry}>
        <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.86} />
      </mesh>)}
      {capSurfaces.map((geometry, i) => <mesh key={i} geometry={geometry} morphTargetInfluences={[rupture]}>
        <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.62} />
      </mesh>)}
    </group>}
    {growth > 0 && <group name="thrombus" position={clotOrigin} scale={[growth, Math.sqrt(growth), growth]}>
      <group position={[-clotOrigin[0], -clotOrigin[1], -clotOrigin[2]]}>
        <mesh geometry={clotSurface}>
          <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.67} />
        </mesh>
        {fibrin.map((geometry, i) => <mesh key={i} geometry={geometry}>
          <meshStandardMaterial color={i % 3 ? '#d89295' : '#b85b6e'} roughness={0.68} />
        </mesh>)}
      </group>
    </group>}
    <Flow beat={beat} growth={growth} diseased={diseased} />
  </group>;
}
