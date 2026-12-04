import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  OrthographicCamera,
  Vector3,
} from 'three'

export type Point = [number, number, number]
type Profile = [y: number, width: number, front: number, back: number, x: number, z: number]
type Surface = (height: number, angle: number) => Point

export interface AnatomySurface {
  geometry: BufferGeometry
  color: string
  coronary?: boolean
  glassTint?: string
}

const TAU = Math.PI * 2
const BODY_BOTTOM = -7.64
const BODY_TOP = 3.63
const BODY_SPAN = 11.06

export const BODY_HEART_CENTER: Point = [0.18, 0.12, 0.21]
export const BODY_HEART_SCALE = 0.64
export const HEART_MARKER: Point = [0.46, 0.08, 0.51]

function smoothProfile(profile: Profile[], y: number, column: 1 | 2 | 3 | 4 | 5) {
  const upper = profile.findIndex((row) => row[0] >= y)
  if (upper < 0) return profile[profile.length - 1][column]
  if (upper === 0) return profile[0][column]

  const start = profile[upper - 1]
  const end = profile[upper]
  const before = profile[Math.max(0, upper - 2)]
  const after = profile[Math.min(profile.length - 1, upper + 1)]
  const distance = end[0] - start[0]
  const t = (y - start[0]) / distance
  const t2 = t * t
  const t3 = t2 * t
  const startSlope = (end[column] - before[column]) / (end[0] - before[0])
  const endSlope = (after[column] - start[column]) / (after[0] - start[0])

  return (2 * t3 - 3 * t2 + 1) * start[column] + (t3 - 2 * t2 + t) * distance * startSlope
    + (-2 * t3 + 3 * t2) * end[column] + (t3 - t2) * distance * endSlope
}

function loftPoint(profile: Profile[], y: number, angle: number): Point {
  const side = Math.sin(angle)
  const depth = Math.cos(angle)
  const width = Math.max(0.003, smoothProfile(profile, y, 1))
  const extent = Math.max(0.003, smoothProfile(profile, y, depth >= 0 ? 2 : 3))

  return [
    smoothProfile(profile, y, 4) + width * side,
    y,
    smoothProfile(profile, y, 5) + extent * depth,
  ]
}

function gaussian(value: number, center: number, spread: number) {
  return Math.exp(-((value - center) ** 2) / spread ** 2)
}

function fadeIn(value: number, low: number, high: number) {
  const progress = Math.max(0, Math.min(1, (value - low) / (high - low)))
  return progress ** 2 * (3 - 2 * progress)
}

function faceDepth(x: number, y: number) {
  const cheek = 0.075 * gaussian(Math.abs(x), 0.29, 0.105) * gaussian(y, 2.65, 0.12)
  const eye = -0.107 * gaussian(Math.abs(x), 0.205, 0.105) * gaussian(y, 2.81, 0.088)
  const brow = 0.043 * gaussian(Math.abs(x), 0.21, 0.143) * gaussian(y, 2.91, 0.055)
  const nose = (0.12 * gaussian(y, 2.73, 0.17) + 0.11 * gaussian(y, 2.655, 0.05))
    * gaussian(x, 0, 0.088 + 0.026 * gaussian(y, 2.655, 0.09))
  const muzzle = 0.046 * gaussian(x, 0, 0.19) * gaussian(y, 2.50, 0.12)
  const chin = 0.06 * gaussian(x, 0, 0.15) * gaussian(y, 2.32, 0.07)

  return cheek + eye + brow + nose + muzzle + chin
}

const torsoProfile: Profile[] = [
  [-2.64, 0.865, 0.35, 0.39, 0, -0.025], [-2.50, 0.915, 0.43, 0.495, 0, -0.03],
  [-2.34, 0.918, 0.48, 0.50, 0, -0.035], [-2.20, 0.88, 0.49, 0.46, 0, -0.025],
  [-1.86, 0.78, 0.47, 0.38, 0, -0.035], [-1.58, 0.77, 0.48, 0.39, 0, -0.035],
  [-1.29, 0.80, 0.51, 0.43, 0, -0.025], [-0.98, 0.86, 0.53, 0.47, 0, -0.015],
  [-0.65, 0.95, 0.56, 0.51, 0, -0.015], [-0.30, 1.055, 0.60, 0.54, 0, -0.018],
  [0.08, 1.15, 0.635, 0.57, 0, -0.022], [0.45, 1.20, 0.66, 0.59, 0, -0.04],
  [0.78, 1.245, 0.68, 0.58, 0, -0.065], [1.02, 1.34, 0.65, 0.57, 0, -0.09],
  [1.25, 1.43, 0.56, 0.52, 0, -0.10], [1.43, 1.32, 0.46, 0.45, 0, -0.12],
  [1.58, 1.05, 0.35, 0.39, 0, -0.12], [1.73, 0.64, 0.27, 0.33, 0, -0.10],
  [1.89, 0.36, 0.25, 0.30, 0, -0.08], [2.10, 0.31, 0.24, 0.28, 0, -0.065],
  [2.28, 0.288, 0.185, 0.25, 0, -0.075], [2.42, 0.27, 0.154, 0.192, 0, -0.085],
  [2.53, 0.16, 0.098, 0.132, 0, -0.105], [2.61, 0.006, 0.006, 0.006, 0, -0.105],
]

const headProfile: Profile[] = [
  [2.22, 0.067, 0.13, 0.11, 0, 0.10], [2.27, 0.17, 0.24, 0.23, 0, 0.075],
  [2.35, 0.25, 0.33, 0.29, 0, 0.035], [2.47, 0.35, 0.38, 0.34, 0, 0.015],
  [2.59, 0.416, 0.38, 0.39, 0, 0], [2.72, 0.437, 0.405, 0.43, 0, 0],
  [2.85, 0.456, 0.414, 0.452, 0, -0.003], [2.98, 0.483, 0.407, 0.465, 0, -0.012],
  [3.12, 0.482, 0.39, 0.463, 0, -0.015], [3.26, 0.449, 0.357, 0.427, 0, -0.018],
  [3.39, 0.36, 0.292, 0.36, 0, -0.023], [3.49, 0.24, 0.188, 0.26, 0, -0.03],
  [3.55, 0.009, 0.009, 0.009, 0, -0.03],
]

