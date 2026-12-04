import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, TubeGeometry, Vector3 } from 'three'

export type CalfVariant = 'healthy' | 'venous'
export type Point = [number, number, number]

const pi = Math.PI
const tau = 2 * pi
export const clamp = (value: number) => Math.max(0, Math.min(1, value))
const mix = (a: number, b: number, fraction: number) => a + (b - a) * fraction
const smooth = (start: number, end: number, value: number) => {
  const t = clamp((value - start) / (end - start))
  return t * t * (3 - 2 * t)
}

export function pumpState(position: number) {
  const phase = clamp(position)
  return {
    phase,
    squeeze: smooth(0, .29, phase) * (1 - smooth(.36, .68, phase)),
    closure: 1 - smooth(0, .14, phase) + smooth(.46, .68, phase),
  }
}

type Surface = (u: number, v: number, deformation: number) => Point
type Tint = (u: number, v: number, color: Color) => void
type Section = [y: number, x: number, z: number, width: number, depth: number]

function section(profile: Section[], y: number) {
  const upper = profile.findIndex((ring) => y <= ring[0])
  const i = upper === -1 ? profile.length - 2 : Math.max(0, upper - 1)
  const a = profile[Math.max(0, i - 1)]
  const b = profile[i]
  const c = profile[i + 1]
  const d = profile[Math.min(i + 2, profile.length - 1)]
  const span = c[0] - b[0]
  const t = clamp((y - b[0]) / span)
  const h00 = 1 + t * t * (2 * t - 3)
  const h10 = t * (1 - t) ** 2
  const h01 = t * t * (3 - 2 * t)
  const h11 = t * t * (t - 1)
  return b.slice(1).map((value, offset) => {
    const j = offset + 1
    const startSlope = (c[j] - a[j]) * span / (c[0] - a[0])
    const endSlope = (d[j] - b[j]) * span / (d[0] - b[0])
    return h00 * value + h10 * startSlope + h01 * c[j] + h11 * endSlope
  }) as [number, number, number, number]
}

function grid(rows: number, columns: number, surface: Surface, tint: Tint, morph = true) {
  const points = [[], []] as [number[], number[]]
  const colors: number[] = []
  const indices: number[] = []
  const color = new Color()
  for (let row = 0; row <= rows; row++) {
    const u = row / rows
    for (let column = 0; column <= columns; column++) {
      const v = column / columns
      points[0].push(...surface(u, v, 0))
      if (morph) points[1].push(...surface(u, v, 1))
      tint(u, v, color)
      colors.push(color.r, color.g, color.b)
      if (row === rows || column === columns) continue
      const a = row * (columns + 1) + column
      const b = a + columns + 1
      indices.push(a, a + 1, b, a + 1, b + 1, b)
    }
  }
  const mesh = new BufferGeometry()
  mesh.setAttribute('position', new Float32BufferAttribute(points[0], 3))
  mesh.setAttribute('color', new Float32BufferAttribute(colors, 3))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  if (morph) {
    const deformed = new BufferGeometry()
    deformed.setAttribute('position', new Float32BufferAttribute(points[1], 3))
    deformed.setIndex(indices)
    deformed.computeVertexNormals()
    mesh.morphAttributes.position = [deformed.getAttribute('position')]
    mesh.morphAttributes.normal = [deformed.getAttribute('normal')]
  }
  return mesh
}

