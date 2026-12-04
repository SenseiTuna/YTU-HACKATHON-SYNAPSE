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
}

const TAU = Math.PI * 2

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
  [-3.02, 0.94, 0.37, 0.39, 0, -0.04], [-2.78, 1.02, 0.43, 0.47, 0, -0.04],
  [-2.50, 0.97, 0.49, 0.50, 0, -0.04], [-2.20, 0.87, 0.49, 0.46, 0, -0.025],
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

const armProfile: Profile[] = [
  [-3.04, 0.136, 0.117, 0.115, 1.55, 0.12], [-2.74, 0.145, 0.13, 0.13, 1.58, 0.095],
  [-2.48, 0.158, 0.155, 0.152, 1.61, 0.065], [-2.23, 0.183, 0.182, 0.183, 1.62, 0.035],
  [-1.94, 0.205, 0.217, 0.203, 1.61, -0.005], [-1.65, 0.226, 0.209, 0.225, 1.60, -0.045],
  [-1.39, 0.218, 0.182, 0.23, 1.59, -0.08], [-1.13, 0.213, 0.195, 0.244, 1.56, -0.105],
  [-0.83, 0.233, 0.23, 0.245, 1.55, -0.10], [-0.50, 0.254, 0.272, 0.272, 1.51, -0.105],
  [-0.15, 0.277, 0.304, 0.301, 1.47, -0.105], [0.20, 0.309, 0.312, 0.324, 1.40, -0.125],
  [0.53, 0.346, 0.321, 0.351, 1.35, -0.135], [0.85, 0.364, 0.348, 0.358, 1.28, -0.15],
  [1.12, 0.351, 0.344, 0.349, 1.21, -0.14], [1.35, 0.280, 0.272, 0.278, 1.14, -0.135],
  [1.52, 0.13, 0.119, 0.143, 1.07, -0.13], [1.58, 0.006, 0.006, 0.006, 1.035, -0.13],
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
  return point
}

const headPoint: Surface = (y, angle) => {
  const point = loftPoint(headProfile, y, angle)
  point[2] += faceDepth(point[0], y) * Math.max(0, Math.cos(angle)) ** 0.95
  return point
}

