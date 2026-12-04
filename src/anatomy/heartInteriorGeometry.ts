import { CatmullRomCurve3, Vector3 } from 'three'
import { caseHeartScale, phaseAt, phaseProgress } from '../atlas/cardiacCycle.ts'
import type { CardiacCycleClock } from '../atlas/cardiacCycle.ts'
import { cases, getValveStates } from '../atlas/data.ts'
import type { CaseId, Flow, Phase, Valve, ValveState } from '../atlas/data.ts'
import { makeVessel, surfaceGeometry } from './geometry.ts'
import type { AnatomySurface, Point } from './geometry.ts'

export type HeartCaseFlow = { caseId: CaseId; phase: Phase; revealed: boolean }

export interface HeartInteriorSurface extends AnatomySurface {
  opacity: number
}

export interface HeartFlowPath {
  id: Flow
  samples: Point[]
  color: string
  width: number
  dashed: boolean
}

export interface HeartValveGeometry {
  id: Valve
  state: ValveState
  ring: Point[]
  leaflets: Point[][]
  closedLeaflets: Point[][]
  color: string
  opening: number
}

export const heartFlowParticleMarks = [0.03, 0.19, 0.35, 0.51, 0.67, 0.83]
export const heartFlowArrowMarks = [0.36, 0.61, 0.85]

export function heartCaseHeartScale(heartCase: HeartCaseFlow, clock?: CardiacCycleClock) {
  return heartCase.revealed && clock ? caseHeartScale(clock.position) : [1, 1, 1] as const
}

export function heartCasePhase(heartCase: HeartCaseFlow, clock?: CardiacCycleClock) {
  return clock ? phaseAt(clock.position) : heartCase.phase
}

export function heartCasePhaseProgress(phase: Phase, clock?: CardiacCycleClock) {
  return clock ? phaseProgress(clock.position, phase) : 0.5
}

type ChamberLevel = [y: number, radiusX: number, radiusZ: number, x: number, z: number]

const leftVentricle: ChamberLevel[] = [
  [-0.89, 0.005, 0.009, 0.420, 0.029], [-0.79, 0.075, 0.075, 0.398, 0.029],
  [-0.65, 0.146, 0.128, 0.379, 0.036], [-0.46, 0.202, 0.160, 0.346, 0.016],
  [-0.24, 0.264, 0.205, 0.313, -0.008], [0.02, 0.281, 0.228, 0.289, -0.054],
  [0.19, 0.247, 0.199, 0.283, -0.114], [0.30, 0.193, 0.146, 0.277, -0.174],
  [0.42, 0.116, 0.090, 0.245, -0.182], [0.49, 0.005, 0.006, 0.241, -0.197],
]

const leftAtrium: ChamberLevel[] = [
  [0.20, 0.005, 0.008, 0.375, -0.257], [0.28, 0.129, 0.116, 0.380, -0.318],
  [0.37, 0.213, 0.151, 0.378, -0.345], [0.49, 0.251, 0.173, 0.365, -0.357],
  [0.60, 0.202, 0.168, 0.352, -0.352], [0.68, 0.125, 0.124, 0.355, -0.338],
  [0.723, 0.008, 0.007, 0.359, -0.326],
]

const rightVentricle: ChamberLevel[] = [
  [-0.63, 0.005, 0.008, -0.052, 0.183], [-0.55, 0.077, 0.062, -0.120, 0.201],
  [-0.41, 0.150, 0.104, -0.163, 0.225], [-0.22, 0.235, 0.139, -0.206, 0.239],
  [0, 0.275, 0.165, -0.242, 0.256], [0.19, 0.270, 0.167, -0.221, 0.243],
  [0.34, 0.232, 0.139, -0.181, 0.219], [0.46, 0.134, 0.110, -0.125, 0.232],
  [0.55, 0.006, 0.009, -0.034, 0.267],
]