// For the arms the loft's length runs out from the shoulder along X.
const armProfile: Profile[] = [
  [0.98, 0.127, 0.13, 0.13, 1.23, -0.10], [1.14, 0.295, 0.257, 0.282, 1.255, -0.095],
  [1.37, 0.369, 0.333, 0.357, 1.275, -0.104], [1.60, 0.348, 0.311, 0.334, 1.272, -0.109],
  [1.88, 0.301, 0.294, 0.303, 1.268, -0.111], [2.17, 0.278, 0.276, 0.277, 1.264, -0.107],
  [2.44, 0.236, 0.223, 0.239, 1.256, -0.109], [2.68, 0.214, 0.199, 0.228, 1.252, -0.113],
  [2.92, 0.236, 0.211, 0.234, 1.255, -0.106], [3.17, 0.253, 0.219, 0.23, 1.261, -0.101],
  [3.43, 0.225, 0.198, 0.206, 1.268, -0.093], [3.70, 0.189, 0.157, 0.169, 1.274, -0.087],
  [3.95, 0.15, 0.121, 0.126, 1.279, -0.082], [4.18, 0.129, 0.092, 0.107, 1.277, -0.075],
  [4.36, 0.163, 0.10, 0.103, 1.279, -0.064], [4.58, 0.201, 0.112, 0.102, 1.278, -0.053],
  [4.72, 0.191, 0.097, 0.09, 1.27, -0.051], [4.81, 0.126, 0.062, 0.058, 1.266, -0.052],
  [4.85, 0.006, 0.006, 0.006, 1.268, -0.051],
]

const legProfile: Profile[] = [
  [-7.43, 0.119, 0.145, 0.134, 0.543, -0.075], [-7.24, 0.127, 0.146, 0.136, 0.541, -0.079],
  [-7.04, 0.121, 0.143, 0.132, 0.537, -0.086], [-6.84, 0.144, 0.154, 0.151, 0.531, -0.096],
  [-6.59, 0.173, 0.174, 0.183, 0.521, -0.106], [-6.36, 0.210, 0.191, 0.225, 0.512, -0.110],
  [-6.12, 0.254, 0.202, 0.272, 0.502, -0.116], [-5.89, 0.274, 0.217, 0.301, 0.49, -0.119],
  [-5.64, 0.260, 0.225, 0.277, 0.476, -0.102], [-5.43, 0.228, 0.219, 0.245, 0.46, -0.065],
  [-5.21, 0.214, 0.224, 0.237, 0.444, -0.014], [-5.0, 0.230, 0.238, 0.242, 0.438, 0.016],
  [-4.77, 0.254, 0.264, 0.241, 0.436, 0.007], [-4.49, 0.29, 0.293, 0.272, 0.442, -0.015],
  [-4.19, 0.332, 0.316, 0.299, 0.45, -0.040], [-3.88, 0.371, 0.335, 0.331, 0.455, -0.062],
  [-3.55, 0.403, 0.345, 0.359, 0.466, -0.083], [-3.23, 0.423, 0.364, 0.395, 0.467, -0.095],
  [-2.93, 0.425, 0.388, 0.428, 0.466, -0.108], [-2.68, 0.431, 0.392, 0.432, 0.468, -0.12],
  [-2.48, 0.429, 0.369, 0.402, 0.467, -0.113], [-2.29, 0.355, 0.269, 0.297, 0.454, -0.098],
  [-2.10, 0.233, 0.17, 0.209, 0.434, -0.085], [-1.95, 0.011, 0.01, 0.01, 0.407, -0.073],
]

// Feet use the same smooth sections along Z, with separate instep and sole clearances.
const footProfile: Profile[] = [
  [-0.391, 0.009, 0.011, 0.01, 0.524, -7.479], [-0.337, 0.108, 0.137, 0.111, 0.528, -7.506],
  [-0.254, 0.159, 0.176, 0.129, 0.534, -7.502], [-0.14, 0.164, 0.263, 0.135, 0.544, -7.501],
  [-0.013, 0.16, 0.241, 0.13, 0.554, -7.501], [0.12, 0.169, 0.183, 0.116, 0.572, -7.504],
  [0.235, 0.194, 0.134, 0.104, 0.578, -7.512], [0.345, 0.218, 0.122, 0.107, 0.581, -7.519],
  [0.443, 0.197, 0.1, 0.092, 0.576, -7.527], [0.513, 0.123, 0.065, 0.074, 0.542, -7.536],
  [0.553, 0.009, 0.008, 0.008, 0.492, -7.545],
]

const torsoPoint: Surface = (y, angle) => {
  const point = loftPoint(torsoProfile, y, angle)
  const front = Math.max(0, Math.cos(angle))
  const back = Math.max(0, -Math.cos(angle))
  const chest = 0.19 * gaussian(Math.abs(point[0]), 0.53, 0.39) * gaussian(y, 0.79, 0.57)
  const stomach = 0.10 * gaussian(Math.abs(point[0]), 0.25, 0.60) * gaussian(y, -1.55, 0.65)
  const spine = 0.069 * gaussian(point[0], 0, 0.24) * gaussian(y, 0.15, 1.73)
  const shoulderBlade = -0.065 * gaussian(Math.abs(point[0]), 0.67, 0.37) * gaussian(y, 0.79, 0.57)
  point[2] += (chest + stomach) * front ** 1.2 + (spine + shoulderBlade) * back
  point[1] -= 0.10 * gaussian(y, 0.66, 0.38) * Math.abs(Math.sin(angle))
  point[1] -= 0.10 * gaussian(y, -2.64, 0.23) * Math.abs(Math.cos(angle))
  return point
}

const headPoint: Surface = (y, angle) => {
  const point = loftPoint(headProfile, y, angle)
  point[2] += faceDepth(point[0], y) * Math.max(0, Math.cos(angle)) ** 0.95
  point[0] *= 1.045
  point[1] = 2.22 + (point[1] - 2.22) * 1.06
  return point
}

function armPoint(side: number): Surface {
  return (length, angle) => {
    const point = loftPoint(armProfile, length, -angle * side)
    const front = Math.max(0, Math.cos(angle))
    const biceps = 0.041 * gaussian(length, 1.96, 0.37)
    const elbow = -0.033 * gaussian(length, 2.67, 0.15)
    const palm = 0.018 * gaussian(length, 4.57, 0.18) * Math.sin(angle * side * 2)
    return [length * side, point[0], point[2] + (biceps + elbow + palm) * front]
  }
}

