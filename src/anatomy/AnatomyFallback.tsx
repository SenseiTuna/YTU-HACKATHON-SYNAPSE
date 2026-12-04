import { useEffect, useRef } from 'react'
import type { BufferGeometry } from 'three'
import { Color, MathUtils } from 'three'
import { anatomyCamera, beatScale, BODY_HEART_CENTER, BODY_HEART_SCALE, HEART_MARKER } from './geometry'
import type { AnatomySurface, Point } from './geometry'

interface FallbackProps {
  body: { surfaces: BufferGeometry[]; wire: BufferGeometry; contours: BufferGeometry }
  heart: AnatomySurface[]
  view: 'body' | 'heart'
  azimuth: number
  zoom: number
  animated: boolean
  bpm: number | null
  phase: { current: number }
  onMark: (x: number, y: number, width: number, height: number) => void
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

interface HeartFace {
  a: number
  b: number
  c: number
  depth: number
  color: string
  vertices: Float32Array
}

function drawHeart(
  context: CanvasRenderingContext2D,
  meshes: AnatomySurface[],
  project: Project,
  angle: number,
) {
  const faces: HeartFace[] = []
  for (const { geometry, color } of meshes) {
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
      faces.push({ a, b, c, depth: (points[a + 2] + points[b + 2] + points[c + 2]) / 3, color, vertices: points })
    }
  }

  faces.sort((first, second) => first.depth - second.depth)
  context.lineWidth = 0.52
  context.lineJoin = 'round'
  for (const { a, b, c, color, vertices } of faces) {
    context.beginPath()
    context.moveTo(vertices[a], vertices[a + 1])
    context.lineTo(vertices[b], vertices[b + 1])
    context.lineTo(vertices[c], vertices[c + 1])
    context.closePath()
    context.fillStyle = color
    context.strokeStyle = color
    context.fill()
    context.stroke()
  }
}

export default function AnatomyFallback(props: FallbackProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const latest = useRef(props)
  latest.current = props

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    let frame = 0
    let width = 0
    let height = 0
    let previousTime = 0
    let previousProps: FallbackProps | null = null
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      const ratio = Math.min(window.devicePixelRatio || 1, 1.6)
      canvas.width = Math.max(1, Math.round(width * ratio))
      canvas.height = Math.max(1, Math.round(height * ratio))
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      previousProps = null
    }

    const render = (time: number) => {
      const props = latest.current
      const interval = time - previousTime
      const moving = props.animated && props.bpm !== null
      frame = requestAnimationFrame(render)
      if (!width || !height || (previousProps === props && (!moving || interval < 31))) return

      if (moving && props.bpm !== null && previousTime > 0 && interval < 200) {
        props.phase.current = (props.phase.current + interval * props.bpm / 60000) % 1
      }
      if (props.bpm === null) props.phase.current = 0
      previousTime = time
      previousProps = props

      const { view, azimuth, zoom, phase, body, heart } = props
      const camera = anatomyCamera(width, height, view, zoom)
      const angle = MathUtils.degToRad(azimuth)
      const horizontal = Math.sin(angle)
      const forward = Math.cos(angle)
      const unit = height / (2 * camera.halfHeight)
      const project: Project = (x, y, z) => {
        const depth = z * forward - x * horizontal
        return [width / 2 + (x * forward + z * horizontal) * unit,
          height / 2 - (y - camera.target.y - depth * 0.009) * unit, depth]
      }
      const scale = beatScale(phase.current)
      const heartProject: Project = view === 'heart'
        ? (x, y, z) => project(x * scale[0], y * scale[1], z * scale[2])
        : (x, y, z) => project(
          BODY_HEART_CENTER[0] + x * scale[0] * BODY_HEART_SCALE,
          BODY_HEART_CENTER[1] + y * scale[1] * BODY_HEART_SCALE,
          BODY_HEART_CENTER[2] + z * scale[2] * BODY_HEART_SCALE,
        )

      context.clearRect(0, 0, width, height)
      if (view === 'heart') {
        drawHeart(context, heart, heartProject, angle)
        return
      }

      for (const surface of body.surfaces) drawShell(context, surface, projectVertices(surface, project))
      const wire = projectVertices(body.wire, project)
      const contours = projectVertices(body.contours, project)
      context.lineWidth = 0.76
      drawWire(context, body.wire, wire, '#4bd9cd', false)
      drawWire(context, body.contours, contours, '#66efe1', false)
      drawHeart(context, heart, heartProject, angle)
      context.lineWidth = 0.77
      drawWire(context, body.wire, wire, '#4bd9cd', true)
      context.lineWidth = 0.89
      drawWire(context, body.contours, contours, '#66efe1', true)
      const [x, y] = project(...HEART_MARKER)
      props.onMark(x, y, width, height)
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