const rightAtrium: ChamberLevel[] = [
  [0.15, 0.005, 0.007, -0.417, -0.115], [0.25, 0.157, 0.120, -0.447, -0.154],
  [0.39, 0.214, 0.183, -0.449, -0.197], [0.53, 0.221, 0.190, -0.473, -0.211],
  [0.64, 0.153, 0.146, -0.490, -0.226], [0.713, 0.006, 0.007, -0.490, -0.231],
]

const mitralCenter: Point = [0.38, 0.245, -0.237]
const aorticCenter: Point = [0.078, 0.447, -0.137]
const aorta: Point[] = [
  aorticCenter, [-0.042, 0.79, -0.173], [-0.062, 1.12, -0.195],
  [0.149, 1.411, -0.238], [0.435, 1.421, -0.359], [0.617, 1.175, -0.47], [0.59, 0.843, -0.54],
]

export const heartInteriorAnchors: { id: string; label: string; anchor: Point; side: 'left' | 'right' }[] = [
  { id: 'aorta', label: 'Aort', anchor: [0.283, 1.42, -0.29], side: 'left' },
  { id: 'left-atrium', label: 'Sol kulakçık', anchor: [0.557, 0.52, -0.37], side: 'right' },
  { id: 'mitral', label: 'Mitral kapak', anchor: mitralCenter, side: 'right' },
  { id: 'aortic', label: 'Aort kapağı', anchor: aorticCenter, side: 'left' },
  { id: 'left-ventricle', label: 'Sol karıncık', anchor: [0.511, -0.37, 0.12], side: 'right' },
]

function chamberAt(profile: ChamberLevel[], height: number): ChamberLevel {
  const index = profile.findIndex(([y]) => height < y)
  if (index < 0) return profile[profile.length - 1]
  if (index === 0) return profile[0]

  const [y, rx, rz, x, z] = profile[index - 1]
  const [nextY, nextRx, nextRz, nextX, nextZ] = profile[index]
  const weight = (height - y) / (nextY - y)
  return [height, rx + (nextRx - rx) * weight, rz + (nextRz - rz) * weight, x + (nextX - x) * weight, z + (nextZ - z) * weight]
}

function chamberPoint(profile: ChamberLevel[], height: number, angle: number, relativeRadius = 1): Point {
  const [y, rx, rz, x, z] = chamberAt(profile, height)
  const organic = 1 + 0.055 * Math.sin(3 * angle + 4 * height) + 0.027 * Math.sin(5 * angle - height)
  const cosine = Math.cos(angle)
  return [
    x + Math.sin(angle) * rx * organic * relativeRadius,
    y,
    z + cosine * rz * organic * relativeRadius,
  ]
}

const surfaceCache = new Map<boolean, HeartInteriorSurface[]>()

export function getHeartInteriorSurfaces(fallback = false): HeartInteriorSurface[] {
  const cached = surfaceCache.get(fallback)
  if (cached) return cached

  const chamber = (profile: ChamberLevel[], color: string, opacity: number) => ({
    geometry: surfaceGeometry(
      (height, angle) => chamberPoint(profile, height, angle),
      profile[0][0],
      profile[profile.length - 1][0],
      fallback ? 17 : 36,
      fallback ? 19 : 40,
    ),
    color,
    opacity,
  })

  const surfaces = [
    chamber(rightAtrium, '#747bc2', 0.24),
    chamber(rightVentricle, '#648bd6', 0.25),
    chamber(leftAtrium, '#65cbf0', 0.36),
    chamber(leftVentricle, '#52dcc6', 0.39),
    {
      geometry: makeVessel([[0.22, 0.188, -0.137], ...aorta], [0.099, 0.119, 0.123, 0.103], fallback ? 19 : 46, fallback ? 12 : 20, false),
      color: '#94e2cb',
      opacity: 0.24,
    },
  ]

  surfaceCache.set(fallback, surfaces)
  return surfaces
}

