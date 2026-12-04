import { useEffect, useRef } from 'react'
import type { BufferGeometry } from 'three'
import { Color, MathUtils } from 'three'
import { advanceBeat, anatomyCamera, beatScale, BODY_HEART_CENTER, BODY_HEART_SCALE } from './geometry'
import type { AnatomySurface, BeatClock, Point } from './geometry'
import { organMarkers } from './organGeometry'
import type { OrganLayer, OrganSystem } from './organGeometry'

interface FallbackProps {
  body: { surfaces: BufferGeometry[]; wire: BufferGeometry; contours: BufferGeometry }
  heart: AnatomySurface[]
  visible: OrganSystem[]
  organs: OrganLayer[]
  view: 'body' | 'heart'
  azimuth: number
  zoom: number
  animated: boolean
  bpm: number | null
  beat: BeatClock
  onMark: (system: OrganSystem, x: number, y: number, width: number, height: number) => void
}

type Project = (x: number, y: number, z: number) => Point

function projectVertices(geometry: BufferGeometry, project: Project) {
  const attribute = geometry.getAttribute('position')
  const coordinates = new Float32Array(attribute.count * 3)
  for (let index = 0; index < attribute.count; index += 1) {
    coordinates.set(project(attribute.getX(index), attribute.getY(index), attribute.getZ(index)), index * 3)
  }
  return coordinates
}

function drawShell(context: CanvasRenderingContext2D, mesh: BufferGeometry, points: Float32Array) {
  const indices = mesh.getIndex()
  if (!indices) return

  context.beginPath()
  for (let face = 0; face < indices.count; face += 3) {
    const a = indices.getX(face) * 3
    const b = indices.getX(face + 1) * 3
    const c = indices.getX(face + 2) * 3
    const cross = (points[b] - points[a]) * (points[c + 1] - points[a + 1])
      - (points[b + 1] - points[a + 1]) * (points[c] - points[a])
    if (cross >= 0) continue
    context.moveTo(points[a], points[a + 1])
    context.lineTo(points[b], points[b + 1])
    context.lineTo(points[c], points[c + 1])
    context.closePath()
  }
  context.fillStyle = 'rgba(19, 115, 117, .075)'
  context.fill()
}

function drawWire(
  context: CanvasRenderingContext2D,
  mesh: BufferGeometry,
  points: Float32Array,
  color: string,
  foreground: boolean,
) {
  const opacity = mesh.getAttribute('color')
  const opacityLevels = 9
  const paths = Array.from({ length: opacityLevels + 1 }, () => new Path2D())

  for (let index = 0; index < opacity.count; index += 2) {
    const a = index * 3
    const b = a + 3
    if (((points[a + 2] + points[b + 2]) / 2 > 0.29) !== foreground) continue
    const alpha = (opacity.getW(index) + opacity.getW(index + 1)) / 2
    const level = Math.max(1, Math.min(opacityLevels, Math.round(alpha * opacityLevels)))
    paths[level].moveTo(points[a], points[a + 1])
    paths[level].lineTo(points[b], points[b + 1])
  }

  context.strokeStyle = color
  for (let level = 1; level <= opacityLevels; level += 1) {
    context.globalAlpha = level / opacityLevels * (foreground ? 0.8 : 0.79)
    context.stroke(paths[level])
  }
  context.globalAlpha = 1
}

interface ShadedFace {
  a: number
  b: number
  c: number
  depth: number
  color: string
  opacity: number
  vertices: Float32Array
}

function drawAnatomy(
  context: CanvasRenderingContext2D,
  meshes: Array<AnatomySurface & { opacity?: number }>,
  project: Project,
  angle: number,
  emphasis = 0,
) {
  const faces: ShadedFace[] = []
  for (const { geometry, color, opacity } of meshes) {
    const points = projectVertices(geometry, project)
    const indices = geometry.getIndex()
    if (!indices) continue

    const normals = geometry.getAttribute('normal')
    const colors = geometry.getAttribute('color')
    const base = new Color(color)
    const shade = new Color()
    const sine = Math.sin(angle)
    const cosine = Math.cos(angle)
    const material = new Map<number, string>()

    for (let face = 0; face < indices.count; face += 3) {
      const vertexA = indices.getX(face)
      const vertexB = indices.getX(face + 1)
      const vertexC = indices.getX(face + 2)
      const a = 3 * vertexA
      const b = 3 * vertexB
      const c = 3 * vertexC
      const cross = (points[b] - points[a]) * (points[c + 1] - points[a + 1])
        - (points[b + 1] - points[a + 1]) * (points[c] - points[a])
      if (cross > 0) continue

      const nx = (normals.getX(vertexA) + normals.getX(vertexB) + normals.getX(vertexC)) / 3
      const ny = (normals.getY(vertexA) + normals.getY(vertexB) + normals.getY(vertexC)) / 3
      const nz = (normals.getZ(vertexA) + normals.getZ(vertexB) + normals.getZ(vertexC)) / 3
      const worldX = nx * cosine + nz * sine
      const worldZ = nz * cosine - nx * sine
      const light = Math.max(0, -0.48 * worldX + 0.47 * ny + 0.72 * worldZ)
      const rim = Math.max(0, 0.7 * worldX - 0.3 * ny + 0.48 * worldZ) ** 5
      const level = Math.round((0.47 + 0.76 * light + 0.33 * rim) * 30)
      const tint = colors ? Math.round(colors.getY(vertexA) * 100) : 0
      const key = level * 100 + tint
      let color = material.get(key)
      if (!color) {
        if (colors) shade.fromBufferAttribute(colors, vertexA)
        else shade.copy(base)
        color = `#${shade.multiplyScalar(level / 30).getHexString()}`
        material.set(key, color)
      }
      faces.push({ a, b, c, depth: (points[a + 2] + points[b + 2] + points[c + 2]) / 3, color,
        opacity: opacity === undefined ? 1 : Math.min(0.96, opacity + emphasis), vertices: points })
    }
  }

  faces.sort((first, second) => first.depth - second.depth)
  context.lineWidth = 0.52
  context.lineJoin = 'round'
  for (const { a, b, c, color, opacity, vertices } of faces) {
    context.beginPath()
    context.moveTo(vertices[a], vertices[a + 1])
    context.lineTo(vertices[b], vertices[b + 1])
    context.lineTo(vertices[c], vertices[c + 1])
    context.closePath()
    context.fillStyle = color
    context.globalAlpha = opacity
    context.fill()
    if (opacity === 1) {
      context.strokeStyle = color
      context.stroke()
    }
  }
  context.globalAlpha = 1
}