function armPoint(side: number): Surface {
  return (y, angle) => {
    const point = loftPoint(armProfile, y, angle * side)
    point[0] *= side
    const front = Math.max(0, Math.cos(angle))
    const biceps = 0.059 * gaussian(y, -0.44, 0.64)
    const elbow = -0.034 * gaussian(y, -1.22, 0.18)
    point[2] += (biceps + elbow) * front
    return point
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

  wire(point: Surface, start: number, end: number, rows: number, columns: number, opacity: number) {
    for (let row = 0; row <= rows; row += 1) {
      const height = start + (end - start) * row / rows
      const next = start + (end - start) * (row + 1) / rows

      for (let column = 0; column < columns; column += 1) {
        const angle = column / columns * TAU
        const nextAngle = (column + 1) / columns * TAU
        const vertex = point(height, angle)
        const radial = point(height, nextAngle)
        const light = (sample: Point, rotation: number) => {
          const latitude = Math.max(0.21, Math.min(1, (sample[1] + 3.03) / 0.68))
          const surface = 0.57 + 0.39 * Math.max(0, Math.cos(rotation)) + 0.55 * Math.sin(rotation) ** 8
          const heartWindow = 1 - 0.5 * gaussian(sample[0], 0.35, 0.59) * gaussian(sample[1], 0.05, 0.76)
          return latitude * surface * heartWindow * opacity
        }

        const alpha = light(vertex, angle)
        this.segment(vertex, radial, alpha, light(radial, nextAngle))
        if (row === rows) continue

        const vertical = point(next, angle)
        this.segment(vertex, vertical, alpha * 0.86, light(vertical, angle) * 0.86)
        if ((row + column) % 2 === 0) {
          const diagonal = point(next, nextAngle)
          this.segment(vertex, diagonal, alpha * 0.41, light(diagonal, nextAngle) * 0.41)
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
    lines.curve([[0.09 * side, -2.65, 0.38], [0.295 * side, -2.35, 0.47],
      [0.59 * side, -2.21, 0.37], [0.83 * side, -2.30, 0.13], [0.88 * side, -2.43, -0.17],
      [0.66 * side, -2.39, -0.35], [0.39 * side, -2.45, -0.394]], 0.55, 28)
    lines.curve([[1.24 * side, 1.09, 0.092], [1.44 * side, 0.64, 0.09], [1.49 * side, 0.15, 0.10],
      [1.54 * side, -0.48, 0.066], [1.58 * side, -1.17, 0.072], [1.61 * side, -1.37, 0.034],
      [1.59 * side, -1.86, 0.08], [1.53 * side, -2.47, 0.13], [1.52 * side, -2.91, 0.12]], 0.40, 34)
    lines.curve([[1.65 * side, -1.36, -0.066], [1.69 * side, -1.67, -0.05],
      [1.68 * side, -2.16, 0.006], [1.63 * side, -2.59, 0.061], [1.58 * side, -2.93, 0.11]], 0.44, 27)
    lines.curve([[1.35 * side, -1.17, 0.03], [1.44 * side, -1.24, 0.11],
      [1.57 * side, -1.25, 0.13], [1.73 * side, -1.20, 0.068]], 0.43)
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

export function buildBody() {
  const wire = new AnatomyLines('#4bd9cd')
  const contours = new AnatomyLines('#66efe1')
  const shells = [
    { point: torsoPoint, start: -3.02, end: 2.61, rows: 43, columns: 48, opacity: 0.55 },
    { point: headPoint, start: 2.22, end: 3.55, rows: 21, columns: 38, opacity: 0.56 },
    { point: armPoint(-1), start: -3.04, end: 1.58, rows: 32, columns: 22, opacity: 0.46 },
    { point: armPoint(1), start: -3.04, end: 1.58, rows: 32, columns: 22, opacity: 0.46 },
  ]

  const surfaces = shells.map(({ point, start, end, rows, columns, opacity }) => {
    wire.wire(point, start, end, rows, columns, opacity)
    for (const angle of [-Math.PI / 2, Math.PI / 2, -2.11, 2.11]) {
      for (let index = 0; index < rows * 2; index += 1) {
        const a = point(start + (end - start) * index / (rows * 2), angle)
        const b = point(start + (end - start) * (index + 1) / (rows * 2), angle)
        const alpha = Math.min(0.73, Math.max(0.09, (a[1] + 3.1) * 0.88))
        contours.segment(a, b, alpha)
      }
    }
    return surfaceGeometry(point, start, end, Math.ceil(rows * 0.7), Math.ceil(columns * 0.7))
  })

  addThorax(contours)
  addHeadLandmarks(contours)
  return { surfaces, wire: wire.build(), contours: contours.build() }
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

export function buildHeartBase(detail: boolean): AnatomySurface[] {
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

  const vessel = (points: Point[], radii: number[], color: string, complexity = 1) => ({
    geometry: makeVessel(points, radii, Math.max(8, Math.round((detail ? 34 : 19) * complexity)), detail ? 20 : 10, detail),
    color,
  })

  return [
    { geometry: surfaceGeometry(ventriclePoint, -1.065, 0.735, detail ? 60 : 31, detail ? 88 : 46, colorAt), color: '#ffffff' },
    lobe([-0.442, 0.411, -0.187], [0.298, 0.32, 0.285], '#e45a58'),
    lobe([-0.444, 0.504, 0.258], [0.234, 0.167, 0.17], '#f07560'),
    lobe([0.368, 0.456, -0.325], [0.343, 0.286, 0.261], '#bd3d4b'),
    lobe([0.474, 0.533, 0.12], [0.202, 0.142, 0.136], '#f47262'),
    vessel([[0.041, 0.435, -0.13], [-0.042, 0.79, -0.173], [-0.062, 1.12, -0.195],
      [0.149, 1.411, -0.238], [0.435, 1.421, -0.359], [0.617, 1.175, -0.47], [0.59, 0.843, -0.54]],
    [0.162, 0.183, 0.17, 0.15, 0.131], '#f47965'),
    vessel([[-0.481, 0.417, -0.246], [-0.633, 0.70, -0.304], [-0.674, 0.998, -0.306], [-0.665, 1.27, -0.322]],
      [0.161, 0.128, 0.109], '#a44965', 0.70),
    vessel([[-0.534, 0.527, -0.368], [-0.54, 0.252, -0.50], [-0.467, -0.06, -0.518], [-0.413, -0.376, -0.481]],
      [0.13, 0.15, 0.127], '#a04861', 0.58),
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
      [0.070, 0.062, 0.053], '#ed725e', 0.50),
    ...(!detail ? [{
      geometry: makeVessel([[0.15, 0.51], [0.25, 0.32], [0.22, 0.13], [0.28, -0.20],
        [0.32, -0.48], [0.37, -0.73], [0.44, -0.98]].map(([x, y]) => heartAnterior(x, y, 0.018)),
      [0.036, 0.029, 0.023, 0.012], 24, 7, false),
      color: '#ffc7a0',
    }] : []),
  ]
}

export function anatomyCamera(width: number, height: number, view: 'body' | 'heart', zoom: number) {
  const aspect = width / Math.max(1, height)
  const span = view === 'body' ? Math.max(7.05, 3.86 / Math.max(0.1, aspect)) : Math.max(3.34, 2.45 / Math.max(0.1, aspect))

  return {
    position: new Vector3(0, view === 'body' ? 0.38 : 0.40, 11),
    target: new Vector3(0, view === 'body' ? 0.24 : 0.30, 0),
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

