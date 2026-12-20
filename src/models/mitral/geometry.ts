import {
  BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, TubeGeometry, Vector3,
} from 'three'
import type { Point } from '../../anatomy/geometry'
import { caseContraction, phaseAt, phaseProgress } from '../../atlas/cardiacCycle'

export type MitralVariant = 'healthy' | 'diseased'
export const mitralTarget: Point = [.435, -.075, .031]
export const ink = {
  muscle: '#589b96', atrialMuscle: '#627caa', artery: '#398f9a', lining: '#214a55',
  atrialLining: '#344861', arterialLining: '#244e5b', epicardium: '#446e78',
  fibers: '#38616a', papilla: '#587a80', cords: '#89aaa9', annulus: '#8cb5ae',
  anterior: '#9fc3bb', posterior: '#b2accd', cusp: '#8fb8b4', lip: '#d0e3d9',
  posteriorLip: '#dfd4eb', forward: '#65ead5', jet: '#dac0ff',
}
const pi = Math.PI
const mix = (a: number, b: number, t: number) => a + (b - a) * t
function smooth(x: number) {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}
export const spline = (p: Point[]) => new CatmullRomCurve3(p.map(v => new Vector3(...v)))

/** Ring coordinates describe the inner lumen. Two rims and an outer surface give
 * the section physical thickness even at an oblique viewing angle. */
type Section = [y: number, left: number, right: number, depth: number, muscle: number]
type Chamber = 'ventricle' | 'atrium' | 'aorta'
const sections: Record<Chamber, Section[]> = {
  ventricle: [
    [-1.69, .35, .39, .035, .10], [-1.58, .10, .66, .27, .15], [-1.29, -.31, .90, .54, .19],
    [-.92, -.66, 1.03, .68, .19], [-.49, -.87, 1.08, .76, .17], [-.10, -.95, 1.03, .74, .14],
    [.14, -.95, .99, .66, .11],
  ],
  atrium: [
    [.14, -.29, .99, .65, .094], [.40, -.34, 1.13, .69, .087], [.74, -.38, 1.18, .73, .080],
    [1.05, -.30, 1.12, .66, .073], [1.26, -.08, .99, .51, .068], [1.40, .20, .80, .30, .064],
    [1.45, .48, .53, .025, .052],
  ],
  aorta: [
    [.14, -.95, -.32, .39, .085], [.33, -1.00, -.33, .40, .09], [.52, -1.00, -.40, .35, .082],
    [.82, -.96, -.43, .32, .083], [1.18, -.94, -.40, .32, .080], [1.52, -1.01, -.49, .32, .080],
    [1.79, -1.14, -.64, .31, .082],
  ],
}
// Cardinal interpolation of each profile component keeps each longitudinal rim smooth.
function section(key: Chamber, t: number): Section {
  const profile = sections[key]
  const index = Math.max(0, Math.min(1, t)) * (profile.length - 1)
  const i = Math.min(Math.floor(index), profile.length - 2)
  const u = index - i
  const previous = profile[Math.max(0, i - 1)]
  const start = profile[i]
  const end = profile[i + 1]
  const next = profile[Math.min(profile.length - 1, i + 2)]
  return start.map((value, j) => {
    const slope = end[j] - previous[j]
    const curvature = 2 * previous[j] - 5 * value + 4 * end[j] - next[j]
    const cubic = 3 * value - 3 * end[j] + next[j] - previous[j]
    return value + .5 * u * (slope + u * (curvature + u * cubic))
  }) as Section
}
function wallPoint(key: Chamber, ring: Section, angle: number, layer: number): Point {
  const [y, left, right, depth, thick] = ring
  const bend = Math.sin(angle)
  const relief = key === 'ventricle' ? .022 * Math.sin(13 * angle + 3 * y) * Math.sin(pi * Math.min(1, Math.abs(y - .14) / 1.88)) : 0
  const apex = key === 'ventricle' ? -smooth((-y - 1.19) / .5) * thick : key === 'atrium' ? smooth((y - 1.17) / .3) * thick : 0
  const width = (right - left) / 2 + thick * layer
  return [(left + right) / 2 + Math.cos(angle) * (width + bend * relief),
  y + apex * layer, .15 - bend * (depth + layer * thick + relief) + .014 * Math.cos(2 * angle + y)]
}
export function shorten(p: Point, squeeze: number): Point {
  const w = smooth((.14 - p[1]) / .64) * squeeze
  return [.24 + (p[0] - .24) * (1 - .085 * w), .14 + (p[1] - .14) * (1 - .082 * w), p[2] * (1 - .075 * w)]
}