function legPoint(side: number): Surface {
  return (y, angle) => {
    const point = loftPoint(legProfile, y, angle * side)
    const front = Math.max(0, Math.cos(angle))
    const back = Math.max(0, -Math.cos(angle))
    const inner = -Math.sin(angle * side)
    const patella = 0.052 * gaussian(y, -5.07, 0.17) * gaussian(inner, 0.01, 0.43)
    const quadriceps = 0.043 * gaussian(y, -4.27, 0.58) * gaussian(inner, 0.33, 0.53)
    const tibialCrest = 0.035 * gaussian(y, -6.26, 0.74) * gaussian(inner, 0.03, 0.24)
    const calf = 0.045 * gaussian(y, -5.90, 0.44) * gaussian(inner, 0.29, 0.46)
    const glute = 0.058 * gaussian(y, -2.57, 0.36) * gaussian(inner, 0.02, 0.73)
    return [point[0] * side, y, point[2] + (patella + quadriceps + tibialCrest) * front - (calf + glute) * back]
  }
}

function footPoint(side: number): Surface {
  return (length, angle) => {
    const point = loftPoint(footProfile, length, -angle * side)
    return [point[0] * side, point[2], length]
  }
}

interface Digit {
  base: Point
  tip: Point
  width: number
  depth: number
}

const fingers: Digit[] = [
  { base: [4.34, 1.365, -0.012], tip: [4.77, 1.583, 0.011], width: 0.090, depth: 0.070 },
  { base: [4.66, 1.401, -0.047], tip: [5.354, 1.464, -0.028], width: 0.056, depth: 0.057 },
  { base: [4.736, 1.286, -0.047], tip: [5.514, 1.276, -0.026], width: 0.060, depth: 0.057 },
  { base: [4.701, 1.168, -0.051], tip: [5.383, 1.120, -0.035], width: 0.057, depth: 0.054 },
  { base: [4.62, 1.082, -0.054], tip: [5.148, 0.993, -0.046], width: 0.049, depth: 0.047 },
]

const toes: Digit[] = [
  { base: [0.439, -7.535, 0.353], tip: [0.387, -7.565, 0.791], width: 0.075, depth: 0.070 },
  { base: [0.534, -7.542, 0.428], tip: [0.529, -7.567, 0.764], width: 0.050, depth: 0.054 },
  { base: [0.622, -7.543, 0.417], tip: [0.631, -7.57, 0.695], width: 0.046, depth: 0.049 },
  { base: [0.702, -7.547, 0.389], tip: [0.723, -7.573, 0.618], width: 0.039, depth: 0.045 },
  { base: [0.764, -7.55, 0.325], tip: [0.802, -7.575, 0.516], width: 0.038, depth: 0.042 },
]

function digitPoint(side: number, { base, tip, width, depth }: Digit, upper: Point): Surface {
  const direction = new Vector3(...tip).sub(new Vector3(...base))
  const lateral = direction.clone().cross(new Vector3(...upper)).normalize()
  const dorsal = lateral.clone().cross(direction).normalize()

  return (t, angle) => {
    const joints = 0.105 * gaussian(t, 0.34, 0.10) + 0.076 * gaussian(t, 0.64, 0.085)
    const tipCurve = t <= 0.84 ? 1 : Math.sqrt(Math.max(0.002, 1 - ((t - 0.84) / 0.16) ** 2))
    const radius = (1 - 0.35 * t + joints) * tipCurve
    const transverse = width * Math.sin(angle * side) * radius
    const elevation = depth * Math.cos(angle) * radius
    return [
      side * (base[0] + direction.x * t + lateral.x * transverse + dorsal.x * elevation),
      base[1] + direction.y * t + lateral.y * transverse + dorsal.y * elevation,
      base[2] + direction.z * t + lateral.z * transverse + dorsal.z * elevation,
    ]
  }
}

function faceLandmark(x: number, y: number): Point {
  const width = smoothProfile(headProfile, y, 1)
  const angle = Math.asin(Math.max(-1, Math.min(1, x / width)))
  const landmark = headPoint(y, angle)
  landmark[2] += 0.019
  return landmark
}

export function surfaceGeometry(
  point: Surface,
  start: number,
  end: number,
  rows: number,
  columns: number,
  colorAt?: (point: Point, angle: number) => Color,
) {
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []

  for (let row = 0; row <= rows; row += 1) {
    const height = start + (end - start) * row / rows
    for (let column = 0; column < columns; column += 1) {
      const angle = column / columns * TAU
      const vertex = point(height, angle)
      positions.push(...vertex)
      if (colorAt) colors.push(...colorAt(vertex, angle).toArray())
      if (row === rows) continue
      const a = row * columns + column
      const b = row * columns + ((column + 1) % columns)
      const c = b + columns
      const d = a + columns
      indices.push(a, b, c, a, c, d)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  if (colorAt) geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

class AnatomyLines {
  private positions: number[] = []
  private colors: number[] = []
  private color: Color

  constructor(color: string) {
    this.color = new Color(color)
  }

  segment(a: Point, b: Point, opacity: number, endOpacity = opacity) {
    this.positions.push(...a, ...b)
    this.colors.push(...this.color.toArray(), opacity, ...this.color.toArray(), endOpacity)
  }

  curve(points: Point[], opacity: number, resolution = 16) {
    const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)))
    const samples = curve.getPoints(resolution)
    for (let index = 1; index < samples.length; index += 1) {
      this.segment(samples[index - 1].toArray(), samples[index].toArray(), opacity)
    }
  }

  wire(point: Surface, start: number, end: number, rows: number, columns: number, opacity: number, fade?: (length: number) => number) {
    for (let row = 0; row <= rows; row += 1) {
      const height = start + (end - start) * row / rows
      const next = start + (end - start) * (row + 1) / rows

      for (let column = 0; column < columns; column += 1) {
        const angle = column / columns * TAU
        const nextAngle = (column + 1) / columns * TAU
        const vertex = point(height, angle)
        const radial = point(height, nextAngle)
        const light = (sample: Point, rotation: number, length: number) => {
          const latitude = Math.max(0.72, Math.min(1, (sample[1] - BODY_BOTTOM + 0.46) / 0.78))
          const surface = 0.57 + 0.39 * Math.max(0, Math.cos(rotation)) + 0.55 * Math.sin(rotation) ** 8
          const heartWindow = 1 - 0.5 * gaussian(sample[0], 0.35, 0.59) * gaussian(sample[1], 0.05, 0.76)
          return latitude * surface * heartWindow * opacity * (fade?.(length) ?? 1)
        }

        const alpha = light(vertex, angle, height)
        this.segment(vertex, radial, alpha, light(radial, nextAngle, height))
        if (row === rows) continue

        const vertical = point(next, angle)
        this.segment(vertex, vertical, alpha * 0.86, light(vertical, angle, next) * 0.86)
        if ((row + column) % 2 === 0) {
          const diagonal = point(next, nextAngle)
          this.segment(vertex, diagonal, alpha * 0.41, light(diagonal, nextAngle, next) * 0.41)
        }
      }
    }
  }

  build() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 4))
    return geometry
  }
}