export const heartInteriorFibers = Array.from({ length: 14 }, (_, strand) => ({
  color: strand % 3 === 0 ? '#b8a7f2' : '#89cde2',
  opacity: strand % 3 === 0 ? 0.31 : 0.21,
  points: Array.from({ length: 29 }, (_, step) => {
    const progress = step / 28
    const height = -0.76 + progress * 1.02
    const angle = (strand / 14) * Math.PI * 2 + 1.52 * progress
    return chamberPoint(leftVentricle, height, angle, 1.21)
  }),
}))

const forward = '#83f6f1'
const backward = '#c4a6ff'

function makeFlow(id: Flow, controlPoints: Point[], width: number, reversed = false): HeartFlowPath {
  const curve = new CatmullRomCurve3(controlPoints.map((point) => new Vector3(...point)))
  return {
    id,
    samples: curve.getSpacedPoints(56).map((point) => point.toArray()),
    color: reversed ? backward : forward,
    width,
    dashed: reversed,
  }
}

const fillFlow = makeFlow('atrium-to-ventricle', [
  [0.37, 0.533, -0.385], [0.397, 0.390, -0.313], mitralCenter,
  [0.326, 0.076, -0.133], [0.347, -0.224, -0.020], [0.424, -0.566, 0.065],
], 0.026)

const ejectControlPoints: Point[] = [
  [0.42, -0.54, 0.064], [0.30, -0.21, -0.015], [0.168, 0.099, -0.115], ...aorta,
]
const ejectFlow = makeFlow('ventricle-to-aorta', ejectControlPoints, 0.026)
const narrowFlow = makeFlow('ventricle-to-aorta', ejectControlPoints, 0.014)

const leakFlow = makeFlow('ventricle-to-atrium', [
  [0.37, -0.29, 0.074], [0.421, -0.076, -0.042], [0.414, 0.121, -0.139],
  mitralCenter, [0.329, 0.393, -0.288], [0.284, 0.564, -0.347],
], 0.020, true)

export function sampleHeartFlow(flow: HeartFlowPath, progress: number): { point: Point; direction: Point } {
  const sample = Math.max(0, Math.min(1, progress)) * (flow.samples.length - 1)
  const index = Math.min(flow.samples.length - 2, Math.floor(sample))
  const fraction = sample - index
  const [x, y, z] = flow.samples[index]
  const [nx, ny, nz] = flow.samples[index + 1]
  const dx = nx - x
  const dy = ny - y
  const dz = nz - z
  const length = Math.hypot(dx, dy, dz) || 1

  return {
    point: [x + dx * fraction, y + dy * fraction, z + dz * fraction],
    direction: [dx / length, dy / length, dz / length],
  }
}

const flowWindows: Record<Flow, readonly [number, number, number, number]> = {
  'atrium-to-ventricle': [0.06, 0.20, 0.79, 0.98],
  'ventricle-to-aorta': [0.10, 0.25, 0.79, 0.97],
  'ventricle-to-atrium': [0.025, 0.13, 0.84, 0.99],
}

function easeBetween(value: number, start: number, end: number) {
  const amount = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return amount * amount * (3 - 2 * amount)
}

export function heartFlowMotion(id: Flow, phaseProgress: number) {
  const [start, established, declining, end] = flowWindows[id]
  return {
    activity: easeBetween(phaseProgress, start, established) * (1 - easeBetween(phaseProgress, declining, end)),
    travel: Math.max(0, Math.min(1, (phaseProgress - start) / (end - start))) * (id === 'ventricle-to-atrium' ? 1.03 : 1.32),
  }
}

const valveFrames = {
  mitral: { center: mitralCenter, normal: new Vector3(0.12, 0.85, -0.49), radius: [0.157, 0.116], segments: 2 },
  aortic: { center: aorticCenter, normal: new Vector3(-0.21, 0.91, -0.34), radius: [0.125, 0.119], segments: 3 },
}

const openingRatio: Record<ValveState, number> = {
  neutral: 0,
  open: 0.76,
  closed: 0,
  narrow: 0.27,
  leak: 0.23,
}