type Surface = (u: number, v: number) => Point
function grid(cols: number, rows: number, surface: Surface, target?: Surface, shade?: (u: number, v: number) => number) {
  const vertices: number[] = []
  const tones: number[] = []
  const indices: number[] = []
  const morphedVertices: number[] = []
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols
      const v = j / rows
      vertices.push(...surface(u, v))
      if (target) morphedVertices.push(...target(u, v))
      if (shade) {
        const tone = shade(u, v)
        tones.push(tone, tone, tone)
      }
      if (i < cols && j < rows) {
        const n = j * (cols + 1) + i
        indices.push(n, n + 1, n + cols + 2, n, n + cols + 2, n + cols + 1)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  if (shade) geometry.setAttribute('color', new Float32BufferAttribute(tones, 3))
  geometry.computeVertexNormals()
  if (target) {
    const morphed = new BufferGeometry()
    morphed.setIndex(geometry.index)
    morphed.setAttribute('position', new Float32BufferAttribute(morphedVertices, 3))
    morphed.computeVertexNormals()
    geometry.morphAttributes.position = [morphed.getAttribute('position')]
    geometry.morphAttributes.normal = [morphed.getAttribute('normal')]
    morphed.dispose()
  }
  return geometry
}
type Piece = { name: string; geometry: BufferGeometry; color: string; shine?: boolean }
export const walls: Piece[] = []
for (const key of ['ventricle', 'atrium', 'aorta'] as const) {
  const wall = (v: number, angle: number, layer: number) => wallPoint(key, section(key, v), angle, layer)
  const rim = key === 'ventricle' ? ink.muscle : key === 'atrium' ? ink.atrialMuscle : ink.artery
  const inner = key === 'ventricle' ? ink.lining : key === 'atrium' ? ink.atrialLining : ink.arterialLining
  const textures = (u: number, v: number) => .91 + .045 * Math.sin(u * 69 + v * 12) + .028 * Math.sin(v * 54 + u * 39) * Math.cos(17 * v)
  const striae = (u: number, v: number) => .86 + .075 * Math.cos(96 * v + u * 5 + Math.sin(21 * v)) + .045 * Math.cos(v * 333 + u * 8)
  const add = (name: string, fn: Surface, color: string, n: number, m: number, shade: typeof striae, shine = false) =>
    walls.push({
      name: key + '-' + name, color, shine,
      geometry: grid(n, m, fn, key === 'ventricle' ? (u, v) => shorten(fn(u, v), 1) : undefined, shade)
    })
  add('endocardium', (u, v) => wall(v, u * pi, 0), inner, 55, 65, textures)
  add('external', (u, v) => wall(v, (1 - u) * pi, 1), ink.epicardium, 44, 60, textures, true)
  for (const angle of [0, pi]) add('cut-' + angle, (u, v) => wall(v, angle, u), rim, 6, 140, striae)
  for (const end of [0, 1]) add('end-' + end, (u, v) => wall(end, u * pi, v), rim, 52, 6, textures)
}

export function stateAt(position: number) {
  const t = ((position % 1) + 1) % 1
  const phase = phaseAt(t)
  const p = phaseProgress(t, phase)
  // A single smooth closure crosses the cycle boundary, followed by opening in early diastole.
  const closure = smooth(((t + .015) % 1) / .06)
  const opening = t >= .985 ? 0 : smooth((t - .42) / .11)
  const closed = closure * (1 - opening)
  const ejection = phase === 'pumping' ? smooth((p - .10) / .14) * (1 - smooth((p - .81) / .17)) : 0
  const filling = phase === 'filling' ? smooth((p - .11) / .12) * (1 - smooth((p - .89) / .11)) : 0
  return { closed, squeeze: caseContraction(t), ejection, filling, p, phase }
}
type Side = 'anterior' | 'posterior'
// q runs along the coaptation line. The open longitudinal section ends at
// q=.14 rather than masking the central scallop with the near commissure.
function leafletPoint(side: Side, q: number, span: number, closed: number, variant: MitralVariant): Point {
  const posterior = side === 'posterior'
  const arc = Math.sqrt(Math.max(.0001, 1 - q * q))
  const rootX = .35 + (posterior ? 1 : -1) * .64 * arc
  const rootY = .14 + .045 * q * q
  const contactX = .35 + .085 * arc, contactY = .14 - .215 * arc
  const local = posterior && variant === 'diseased' ? Math.exp(-3.3 * q * q) * arc : 0
  const openX = rootX + (posterior ? -.15 : .20) * arc, openY = rootY - (posterior ? .46 : .60) * arc
  const tipX = mix(openX, contactX + .245 * local, closed)
  const tipY = mix(openY, contactY + .52 * local, closed)
  const bow = Math.sin(pi * span) * arc
  return [mix(rootX, tipX, span) + (posterior ? .045 : -.045) * bow,
  mix(rootY, tipY, span) + (.088 * closed + .12 * local * closed) * bow,
  .055 + .62 * q - .024 * span * arc]
}
const endQ = .14
function leafLocation(side: Side, u: number, v: number, closed: number, variant: MitralVariant) {
  return leafletPoint(side, mix(-.999, endQ, u), v, closed, variant)
}
export function leafletParts(variant: MitralVariant) {
  return (['anterior', 'posterior'] as const).flatMap(side => {
    const surface = (closed: number) => (u: number, v: number) => leafLocation(side, u, v, closed, variant)
    // Round off the narrow cut edge that faces the viewer.
    const cut = (closed: number) => (u: number, v: number): Point => {
      const [x, y, z] = leafletPoint(side, endQ, u, closed, variant)
      return [x, y - .027 * v, z + .009 * Math.sin(pi * v)]
    }
    const relief = (u: number, v: number) => .96 + .035 * Math.cos(27 * u + 2 * v) * Math.sin(pi * v)
    return [
      { name: 'cuspis-' + side, color: ink[side], geometry: grid(30, 16, surface(0), surface(1), relief) },
      { name: side + '-cut-margin', color: side === 'posterior' ? ink.posteriorLip : ink.lip, geometry: grid(25, 4, cut(0), cut(1)) },
    ]
  })
}
export function posteriorAnchor(variant: MitralVariant, position: number) {
  return leafletPoint('posterior', .11, .70, stateAt(position).closed, variant)
}
export const supports = [
  // In this cut, the two fans sit at different depths along the coaptation line.
  { base: wallPoint('ventricle', section('ventricle', .42), 2.28, 0), tip: [.19, -.71, -.33], q: [11, 14] },
  { base: wallPoint('ventricle', section('ventricle', .45), .52, 0), tip: [.65, -.64, -.04], q: [20, 25] },
] as const
export function chordTip(side: Side, q: number, closed: number, variant: MitralVariant) {
  // Match vertices on the ventricular side of the free margin. More remote
  // commissural vertices are behind the remaining ventricular wall in this cut.
  return leafLocation(side, q / 30, 15 / 16, closed, variant)
}
export function tube(points: Point[], radius: number, steps = 40, sides = 7) {
  return new TubeGeometry(spline(points), steps, radius, sides, false)
}
export const annulus = (['anterior', 'posterior'] as const).map(side =>
  tube(Array.from({ length: 35 }, (_, i) => leafLocation(side, i / 34, 0, 0, 'healthy')), .025))
export const trabeculae = Array.from({ length: 11 }, (_, i) => {
  const A = .23 + i * .256
  return tube(Array.from({ length: 18 }, (_, j) => {
    const t = j / 17, v = .12 + t * (.44 + .16 * Math.sin(2.9 * i))
    const p = wallPoint('ventricle', section('ventricle', v), A + .19 * t + .06 * Math.sin(7 * t + i), -.07 * Math.sin(pi * t))
    return p
  }), .010 + (i % 3) * .002, 22, 6)
})
// The central jet crosses between the free edges near q=0. It bends
// anteriorly within the atrium without crossing the aorto-mitral curtain.
export const streams = {
  filling: spline([[.45, 1.06, .00], [.41, .65, .015], [.33, .14, .035], [.29, -.32, .04], [.32, -.84, -.01], [.39, -1.27, -.03]]),
  ejection: spline([[.03, -1.09, -.11], [-.21, -.67, -.075], [-.47, -.24, -.01], [-.63, .13, .015], [-.66, .61, .025], [-.69, 1.14, .02], [-.84, 1.67, .01]]),
  jet: spline([[.57, -.31, .03], [.55, -.06, .034], [.525, .115, .034], [.45, .302, .035], [.28, .49, .029], [.05, .71, .02], [-.09, .91, .006], [-.082, 1.05, -.01]]),
}
export const aorticCusps = ([-1, 1] as const).map(sign => {
  const fn = (open: number) => (u: number, v: number): Point => {
    const z = mix(-.31, .12, u), arc = Math.sqrt(Math.max(.0001, 1 - ((z - .03) / .37) ** 2))
    const base = -.65 + sign * .316 * arc
    const finish = -.65 + sign * (.245 * open) * arc
    return [mix(base, finish, v), .25 + arc * (.14 * v - .09 * Math.sin(pi * v) + open * .09 * v), z]
  }
  return grid(20, 12, fn(0), fn(1))
})