function addThorax(lines: AnatomyLines) {
  for (const side of [-1, 1]) {
    lines.curve([[0.115 * side, 1.33, 0.51], [0.30 * side, 1.40, 0.49], [0.54 * side, 1.45, 0.43],
      [0.83 * side, 1.40, 0.34], [1.12 * side, 1.36, 0.21], [1.29 * side, 1.33, 0.045]], 0.76, 26)
    lines.curve([[0.12 * side, 1.275, 0.51], [0.34 * side, 1.34, 0.49], [0.55 * side, 1.39, 0.42],
      [0.90 * side, 1.36, 0.29], [1.25 * side, 1.28, 0.065]], 0.44, 25)
    lines.curve([[0.19 * side, 2.20, 0.135], [0.19 * side, 1.98, 0.125],
      [0.24 * side, 1.69, 0.27], [0.44 * side, 1.43, 0.37]], 0.51)
    lines.curve([[0.35 * side, 1.28, -0.51], [0.75 * side, 1.23, -0.53], [1.10 * side, 1.30, -0.43],
      [0.95 * side, 0.82, -0.52], [0.68 * side, 0.38, -0.558], [0.41 * side, 0.59, -0.56],
      [0.35 * side, 1.28, -0.51]], 0.44, 31)

    for (let rib = 0; rib < 12; rib += 1) {
      const radius = 0.62 + 0.43 * gaussian(rib, 4.9, 4.45)
      const depth = 0.402 + 0.14 * gaussian(rib, 4, 5)
      const end = rib < 7 ? 0.12 : 0.22 + (rib - 7) * 0.22
      const rootY = 1.21 - rib * 0.188
      for (const edge of [0, 0.034]) {
        const samples: Point[] = []
        for (let step = 0; step <= 22; step += 1) {
          const t = step / 22
          const angle = Math.PI - 0.13 - t * (Math.PI - 0.13 - end)
          const x = side * (0.03 + radius * Math.sin(angle))
          const y = rootY - 0.36 * t - (0.15 + rib * 0.006) * Math.sin(Math.PI * t) + edge
          const z = 0.032 + depth * Math.cos(angle) + 0.09 * t ** 2
          samples.push([x, y, z])
        }
        for (let step = 1; step < samples.length; step += 1) {
          const t = step / 22
          const opacity = (0.25 + 0.45 * Math.sin(Math.PI * t * 0.86) ** 1.4) * (edge ? 0.54 : 1)
          const blend = 1 - 0.45 * gaussian(samples[step][0], 0.34, 0.52) * gaussian(samples[step][1], 0.04, 0.73)
          lines.segment(samples[step - 1], samples[step], opacity * blend)
        }
      }
    }

    lines.curve([[0.07 * side, 1.31, 0.516], [0.125 * side, 1.13, 0.56], [0.102 * side, 0.89, 0.62],
      [0.078 * side, 0.45, 0.664], [0.074 * side, 0.09, 0.66], [0.048 * side, -0.18, 0.63],
      [0.009 * side, -0.32, 0.61]], 0.38, 31)
    lines.curve([[0.10 * side, -0.28, 0.565], [0.28 * side, -0.51, 0.55],
      [0.57 * side, -0.83, 0.46], [0.82 * side, -1.07, 0.32]], 0.47, 26)
    lines.curve([[0.09 * side, -2.61, 0.38], [0.295 * side, -2.35, 0.47],
      [0.59 * side, -2.21, 0.37], [0.83 * side, -2.30, 0.13], [0.88 * side, -2.43, -0.17],
      [0.66 * side, -2.39, -0.35], [0.39 * side, -2.45, -0.394]], 0.55, 28)
  }

  for (let index = 0; index < 17; index += 1) {
    const y = 1.72 - index * 0.225
    const z = -0.49 - 0.058 * gaussian(y, 0.35, 0.91) + 0.075 * gaussian(y, -1.40, 0.61)
    const point = (angle: number): Point => [0.128 * Math.sin(angle), y + 0.068 * Math.cos(angle), z - 0.039 * Math.cos(angle)]
    for (let edge = 0; edge < 12; edge += 1) {
      lines.segment(point(TAU * edge / 12), point(TAU * (edge + 1) / 12), 0.42)
    }
    lines.segment([0, y, z - 0.07], [0, y - 0.083, z - 0.082], 0.51)
  }
}