function buildValve(id: Valve, state: ValveState): HeartValveGeometry {
  const { center, normal: axis, radius, segments } = valveFrames[id]
  const normal = axis.clone().normalize()
  const across = new Vector3(1, 0, 0).addScaledVector(normal, -normal.x).normalize()
  const transverse = new Vector3().crossVectors(normal, across)
  const opening = openingRatio[state]
  const shape = (angle: number, factor: number, height: number): Point => new Vector3(...center)
    .addScaledVector(across, Math.cos(angle) * radius[0] * factor)
    .addScaledVector(transverse, Math.sin(angle) * radius[1] * factor)
    .addScaledVector(normal, height)
    .toArray()

  const ring = Array.from({ length: 49 }, (_, index) => shape(index / 48 * Math.PI * 2, 1, 0))
  const makeLeaflets = (opening: number, openDepth: number) => Array.from({ length: segments }, (_, segment) => {
    const hinge: Point[] = []
    const free: Point[] = []

    for (let division = 0; division <= 16; division += 1) {
      const unit = division / 16
      const angle = (segment + unit) / segments * Math.PI * 2
      const curve = Math.sin(unit * Math.PI)
      const freeRadius = opening * (1 - 0.10 * curve)
      hinge.push(shape(angle, 1, 0))
      free.push(shape(angle, freeRadius, openDepth * curve))
    }

    return [...hinge, ...free.reverse()]
  })
  const depth = state === 'open' ? (id === 'mitral' ? -0.092 : 0.075) : state === 'narrow' ? 0.035 : 0.025
  const leaflets = state === 'neutral' ? [] : makeLeaflets(opening, depth)

  return {
    id,
    state,
    ring,
    leaflets,
    closedLeaflets: state === 'open' || state === 'narrow' ? makeLeaflets(0, 0.025) : leaflets,
    color: state === 'neutral' ? '#d0def3' : state === 'narrow' || state === 'leak' ? '#c4a6ff' : '#c0f7e4',
    opening,
  }
}

export function heartValveLeaflets(valve: HeartValveGeometry, progress: number) {
  if (valve.state !== 'open' && valve.state !== 'narrow') return valve.leaflets
  const flow = valve.id === 'mitral' ? 'atrium-to-ventricle' : 'ventricle-to-aorta'
  const { activity } = heartFlowMotion(flow, progress)
  if (activity === 1) return valve.leaflets
  if (activity === 0) return valve.closedLeaflets

  return valve.leaflets.map((leaflet, index) => leaflet.map((point, vertex): Point => {
    const [x, y, z] = valve.closedLeaflets[index][vertex]
    return [x + (point[0] - x) * activity, y + (point[1] - y) * activity, z + (point[2] - z) * activity]
  }))
}

interface HeartCaseGeometry {
  valves: HeartValveGeometry[]
  flows: HeartFlowPath[]
}

const neutralGeometry: HeartCaseGeometry = {
  valves: [buildValve('mitral', 'neutral'), buildValve('aortic', 'neutral')],
  flows: [],
}
const heartCaseCache = new Map<string, HeartCaseGeometry>()

export function getHeartCaseGeometry(heartCase?: HeartCaseFlow): HeartCaseGeometry {
  if (!heartCase?.revealed) return neutralGeometry
  const key = `${heartCase.caseId}/${heartCase.phase}`
  const cached = heartCaseCache.get(key)
  if (cached) return cached

  const item = cases.find(({ id }) => id === heartCase.caseId) ?? cases[0]
  const states = getValveStates(item, heartCase.phase, heartCase.revealed)
  const routes: Record<Flow, HeartFlowPath> = {
    'atrium-to-ventricle': fillFlow,
    'ventricle-to-aorta': states.aortic === 'narrow' ? narrowFlow : ejectFlow,
    'ventricle-to-atrium': leakFlow,
  }
  const geometry = {
    valves: [buildValve('mitral', states.mitral), buildValve('aortic', states.aortic)],
    flows: item.flows[heartCase.phase].map((flow) => routes[flow]),
  }

  heartCaseCache.set(key, geometry)
  return geometry
}
