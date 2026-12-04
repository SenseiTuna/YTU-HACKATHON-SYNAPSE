import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import { HEART_MARKER, makeVessel, surfaceGeometry } from './geometry'
import type { AnatomySurface, Point } from './geometry'

export type SecondarySystem = 'respiratory' | 'nervous' | 'urinary' | 'digestive'
export type OrganSystem = 'circulatory' | SecondarySystem
export type AnatomySystem = 'all' | OrganSystem

type Surface = (height: number, angle: number) => Point

export interface OrganMarker {
  label: string
  accessibleName: string
  anchor: Point
  side: 'left' | 'right'
  color: string
}

export interface OrganPart extends AnatomySurface {
  opacity: number
}

export interface OrganLayer {
  system: SecondarySystem
  parts: OrganPart[]
}

export const organMarkers: Record<OrganSystem, OrganMarker> = {
  circulatory: { label: 'Kalp', accessibleName: 'Kalbi incele', anchor: HEART_MARKER, side: 'right', color: '#ffa28e' },
  nervous: { label: 'Beyin', accessibleName: 'Beyni incele', anchor: [0.22, 3.20, 0.22], side: 'right', color: '#c3b2f3' },
  respiratory: { label: 'Akciğerler', accessibleName: 'Akciğerleri incele', anchor: [-0.67, 0.64, 0.29], side: 'left', color: '#a4d2ed' },
  digestive: { label: 'Mide', accessibleName: 'Mideyi incele', anchor: [0.49, -1.03, 0.30], side: 'right', color: '#e8adc4' },
  urinary: { label: 'Böbrekler', accessibleName: 'Böbrekleri incele', anchor: [-0.51, -1.30, -0.33], side: 'left', color: '#e6b97f' },
}

export const systems: OrganSystem[] = ['nervous', 'respiratory', 'circulatory', 'digestive', 'urinary']

function bump(x: number, center: number, width: number) {
  return Math.exp(-((x - center) ** 2) / width ** 2)
}

function surface(profile: Surface, start: number, end: number, rows: number, columns: number, color: string, opacity = 0.66): OrganPart {
  return { geometry: surfaceGeometry(profile, start, end, rows, columns), color, opacity }
}

function passage(points: Point[], radii: number[], color: string, opacity = 0.84, segments = 18): OrganPart {
  return { geometry: makeVessel(points, radii, segments, 9, false), color, opacity }
}

function brain(): OrganPart[] {
  const parts: OrganPart[] = []
  for (const side of [-1, 1]) {
    const hemisphere: Surface = (lat, lon) => {
      const lobe = Math.cos(lat)
      const folds = 1 + 0.067 * Math.sin(16 * lon + 4.4 * Math.sin(5 * lat)) * Math.cos(9 * lat + lon * 3)
        + 0.034 * Math.cos(19 * lon - lat * 11) + 0.045 * Math.sin(5 * lon + lat * 3)
      const x = 0.188 * side + 0.208 * lobe * Math.sin(lon) * folds
      return [
        Math.max(0.018, x * side) * side,
        3.137 + 0.315 * Math.sin(lat) * folds + 0.030 * Math.cos(lon) * lobe,
        -0.018 + 0.369 * lobe * Math.cos(lon) * folds,
      ]
    }
    parts.push(surface(hemisphere, -Math.PI / 2, Math.PI / 2, 24, 39, '#b398da', 0.86))

    const cerebellum: Surface = (lat, lon) => {
      const radius = Math.cos(lat) * (1 + 0.05 * Math.cos(lat * 37 + lon * 4))
      return [0.105 * side + 0.135 * radius * Math.sin(lon), 2.923 + 0.103 * Math.sin(lat), -0.254 + 0.134 * radius * Math.cos(lon)]
    }
    parts.push(surface(cerebellum, -Math.PI / 2, Math.PI / 2, 13, 20, '#8468b8', 0.86))
  }
  parts.push(passage([[0, 2.99, -0.13], [0, 2.83, -0.161], [0, 2.63, -0.17], [0, 2.48, -0.17]],
    [0.074, 0.057, 0.028], '#a785c9'))
  return parts
}

function lungs(): OrganPart[] {
  const parts: OrganPart[] = []
  for (const side of [-1, 1]) {
    const rightLung = side < 0
    const shape: Surface = (t, angle) => {
      const y = MathUtils.lerp(rightLung ? -0.71 : -0.80, 1.31, t)
      const radial = Math.sin(Math.PI * t ** 0.60) ** 0.66
      const centerX = side * (0.63 - 0.18 * t ** 6)
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      const inward = Math.max(0, -side * sin)
      const notch = rightLung ? 0 : 0.19 * inward * Math.max(0, cos + 0.24) * bump(y, 0.08, 0.43)
      const edge = radial * (0.39 - 0.13 * t) * (rightLung ? 1.035 : 0.955)
      const base = 0.13 * (1 - t) ** 10 * Math.max(0, cos * 0.5 + 0.5)
      const depth = cos > 0 ? 0.46 : 0.325 - 0.049 * Math.max(0, side * sin)
      return [centerX + edge * sin + notch, y + base, -0.115 - 0.045 * t + radial * depth * cos]
    }
    const lungColor = rightLung ? '#729dbd' : '#7caac7'
    parts.push(surface(shape, 0.003, 0.998, 24, 27, lungColor, 0.54))

    const fissure = (at: (t: number) => number, start: number, end: number) => {
      const points: Point[] = []
      for (let i = 0; i <= 12; i += 1) {
        const fraction = i / 12
        const angle = MathUtils.lerp(start, end, fraction)
        const point = shape(at(fraction), angle)
        point[0] += Math.sin(angle) * 0.01
        point[2] += Math.cos(angle) * 0.012
        points.push(point)
      }
      parts.push(passage(points, [0.007, 0.010, 0.007], '#b2d9ed', 0.72, 21))
    }
    fissure((fraction) => 0.27 + 0.41 * fraction, -0.40 * side, 2.87 * side)
    if (rightLung) fissure((fraction) => 0.46 + 0.037 * Math.sin(Math.PI * fraction), 0.54, -1.48)
    parts.push(passage([[0, 0.82, -0.26], [0.18 * side, 0.68, -0.252], [0.43 * side, 0.54, -0.23],
      [0.60 * side, 0.38, -0.19]], [0.083, 0.064, 0.046], '#92b6ce', 0.72))
  }

  parts.push(passage([[0, 1.83, -0.22], [0, 1.53, -0.227], [0, 1.14, -0.258], [0, 0.82, -0.26]],
    [0.088, 0.081, 0.078], '#abc8d8', 0.8))
  return parts
}