function addLimbLandmarks(lines: AnatomyLines, side: number) {
  const arm = armPoint(side)
  const leg = legPoint(side)
  const foot = footPoint(side)
  const landmark = (point: Surface, samples: [number, number][], opacity: number, count = 24) => {
    lines.curve(samples.map(([length, angle]) => point(length, angle * side)), opacity, count)
  }

  landmark(arm, [[1.1, -0.65], [1.32, -0.47], [1.52, -0.2], [1.76, 0.31], [1.85, 0.61]], 0.73)
  landmark(arm, [[1.31, -0.78], [1.63, -0.91], [2.01, -0.79], [2.37, -0.55], [2.67, -0.32]], 0.57)
  landmark(arm, [[1.75, 0.59], [2.12, 0.52], [2.42, 0.37], [2.68, 0.26]], 0.49)
  landmark(arm, [[2.66, -0.88], [2.71, -0.46], [2.66, 0], [2.61, 0.37], [2.66, 0.75]], 0.76)
  landmark(arm, [[2.69, 2.01], [2.72, 2.65], [2.68, 3.15], [2.66, 3.6], [2.64, 4.05]], 0.62)
  landmark(arm, [[2.85, -0.65], [3.18, -0.72], [3.55, -0.49], [3.92, -0.28], [4.2, -0.19]], 0.56)
  landmark(arm, [[2.82, 0.56], [3.22, 0.61], [3.62, 0.55], [3.99, 0.41], [4.27, 0.35]], 0.47)
  landmark(arm, [[4.27, -0.28], [4.43, 0.16], [4.57, 0.39], [4.72, 0.25]], 0.72)
  landmark(arm, [[4.48, -0.49], [4.54, -0.18], [4.68, -0.06], [4.75, -0.09]], 0.60)

  landmark(leg, [[-2.45, -0.83], [-2.92, -0.89], [-3.39, -0.67], [-3.93, -0.48],
    [-4.40, -0.40], [-4.84, -0.22]], 0.58, 34)
  landmark(leg, [[-2.83, 0.72], [-3.35, 0.67], [-3.83, 0.60], [-4.32, 0.55], [-4.68, 0.47], [-4.96, 0.28]], 0.57, 31)
  landmark(leg, [[-2.45, 2.18], [-2.61, 2.57], [-2.72, 3.07], [-2.68, 3.62], [-2.55, 4.03]], 0.64)
  landmark(leg, [[-2.73, 2.30], [-3.27, 2.45], [-3.84, 2.63], [-4.35, 2.77], [-4.91, 3.02]], 0.53, 32)
  landmark(leg, [[-5.19, -0.50], [-5.02, -0.47], [-4.92, 0], [-5.02, 0.46], [-5.20, 0.41], [-5.27, 0], [-5.19, -0.50]], 0.76)
  landmark(leg, [[-5.28, 0.04], [-5.61, 0.12], [-6.09, 0.10], [-6.63, 0.15], [-7.16, 0.1]], 0.60, 30)
  landmark(leg, [[-5.31, 2.22], [-5.63, 2.49], [-5.96, 2.64], [-6.33, 2.80], [-6.74, 3.02], [-7.24, 3.09]], 0.64, 30)
  landmark(leg, [[-5.34, 4.0], [-5.62, 3.75], [-5.95, 3.60], [-6.28, 3.49], [-6.69, 3.28], [-7.31, 3.15]], 0.52, 30)
  landmark(foot, [[-0.29, -1.74], [-0.17, -2.32], [0.00, -2.57], [0.16, -2.24], [0.34, -1.78], [0.45, -1.65]], 0.59)
  landmark(foot, [[-0.14, 0.13], [0.01, 0.13], [0.18, 0.24], [0.33, 0.35], [0.44, 0.48]], 0.63)
}

function addHeadLandmarks(lines: AnatomyLines) {
  for (const side of [-1, 1]) {
    const contour = (points: [number, number][], opacity: number) =>
      lines.curve(points.map(([x, y]) => faceLandmark(side * x, y)), opacity)

    contour([[0.081, 2.80], [0.134, 2.846], [0.206, 2.863], [0.29, 2.841], [0.347, 2.8],
      [0.276, 2.755], [0.194, 2.746], [0.122, 2.767], [0.081, 2.80]], 0.65)
    contour([[0.072, 2.885], [0.142, 2.930], [0.246, 2.929], [0.356, 2.878]], 0.41)
    contour([[0.027, 2.829], [0.041, 2.747], [0.079, 2.658], [0.103, 2.624], [0.041, 2.606]], 0.63)
    contour([[0.044, 2.603], [0.072, 2.612], [0.106, 2.609]], 0.52)
    contour([[0, 2.500], [0.064, 2.506], [0.139, 2.496], [0.185, 2.488]], 0.68)
    contour([[0, 2.470], [0.072, 2.466], [0.137, 2.474], [0.185, 2.488]], 0.48)
    contour([[0.401, 2.642], [0.342, 2.552], [0.285, 2.448], [0.162, 2.335], [0, 2.293]], 0.63)
    lines.curve([[0.428 * side, 2.815, -0.005], [0.484 * side, 2.861, -0.023],
      [0.530 * side, 2.805, -0.02], [0.515 * side, 2.693, 0.004],
      [0.474 * side, 2.588, 0.028], [0.437 * side, 2.577, 0.014], [0.430 * side, 2.668, 0.012]], 0.73)
    lines.curve([[0.454 * side, 2.802, 0.025], [0.494 * side, 2.803, 0.022],
      [0.488 * side, 2.728, 0.032], [0.458 * side, 2.698, 0.044], [0.474 * side, 2.649, 0.044]], 0.53)
  }
}

export const thoracicPorts = {
  descendingAorta: [0.119, -0.65, -0.265],
  inferiorCava: [-0.154, -0.68, -0.143],
  rightCarotid: [-0.159, 1.474, -0.008], leftCarotid: [0.159, 1.474, -0.008],
  rightSubclavian: [-0.442, 1.302, -0.017], leftSubclavian: [0.442, 1.302, -0.017],
  rightJugular: [-0.212, 1.37, -0.101], leftJugular: [0.212, 1.37, -0.101],
  rightSubclavianVein: [-0.681, 1.36, -0.071], leftSubclavianVein: [0.681, 1.36, -0.071],
} satisfies Record<string, Point>