const calfProfiles: Record<'medial' | 'lateral' | 'soleus', Section[]> = {
  medial: [
    [-2.01, -.41, -.34, .012, .012], [-1.80, -.51, -.33, .16, .12], [-1.45, -.64, -.38, .33, .23],
    [-.96, -.78, -.40, .50, .36], [-.46, -.82, -.40, .56, .44], [.10, -.80, -.41, .53, .45],
    [.58, -.77, -.42, .47, .38], [1.03, -.72, -.42, .37, .29], [1.43, -.66, -.43, .27, .21],
    [1.70, -.63, -.43, .16, .14], [1.91, -.61, -.44, .014, .017],
  ],
  lateral: [
    [-1.86, .54, -.35, .013, .013], [-1.59, .59, -.38, .17, .13], [-1.17, .70, -.41, .34, .26],
    [-.70, .81, -.43, .46, .38], [-.19, .84, -.43, .51, .43], [.32, .79, -.44, .49, .42],
    [.78, .71, -.44, .42, .35], [1.18, .63, -.40, .32, .26], [1.55, .52, -.37, .21, .18],
    [1.83, .47, -.36, .016, .018],
  ],
  soleus: [
    [-1.99, -.02, -.53, .025, .020], [-1.77, -.01, -.57, .29, .15], [-1.35, .00, -.62, .57, .24],
    [-.94, .00, -.66, .75, .26], [-.45, .04, -.64, .74, .25], [.08, .03, -.61, .57, .20],
    [.58, .03, -.64, .28, .11], [.92, .03, -.67, .013, .017],
  ],
}

function fiberAngle(u: number, v: number, medial: boolean) {
  return tau * v + (medial ? .42 : -.50) * Math.sin(pi * u) + (medial ? .67 : -.36) * u
}

function muscleGeometry(part: keyof typeof calfProfiles) {
  const profile = calfProfiles[part]
  const medial = part === 'medial'
  const deep = part === 'soleus'
  const bottom = profile[0][0]
  const top = profile[profile.length - 1][0]
  const shade = new Color(deep ? '#593048' : medial ? '#824557' : '#743c59')
  const fiber = new Color(deep ? '#ad697c' : medial ? '#ca7783' : '#b16a87')
  const fascia = new Color(deep ? '#aa8792' : '#d2a6b2')
  const surface: Surface = (u, v, squeeze) => {
    const y = mix(bottom, top, u)
    const [x, z, width, depth] = section(profile, y)
    const twist = fiberAngle(u, v, medial)
    const azimuth = tau * v
    const belly = Math.sin(pi * u)
    const deepSqueeze = deep ? .44 * squeeze : squeeze
    const ridge = belly * (.032 * Math.cos(6 * twist + u * 3) + .026 * Math.cos(35 * tau * v + u * 14) + .012 * Math.sin(53 * tau * v - u * 19))
    const shape = 1 + ridge + .055 * Math.cos(3 * twist + 4 * u) * belly
    return [
      x + Math.cos(azimuth + .16 * Math.sin(3 * twist)) * width * shape * (1 + .12 * deepSqueeze * belly),
      y + .21 * deepSqueeze * Math.sin(tau * u),
      z + Math.sin(azimuth) * depth * shape * (1 + .18 * deepSqueeze * belly),
    ]
  }
  const tint: Tint = (u, v, color) => {
    const twist = fiberAngle(u, v, medial)
    const grooves = .5 + .5 * Math.cos(34 * tau * v + 18 * u + 1.5 * Math.sin(4 * twist))
    const bundle = .5 + .5 * Math.sin(7 * twist + 4 * u)
    const streak = .5 + .5 * Math.sin(57 * tau * v + 24 * u - 1.3 * Math.sin(twist))
    const crossStriation = .5 + .5 * Math.sin(480 * u + 9 * Math.sin(twist))
    const fasciaBias = .08 * Math.cos(3 * twist) + .04 * Math.sin(11 * twist)
    const aponeurosis = 1 - smooth(.035, .31, u + fasciaBias) + smooth(.80, 1, u + .57 * fasciaBias)
    const posteriorLight = .84 + .18 * Math.sin(tau * v)
    color.copy(shade).lerp(fiber, (.18 + .31 * grooves + .30 * bundle + .13 * streak + .08 * crossStriation) * posteriorLight)
    color.lerp(fascia, .77 * clamp(aponeurosis)).multiplyScalar(.92 + .09 * grooves)
  }
  return grid(90, deep ? 96 : 164, surface, tint)
}

export const calfMuscles = {
  medial: muscleGeometry('medial'),
  lateral: muscleGeometry('lateral'),
  soleus: muscleGeometry('soleus'),
}

