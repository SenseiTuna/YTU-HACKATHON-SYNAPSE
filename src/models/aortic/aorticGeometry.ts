import { BufferGeometry, Color, Float32BufferAttribute, MathUtils, Vector3 } from 'three';
import type { Point } from '../../anatomy/geometry';

export type AorticVariant = 'healthy' | 'diseased';
const TAU = Math.PI * 2;
const span = TAU / 3;
const { lerp, clamp, smoothstep } = MathUtils;
const polar = (angle: number, r: number, y: number): Vector3 =>
  new Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r);

// The apical long axis points towards the patient's left. Dimensions are schematic.
export const AORTIC_TARGET: Point = [0, 0, 0];
export const AORTIC_ANCHORS: { id: string; label: string; position: Point }[] = [
  { id: 'valva-aortae', label: 'Valva aortae (aort kapağı)', position: [-0.94, 0.01, -0.24] },
  { id: 'ventriculus-sinister', label: 'Ventriculus sinister (sol karıncık)', position: [0.69, -1.62, -0.48] },
  { id: 'aorta-ascendens', label: 'Aorta ascendens (çıkan aort)', position: [-0.90, 1.63, -0.46] },
];

export function openingAt(phase: number) {
  return smoothstep(phase, 0.18, 0.48) * (1 - smoothstep(phase, 0.54, 0.78));
}

type Sampler = (u: number, v: number, morph: number) => Vector3;
type Shade = (u: number, v: number) => Color;