function buildCirculation(connectedTrunks: boolean) {
  const arteries = new AnatomyLines('#76e3b3')
  const veins = new AnatomyLines('#b398ed')

  // The arch and cava align with the great vessels on the body-scale heart.
  arteries.curve([...(!connectedTrunks ? [[0.55, 0.65, -0.137], [0.405, 0.49, -0.197], [0.225, 0.26, -0.251],
    [0.143, -0.11, -0.281]] as Point[] : []), thoracicPorts.descendingAorta, [0.102, -1.23, -0.223],
    [0.09, -1.77, -0.233], [0.073, -2.16, -0.211]], 0.94, 40)
  veins.curve([[-0.117, -2.12, -0.137], [-0.176, -1.70, -0.159], [-0.169, -1.18, -0.172],
    thoracicPorts.inferiorCava, ...(!connectedTrunks ? [[-0.121, -0.28, -0.093], [-0.084, -0.10, -0.095]] as Point[] : [])], 0.82, 35)
  if (!connectedTrunks) veins.curve([[-0.244, 0.943, 0.005], [-0.24, 1.025, -0.018], [-0.201, 1.19, -0.077],
    [-0.146, 1.32, -0.078]], 0.89, 15)

  for (const side of [-1, 1]) {
    const branch = (points: Point[]): Point[] => points.map(([x, y, z]) => [side * x, y, z])
    const archX = side < 0 ? 0.031 : 0.354
    arteries.curve([...(!connectedTrunks ? [[archX, 0.986, 0.028], [side * 0.116, 1.2, -0.015]] as Point[] : []),
      ...branch([[0.159, 1.474, -0.008], [0.164, 1.791, 0.013], [0.167, 2.16, 0.022],
        [0.211, 2.44, 0.04], [0.213, 2.64, 0.027], [0.242, 2.84, 0.018], [0.282, 3.12, 0.013]])], 0.87, 30)
    veins.curve([...(!connectedTrunks ? [[-0.146, 1.32, -0.078]] as Point[] : []), ...branch([[0.212, 1.37, -0.101], [0.22, 1.69, -0.09],
      [0.205, 2.04, -0.066], [0.239, 2.33, -0.075], [0.251, 2.56, -0.113], [0.284, 2.79, -0.131],
      [0.252, 3.075, -0.161]])], 0.79, 27)
    arteries.curve([...(!connectedTrunks ? [[archX, 0.99, 0.021], [side * 0.14, 1.224, -0.011]] as Point[] : []), ...branch([[0.442, 1.302, -0.017],
      [0.824, 1.293, -0.037], [1.21, 1.196, -0.042], [1.581, 1.235, -0.053], [2.054, 1.217, -0.025],
      [2.555, 1.204, -0.004], [2.816, 1.233, -0.007]])], 0.94, 40)
    arteries.curve(branch([[2.815, 1.233, -0.007], [3.159, 1.334, 0.013], [3.615, 1.332, 0.008],
      [4.114, 1.331, -0.017], [4.465, 1.366, 0.003], [4.622, 1.342, 0.004], [4.686, 1.28, 0.01]]), 0.82, 31)
    arteries.curve(branch([[2.815, 1.233, -0.007], [3.13, 1.192, -0.022], [3.576, 1.183, -0.020],
      [4.065, 1.213, -0.023], [4.402, 1.188, -0.005], [4.566, 1.206, -0.003], [4.686, 1.28, 0.01]]), 0.72, 30)
    veins.curve([...(!connectedTrunks ? [[-0.146, 1.32, -0.078], [side * 0.23, 1.409, -0.082]] as Point[] : []), ...branch([[0.681, 1.36, -0.071],
      [1.044, 1.265, -0.101], [1.49, 1.112, -0.113], [1.977, 1.111, -0.082], [2.447, 1.148, -0.055],
      [2.785, 1.116, -0.053], [3.218, 1.133, -0.056], [3.627, 1.176, -0.056],
      [4.09, 1.199, -0.05], [4.523, 1.229, -0.026]])], 0.84, 52)

    arteries.curve([[0.073, -2.16, -0.211], ...branch([[0.30, -2.29, -0.19], [0.424, -2.54, -0.137],
      [0.446, -2.90, -0.06], [0.415, -3.45, -0.004], [0.435, -4.06, -0.007], [0.425, -4.61, -0.037],
      [0.421, -5.16, -0.130], [0.482, -5.52, -0.119], [0.51, -5.93, -0.092]])], 0.93, 45)
    arteries.curve(branch([[0.51, -5.93, -0.092], [0.521, -6.26, -0.011], [0.54, -6.72, -0.002],
      [0.551, -7.14, -0.006], [0.558, -7.421, 0.099], [0.529, -7.52, 0.363], [0.475, -7.535, 0.557]]), 0.83, 27)
    arteries.curve(branch([[0.51, -5.93, -0.092], [0.477, -6.16, -0.148], [0.476, -6.57, -0.142],
      [0.50, -6.942, -0.146], [0.497, -7.266, -0.141], [0.501, -7.484, -0.086], [0.605, -7.559, 0.31]]), 0.62, 25)
    veins.curve([[-0.117, -2.12, -0.137], ...branch([[0.286, -2.37, -0.104], [0.337, -2.61, -0.012],
      [0.34, -3.12, 0.047], [0.336, -3.62, 0.034], [0.366, -4.19, 0.035], [0.396, -4.72, -0.019],
      [0.478, -5.186, -0.179], [0.532, -5.62, -0.204], [0.519, -6.108, -0.164], [0.502, -6.576, -0.098],
      [0.502, -7.0, -0.081], [0.52, -7.367, -0.074], [0.625, -7.516, 0.18], [0.616, -7.527, 0.397]])], 0.86, 58)
  }

  return { arteries: arteries.build(), veins: veins.build() }
}

export function buildBody(connectedTrunks = false) {
  const wire = new AnatomyLines('#4bd9cd')
  const contours = new AnatomyLines('#66efe1')
  const shells: Array<{ point: Surface; start: number; end: number; rows: number; columns: number; opacity: number; fade?: (length: number) => number }> = [
    { point: torsoPoint, start: -2.64, end: 2.61, rows: 41, columns: 46, opacity: 0.55,
      fade: (length) => 1 - fadeIn(length, 2.16, 2.50) },
    { point: headPoint, start: 2.22, end: 3.55, rows: 21, columns: 38, opacity: 0.56 },
    ...[-1, 1].flatMap((side) => [
      { point: armPoint(side), start: 0.98, end: 4.85, rows: 32, columns: 24, opacity: 0.51,
        fade: (length: number) => fadeIn(length, 1.03, 1.60) },
      { point: legPoint(side), start: -7.43, end: -1.95, rows: 39, columns: 25, opacity: 0.53,
        fade: (length: number) => 1 - fadeIn(length, -2.74, -2.31) },
      { point: footPoint(side), start: -0.391, end: 0.553, rows: 15, columns: 18, opacity: 0.51 },
      ...fingers.map((digit) => ({ point: digitPoint(side, digit, [0, 0, 1]), start: 0, end: 1, rows: 11, columns: 9, opacity: 0.53,
        fade: (length: number) => fadeIn(length, 0, 0.22) })),
      ...toes.map((digit) => ({ point: digitPoint(side, digit, [0, 1, 0]), start: 0, end: 1, rows: 8, columns: 8, opacity: 0.47,
        fade: (length: number) => fadeIn(length, 0, 0.20) })),
    ]),
  ]

  const surfaces = shells.map(({ point, start, end, rows, columns, opacity, fade }) => {
    wire.wire(point, start, end, rows, columns, opacity, fade)
    for (const angle of [-Math.PI / 2, Math.PI / 2, -2.11, 2.11]) {
      for (let index = 0; index < rows * 2; index += 1) {
        const a = start + (end - start) * index / (rows * 2)
        const b = start + (end - start) * (index + 1) / (rows * 2)
        const alpha = rows < 12 ? 0.43 : 0.73
        contours.segment(point(a, angle), point(b, angle), alpha * (fade?.(a) ?? 1), alpha * (fade?.(b) ?? 1))
      }
    }
    return surfaceGeometry(point, start, end, Math.ceil(rows * 0.7), Math.ceil(columns * 0.7))
  })

  addThorax(contours)
  addHeadLandmarks(contours)
  addLimbLandmarks(contours, -1)
  addLimbLandmarks(contours, 1)
  return { surfaces, wire: wire.build(), contours: contours.build(), ...buildCirculation(connectedTrunks) }
}

