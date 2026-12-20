import { caseContraction, phaseAt, phaseProgress } from '../../atlas/cardiacCycle';
import { BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three';

export type Point = [number, number, number];
export const tau = 2 * Math.PI;
export const clamp = (x: number) => Math.min(1, Math.max(0, Number.isFinite(x) ? x : 0));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function contraction(phase: number) {
  return caseContraction(clamp(phase));
}

export function valveOpening(phase: number) {
  const time = clamp(phase);
  if (phaseAt(time) === 'filling') return 0;
  const systole = phaseProgress(time, 'pumping');
  return clamp(Math.min((systole - .09) / .15, (1 - systole) / .10));
}

export type Surface = (u: number, v: number, chronic: number, squeeze: number) => Point;
type Tint = (u: number, v: number) => Color;
export function surface(cols: number, rows: number, position: Surface, tint?: Tint, morph = true) {
  const base: number[] = [];
  const uv: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const deltas: number[][] = [[], []];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, v = j / rows;
      const p = position(u, v, 0, 0);
      base.push(...p);
      uv.push(u, v);
      if (tint) {
        const color = tint(u, v);
        colors.push(color.r, color.g, color.b);
      }
      if (morph) {
        const remodeled = position(u, v, 1, 0);
        const contracted = position(u, v, 0, 1);
        for (let k = 0; k < 3; k++) {
          deltas[0].push(remodeled[k] - p[k]);
          deltas[1].push(contracted[k] - p[k]);
        }
      }
      if (i < cols && j < rows) {
        const a = j * (cols + 1) + i, b = a + cols + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(base, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  if (tint) g.setAttribute('color', new Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  if (morph) {
    g.morphTargetsRelative = true;
    g.morphAttributes.position = deltas.map(d => new Float32BufferAttribute(d, 3));
    // Deformed normals keep the chamber and valve lit when viewed edge-on.
    const normal = g.getAttribute('normal');
    g.morphAttributes.normal = deltas.map(d => {
      const variant = new BufferGeometry();
      variant.setAttribute('position', new Float32BufferAttribute(base.map((x, k) => x + d[k]), 3));
      variant.setIndex(indices);
      variant.computeVertexNormals();
      const changed = variant.getAttribute('normal');
      const result = new Float32BufferAttribute(Array.from(changed.array, (x, k) => x - normal.array[k]), 3);
      variant.dispose();
      return result;
    });
  }
  return g;
}

export function tissueTexture() {
  // Local, seamless histological suggestion. No external textures or patient data.
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#d2d1db';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  let seed = 381925;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 16500; i++) {
    const x = rnd() * canvas.width, y = rnd() * canvas.height;
    const length = 2 + Math.pow(rnd(), 2) * 63;
    const slope = .35 * Math.sin(x * Math.PI / 256 + y / 48) + .13 * Math.cos(y / 27);
    ctx.strokeStyle = rnd() > .56 ? 'rgba(255,255,255,.42)' : 'rgba(43,35,62,.26)';
    ctx.lineWidth = .4 + rnd() * 1.4;
    for (const offset of [0, -1024]) {
      const start = x + offset;
      ctx.beginPath();
      ctx.moveTo(start, y);
      ctx.quadraticCurveTo(start + length * .54, y + length * slope - 2, start + length, y + length * slope);
      ctx.stroke();
    }
  }
  const map = new CanvasTexture(canvas);
  map.wrapS = RepeatWrapping;
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

const cx = .19, cy = -.015;
const septalStart = 1.13, septalEnd = 4.08;
const septum = (a: number) => Math.sin(Math.PI * clamp((a - septalStart) / (septalEnd - septalStart)));
export function ringPoint(theta: number, layer: 'outer' | 'inner', d = 0, s = 0): Point {
  const a = (theta % tau + tau) % tau;
  const shared = septum(a);
  const outer = layer === 'outer';
  // The RV-facing surface flattens toward the septum, both insertions are
  // mobile. Short-axis shortening and rotation share a clock with ejection.
  const organic = 1 + .032 * Math.cos(3*a - .6) + .019 * Math.sin(2*a + .3) - .046 * shared ** 4;
  const relief = .013 * Math.sin(11*a + .4) + .010 * Math.sin(7*a) + .007 * Math.cos(23*a - 1);
  const radius = outer ? .853 + .03*d - (.021+.01*shared)*s
    : .63 - (.169 + .014*shared)*d - (.136 + .009*Math.cos(a))*s + relief;
  const r = radius * organic, angle = a + s * (outer ? .029 : .051);
  return [cx + Math.cos(angle)*r, cy + Math.sin(angle)*r*1.065, .115];
}
function ringMix(u: number, v: number, d: number, s: number): Point {
  const a = ringPoint(u*tau, 'outer', d, s), b = ringPoint(u*tau, 'inner', d, s);
  const grain = Math.sin(36*u*tau + 5*v) + Math.sin(41*v + 2*Math.sin(7*u*tau));
  return [mix(a[0],b[0],v),mix(a[1],b[1],v),
    .115 + (.012 + .0025*grain) * Math.sin(Math.PI*v)];
}
const shade = (hex: string) => new Color(hex);
function cutTint(u: number, v: number, freeWall: boolean) {
  // Vary the fascicle direction through the wall rather than drawing
  // concentric boundaries inside continuous myocardium.
  const a = u*tau;
  const fiber = Math.sin(46*v + 2*Math.sin(4*a)+.75*Math.sin(15*a+v*6));
  const cross = Math.sin(33*a + 6*v - 12*v*v);
  const muscle = shade('#ab5251').lerp(shade('#df9b80'),
    .21 + .08*fiber + .062*cross + .12*Math.sin(9*v+Math.sin(3*a))**2);
  const fat = .064 + .023*Math.sin(a*13) + .021*Math.sin(a*22+.9);
  if (v < .12 && freeWall) muscle.lerp(shade('#f4cd92'),clamp((fat-v)*32) * (.88+.10*cross));
  if (v < .046 && !freeWall) muscle.lerp(shade('#e8bbb0'),.68*(1-v/.046));
  return muscle.lerp(shade('#f5c2a6'), .86 * clamp((v-.945)/.055));
}
const rvExtent = (u: number) => Math.pow(Math.max(0, Math.sin(Math.PI * u)), .72);

export function rvPoint(u: number, v: number, d = 0, s = 0): Point {
  const theta = mix(septalStart, septalEnd, u);
  const p = ringPoint(theta, 'outer', d, s), span = rvExtent(u);
  const dx = (-.57 + .15 * s) * span, dy = (.18 - .035 * s) * span;
  return [p[0] + dx * v, p[1] + dy * v, p[2]];
}

function endocardium(a: number, v: number, d: number, s: number): Point {
  const p = ringPoint(a + v*(.14 + .082*s), 'inner', d, s);
  const folds = (.5+.5*Math.cos(19*a + 2*Math.sin(a*4) + 5*v)) ** 4;
  const taper = Math.cos(v*Math.PI/2) * (1 - .070*Math.sin(Math.PI*v)*folds);
  return [cx + (p[0]-cx)*taper + .078*v, cy + (p[1]-cy)*taper, .115-(.79-.085*s)*v];
}

// Short-axis section viewed towards the apex. Both muscles arise from the
// free wall. Two adjoining heads share the posteromedial muscle's base.
function papillaryMuscle(angle: number, split: number) {
  return surface(36,24,(u,v,d,s) => {
    const depth = .68 - .646*v;
    const a = angle + split*.119*v*v + .055*Math.sin(Math.PI*v);
    const p = endocardium(a,depth,d,s);
    const offset = -.041 + (.207-.052*d-.037*s)*Math.sin(v*1.74);
    const f = u*tau, taper = Math.sin(Math.PI*v)**.34;
    const r = (split ? .069 : .101)*taper * (1+.105*s+.05*d+.083*Math.sin(5*f+2*v));
    const radial = .81*r*Math.cos(f) - offset;
    const lateral = r*Math.sin(f);
    return [p[0]+radial*Math.cos(a)-lateral*Math.sin(a),
      p[1]+radial*Math.sin(a)+lateral*Math.cos(a),p[2]];
  }, (u,v)=>shade('#793a41').lerp(shade('#f0afa0'),.08+.66*v+.067*Math.sin(9*u*tau+v)));
}

// Ridges bridge adjacent points of the moving endocardium. Their ends
// disappear into the same surface in both diastole and systole.
function trabecula(index: number) {
  const anchor = tau*(index+.23*Math.sin(index*17))/17;
  return surface(12,22,(u,v,d,s)=>{
    const depth = .026 + .076*(1+Math.sin(index*5)) + .57*v;
    const a = anchor + (.16+.16*Math.sin(index*3))*v+.06*Math.sin(index+5*v);
    const p = endocardium(a,depth,d,s);
    const turn = u*tau;
    const envelope = Math.sin(Math.PI*v);
    const r = (.019+.007*Math.sin(index*7)) * envelope**.43;
    const radial = .009 - .034*envelope + r*Math.cos(turn);
    return [p[0]+radial*Math.cos(a)-r*Math.sin(turn)*Math.sin(a),
      p[1]+radial*Math.sin(a)+r*Math.sin(turn)*Math.cos(a), p[2]];
  },(_u,v)=>shade('#c68377').lerp(shade('#3b2233'),.24+v*.67));
}

export function makeSection() {
  const face = surface(216, 40, ringMix, (u,v)=>cutTint(u,v,septum(u*tau)<.005));
  const outer = surface(128, 18, (u, v, d, s) => {
    const p = ringPoint(u * tau, 'outer', d, s), taper = 1 - .28 * v ** 1.5;
    return [cx + (p[0] - cx) * taper + .09 * v, cy + (p[1] - cy) * taper, .115 - v * .76];
  }, (_u, v) => shade('#ac6353').lerp(shade('#4a2a3d'), v));
  const cavity = surface(216,42,(u,v,d,s) => endocardium(u*tau,v,d,s),
    (u,v) => shade('#bc736b').lerp(shade('#22162a'),clamp(.16+v*1.27+.05*Math.sin(u*tau*17+v*6))));
  const rvFace = surface(112, 16, (u, v, d, s) => rvPoint(u, mix(.76, 1, v), d, s), (u,v) => cutTint(u,1-v,true));
  const rvCavity = surface(95, 21, (u, v, d, s) => {
    const p = rvPoint(u, v * .76, d, s);
    return [p[0], p[1], .115 - .5 * Math.sin(Math.PI * v) ** .64 * rvExtent(u)];
  }, (_u, v) => shade('#597080').lerp(shade('#18273e'), Math.sin(Math.PI * v) ** .6));
  const rvOuter = surface(95, 15, (u, v, d, s) => {
    const p = rvPoint(u, 1, d, s);
    return [mix(p[0], cx, v * .15), mix(p[1], cy, v * .18), .115 - v * .61];
  }, (_u, v) => shade('#667c96').lerp(shade('#29334d'), v));
  const papillary = [papillaryMuscle(.53,0),papillaryMuscle(-1.81,1),papillaryMuscle(-1.81,-1)];
  const trabeculae = Array.from({length:17},(_,i)=>trabecula(i));
  return { face, outer, cavity, rvFace, rvCavity, rvOuter, papillary, trabeculae };
}

export const curve = (points: Point[]) => new CatmullRomCurve3(points.map(p => new Vector3(...p)), false, 'centripetal');
export const archPath: Point[] = [[-.235, .495, .108], [-.235, .67, .108], [-.25, .94, .035], [-.1, 1.10, -.06], [.16, 1.12, -.15], [.34, .98, -.25], [.36, .73, -.31], [.34, .45, -.35]];
const aorticCenterline = curve(archPath);

function archSurface(u: number, v: number): Point {
  const center = aorticCenterline.getPointAt(u);
  const tangent = aorticCenterline.getTangentAt(u);
  const lateral = new Vector3(tangent.y, -tangent.x, 0).normalize();
  const posterior = new Vector3().crossVectors(tangent, lateral).normalize();
  const angle = Math.PI * v;
  const sinus = .023 * Math.exp(-(((u - .09) / .06) ** 2)) * Math.min(1, u / .03);
  const radius = .166 - .049 * u + sinus;
  return center.addScaledVector(lateral, radius * Math.cos(angle))
    .addScaledVector(posterior, radius * Math.sin(angle)).toArray();
}

export function makeOverview() {
  const inner = curve([
    [-.401, .495, .01], [-.43, .23, .01], [-.40, -.22, .01],
    [-.21, -.62, .01], [.17, -.92, .01], [.42, -.68, .01],
    [.55, -.21, .01], [.55, .19, .01], [.43, .42, .01],
    [.16, .41, .01], [-.069, .495, .01],
  ]);
  const outer = curve([
    [-.49, .50, .01], [-.61, .26, .01], [-.62, -.19, .01],
    [-.43, -.68, .01], [.22, -1.13, .01], [.60, -.80, .01],
    [.78, -.24, .01], [.73, .30, .01], [.52, .57, .01],
    [.19, .52, .01], [-.055, .51, .01],
  ]);
  function edge(u: number, d: number, s: number) {
    const p = inner.getPointAt(u), gain = Math.sin(Math.PI * u) ** .78;
    p.x += (.06 - p.x) * gain * (d * .23 + s * .24);
    p.y += (-.16 - p.y) * gain * (d * .09 + s * .17);
    return p;
  }
  const face = surface(160, 32, (u, v, d, s) => {
    const p = outer.getPointAt(u).lerp(edge(u, d, s), v);
    return [p.x, p.y, p.z + .098 + .014 * Math.sin(Math.PI * v)];
  }, (u,v)=>cutTint(u,v,u>.41));
  // Close the posterior wall continuously across the LV outflow tract. The basal
  // arc is shared with the open aortic root, including its depth behind the valve.
  const cavity = surface(160, 28, (u, v, d, s) => {
    const wallEnd = .875;
    const boundary = u <= wallEnd
      ? edge(u / wallEnd, d, s)
      : new Vector3(...archSurface(0, (u - wallEnd) / (1 - wallEnd)));
    if (u <= wallEnd) boundary.z = .108;
    const taper = Math.cos(v * Math.PI / 2);
    return [mix(.06, boundary.x, taper), mix(-.17, boundary.y, taper), mix(boundary.z, -.45, v)];
  }, (_u, v) => shade('#bc736b').lerp(shade('#162139'), Math.min(1, .13 + v * 1.05)));
  const outside = surface(128, 14, (u, v) => {
    const p = outer.getPointAt(u);
    return [p.x * (1 - .16 * v), p.y * (1 - .14 * v), .108 - .42 * v];
  }, (_u, v) => shade('#ac6353').lerp(shade('#374055'), v), false);
  const rvOuter = curve([
    [-.49, .51, -.10], [-.81, .33, -.09], [-.93, .06, -.06],
    [-.82, -.34, -.04], [-.43, -.71, -.03], [.03, -.96, -.07],
  ]);
  const rvInner = curve([
    [-.50, .40, -.09], [-.75, .26, -.07], [-.81, .05, -.06],
    [-.73, -.32, -.04], [-.38, -.66, -.03], [.03, -.91, -.06],
  ]);
  const rv = surface(72, 8, (u, v) => rvOuter.getPointAt(u).lerp(rvInner.getPointAt(u), v).toArray(), (u,v) => cutTint(u,v,true), false);
  const rvBed = surface(72, 11, (u, v) => {
    const p = rvInner.getPointAt(u), q = outer.getPointAt(u * .41);
    return [mix(p.x, q.x, v), mix(p.y, q.y, v), p.z - .16 * Math.sin(v * Math.PI)];
  }, (_u, v) => shade('#3f546a').lerp(shade('#172a41'), Math.sin(v * Math.PI)), false);
  const arch = surface(100, 32, archSurface, (_u, v) =>
    shade('#95afbb').lerp(shade('#30485a'), Math.sin(Math.PI * v) ** .66), false);
  const archRims = [0, 1].map(side => surface(100, 4, (u, v) => {
    const inner = new Vector3(...archSurface(u, side));
    const center = aorticCenterline.getPointAt(u);
    const radial = inner.clone().sub(center).normalize();
    return inner.addScaledVector(radial, .022 * v).toArray();
  }, () => shade('#abc4c7'), false));
  const valve = [0, 1, 2].map(index => surface(36, 12, (u, v, _d, s) => {
    const rotation = Math.PI / 6;
    const theta = rotation + tau * (index + u) / 3;
    const scallop = Math.sin(Math.PI * u);
    const hingeX = .166 * Math.cos(theta), hingeZ = .166 * Math.sin(theta);
    // At closure adjacent cusp halves meet exactly along the same commissure-to-centre radius.
    const spoke = rotation + tau * (u < .5 ? index : index + 1) / 3;
    const radius = .166 * Math.abs(2 * u - 1);
    const lipX = mix(radius * Math.cos(spoke), hingeX * (1 - .20 * scallop), s);
    const lipZ = mix(radius * Math.sin(spoke), hingeZ * (1 - .20 * scallop), s);
    const attachmentY = .56 - .085 * scallop, freeY = .56 + .012 * scallop + .045 * s * scallop;
    return [-.235 + mix(hingeX, lipX, v), mix(attachmentY, freeY, v) + .035, .108 + mix(hingeZ, lipZ, v)];
  }, () => shade('#a7d7cc')));
  return { face, cavity, outside, rv, rvBed, arch, archRims, valve };
}
