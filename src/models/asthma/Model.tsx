import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export type ModelProps = {
  diseased: boolean;
  breath: number;
  attack: number;
  chronic: number;
  particles: boolean;
  view: 'long' | 'cross';
};
type Point = [number, number, number];
export type Anchor = { label: string; point: Point };

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const CUT = 0;
const LENGTH = 2.35;
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const state = (p: ModelProps) => ({ attack: p.diseased ? clamp(p.attack) : 0, chronic: p.diseased ? clamp(p.chronic) : 0 });

// The same radius function supplies both the longitudinal cutaway and the transverse face.
function radius(x: number, theta: number, attack: number, chronic: number) {
  const local = Math.exp(-Math.pow(x / 1.08, 4));
  const fold = (0.035 + 0.105 * attack + 0.035 * chronic) * Math.cos(9 * theta + 0.15 * Math.sin(x * 2));
  return 0.68 - local * (0.23 * attack + 0.09 * chronic) + fold * (0.38 + 0.62 * local);
}
function outer(x: number) { return 1.02 + 0.025 * Math.sin(x * 2.1); }

function surface(inner: boolean, attack: number, chronic: number, start: number, end: number, radialOffset = 0) {
  const positions: number[] = []; const indices: number[] = [];
  const nx = 64, nt = 64;
  for (let i = 0; i <= nx; i++) {
    const x = -LENGTH + 2 * LENGTH * i / nx;
    for (let j = 0; j <= nt; j++) {
      const t = start + (end - start) * j / nt;
      const r = (inner ? radius(x, t, attack, chronic) : outer(x)) + radialOffset;
      positions.push(x, r * Math.cos(t), r * Math.sin(t));
      if (i < nx && j < nt) { const a = i * (nt + 1) + j, b = a + nt + 1; indices.push(a, b, a + 1, b, b + 1, a + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); g.setIndex(indices); g.computeVertexNormals(); return g;
}
function face(x: number, attack: number, chronic: number, cross: boolean, start = 0, end = Math.PI * 2, r0?: number, r1?: number) {
  const positions: number[] = []; const indices: number[] = []; const n = 160;
  for (let i = 0; i <= n; i++) {
    const t = start + (end - start) * i / n;
    const inner = r0 ?? radius(x, t, attack, chronic);
    const outside = r1 ?? outer(x);
    for (const r of [inner, outside]) {
      if (cross) positions.push(r * Math.sin(t), r * Math.cos(t), 0);
      else positions.push(x, r * Math.cos(t), r * Math.sin(t));
    }
    if (i < n) { const a = i * 2; indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); g.setIndex(indices); g.computeVertexNormals(); return g;
}
function ribbon(x: number, attack: number, chronic: number) {
  const positions: number[] = []; const indices: number[] = []; const n = 64;
  for (let j = 0; j <= n; j++) {
    const t = Math.PI + Math.PI * j / n;
    // Its radius follows the constricting airway instead of merely changing colour.
    const r = radius(x, t, attack, chronic) + 0.20;
    for (const dx of [-0.055, 0.055]) positions.push(x + dx, r * Math.cos(t), r * Math.sin(t));
    if (j < n) { const a = j * 2; indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); g.setIndex(indices); g.computeVertexNormals(); return g;
}


// Exposed longitudinal cut margins connect the mucosa to the outer wall.
function margin(theta: number, attack: number, chronic: number, from: number, to: number) {
  const positions: number[] = []; const indices: number[] = []; const n = 100;
  for (let i = 0; i <= n; i++) {
    const x = -LENGTH + 2 * LENGTH * i / n;
    const inner = radius(x, theta, attack, chronic), out = outer(x);
    for (const part of [from, to]) {
      const r = inner + (out - inner) * part;
      positions.push(x, r * Math.cos(theta), 0.006);
    }
    if (i < n) { const a = i * 2; indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); g.setIndex(indices); g.computeVertexNormals(); return g;
}
// A single attached deposit, sampled either as a longitudinal surface or at x=0.
function plugDepth(x: number, theta: number, severity: number) {
  const longitudinal = Math.max(0, 1 - Math.pow((x - 0.10) / 0.68, 2));
  const angular = Math.max(0, 1 - Math.pow((theta - Math.PI) / 0.85, 2));
  return severity * 0.32 * longitudinal * longitudinal * angular * angular;
}
function mucus(attack: number, chronic: number, cross: boolean) {
  const severity = attack * 0.75 + chronic * 0.22;
  const positions: number[] = []; const indices: number[] = [];
  const nx = cross ? 1 : 48, nt = 48;
  for (let i = 0; i <= nx; i++) {
    const x = cross ? 0 : -0.58 + 1.36 * i / nx;
    for (let j = 0; j <= nt; j++) {
      const theta = Math.PI - 0.85 + 1.70 * j / nt;
      const base = radius(x, theta, attack, chronic);
      // A radial deposit cannot invert through the axis, even with both sliders at 1.
      const depth = Math.min(plugDepth(x, theta, severity), base - .085);
      const r = base - depth * (cross ? i : 1);
      if (cross) positions.push(r * Math.sin(theta), r * Math.cos(theta), 0.035);
      else positions.push(x, r * Math.cos(theta), r * Math.sin(theta));
      if (i < nx && j < nt) { const a = i * (nt + 1) + j, b = a + nt + 1; indices.push(a, b, a + 1, b, b + 1, a + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); g.setIndex(indices); g.computeVertexNormals(); return g;
}

export function anchors(p: ModelProps): Anchor[] {
  const { attack, chronic } = state(p);
  const r = radius(0, 0, attack, chronic);
  if (p.view === 'cross') return [
    { label: 'Bronchus (bronş)', point: [0.76, 0.68, 0] },
    { label: 'Tunica mucosa (mukoza)', point: [0, radius(0, 0, attack, chronic), 0.04] },
    { label: 'Bronş düz kası', point: [0, -(0.92 - 0.13 * attack), 0.04] },
    { label: 'Lümen (hava yolu boşluğu)', point: [0.05, 0.08, 0.05] },
    { label: 'Arteria pulmonalis (akciğer atardamarı)', point: [-0.12, -1.34, 0] },
  ];
  return [
    { label: 'Bronchus (bronş)', point: [-1.7, 0.94, 0] },
    { label: 'Tunica mucosa (mukoza)', point: [0, r, .006] },
    { label: 'Bronş düz kası', point: [0.8, -(radius(0.8, Math.PI, attack, chronic) + 0.20), 0] },
    { label: 'Lümen (hava yolu boşluğu)', point: [-0.85, 0.05, 0] },
    { label: 'Arteria pulmonalis (akciğer atardamarı)', point: [1.1, -1.36, -0.12] },
  ];
}

function Air({ p, attack, chronic }: { p: ModelProps; attack: number; chronic: number }) {
  const b = clamp(p.breath);
  const inhale = smooth(b / 0.42);
  const exhalePhase = clamp((b - 0.42) / 0.58);
  // During an attack, the cloud clears more slowly, but completes a continuous cycle.
  const exhale = smooth(Math.pow(exhalePhase, 1 + 1.7 * attack));
  const retention = clamp(attack + 0.45 * chronic);
  return <>{Array.from({ length: 15 }, (_, i) => {
    const healthyStart = -2.02 + (i % 5) * 0.13;
    const retainedStart = 1.04 + i * 0.16;
    const start = i < 5 ? healthyStart + (retainedStart - healthyStart) * retention : healthyStart;
    const end = 1.15 + (i % 5) * 0.20;
    const filled = start + (end - start) * inhale;
    // Retained markers occupy the same distal position at both ends of the cycle.
    const x = filled + (start - filled) * exhale;
    // Allow for the folded wall and the deposit along the entire arrow, including its tip.
    const near = Math.max(0, Math.abs(x) - .17);
    const local = Math.exp(-Math.pow(near / 1.08, 4));
    const fold = (.035 + .105 * attack + .035 * chronic) * (.38 + .62 * local);
    const free = .68 - local * (.23 * attack + .09 * chronic) - fold;
    const nearestPlug = .10 + Math.max(0, Math.abs(x - .10) - .17);
    const mucusDepth = plugDepth(nearestPlug, Math.PI, attack * .75 + chronic * .22);
    const clearance = Math.max(.085, free - mucusDepth);
    const angle = i * 2.399;
    const spread = Math.min(.37, clearance - .059) * (.42 + (i % 3) * .29);
    const y = Math.cos(angle) * spread, z = Math.sin(angle) * spread;
    if (p.view === 'cross') {
      // The transverse face shows the markers while they pass its fixed plane.
      const proximity = Math.max(0, 1 - Math.abs(x) / 0.5);
      if (proximity < 0.08) return null;
      return <mesh key={i} position={[z, y, 0.12]}><sphereGeometry args={[0.045 * proximity + 0.014, 10, 8]} /><meshBasicMaterial color="#b5fff4" transparent opacity={0.8 * proximity} /></mesh>;
    }
    const moving = b > 0.015 && b < 0.985 && Math.abs(b - 0.42) > 0.015;
    const trailDirection = b < 0.42 ? -1 : 1;
    const direction = -trailDirection;
    return <group key={i} position={[x, y, z]}>
      <mesh><sphereGeometry args={[0.055, 12, 8]} /><meshStandardMaterial color="#b5fff4" emissive="#50dccc" emissiveIntensity={0.6} /></mesh>
      {moving && <>
        <mesh position={[trailDirection * 0.095, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.008, 0.018, 0.14, 8]} /><meshBasicMaterial color="#9de8df" transparent opacity={0.6} /></mesh>
        <mesh position={[direction * 0.085, 0, 0]} rotation={[0, 0, -direction * Math.PI / 2]}><coneGeometry args={[0.042, 0.105, 8]} /><meshBasicMaterial color="#d2fff5" /></mesh>
      </>}
    </group>;
  })}</>;
}

export default function Model(p: ModelProps) {
  const { attack, chronic } = state(p);
  const geometry = useMemo(() => ({
    inner: surface(true, attack, chronic, Math.PI, 2 * Math.PI),
    outer: surface(false, attack, chronic, Math.PI, 2 * Math.PI),
    left: face(-LENGTH, attack, chronic, false, Math.PI, 2 * Math.PI),
    right: face(LENGTH, attack, chronic, false, Math.PI, 2 * Math.PI),
    section: face(CUT, attack, chronic, true),
    muscle: Array.from({ length: 9 }, (_, i) => ribbon(-1.6 + i * 0.4, attack, chronic)),
    mark: ribbon(CUT, attack, chronic),
    margins: [Math.PI, 2 * Math.PI].flatMap(t => [margin(t, attack, chronic, 0, 0.35), margin(t, attack, chronic, 0.35, 0.7), margin(t, attack, chronic, 0.7, 1)]),
    mucusLong: mucus(attack, chronic, false), mucusCross: mucus(attack, chronic, true),
    muscleSection: face(CUT, attack, chronic, true, 0, Math.PI * 2, 0.88 - 0.13 * attack, 0.96 - 0.13 * attack),
  }), [attack, chronic]);
  useEffect(() => () => {
    geometry.inner.dispose(); geometry.outer.dispose(); geometry.left.dispose(); geometry.right.dispose();
    geometry.section.dispose(); geometry.mark.dispose(); geometry.muscleSection.dispose(); geometry.mucusLong.dispose(); geometry.mucusCross.dispose();
    geometry.margins.forEach(g => g.dispose());
    geometry.muscle.forEach(g => g.dispose());
  }, [geometry]);
  const plug = attack * 0.75 + chronic * 0.22;
  const material = { side: THREE.DoubleSide };
  return <group>
    {p.view === 'long' ? <>
      <mesh geometry={geometry.outer}><meshPhysicalMaterial color="#499c99" transparent opacity={0.28} roughness={0.38} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <mesh geometry={geometry.inner}><meshStandardMaterial color="#bb8db8" roughness={0.65} {...material} /></mesh>
      {[geometry.left, geometry.right].map((g, i) => <mesh key={i} geometry={g}><meshStandardMaterial color="#87b7ae" roughness={0.7} {...material} /></mesh>)}
      {geometry.margins.map((g, i) => <mesh key={i} geometry={g}><meshStandardMaterial color={['#c19bb8', '#977ca8', '#749f9c'][i % 3]} roughness={0.8} side={THREE.DoubleSide} /></mesh>)}
      {geometry.muscle.map((g, i) => <mesh key={i} geometry={g}><meshStandardMaterial color="#a46fb1" roughness={0.7} {...material} /></mesh>)}
      <mesh position={[0, 0.98, 0.035]}><boxGeometry args={[0.065, 0.14, 0.025]} /><meshBasicMaterial color="#9de8c3" /></mesh>
      {/* A separate pulmonary vessel runs beside the airway. */}
      <mesh position={[0, -1.34, -0.12]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.17, 0.17, 4.7, 32]} /><meshStandardMaterial color="#5579c7" roughness={0.45} /></mesh>
      {plug > 0.001 && <mesh geometry={geometry.mucusLong}><meshStandardMaterial color="#d9c67a" roughness={0.48} side={THREE.DoubleSide} /></mesh>}
    </> : <>
      <mesh geometry={geometry.section}><meshStandardMaterial color="#b88eb4" roughness={0.7} {...material} /></mesh>
      <mesh geometry={geometry.muscleSection} position={[0, 0, 0.012]}><meshStandardMaterial color="#8460a5" {...material} /></mesh>
      <mesh position={[-0.12, -1.34, 0]}><circleGeometry args={[0.17, 32]} /><meshStandardMaterial color="#5579c7" side={THREE.DoubleSide} /></mesh>
      {plug > 0.001 && <mesh geometry={geometry.mucusCross}><meshStandardMaterial color="#d9c67a" roughness={0.48} side={THREE.DoubleSide} /></mesh>}
      <mesh position={[0, 1.09, 0.05]}><sphereGeometry args={[0.055, 12, 8]} /><meshBasicMaterial color="#9de8c3" /></mesh>
    </>}
    {p.particles && <Air p={p} attack={attack} chronic={chronic} />}
  </group>;
}
