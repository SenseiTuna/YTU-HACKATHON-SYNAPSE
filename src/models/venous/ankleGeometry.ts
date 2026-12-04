import { BufferGeometry, Color, Float32BufferAttribute, Vector2, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type AnkleVariant = 'healthy' | 'venous'

type Paint = (u: number, v: number) => Color
type Surface = (u: number, v: number) => Vector3

const tau = 2 * Math.PI
const windowHeight = 1.35
const windowCenter = -0.18
const windowAngle = 1.39
const cutScale = 0.89
const outlineSegments = 144
const outlinePower = 2.45

// Height, transverse radius, sagittal radius, sagittal center. The heel is +Z.
const profile = [
  [-2.15, 0.04, 0.14, -0.33],
  [-2.10, 0.32, 0.69, -0.34],
  [-1.98, 0.49, 0.96, -0.38],
  [-1.82, 0.49, 0.96, -0.39],
  [-1.65, 0.45, 0.84, -0.30],
  [-1.48, 0.43, 0.68, -0.20],
  [-1.28, 0.45, 0.55, -0.09],
  [-1.02, 0.51, 0.46, -0.025],
  [-0.88, 0.52, 0.43, 0.01],
  [-0.69, 0.48, 0.41, 0.035],
  [-0.43, 0.465, 0.42, 0.05],
  [-0.12, 0.51, 0.45, 0.058],
  [0.26, 0.58, 0.49, 0.037],
  [0.70, 0.66, 0.54, 0.016],
  [1.15, 0.73, 0.59, -0.005],
  [1.62, 0.77, 0.62, -0.026],
  [2.04, 0.77, 0.62, -0.048],
]

const smooth = (a: number, b: number, value: number) => {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function profileAt(y: number, dimension: number) {
  const upper = profile.findIndex((knot) => y < knot[0])
  if (upper < 0) return profile[profile.length - 1][dimension]
  if (!upper) return profile[0][dimension]
  const previous = profile[Math.max(0, upper - 2)]
  const start = profile[upper - 1]
  const end = profile[upper]
  const next = profile[Math.min(profile.length - 1, upper + 1)]
  const span = end[0] - start[0]
  const t = (y - start[0]) / span
  const startTangent = (end[dimension] - previous[dimension]) / (end[0] - previous[0]) * span
  const endTangent = (next[dimension] - start[dimension]) / (next[0] - start[0]) * span
  return (2 * t ** 3 - 3 * t ** 2 + 1) * start[dimension]
    + (t ** 3 - 2 * t ** 2 + t) * startTangent
    + (-2 * t ** 3 + 3 * t ** 2) * end[dimension]
    + (t ** 3 - t ** 2) * endTangent
}

function externalSurface(variant: AnkleVariant, theta: number, y: number, depth = 0) {
  const posterior = Math.cos(theta)
  const lateral = Math.sin(theta)
  const swelling = variant === 'venous' ? 0.19 * Math.exp(-((y + 0.76) ** 2) / 0.47) : 0
  const ankle = Math.exp(-((y + 0.93 + 0.11 * lateral) ** 2) / 0.027)
  const malleolus = (0.042 + 0.015 * lateral) * ankle * Math.abs(lateral) ** 7
  const tendonContour = 0.056 * Math.max(0, posterior) ** 13 * Math.exp(-((y + 0.28) ** 2) / 1.2)
  const z = profileAt(y, 3) + (profileAt(y, 2) + 0.82 * swelling) * posterior + tendonContour
  const footAngle = (1 - smooth(-2.06, -1.25, y)) * 0.42
  const x = (profileAt(y, 1) + malleolus + swelling) * lateral - 0.055 * Math.sin(y * 1.31)
  return new Vector3(x * Math.cos(footAngle) - z * Math.sin(footAngle), y, z - depth)
}

const ellipse = (angle: number) => new Vector2(
  Math.sign(Math.cos(angle)) * Math.abs(Math.cos(angle)) ** (2 / outlinePower),
  Math.sign(Math.sin(angle)) * Math.abs(Math.sin(angle)) ** (2 / outlinePower),
)

const windowPoint = (variant: AnkleVariant, u: number, v: number, depth: number) =>
  externalSurface(variant, windowAngle * u, windowCenter + windowHeight * v, depth)

const fasciaOpacity = (u: number, v: number) => {
  const margin = 0.52 + 0.059 * Math.sin(v * 4.4) + 0.022 * Math.sin(v * 12.1)
  return smooth(margin - 0.07, margin + 0.065, u)
}

const tissueDepth = (variant: AnkleVariant, u: number, v: number) =>
  (variant === 'venous' ? 0.285 : 0.184) + 0.107 * fasciaOpacity(u, v)
    + 0.008 * Math.sin(10 * u + 8 * v) * Math.sin(v * 13 - 2 * u)

function gridGeometry(columns: number, rows: number, surface: Surface, paint: Paint, reverse = false) {
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []

  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const u = column / columns
      const v = row / rows
      surface(u, v).toArray(positions, positions.length)
      paint(u, v).toArray(colors, colors.length)
      if (row === rows || column === columns) continue
      const a = row * (columns + 1) + column
      const b = a + 1
      const c = a + columns + 1
      const d = c + 1
      if (reverse) indices.push(a, c, b, b, c, d)
      else indices.push(a, b, c, b, d, c)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const position = geometry.attributes.position
  const normals = geometry.attributes.normal
  const firstPoint = new Vector3()
  const middlePoint = new Vector3()
  const lastPoint = new Vector3()
  const average = new Vector3()
  const scratch = new Vector3()
  for (let row = 0; row <= rows; row++) {
    const first = row * (columns + 1)
    const last = first + columns
    firstPoint.fromBufferAttribute(position, first)
    middlePoint.fromBufferAttribute(position, first + Math.floor(columns / 2))
    lastPoint.fromBufferAttribute(position, last)
    if (firstPoint.distanceToSquared(lastPoint) > 1e-10) continue
    if (firstPoint.distanceToSquared(middlePoint) < 1e-10) {
      average.set(0, 0, 0)
      for (let index = first; index <= last; index++) average.add(scratch.fromBufferAttribute(normals, index))
      average.normalize()
      for (let index = first; index <= last; index++) normals.setXYZ(index, average.x, average.y, average.z)
    } else {
      average.fromBufferAttribute(normals, first).add(scratch.fromBufferAttribute(normals, last)).normalize()
      normals.setXYZ(first, average.x, average.y, average.z)
      normals.setXYZ(last, average.x, average.y, average.z)
    }
  }
  return geometry
}

function skinGeometry(variant: AnkleVariant) {
  const cutBottom = windowCenter - windowHeight
  const cutTop = windowCenter + windowHeight
  const stationCount = outlineSegments / 2
  const ringRows = Array.from({ length: stationCount + 1 }, (_, i) =>
    windowCenter + windowHeight * ellipse(-Math.PI / 2 + Math.PI * i / stationCount).y,
  )
  const heights = [
    ...Array.from({ length: 34 }, (_, i) => -2.15 + (cutBottom + 2.15) * i / 34),
    ...ringRows,
    ...Array.from({ length: 28 }, (_, i) => cutTop + (2.04 - cutTop) * (i + 1) / 28),
  ]
  const coordinates = (u: number, v: number) => {
    const y = heights[Math.round(v * (heights.length - 1))]
    const normalizedY = Math.abs((y - windowCenter) / windowHeight)
    const edge = normalizedY < 1 ? windowAngle * (1 - normalizedY ** outlinePower) ** (1 / outlinePower) : 0
    return [edge + (tau - 2 * edge) * u, y] as const
  }
  return gridGeometry(120, heights.length - 1, (u, v) => externalSurface(variant, ...coordinates(u, v)), (u, v) => {
    const [theta, y] = coordinates(u, v)
    const warmth = 0.19 + 0.12 * Math.sin(theta * 3 + y * 3) + 0.06 * Math.sin(theta * 12 - y * 10)
    const color = new Color('#dba591').lerp(new Color('#ae715f'), warmth)
    if (variant === 'venous') {
      const change = 0.31 * Math.exp(-((y + 0.72) ** 2) / 0.52) * (0.7 + 0.3 * Math.cos(theta - 0.47))
      color.lerp(new Color('#985f53'), change)
    }
    return color
  })
}

function endSurface(variant: AnkleVariant, y: number, upper: boolean) {
  return gridGeometry(outlineSegments, 22, (u, v) => {
    const point = externalSurface(variant, u * tau, y)
    point.x *= v
    point.z = profileAt(y, 3) + (point.z - profileAt(y, 3)) * v
    return point
  }, (u, v) => {
    if (!upper) return new Color('#b87f6b')
    if (v > 0.95) return new Color('#b6776b')
    if (v > 0.87) return new Color('#ecc18e')
    const striation = Math.sin(u * 17 * tau + v * 8) * Math.sin(u * 3 * tau - v * 15)
    return new Color('#934c51').lerp(new Color('#d68981'), 0.34 + 0.17 * striation)
  }, upper)
}

function cutBand(variant: AnkleVariant, fromScale: number, toScale: number, fromDepth: number, toDepth: number | null, paint: Paint) {
  return gridGeometry(outlineSegments, 5, (u, v) => {
    const direction = ellipse(tau * u)
    const scale = fromScale + v * (toScale - fromScale)
    const innerDepth = toDepth ?? tissueDepth(variant, direction.x * toScale, direction.y * toScale)
    return windowPoint(variant, direction.x * scale, direction.y * scale, fromDepth + v * (innerDepth - fromDepth))
  }, paint)
}

function tissueBed(variant: AnkleVariant) {
  return gridGeometry(outlineSegments, 42, (u, v) => {
    const point = ellipse(tau * u).multiplyScalar(v * cutScale)
    return windowPoint(variant, point.x, point.y, tissueDepth(variant, point.x, point.y))
  }, (u, v) => {
    const point = ellipse(tau * u).multiplyScalar(v * cutScale)
    const mottling = 0.44 + 0.24 * Math.sin(point.x * 13 + point.y * 17) * Math.cos(point.y * 21 - point.x * 4.4)
    const interstitial = variant === 'healthy'
      ? new Color('#b8804c').lerp(new Color('#e2b978'), mottling)
      : new Color('#36686d').lerp(new Color('#749b91'), mottling)
    const fineFibers = Math.sin(point.x * 159 + Math.sin(point.y * 8) * 2.3) * Math.sin(point.y * 3 + 0.8)
    const fascia = new Color('#ddd1c5').lerp(new Color('#b68f89'), 0.21 + 0.12 * fineFibers)
    return interstitial.lerp(fascia, fasciaOpacity(point.x, point.y))
  }, true)
}

const veinSite = new Vector2(-0.26, 0.34)
const veinSpace = [new Vector2(-0.39, 0.29), new Vector2(-0.21, 0.38), new Vector2(-0.21, 0.29)]

function cutPolygon(points: Vector2[], normal: Vector2, limit: number) {
  const result: Vector2[] = []
  for (let i = 0; i < points.length; i++) {
    const start = points[i]
    const end = points[(i + 1) % points.length]
    const a = start.dot(normal) - limit
    const b = end.dot(normal) - limit
    if (a <= 0) result.push(start)
    if ((a <= 0) !== (b <= 0)) result.push(start.clone().lerp(end, a / (a - b)))
  }
  return result
}

function subcutisLobules(variant: AnkleVariant) {
  const tissueOutline = Array.from({ length: 120 }, (_, i) => ellipse(i * tau / 120).multiplyScalar(cutScale))
  const region = cutPolygon(tissueOutline, new Vector2(1, -0.041), 0.52)
  const sites: Vector2[] = []
  for (let row = 0; row < 10; row++) {
    for (let column = 0; column < 7; column++) {
      const key = 9.3 * row + 19.7 * column
      const u = -0.9 + column * 0.222 + (row % 2) * 0.1 + Math.sin(key + 0.2) * 0.074
      const v = -0.85 + row * 0.194 + Math.cos(key * 1.33) * 0.064
      const nearVein = Math.hypot((u - veinSite.x) / 0.28, (v - veinSite.y) / 0.115) < 1
      if (!nearVein && Math.abs(u) ** outlinePower + Math.abs(v) ** outlinePower < 0.95 ** outlinePower) {
        sites.push(new Vector2(u, v))
      }
    }
  }

  const lobeGeometries = sites.flatMap((site) => {
    let cell = region.slice()
    for (const other of [...sites, ...veinSpace]) {
      if (other === site) continue
      // Distances are expressed in anatomical height and transverse span.
      const normal = other.clone().sub(site).multiply(new Vector2(0.71 ** 2, 1.35 ** 2))
      cell = cutPolygon(cell, normal, site.clone().lerp(other, 0.5).dot(normal))
    }
    if (cell.length < 3) return []

    const center = new Vector2()
    cell.forEach((point) => center.add(point))
    center.multiplyScalar(1 / cell.length)
    const inflation = variant === 'venous' ? 0.79 : 0.93
    const contracted = cell.map((p) => center.clone().lerp(p, inflation))
    const rounded = contracted.flatMap((point, i) => {
      const before = contracted[(i + contracted.length - 1) % contracted.length].clone().lerp(point, 0.6)
      const after = point.clone().lerp(contracted[(i + 1) % contracted.length], 0.4)
      return Array.from({ length: 5 }, (_, j) => {
        const t = j / 4
        return before.clone().multiplyScalar((1 - t) ** 2)
          .addScaledVector(point, 2 * t * (1 - t)).addScaledVector(after, t ** 2)
      })
    })
    const hue = 0.32 + 0.28 * Math.sin(45.2 * site.x + 17.7 * site.y)
    const crown = 0.055 + 0.013 * Math.cos(site.x * 21 - site.y * 17)
    const geometry = gridGeometry(rounded.length, 7, (u, v) => {
      const point = center.clone().lerp(rounded[Math.round(u * rounded.length) % rounded.length], v)
      const rise = crown * Math.cos(v * Math.PI * 0.5) ** 0.77 - 0.002
      return windowPoint(variant, point.x, point.y, tissueDepth(variant, point.x, point.y) - rise)
    }, (u, v) => new Color('#c19259').lerp(new Color('#f2d6a0'), 0.47 + hue * 0.4 - v ** 5 * 0.28), true)
    return [{ geometry, outline: rounded }]
  })
  const merged = mergeGeometries(lobeGeometries.map(({ geometry }) => geometry))
  lobeGeometries.forEach(({ geometry }) => geometry.dispose())
  return { geometry: merged, outlines: lobeGeometries.map(({ outline }) => outline) }
}

function interstitialLiquid(outlines: Vector2[][]) {
  const boundary = Array.from({ length: outlineSegments }, (_, i) => ellipse(i * tau / outlineSegments).multiplyScalar(cutScale))
  const clipped = cutPolygon(boundary, new Vector2(1, -0.041), 0.535)
  const margin = clipped.flatMap((start, i) => {
    const end = clipped[(i + 1) % clipped.length]
    const steps = Math.ceil(start.distanceTo(end) / 0.032)
    return Array.from({ length: steps }, (_, j) => start.clone().lerp(end, j / steps))
  })
  const sections = outlines.map((points) => {
    const xs = points.map((point) => point.x)
    const ys = points.map((point) => point.y)
    return {
      minX: Math.min(...xs) - 0.053, maxX: Math.max(...xs) + 0.053,
      minY: Math.min(...ys) - 0.029, maxY: Math.max(...ys) + 0.029,
      edges: points.map((start, i) => {
        const end = points[(i + 1) % points.length]
        const dx = (end.x - start.x) * 0.72
        const dy = (end.y - start.y) * windowHeight
        return { start, dx, dy, lengthSquared: dx * dx + dy * dy }
      }),
    }
  })

  const rows = 100
  const samples = new Map<number, { point: Vector2; meniscus: number; undulation: number }>()
  const sample = (u: number, v: number) => {
    const key = Math.round(v * rows) * (margin.length + 1) + Math.round(u * margin.length)
    const stored = samples.get(key)
    if (stored) return stored

    const point = margin[Math.round(u * margin.length) % margin.length].clone().lerp(new Vector2(-0.14, 0), 1 - v)
    let squaredDistance = Infinity
    for (const span of sections) {
      if (point.x < span.minX || point.x > span.maxX || point.y < span.minY || point.y > span.maxY) continue
      for (const { start, dx, dy, lengthSquared } of span.edges) {
        if (lengthSquared < 1e-12) continue
        const x = (point.x - start.x) * 0.72
        const y = (point.y - start.y) * windowHeight
        const t = Math.max(0, Math.min(1, (x * dx + y * dy) / lengthSquared))
        squaredDistance = Math.min(squaredDistance, (x - dx * t) ** 2 + (y - dy * t) ** 2)
      }
    }

    const meniscus = Math.exp(-squaredDistance / 0.00034)
    const undulation = 0.58 * Math.sin(point.x * 25.1 + point.y * 12.5) * Math.sin(point.y * 25.1 - point.x * 6.3)
      + 0.42 * Math.sin(point.x * 48.1 - point.y * 37.4)
    const result = { point, meniscus, undulation }
    samples.set(key, result)
    return result
  }

  return gridGeometry(margin.length, rows, (u, v) => {
    const { point, meniscus, undulation } = sample(u, v)
    const edge = smooth(0.94, 1, v)
    const elevation = 0.007 + (1 - edge * 0.87) * (0.012 + 0.017 * meniscus + 0.006 * undulation)
    return windowPoint('venous', point.x, point.y, tissueDepth('venous', point.x, point.y) - elevation)
  }, (u, v) => {
    const { point, meniscus, undulation } = sample(u, v)
    const sheen = Math.max(0, Math.sin(point.y * 15.6 + point.x * 6.4)) ** 4
    return new Color('#347d83').lerp(new Color('#aad8cf'), 0.25 + 0.13 * undulation + (0.23 + 0.20 * sheen) * meniscus)
  }, true)
}

export function createAnkleGeometry(variant: AnkleVariant) {
  const vein = windowPoint(variant, veinSite.x, veinSite.y, tissueDepth(variant, veinSite.x, veinSite.y) - 0.145)
  const { geometry: lobules, outlines } = subcutisLobules(variant)
  return {
    skin: skinGeometry(variant),
    upper: endSurface(variant, 2.04, true),
    sole: endSurface(variant, -2.15, false),
    epidermis: cutBand(variant, 1, 0.985, 0, 0.027, (u, v) =>
      new Color('#9a5b54').lerp(new Color('#f0be9b'), 0.33 + v * 0.36 + 0.04 * Math.sin(u * tau * 27)),
    ),
    dermis: cutBand(variant, 0.985, 0.935, 0.027, 0.082, (u, v) =>
      new Color('#c89284').lerp(new Color('#f2c7b1'), 0.43 + v * 0.32 + 0.065 * Math.sin(u * tau * 34)),
    ),
    cutSubcutis: cutBand(variant, 0.935, cutScale, 0.082, null, (u, v) => {
      const ochre = new Color('#edc58c')
      const weave = Math.max(0, Math.sin(u * tau * 36 + v * 2.7)) ** 5
      const matrix = new Color(variant === 'healthy' ? '#bd986b' : '#64aaa5')
      return ochre.lerp(matrix, (0.34 + 0.45 * v) * (1 - weave * 0.78))
    }),
    floor: tissueBed(variant),
    lobules,
    fluid: variant === 'venous' ? interstitialLiquid(outlines) : null,
    vein,
  }
}