const ventricleProfile: Profile[] = [
  [-1.065, 0.004, 0.004, 0.004, 0.46, 0.032], [-1.003, 0.133, 0.157, 0.11, 0.405, 0.005],
  [-0.86, 0.278, 0.264, 0.194, 0.315, 0.003], [-0.68, 0.423, 0.384, 0.30, 0.24, -0.016],
  [-0.46, 0.553, 0.463, 0.394, 0.166, -0.032], [-0.20, 0.678, 0.530, 0.464, 0.087, -0.044],
  [0.07, 0.746, 0.562, 0.476, 0.046, -0.062], [0.27, 0.722, 0.544, 0.456, 0.039, -0.070],
  [0.43, 0.634, 0.462, 0.415, 0.038, -0.081], [0.58, 0.511, 0.361, 0.346, 0.019, -0.094],
  [0.68, 0.359, 0.260, 0.263, -0.035, -0.12], [0.735, 0.004, 0.004, 0.004, -0.045, -0.12],
]

const grooveX = (y: number) => 0.225 - 0.24 * y + 0.035 * Math.sin(y * 6)

const ventriclePoint: Surface = (y, angle) => {
  const point = loftPoint(ventricleProfile, y, angle)
  const polar = Math.cos(angle)
  const furrow = 0.064 * gaussian(point[0], grooveX(y), 0.11) * gaussian(y, -0.10, 0.72)
  const rv = 0.057 * gaussian(point[0], -0.26, 0.35) * gaussian(y, 0.06, 0.46)
  const lv = 0.049 * gaussian(point[0], 0.49, 0.24) * gaussian(y, -0.27, 0.56)
  const texture = Math.sin(angle * 7 + y * 12) * Math.sin(angle * 3 - y * 14) * 0.008
  const poleFade = Math.min(1, (y + 1.065) / 0.14, (0.735 - y) / 0.08)
  point[2] += ((rv + lv - furrow) * Math.max(0, polar) + texture * Math.sin(y * 3 + 2) ** 2) * poleFade
  point[1] += 0.044 * Math.sin(angle) * Math.cos(y * 1.8) * poleFade
  return point
}

export function heartAnterior(x: number, y: number, lift = 0.014): Point {
  const halfWidth = smoothProfile(ventricleProfile, y, 1)
  const centerX = smoothProfile(ventricleProfile, y, 4)
  const angle = Math.asin(Math.max(-0.998, Math.min(0.998, (x - centerX) / halfWidth)))
  const point = ventriclePoint(y, angle)
  point[2] += lift
  return point
}

export function heartPosterior(x: number, y: number, lift = 0.014): Point {
  const halfWidth = smoothProfile(ventricleProfile, y, 1)
  const centerX = smoothProfile(ventricleProfile, y, 4)
  const angle = Math.PI - Math.asin(Math.max(-0.998, Math.min(0.998, (x - centerX) / halfWidth)))
  const point = ventriclePoint(y, angle)
  point[2] -= lift
  return point
}

