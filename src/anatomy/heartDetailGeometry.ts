import { buildHeartBase, heartAnterior, heartPosterior, makeVessel } from './geometry'
import type { AnatomySurface, Point } from './geometry'

const variants = new Map<string, AnatomySurface[]>()

export function getDetailedHeart(fallback: boolean, standaloneVessels = true) {
  const key = fallback + '/' + standaloneVessels
  const cached = variants.get(key)
  if (cached) return cached

  const surfaces = buildHeartBase(!fallback, standaloneVessels)
  const thinVessel = (points: Point[], radii: number[], color: string) => {
    const complexity = Math.max(1, points.length - 1)
    surfaces.push({
      geometry: makeVessel(points, radii, (fallback ? 5 : 9) * complexity, fallback ? 5 : 8, false),
      color,
      coronary: true,
    })
  }
  const anterior = (points: Array<[number, number]>, radii: number[], color = '#79cad0', lift = 0.017) =>
    thinVessel(points.map(([x, y]) => heartAnterior(x, y, lift)), radii, color)
  const posterior = (points: Array<[number, number]>, radii: number[], color = '#72bcca', lift = 0.015) =>
    thinVessel(points.map(([x, y]) => heartPosterior(x, y, lift)), radii, color)

  anterior([[0.13, 0.55], [0.27, 0.35], [0.221, 0.13], [0.266, -0.03], [0.322, -0.28],
    [0.321, -0.51], [0.367, -0.73], [0.446, -0.97]], [0.040, 0.031, 0.025, 0.019, 0.010], '#88d6d2', 0.025)
  anterior([[0.21, 0.35], [0.374, 0.29], [0.487, 0.18], [0.669, 0.14], [0.749, 0.01]],
    [0.028, 0.020, 0.014, 0.009], '#80cbd3')
  anterior([[0.228, 0.12], [0.12, 0.048], [-0.079, 0.008], [-0.237, -0.079], [-0.41, -0.114]],
    [0.026, 0.019, 0.008, 0.003])
  anterior([[0.25, -0.084], [0.106, -0.158], [-0.037, -0.284], [-0.165, -0.416], [-0.195, -0.57]],
    [0.020, 0.013, 0.006, 0.003], '#6ebfc8')
  anterior([[0.324, -0.30], [0.406, -0.35], [0.492, -0.44], [0.525, -0.62], [0.553, -0.73]],
    [0.017, 0.011, 0.006, 0.003], '#7dc8cd')
  anterior([[0.344, -0.56], [0.258, -0.64], [0.245, -0.77], [0.282, -0.87]],
    [0.014, 0.010, 0.006, 0.003], '#7bc3c9')
  anterior([[-0.33, 0.535], [-0.427, 0.36], [-0.491, 0.217], [-0.621, 0.134], [-0.647, -0.047],
    [-0.579, -0.242]], [0.027, 0.025, 0.018, 0.010], '#80cdd1')
  anterior([[-0.53, 0.18], [-0.46, 0.079], [-0.389, -0.017], [-0.348, -0.188], [-0.402, -0.325]],
    [0.017, 0.013, 0.006, 0.003], '#72bec7')
  anterior([[-0.17, 0.48], [-0.236, 0.33], [-0.202, 0.24], [-0.259, 0.12]], [0.017, 0.013, 0.006, 0.003], '#72c2ca')
  anterior([[0.143, 0.46], [0.155, 0.233], [0.194, 0.05], [0.207, -0.16], [0.27, -0.32], [0.268, -0.60]],
    [0.019, 0.020, 0.015, 0.007], '#a79bed', 0.01)

  posterior([[-0.46, 0.36], [-0.30, 0.37], [-0.12, 0.326], [0.124, 0.326], [0.34, 0.38], [0.59, 0.32]],
    [0.041, 0.041, 0.028, 0.017], '#9c91d9', 0.029)
  posterior([[0.059, 0.346], [0.098, 0.18], [0.153, -0.019], [0.205, -0.269], [0.265, -0.42],
    [0.384, -0.76], [0.45, -0.94]], [0.034, 0.025, 0.019, 0.012, 0.006], '#80ced1', 0.029)
  posterior([[0.13, 0.127], [0.282, 0.095], [0.438, -0.034], [0.573, -0.134]], [0.017, 0.014, 0.004])
  posterior([[0.17, -0.05], [-0.042, -0.124], [-0.195, -0.193], [-0.281, -0.38]], [0.021, 0.014, 0.005])
  posterior([[0.22, -0.343], [0.378, -0.43], [0.51, -0.51], [0.61, -0.65]], [0.015, 0.009, 0.004])
  posterior([[-0.33, 0.32], [-0.35, 0.11], [-0.34, -0.09], [-0.25, -0.3]], [0.022, 0.013, 0.005], '#85b9d3')

  if (standaloneVessels) for (const side of [-1, 1]) {
    for (const row of [0, 1]) {
      const top = 0.65 - row * 0.22
      const points: Point[] = [
        [0.29 + 0.14 * side, top - 0.11, -0.40],
        [0.25 + 0.31 * side, top - 0.017, -0.505 - row * 0.09],
        [0.24 + 0.59 * side, top + 0.011, -0.56 - row * 0.083],
      ]
      surfaces.push({
        geometry: makeVessel(points, [0.105, 0.105, 0.084], fallback ? 9 : 18, fallback ? 9 : 16, !fallback),
        color: '#e86565',
        glassTint: '#968bdf',
      })
    }
  }

  variants.set(key, surfaces)
  return surfaces
}