const vein: Section[] = [
  [-2.11, .30, .125, .157, .147], [-1.82, .23, .141, .178, .163], [-1.47, .14, .158, .222, .192],
  [-1.15, .08, .172, .254, .221], [-.78, .02, .181, .264, .228], [-.27, -.037, .204, .280, .236],
  [.14, -.034, .213, .324, .254], [.49, .008, .210, .373, .270], [.80, .055, .210, .328, .249],
  [1.14, .099, .221, .277, .228], [1.53, .150, .218, .269, .227], [2.13, .20, .207, .261, .219],
]

const tributary: Section[] = [
  [-2.06, -.61, .024, .100, .092], [-1.80, -.49, .046, .114, .105], [-1.61, -.30, .050, .125, .108],
  [-1.45, -.12, .042, .138, .122], [-1.29, -.01, .037, .133, .113],
]

// +Z looks into a longitudinal posterior window. Only the back wall is continuous.
const startAngle = pi - .58
const endAngle = tau + .58
const angleAt = (v: number) => mix(startAngle, endAngle, v)

function veinSection(profile: Section[], y: number, squeeze: number) {
  const [x, z, r, depth] = section(profile, y)
  const compression = squeeze * smooth(-2.08, -1.38, y) * (1 - smooth(-.76, .17, y))
  return [x, z, r * (1 - .17 * compression), depth * (1 - .12 * compression)]
}

function veinParts(profile: Section[], branch: boolean) {
  const bottom = profile[0][0]
  const top = profile[profile.length - 1][0]
  const lining = new Color('#203951')
  const wall = new Color('#586882')
  const veinRim = new Color('#b19fb4')
  const rimLight = new Color('#d9c3c9')
  const adventitia = new Color('#6c617f')
  const shadow = new Color('#3e3855')
  const thickness = branch ? .038 : .066
  function wallPoint(u: number, angle: number, layer: number, squeeze: number): Point {
    const y = mix(bottom, top, u)
    const [x, z, r, depth] = veinSection(profile, y, squeeze)
    const relief = (.005 * Math.cos(5 * angle + 3 * y) + .004 * Math.sin(9 * angle - 4 * y)) * Math.sin(pi * u)
    const slant = (-.055 * Math.sin(angle) + .047 * Math.cos(angle)) * (1 - smooth(.035, .15, u) + smooth(.83, 1, u))
    return [x + (r + layer * thickness + relief) * Math.cos(angle), y + slant, z + (depth + layer * thickness + relief) * Math.sin(angle)]
  }
  const lumen = grid(84, 54, (u, v, squeeze) => wallPoint(u, angleAt(v), 0, squeeze), (u, v, color) => {
    const lateral = Math.abs(2 * v - 1)
    const grain = .03 * Math.cos(48 * v + u * 31) + .024 * Math.sin(29 * u - 48 * v)
    color.copy(lining).lerp(wall, .19 + .53 * lateral ** 3 + grain)
  })
  const exterior = grid(84, 54, (u, v, squeeze) => wallPoint(u, angleAt(1 - v), 1, squeeze), (u, v, color) => {
    const lateral = Math.abs(2 * v - 1)
    const ripple = .11 * Math.cos(21 * v + 43 * u)
    color.copy(shadow).lerp(adventitia, .30 + .47 * lateral + ripple)
  })
  const cutTint: Tint = (u, v, color) => {
    const band = .12 * Math.cos(3 * tau * v) + .07 * Math.cos(54 * u + 7 * v)
    color.copy(veinRim).lerp(rimLight, .32 + .18 * Math.sin(pi * v) + band).multiplyScalar(.92 + .10 * Math.sin(pi * v))
  }
  const left = grid(84, 9, (u, v, squeeze) => wallPoint(u, startAngle, v, squeeze), cutTint)
  const right = grid(84, 9, (u, v, squeeze) => wallPoint(u, endAngle, 1 - v, squeeze), cutTint)
  const distal = grid(54, 9, (u, v, squeeze) => wallPoint(0, angleAt(u), 1 - v, squeeze), cutTint)
  const proximal = grid(54, 9, (u, v, squeeze) => wallPoint(1, angleAt(u), v, squeeze), cutTint)
  return { lumen, exterior, left, right, distal, proximal }
}