function kidneys(): OrganPart[] {
  const parts: OrganPart[] = []
  for (const side of [-1, 1]) {
    const y = side < 0 ? -1.30 : -1.23
    const shape: Surface = (lat, lon) => {
      const radius = Math.cos(lat)
      const inward = Math.max(0, -Math.sin(lon) * side)
      const hilum = 0.106 * inward ** 2 * bump(lat, 0.035, 0.43)
      return [
        side * (0.449 - 0.063 * Math.sin(lat) + hilum) + 0.204 * radius * Math.sin(lon),
        y + (side < 0 ? 0.355 : 0.38) * Math.sin(lat),
        -0.219 + 0.132 * radius * Math.cos(lon) - 0.025 * Math.sin(lat),
      ]
    }
    parts.push(surface(shape, -Math.PI / 2, Math.PI / 2, 19, 25, '#c3925d', 0.83))
    parts.push(passage([[side * 0.36, y + 0.026, -0.20], [side * 0.293, y - 0.045, -0.17],
      [side * 0.262, y - 0.31, -0.14], [side * 0.214, -1.97, -0.102], [side * 0.207, -2.20, -0.054],
      [side * 0.135, -2.45, 0.036]], [0.044, 0.025, 0.017], '#e0b27f', 0.78))
  }
  return parts
}

function stomach(): OrganPart[] {
  const sections: Array<{ center: Point; width: number; depth: number }> = [
    { center: [0.51, -0.615, 0.105], width: 0.006, depth: 0.006 },
    { center: [0.512, -0.698, 0.146], width: 0.177, depth: 0.134 },
    { center: [0.541, -0.858, 0.188], width: 0.229, depth: 0.201 },
    { center: [0.484, -1.045, 0.208], width: 0.205, depth: 0.217 },
    { center: [0.36, -1.208, 0.219], width: 0.172, depth: 0.171 },
    { center: [0.14, -1.326, 0.207], width: 0.134, depth: 0.126 },
    { center: [-0.079, -1.321, 0.161], width: 0.088, depth: 0.082 },
    { center: [-0.211, -1.271, 0.116], width: 0.059, depth: 0.052 },
  ]
  const curve = new CatmullRomCurve3(sections.map(({ center }) => new Vector3(...center)))
  const center = new Vector3()
  const tangent = new Vector3()
  const transverse = new Vector3()
  const profile: Surface = (t, angle) => {
    const index = t * (sections.length - 1)
    const first = sections[Math.floor(index)]
    const second = sections[Math.min(Math.ceil(index), sections.length - 1)]
    const width = MathUtils.lerp(first.width, second.width, index % 1)
    const depth = MathUtils.lerp(first.depth, second.depth, index % 1)
    curve.getPoint(t, center)
    curve.getTangent(t, tangent)
    transverse.set(tangent.y, -tangent.x, 0).normalize().multiplyScalar(Math.sin(angle) * width)
    return [center.x + transverse.x, center.y + transverse.y, center.z + depth * Math.cos(angle)]
  }
  return [
    surface(profile, 0, 1, 27, 26, '#b87596', 0.79),
    passage([[0.02, 0.49, -0.20], [0.016, 0.05, -0.19], [0.078, -0.405, -0.163],
      [0.239, -0.674, -0.05], [0.405, -0.815, 0.122]], [0.056, 0.061, 0.074], '#c38ea7', 0.75),
    passage([[-0.18, -1.288, 0.105], [-0.322, -1.287, 0.08], [-0.408, -1.431, 0.035],
      [-0.388, -1.592, 0.014], [-0.278, -1.692, -0.024], [-0.118, -1.69, -0.047]],
      [0.061, 0.073, 0.058], '#d1a0ae', 0.76),
  ]
}

const builders: Record<SecondarySystem, () => OrganPart[]> = {
  nervous: brain,
  respiratory: lungs,
  urinary: kidneys,
  digestive: stomach,
}

const built = new Map<SecondarySystem, OrganLayer>()

export function organLayers(visible: OrganSystem[]) {
  return visible.flatMap((system) => {
    if (system === 'circulatory') return []
    const layer = built.get(system) ?? { system, parts: builders[system]() }
    built.set(system, layer)
    return [layer]
  })
}