export default function AnatomyFallback(props: FallbackProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const latest = useRef(props)
  latest.current = props

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const backCanvas = document.createElement('canvas')
    const frontCanvas = document.createElement('canvas')
    const backContext = backCanvas.getContext('2d')
    const frontContext = frontCanvas.getContext('2d')
    if (!backContext || !frontContext) return

    let frame = 0
    let width = 0
    let height = 0
    let previousTime = 0
    let previousProps: FallbackProps | null = null
    let layerKey = ''
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      const ratio = Math.min(window.devicePixelRatio || 1, 1.6)
      canvas.width = Math.max(1, Math.round(width * ratio))
      canvas.height = Math.max(1, Math.round(height * ratio))
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      for (const layer of [backContext, frontContext]) {
        layer.canvas.width = canvas.width
        layer.canvas.height = canvas.height
        layer.setTransform(ratio, 0, 0, ratio, 0, 0)
      }
      previousProps = null
      layerKey = ''
    }

    const render = (time: number) => {
      const props = latest.current
      const interval = time - previousTime
      const moving = props.animated && props.bpm !== null && !document.hidden
      frame = requestAnimationFrame(render)
      if (!width || !height || (previousProps === props && (!moving || interval < 31))) return

      const phase = advanceBeat(props.beat, time, props.bpm, moving)
      previousTime = time
      previousProps = props

      const { view, azimuth, zoom, body, heart, organs, visible } = props
      const camera = anatomyCamera(width, height, view, zoom)
      const angle = MathUtils.degToRad(azimuth)
      const horizontal = Math.sin(angle)
      const forward = Math.cos(angle)
      const unit = height / (2 * camera.halfHeight)
      const tilt = (camera.position.y - camera.target.y) / camera.position.z
      const project: Project = (x, y, z) => {
        const depth = z * forward - x * horizontal
        return [width / 2 + (x * forward + z * horizontal) * unit,
          height / 2 - (y - camera.target.y - depth * tilt) * unit, depth]
      }
      const scale = beatScale(phase)
      const heartProject: Project = view === 'heart'
        ? (x, y, z) => project(x * scale[0], y * scale[1], z * scale[2])
        : (x, y, z) => project(
          BODY_HEART_CENTER[0] + x * scale[0] * BODY_HEART_SCALE,
          BODY_HEART_CENTER[1] + y * scale[1] * BODY_HEART_SCALE,
          BODY_HEART_CENTER[2] + z * scale[2] * BODY_HEART_SCALE,
        )

      context.clearRect(0, 0, width, height)
      if (view === 'heart') {
        drawAnatomy(context, heart, heartProject, angle)
        return
      }

      const key = `${azimuth}/${zoom}/${visible.join(',')}`
      if (key !== layerKey) {
        layerKey = key
        backContext.clearRect(0, 0, width, height)
        frontContext.clearRect(0, 0, width, height)
        for (const surface of body.surfaces) drawShell(backContext, surface, projectVertices(surface, project))
        const wire = projectVertices(body.wire, project)
        const contours = projectVertices(body.contours, project)
        backContext.lineWidth = 0.76
        drawWire(backContext, body.wire, wire, '#4bd9cd', false)
        drawWire(backContext, body.contours, contours, '#66efe1', false)
        drawAnatomy(backContext, organs.flatMap((layer) => layer.parts), project, angle, visible.length === 1 ? 0.19 : 0)
        frontContext.lineWidth = 0.77
        drawWire(frontContext, body.wire, wire, '#4bd9cd', true)
        frontContext.lineWidth = 0.89
        drawWire(frontContext, body.contours, contours, '#66efe1', true)
      }
      context.drawImage(backCanvas, 0, 0, width, height)
      drawAnatomy(context, heart, heartProject, angle)
      context.drawImage(frontCanvas, 0, 0, width, height)
      for (const system of visible) {
        const [x, y] = project(...organMarkers[system].anchor)
        props.onMark(system, x, y, width, height)
      }
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    frame = requestAnimationFrame(render)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  return <canvas className="anatomy-fallback" ref={canvasRef} aria-hidden="true" />
}
