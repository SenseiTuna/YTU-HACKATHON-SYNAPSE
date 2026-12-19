import { BufferGeometry, Color, Float32BufferAttribute, MathUtils, Vector3 } from 'three';
import type { Point } from '../../anatomy/geometry';
import { ejectionEnd, ejectionStart } from '../../atlas/valveClock.ts';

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
  return smoothstep(phase, ejectionStart, 0.43) * (1 - smoothstep(phase, 0.54, ejectionEnd));
}

type Sampler = (u: number, v: number, morph: number) => Vector3;
type Shade = (u: number, v: number) => Color;

/** A pair of homologous indexed surfaces; positions AND normals interpolate on the GPU. */
function surface(cols: number, rows: number, sample: Sampler, shade: Shade) {
  const geometry = new BufferGeometry();
  const target = new BufferGeometry();
  const positions: number[] = [], targetPositions: number[] = [], colors: number[] = [], faces: number[] = [], uvs: number[] = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, v = j / rows;
      uvs.push(u,v);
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
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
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

const mineral = new Color('#ffe8ad');
const cuspBase = new Color('#d78d76');
const cuspEdge = new Color('#ffcfa7');
const insertion = new Color('#782634');
const lip = new Color('#f4bf9b');

// Fixed in material coordinates. The first sites are also landmarks for the viewer.
// Each row gives u, v, half-width, half-height and relative prominence.
const clusters = [
  [[.43,.39,.14,.20,.92],[.62,.29,.09,.13,.86],[.28,.27,.08,.12,.46],[.52,.61,.065,.1,.58]],
  [[.58,.38,.13,.19,.97],[.33,.46,.11,.16,.83],[.46,.23,.09,.13,.78],[.68,.54,.06,.09,.45]],
  [[.51,.33,.13,.20,.88],[.68,.44,.085,.13,.71],[.31,.27,.10,.10,.82],[.40,.50,.084,.14,.56]],
];

/** The aortic face bears the nodules. The free margin and commissures stay clear. */
export function deposits(u: number, v: number, index: number) {
  if (v<=.035 || v>=.88 || u<=.08 || u>=.92) return 0;
  let height=0;
  for (const [x,y,w,h,weight] of clusters[index]) {
    const r2=((u-x)/w)**2 + ((v-y)/h)**2;
    if (r2 < 4) height += weight*Math.exp(-1.45*r2);
  }
  const grain = Math.sin(48*u+19*v+index)*Math.cos(57*v-24*u)
    + .56*Math.sin(103*v+64*u)*Math.sin(97*u+index);
  return clamp(height*(1+.27*grain),0,1)*smoothstep(v,.035,.14)
    *(1-smoothstep(v,.69,.88))*smoothstep(Math.min(u,1-u),.08,.18);
}

// Both adjacent cusps use the exact same commissure and curved coaptation line.
const rootAngle = (a:number) => a + .063*Math.sin(a+.47) + .031*Math.cos(2*a);
function attachment(a:number, wave:number) {
  return wallPoint(rootAngle(a), .33-.49*wave, 0);
}

function cuspPoint(index: number, diseased: boolean, u: number, v: number, opening: number) {
  const angle = (index + u - 0.5) * span;
  const theta = rootAngle(angle);
  const wave = Math.sin(Math.PI * u);
  const hinge = attachment(angle, wave);
  // In diastole each half-edge coincides with its neighbour from commissure to central nodule.
  const arm = Math.abs(2*u - 1);
  const seamAngle = (index + (u < 0.5 ? -0.5 : 0.5)) * span;
  const closed = new Vector3(.022,.13,-.018).lerp(attachment(seamAngle,0), arm);
  closed.addScaledVector(polar(rootAngle(seamAngle)+Math.PI/2,1,0),.047*Math.sin(arm*Math.PI));
  closed.y -= .046*Math.sin(Math.PI*arm);
  const open = attachment(angle,0).lerp(polar(theta,.80+.025*Math.sin(4*theta),.54),wave);
  // Restricted movement at the leaflet base leaves a small, irregular central opening.
  const restricted = diseased ? (.21+.115*wave+.029*Math.cos(3*index+9*u)) * wave**3 : 1;
  const excursion = opening * restricted;
  const edge = closed.lerp(open, excursion);
  if (diseased) {
    // As the rim lifts, the central nodule rounds off instead of forming a spurious notch.
    const rounded = polar(theta,.253+.039*Math.cos(index*4+7*u),.252);
    edge.lerp(rounded,opening*(1-smoothstep(arm,.035,.39)));
  }
  const point = hinge.lerp(edge, v);
  // Pocket viewed from the aortic side; the attachment dips deepest at the belly of each cusp.
  const belly = Math.sin(Math.PI * v) * wave;
  point.y -= belly * (0.133 - 0.084 * excursion);
  const fold = .013*Math.cos(12*u+index)*Math.sin(4*v+u) + .004*Math.sin(27*v+4*u);
  point.y += belly*fold;
  point.addScaledVector(polar(theta,1,0),belly*(.08+fold));
  if (diseased) {
    const plaque = deposits(u, v, index);
    point.y += .158 * plaque;
    point.addScaledVector(polar(theta,1,0), -.061*plaque);
  }
  return point;
}

// Follow a point on the exact morph used by the WebGL mesh. The two landmarks
// are at matching material coordinates on the leftmost visible leaflet.
export function leafletLandmark(variant:AorticVariant, phase:number) {
  const index=2, [x,y]=clusters[index][0];
  const u=Math.round(x*80)/80, v=Math.round(y*66)/66;
  const point=(open:number)=>cuspPoint(index,variant==='diseased',u,v,open);
  return point(0).lerp(point(1),openingAt(phase));
}

function cuspShade(index: number, diseased: boolean, u: number, v: number) {
  const wave = Math.sin(Math.PI*u);
  const fibers = Math.sin(105*v + 7*Math.cos(6*u) + 2*Math.sin(16*u + 3*v));
  const color = insertion.clone().lerp(cuspBase, .08+.74*smoothstep(v,0,.56)+.12*wave);
  color.lerp(cuspEdge, .15*wave + .45*smoothstep(v,.72,1));
  color.multiplyScalar((.64+.36*wave)*( .97+.052*fibers+.036*Math.sin(56*u+24*v)));
  if (diseased) {
    const plaque = deposits(u, v, index);
    color.lerp(mineral, smoothstep(plaque,.086,.46));
    color.multiplyScalar(.9 + .14*Math.cos(89*v + 74*u)*smoothstep(plaque,.08,.5));
  }
  return color;
}

export function leaflets(variant: AorticVariant) {
  const diseased = variant === 'diseased';
  return [0, 1, 2].map(index => {
    const point = (u: number, v: number, open: number) => cuspPoint(index, diseased, u, v, open);
    const sheet = surface(80, 66, point, (u, v) => cuspShade(index, diseased, u, v));
    // Rolled free edge; build a small closed sweep on the moving material edge itself.
    const edge = surface(80, 10, (u, v, open) => {
      const center = point(u, 1, open);
      const tangent = point(Math.min(1, u + 0.003), 1, open)
        .sub(point(Math.max(0, u - 0.003), 1, open)).normalize();
      const side = new Vector3().crossVectors(tangent, new Vector3(0, 1, 0)).normalize();
      const up = new Vector3().crossVectors(side, tangent).normalize();
      const radius = (diseased ? 0.020 : 0.011) + 0.018 * Math.exp(-(((u - 0.5) / 0.05) ** 2));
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

const muscleColor = new Color('#a03636'), chamberColor = new Color('#70232a'), cutMuscle = new Color('#ce6454');
const vascular = new Color('#ad4541'), intima = new Color('#94413b'), cutWall = new Color('#e69771');
function wallShade(theta: number, y: number, depth: number, cut: boolean) {
  const cardiac = smoothstep(-y, 0.16, 0.73);
  const color = (cut ? cutWall : depth ? vascular : intima).clone()
    .lerp(cut ? cutMuscle : depth ? muscleColor : chamberColor, cardiac);
  const grain = Math.sin(theta*12 + y*4 + Math.sin(theta*3 + y));
  const striae = cut ? Math.sin(depth*62 + 2*Math.sin(y*14) + y*19) :
    Math.sin(43*theta + 5*y + 2*Math.sin(3*theta + 4*y));
  const shadows = cut || depth ? 1 : .46 + .4*smoothstep(y,-2.8,1.5);
  return color.multiplyScalar(shadows*(.96 + .103*grain + .075*striae));
}

export function wallSegment(yLow: number, yHigh: number) {
  const angle = (u: number, section: number) => lerp(Math.PI/2 * section, TAU - Math.PI/2 * section, u);
  const height = (v: number, section: number) => {
    const full = lerp(yLow, yHigh, v);
    return lerp(clamp(full,-.38,.67), full, section);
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

// Recessed dark field behind the short-axis specimen. It has no role in flow or picking.
export function lumenBackdrop() {
  const center = new Color('#17050c'), rim = new Color('#450914');
  const g=surface(96,18,(u,v) => wallPoint(u*TAU,-.38,0)
    .lerp(new Vector3(.14,-1.35,0),v), (_u,v)=>rim.clone().lerp(center,smoothstep(v,0,.66)));
  g.morphAttributes={};
  return g;
}

/** Stream tubes contract well inside the triangular orifice and expand after ejection. */
export function jetOpening(opening: number) {
  // The finite rolled margins still coapt at the very beginning/end of excursion.
  return clamp((opening - 0.24) / 0.76, 0, 1);
}

export function flowPoint(t: number, lane: number, variant: AorticVariant, opening: number): Vector3 {
  // Move a marker more quickly near the stenotic throat; the guides do not
  // encode a measured velocity, flow rate or transvalvular gradient.
  const x = t - .59;
  const jet = variant==='diseased' ? .77 : .15;
  const y = lerp(-2.58, 1.99, t + jet*x*Math.exp(-((x/.147)**2))*4*t*(1-t));
  const [inner,, center] = crossSection(y);
  const valve = variant === 'healthy' ? 0.58 : 0.128;
  const upstream = 1 - smoothstep(y, -1.40, -0.02);
  const downstream = smoothstep(y, 0.72, 1.99);
  const radius = Math.min(inner * 0.60, valve * jetOpening(opening) + 0.39*upstream + 0.15*downstream);
  const theta = lane * 2.39996 + (1-upstream)*0.23 + downstream*0.23;
  const factor = Math.sqrt((lane + 0.6) / 10);
  return new Vector3(center + radius*factor*Math.sin(theta), y, radius*factor*Math.cos(theta));
}