export function makeVessel(points: Point[], radii: number[], divisions: number, sides: number, hollow = true) {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)))
  const frames = curve.computeFrenetFrames(divisions, false)
  const positions: number[] = []
  const indices: number[] = []
  const vertex = new Vector3()

  const addRing = (index: number, wall: number) => {
    const center = curve.getPointAt(index / divisions)
    const progress = index / divisions * (radii.length - 1)
    const lower = Math.floor(progress)
    const radius = (radii[lower] + (radii[Math.min(lower + 1, radii.length - 1)] - radii[lower]) * (progress - lower)) * wall

    for (let side = 0; side < sides; side += 1) {
      const angle = side / sides * TAU
      vertex.copy(center)
        .addScaledVector(frames.normals[index], Math.cos(angle) * radius)
        .addScaledVector(frames.binormals[index], Math.sin(angle) * radius)
      positions.push(...vertex.toArray())
    }
  }

  const joinRings = (first: number, second: number, invert: boolean) => {
    for (let side = 0; side < sides; side += 1) {
      const next = (side + 1) % sides
      const a = first + side
      const b = first + next
      const c = second + next
      const d = second + side
      if (invert) indices.push(a, c, b, a, d, c)
      else indices.push(a, b, c, a, c, d)
    }
  }

  for (let index = 0; index <= divisions; index += 1) {
    addRing(index, 1)
    if (index > 0) joinRings((index - 1) * sides, index * sides, false)
  }

  if (hollow) {
    const inner = positions.length / 3
    for (let index = 0; index <= divisions; index += 1) {
      addRing(index, 0.76)
      if (index > 0) joinRings(inner + (index - 1) * sides, inner + index * sides, true)
    }
    joinRings(divisions * sides, inner + divisions * sides, false)
    joinRings(0, inner, true)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function buildHeartBase(detail: boolean, standaloneVessels = true): AnatomySurface[] {
  const shade = new Color('#dc4947')
  const highlight = new Color('#ff7761')
  const shadow = new Color('#a32941')
  const colorAt = (point: Point, angle: number) => {
    const [x, y] = point
    const grain = 0.038 * Math.sin(angle * 21 + y * 28) * Math.cos(angle * 14 - y * 19)
    const line = gaussian(x, grooveX(y), 0.075) * gaussian(y, -0.20, 0.71) * Math.max(0, Math.cos(angle))
    const pink = 0.2 + 0.24 * gaussian(x, -0.28, 0.38) * gaussian(y, 0.17, 0.58) + grain
    return shade.clone().lerp(highlight, pink).lerp(shadow, line * 0.49)
  }

  const lobe = (center: Point, scale: Point, color: string) => {
    const shape: Surface = (lat, lon) => {
      const r = Math.cos(lat)
      const ripple = 1 + 0.08 * Math.sin(lon * 3 - lat * 4) + 0.035 * Math.cos(lon * 7 + lat * 3)
      return [
        center[0] + scale[0] * Math.sin(lon) * r * ripple - 0.08 * Math.sin(lat),
        center[1] + scale[1] * Math.sin(lat),
        center[2] + scale[2] * Math.cos(lon) * r * ripple,
      ]
    }
    return { geometry: surfaceGeometry(shape, -Math.PI / 2, Math.PI / 2, detail ? 20 : 12, detail ? 32 : 19), color }
  }

  const vessel = (points: Point[], radii: number[], color: string, complexity = 1, glassTint?: string) => ({
    geometry: makeVessel(points, radii, Math.max(8, Math.round((detail ? 34 : 19) * complexity)), detail ? 20 : 10, detail),
    color, glassTint,
  })

  return [
    { geometry: surfaceGeometry(ventriclePoint, -1.065, 0.735, detail ? 60 : 31, detail ? 88 : 46, colorAt), color: '#ffffff' },
    lobe([-0.442, 0.411, -0.187], [0.298, 0.32, 0.285], '#e45a58'),
    lobe([-0.444, 0.504, 0.258], [0.234, 0.167, 0.17], '#f07560'),
    lobe([0.368, 0.456, -0.325], [0.343, 0.286, 0.261], '#bd3d4b'),
    lobe([0.474, 0.533, 0.12], [0.202, 0.142, 0.136], '#f47262'),
    ...(standaloneVessels ? [vessel([[0.041, 0.435, -0.13], [-0.042, 0.79, -0.173], [-0.062, 1.12, -0.195],
      [0.149, 1.411, -0.238], [0.435, 1.421, -0.359], [0.617, 1.175, -0.47], [0.59, 0.843, -0.54]],
    [0.162, 0.183, 0.17, 0.15, 0.131], '#f47965'),
    vessel([[-0.481, 0.417, -0.246], [-0.633, 0.70, -0.304], [-0.674, 0.998, -0.306], [-0.665, 1.27, -0.322]],
      [0.161, 0.128, 0.109], '#a44965', 0.70, '#968bdf'),
    vessel([[-0.534, 0.527, -0.368], [-0.54, 0.252, -0.50], [-0.467, -0.06, -0.518], [-0.413, -0.376, -0.481]],
      [0.13, 0.15, 0.127], '#a04861', 0.58, '#968bdf'),
    vessel([[0.033, 0.353, 0.345], [0.027, 0.644, 0.372], [0.192, 0.87, 0.28],
      [0.438, 1.012, 0.12], [0.704, 0.981, -0.085], [0.857, 0.951, -0.208]],
    [0.208, 0.184, 0.154, 0.116], '#e3605e', 0.93),
    vessel([[0.345, 0.921, 0.087], [0.171, 0.967, -0.173], [-0.154, 0.935, -0.271],
      [-0.464, 0.88, -0.34], [-0.731, 0.863, -0.37]], [0.134, 0.108, 0.099], '#cb535f', 0.81),
    vessel([[-0.011, 1.281, -0.208], [-0.188, 1.465, -0.206], [-0.235, 1.649, -0.206]],
      [0.084, 0.069, 0.058], '#f57964', 0.50),
    vessel([[0.156, 1.40, -0.266], [0.134, 1.555, -0.285], [0.123, 1.696, -0.278]],
      [0.063, 0.052, 0.051], '#ef725e', 0.50),
    vessel([[0.353, 1.43, -0.339], [0.399, 1.566, -0.377], [0.422, 1.672, -0.389]],
      [0.070, 0.062, 0.053], '#ed725e', 0.50)] : []),
    ...(!detail && standaloneVessels ? [{
      geometry: makeVessel([[0.15, 0.51], [0.25, 0.32], [0.22, 0.13], [0.28, -0.20],
        [0.32, -0.48], [0.37, -0.73], [0.44, -0.98]].map(([x, y]) => heartAnterior(x, y, 0.018)),
      [0.036, 0.029, 0.023, 0.012], 24, 7, false),
      color: '#ffc7a0',
    }] : []),
  ]
}

export function anatomyCamera(width: number, height: number, view: 'body' | 'heart', zoom: number) {
  const aspect = width / Math.max(1, height)
  const centerY = view === 'body' ? (BODY_BOTTOM + BODY_TOP) / 2 : 0.30
  const span = view === 'body'
    ? Math.max((BODY_TOP - BODY_BOTTOM) * 1.10, BODY_SPAN * 1.105 / Math.max(0.1, aspect))
    : Math.max(3.34, 2.45 / Math.max(0.1, aspect))

  return {
    position: new Vector3(0, centerY + (view === 'body' ? 0.14 : 0.10), 11),
    target: new Vector3(0, centerY, 0),
    halfHeight: span / (2 * Math.max(0.4, zoom)),
    aspect,
  }
}

export function frameAnatomy(camera: OrthographicCamera, width: number, height: number, view: 'body' | 'heart', zoom: number) {
  const framing = anatomyCamera(width, height, view, zoom)
  const halfWidth = framing.halfHeight * framing.aspect
  camera.left = -halfWidth
  camera.right = halfWidth
  camera.top = framing.halfHeight
  camera.bottom = -framing.halfHeight
  camera.position.copy(framing.position)
  camera.lookAt(framing.target)
  camera.updateMatrixWorld()
  camera.updateProjectionMatrix()
}

export function beatScale(phase: number) {
  const contraction = 0.058 * gaussian(phase, 0.32, 0.12)
  const atrialWave = 0.019 * gaussian(phase, 0.13, 0.07)
  return [1 - contraction + atrialWave, 1 - 0.60 * contraction + 0.70 * atrialWave, 1 - contraction + atrialWave] as const
}

export interface BeatClock {
  phase: number
  previousTime: number | null
  previousBpm: number | null
}

export function advanceBeat(clock: BeatClock, time: number, bpm: number | null, moving: boolean) {
  if (bpm === null) clock.phase = 0
  if (bpm !== null && moving && clock.previousTime !== null && clock.previousBpm !== null) {
    const interval = Math.max(0, time - clock.previousTime)
    clock.phase = (clock.phase + interval * clock.previousBpm / 60000) % 1
  }
  clock.previousTime = moving && bpm !== null ? time : null
  clock.previousBpm = bpm
  return clock.phase
}