export const calfVeins = { popliteal: veinParts(vein, false), tributary: veinParts(tributary, true) }

function leaflet(side: -1 | 1, variant: CalfVariant) {
  const scarred = side === 1 && variant === 'venous'
  const diseased = variant === 'venous'
  const core = new Color(scarred ? '#8294b6' : '#6fa4a2')
  const hilum = new Color(scarred ? '#514a70' : '#415c74')
  const lip = new Color(scarred ? '#d9cedf' : '#c8e4d9')
  const pocket: Surface = (u, v, closure) => {
    const angle = mix(-pi / 2, .58, v)
    const radial = Math.cos(angle)
    const depthFactor = Math.sin(angle)
    const flapHeight = .32 + .33 * Math.abs(depthFactor) ** 1.7
    const [x, z, radius, depth] = veinSection(vein, flapHeight, 0)
    const attachedX = x + side * (radius + .005) * radial
    const attachedZ = z + (depth + .003) * depthFactor
    const freeY = mix(.78, .64, .5 + .5 * depthFactor) - (scarred ? radial * (.084 + .023 * Math.cos(12 * v)) : 0)
    // Both cusps share their closed free margin in the normal vein. The fibrosed
    // cusp is shorter, stays closer to the wall, and leaves a residual opening.
    const gap = diseased ? (scarred ? .148 : .038) * radial : 0
    const freeX = mix(.034 + side * .274 * radial, .034 + side * gap, closure)
    const t = u * (1 - smooth(.94, 1, -depthFactor))
    const billow = Math.sin(pi * t) * radial ** 2
    return [
      mix(attachedX, freeX, t) + side * .15 * closure * billow,
      mix(flapHeight, freeY, t) - .082 * billow,
      mix(attachedZ, .21 + depthFactor * .238, t) - .014 * billow,
    ]
  }
  const tint: Tint = (u, v, color) => {
    const ridgeCount = scarred ? 73 : 49
    const bands = (.5 + .5 * Math.sin(ridgeCount * v + 3 * u + 2 * Math.sin(11 * u + 8 * v))) ** 4
    const fibrosis = scarred ? .17 * bands + .08 * Math.sin(v * 59 - 12 * u) : .04 * bands
    color.copy(hilum).lerp(core, .26 + .69 * Math.sin(u * pi / 2) + fibrosis)
    color.lerp(lip, .19 * bands + .39 * smooth(.81, 1, u))
  }
  const freeMargin: Surface = (u, v, closure) => {
    const [x, y, z] = pocket(1, u, closure)
    const taper = smooth(0, .14, u)
    const radius = (scarred ? .018 : .012) * taper
    return [x + radius * Math.cos(tau * v), y + radius * Math.sin(tau * v), z]
  }
  return {
    surface: grid(35, 52, pocket, tint),
    edge: grid(52, 10, freeMargin, (_u, _v, color) => { color.copy(lip) }),
  }
}

export const calfLeaflets = {
  healthy: [leaflet(-1, 'healthy'), leaflet(1, 'healthy')],
  venous: [leaflet(-1, 'venous'), leaflet(1, 'venous')],
}

export function antegradePoint(y: number, lane: number, secondary: boolean) {
  const [x, z] = veinSection(vein, y, 0)
  const [branchX, branchZ] = veinSection(tributary, y, 0)
  const merge = secondary ? smooth(-1.58, -1.12, y) : 1
  return new Vector3(mix(branchX, x, merge) + lane, y, mix(branchZ, z, merge) + .085)
}

export function refluxPoint(y: number, lane: number) {
  const [x, z] = veinSection(vein, y, 0)
  const jet = smooth(.05, .48, y) * (1 - smooth(.68, 1.22, y))
  const spread = mix(lane, .35 * lane, jet)
  return new Vector3(mix(x + .063, .097, jet) + spread, y, z + .087 + .4 * spread)
}

export const refluxGuide = new TubeGeometry(new CatmullRomCurve3(
  Array.from({ length: 22 }, (_, i) => refluxPoint(mix(-1.55, 1.64, i / 21), 0)),
), 42, .010, 7, false)