/** A pair of homologous indexed surfaces; positions AND normals interpolate on the GPU. */
function surface(cols: number, rows: number, sample: Sampler, shade: Shade) {
  const geometry = new BufferGeometry();
  const target = new BufferGeometry();
  const positions: number[] = [], targetPositions: number[] = [], colors: number[] = [], faces: number[] = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, v = j / rows;
      positions.push(...sample(u, v, 0).toArray());
      targetPositions.push(...sample(u, v, 1).toArray());
      colors.push(...shade(u, v).toArray());
      if (i < cols && j < rows) {
        const a = j * (cols + 1) + i, b = a + cols + 1;
        faces.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  target.setAttribute('position', new Float32BufferAttribute(targetPositions, 3));
  target.setIndex(geometry.index);
  target.computeVertexNormals();
  geometry.morphAttributes.position = [target.getAttribute('position')];
  geometry.morphAttributes.normal = [target.getAttribute('normal')];
  geometry.computeBoundingSphere();
  return geometry;
}

const mineral = new Color('#d2c2a2');
const cuspBase = new Color('#77aa9f');
const cuspEdge = new Color('#c8d9bc');
const basalBlue = new Color('#366b78');
const lip = new Color('#e0ead2');

function deposits(u: number, v: number, index: number) {
  // Broad plaques on the aortic aspect. Their irregular borders never bridge commissures.
  const offset = [0.043, -0.034, 0.008][index];
  const ridge = Math.exp(-(((u - 0.49 - offset) / 0.26) ** 2 + ((v - 0.55 - 0.055 * Math.cos(14 * u + index)) / 0.18) ** 2));
  const lobe = Math.exp(-(((u - 0.71 + offset) / 0.11) ** 2 + ((v - 0.43) / 0.15) ** 2));
  const grain = (Math.sin(40*u + 13*v + index) * Math.sin(31*v - 11*u) + 1) / 2;
  const crags = 0.57 + 0.32 * grain + 0.11 * Math.cos(52*u - 24*v + index);
  const belly = smoothstep(v, 0.04, 0.19) * (1 - smoothstep(v, 0.77, 0.95));
  const clearCommissures = smoothstep(Math.min(u, 1-u), 0.02, 0.13);
  return clamp((ridge + 0.58 * lobe) * crags, 0, 1) * belly * clearCommissures;
}

function cuspPoint(index: number, diseased: boolean, u: number, v: number, opening: number) {
  const theta = (index + u - 0.5) * span;
  const wave = Math.sin(Math.PI * u);
  const hinge = polar(theta, 1 + 0.017 * wave, 0.33 - 0.48 * wave);
  // In diastole each half-edge coincides with its neighbour from commissure to central nodule.
  const arm = Math.abs(2*u - 1);
  const seamAngle = (index + (u < 0.5 ? -0.5 : 0.5)) * span;
  const closed = polar(seamAngle, arm, 0.12 + 0.21 * arm);
  const healthyRadius = 1 - 0.21 * wave;
  const open = polar(theta, healthyRadius, 0.33 + 0.23 * wave);
  const restricted = diseased ? 0.31 + 0.018 * Math.cos(index * 2 + Math.PI*u) : 1;
  const excursion = opening * restricted;
  const edge = closed.lerp(open, excursion);
  const point = hinge.lerp(edge, v);
  // Pocket viewed from the aortic side; the attachment dips deepest at the belly of each cusp.
  const belly = Math.sin(Math.PI * v) * wave;
  point.y -= belly * (0.16 - 0.07 * excursion);
  if (diseased) {
    const plaque = deposits(u, v, index);
    point.y += 0.18 * plaque;
    point.x -= Math.sin(theta) * 0.047 * plaque;
    point.z -= Math.cos(theta) * 0.047 * plaque;
  }
  return point;
}

function cuspShade(index: number, diseased: boolean, u: number, v: number) {
  const wave = Math.sin(Math.PI*u);
  const fibers = Math.sin(105*v + 7*Math.cos(6*u) + 2*Math.sin(16*u + 3*v));
  const color = basalBlue.clone().lerp(cuspBase, 0.44 + 0.46*v + 0.08*wave);
  color.lerp(cuspEdge, 0.20*wave + 0.30*smoothstep(v, 0.66, 1));
  color.multiplyScalar(0.99 + 0.036*fibers + 0.025*Math.sin(56*u + 24*v));
  if (diseased) {
    const plaque = deposits(u, v, index);
    color.lerp(mineral, 0.94 * smoothstep(plaque, 0.16, 0.57));
    color.multiplyScalar(1 + 0.07*Math.sin(70*v + 61*u) * smoothstep(plaque, 0.2, 0.55));
  }
  return color;
}

export function leaflets(variant: AorticVariant) {
  const diseased = variant === 'diseased';
  return [0, 1, 2].map(index => {
    const point = (u: number, v: number, open: number) => cuspPoint(index, diseased, u, v, open);
    const sheet = surface(80, 42, point, (u, v) => cuspShade(index, diseased, u, v));
    // Rolled free edge; build a small closed sweep on the moving material edge itself.
    const edge = surface(72, 8, (u, v, open) => {
      const center = point(u, 1, open);
      const tangent = point(Math.min(1, u + 0.003), 1, open)
        .sub(point(Math.max(0, u - 0.003), 1, open)).normalize();
      const side = new Vector3().crossVectors(tangent, new Vector3(0, 1, 0)).normalize();
      const up = new Vector3().crossVectors(side, tangent).normalize();
      const radius = (diseased ? 0.019 : 0.012) + 0.012 * Math.exp(-(((u - 0.5) / 0.065) ** 2));
      return center.addScaledVector(side, Math.cos(v*TAU)*radius).addScaledVector(up, Math.sin(v*TAU)*radius);
    }, () => lip);
    return { sheet, edge };
  });
}

// Rows give y, internal radius, myocardial thickness and centreline x.
const levels = [
  [-3.45, 0.006, 0.03, 0.69], [-3.30, 0.05, 0.27, 0.65], [-2.95, 0.30, 0.40, 0.59],
  [-2.50, 0.56, 0.43, 0.53], [-1.92, 0.85, 0.42, 0.45], [-1.46, 0.99, 0.37, 0.35],
  [-1.02, 1.05, 0.30, 0.21], [-0.62, 1.00, 0.19, 0.08], [-0.25, 0.98, 0.11, 0.00],
  [-0.09, 1.00, 0.087, 0.00], [0.16, 1.065, 0.074, 0.00], [0.37, 1.085, 0.065, -0.01],
  [0.61, 1.055, 0.062, -0.025], [0.89, 0.935, 0.064, -0.053], [1.35, 0.90, 0.070, -0.105],
  [1.84, 0.90, 0.072, -0.18], [2.05, 0.91, 0.072, -0.20],
];

// Cubic Hermite interpolation with slopes measured along y rather than row indices.
function crossSection(y: number) {
  let i = 0;
  while (i < levels.length - 2 && y > levels[i+1][0]) i++;
  const a = levels[i], b = levels[i+1], prev = levels[Math.max(0,i-1)], next = levels[Math.min(levels.length-1,i+2)];
  const dy = b[0] - a[0], t = clamp((y - a[0])/dy, 0, 1), t2 = t*t, t3 = t2*t;
  return [1,2,3].map(k => (2*t3-3*t2+1)*a[k] + (-2*t3+3*t2)*b[k] +
    (t3-2*t2+t)*dy*(b[k]-prev[k])/(b[0]-prev[0]) +
    (t3-t2)*dy*(next[k]-a[k])/(next[0]-a[0]));
}

function wallPoint(theta: number, y: number, depth: number) {
  const [inner, thickness, center] = crossSection(y);
  const muscle = smoothstep(-y, 0.36, 1.20);
  const sinus = Math.exp(-(((y - 0.33) / 0.43) ** 2));
  const ridges = 0.5 + 0.5 * Math.sin(15*theta - 2.7*y + 1.7*Math.sin(3*theta + 2*y));
  const ridges2 = 0.5 + 0.5 * Math.sin(9*theta + 4.6*y + 0.9*Math.sin(5*theta - 3*y));
  const relief = (0.13*ridges**5 + 0.05*ridges2**6) * muscle * (1-depth);
  let radius = inner * (1 - relief + muscle*0.036*Math.cos(3*theta + 0.8*y));
  radius += 0.075*sinus*Math.cos(3*theta) + thickness*depth;
  return new Vector3(center + radius*Math.sin(theta), y, radius*Math.cos(theta)*(1 - 0.19*muscle));
}

const muscleColor = new Color('#555579'), chamberColor = new Color('#414366'), cutMuscle = new Color('#b997a9');
const vascular = new Color('#527f85'), intima = new Color('#385d68'), cutWall = new Color('#9dc1b7');
function wallShade(theta: number, y: number, depth: number, cut: boolean) {
  const cardiac = smoothstep(-y, 0.16, 0.73);
  const color = (cut ? cutWall : depth ? vascular : intima).clone()
    .lerp(cut ? cutMuscle : depth ? muscleColor : chamberColor, cardiac);
  const grain = Math.sin(theta*12 + y*4 + Math.sin(theta*3 + y));
  const striae = cut ? Math.sin(depth*62 + 2*Math.sin(y*14) + y*19) :
    Math.sin(43*theta + 5*y + 2*Math.sin(3*theta + 4*y));
  return color.multiplyScalar(0.99 + 0.055*grain + 0.055*striae);
}

export function wallSegment(yLow: number, yHigh: number) {
  const angle = (u: number, section: number) => lerp(1.34 * section, TAU - 1.34 * section, u);
  const height = (v: number, section: number) => {
    const full = lerp(yLow, yHigh, v);
    return lerp(clamp(full, -0.26, 0.53), full, section);
  };
  const parts: BufferGeometry[] = [];
  for (const depth of [0, 1]) {
    parts.push(surface(100, 64, (u,v,s) => wallPoint(angle(u,s),height(v,s),depth),
      (u,v) => wallShade(angle(u,1),height(v,1),depth,false)));
  }
  for (const edge of [0, 1]) {
    parts.push(surface(9, 64, (d,v,s) => wallPoint(angle(edge,s),height(v,s),d),
      (d,v) => wallShade(angle(edge,1),height(v,1),d,true)));
  }
  for (const end of [0, 1]) {
    // The chamber and vessel join seamlessly at -0.16; do not cap that junction.
    if ((end === 0 && yLow > -3) || (end === 1 && yHigh < 0)) continue;
    parts.push(surface(100, 4, (u,d,s) => wallPoint(angle(u,s),height(end,s),d),
      (u,d) => wallShade(angle(u,1),height(end,1),d,true)));
  }
  return parts;
}

/** Stream tubes contract well inside the triangular orifice and expand after ejection. */
export function jetOpening(opening: number) {
  // The finite rolled margins still coapt at the very beginning/end of excursion.
  return clamp((opening - 0.24) / 0.76, 0, 1);
}

export function flowPoint(t: number, lane: number, variant: AorticVariant, opening: number): Vector3 {
  const y = lerp(-2.58, 1.99, t);
  const [inner,, center] = crossSection(y);
  const valve = variant === 'healthy' ? 0.58 : 0.16;
  const upstream = 1 - smoothstep(y, -1.40, -0.02);
  const downstream = smoothstep(y, 0.72, 1.99);
  const radius = Math.min(inner * 0.60, valve * jetOpening(opening) + 0.39*upstream + 0.15*downstream);
  const theta = lane * 2.39996 + (1-upstream)*0.23 + downstream*0.23;
  const factor = Math.sqrt((lane + 0.6) / 10);
  return new Vector3(center + radius*factor*Math.sin(theta), y, radius*factor*Math.cos(theta));
}
