import { BufferGeometry, Float32BufferAttribute } from 'three';

type Point = [number, number, number];
type Capsule = { a: Point; b: Point; r: number; endRadius?: number };
type Ellipsoid = { c: Point; r: Point };

// The guide axes and radii are constant over the entire sampling grid.
export function boneDistance(capsules: Capsule[], ellipsoids: Ellipsoid[], blend: number) {
  const shafts = capsules.map(({ a, b, r, endRadius = r }) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    return { a, dx, dy, dz, r, taper: endRadius - r, lengthSq: dx * dx + dy * dy + dz * dz };
  });
  const ends = ellipsoids.map(({ c, r }) => ({ c, r, scale: Math.min(...r) }));
  function join(d: number, value: number) {
    const h = Math.max(blend - Math.abs(d - value), 0) / blend;
    return Math.min(d, value) - h * h * blend * .25;
  }
  return (x: number, y: number, z: number) => {
    let distance = Infinity;
    for (const { a, dx, dy, dz, r, taper, lengthSq } of shafts) {
      const ax = x - a[0], ay = y - a[1], az = z - a[2];
      const t = Math.max(0, Math.min(1, (ax * dx + ay * dy + az * dz) / lengthSq));
      const u = ax - t * dx, v = ay - t * dy, w = az - t * dz;
      distance = join(distance, Math.sqrt(u * u + v * v + w * w) - (r + t * taper));
    }
    for (const { c, r, scale } of ends) {
      const u = (x - c[0]) / r[0], v = (y - c[1]) / r[1], w = (z - c[2]) / r[2];
      distance = join(distance, (Math.sqrt(u * u + v * v + w * w) - 1) * scale);
    }
    return distance;
  };
}

interface SurfaceOptions {
  cells: Point;
  start: Point;
  step: Point;
  distance: (x: number, y: number, z: number) => number;
  tint: (x: number, y: number, z: number) => number;
}

const corners: Point[] = [
  [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
  [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
];
const tetrahedra = [
  [0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6],
  [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6],
];

// Extract the zero contour from the same tetrahedra for both matched specimens.
export function boneSurface({ cells, start, step, distance, tint }: SurfaceOptions) {
  const [nx, ny, nz] = cells;
  const [x0, y0, z0] = start;
  const [sx, sy, sz] = step;
  const row = nz + 1, plane = (ny + 1) * row;
  const values = new Float32Array((nx + 1) * plane);
  const offsets = corners.map(([i, j, k]) => i * plane + j * row + k);
  for (let i = 0; i <= nx; i++) {
    for (let j = 0; j <= ny; j++) {
      for (let k = 0; k <= nz; k++) {
        values[i * plane + j * row + k] = distance(x0 + i * sx, y0 + j * sy, z0 + k * sz);
      }
    }
  }

  const vertices: number[] = [];
  // Weld at the original 1e-4 tolerance as each face is emitted. This avoids a
  // second full-size, unindexed mesh while a mobile device is opening the case.
  const indices: number[] = [];
  const vertexIds = new Map<number, number>();
  const bucket = (value: number) => Math.trunc(Math.fround(value) * 10000 + .5);
  const spanY = Math.ceil(sy * ny * 10000) + 2, spanZ = Math.ceil(sz * nz * 10000) + 2;
  function addVertex([x, y, z]: Point) {
    const key = (bucket(x) * spanY + bucket(y)) * spanZ + bucket(z);
    let index = vertexIds.get(key);
    if (index === undefined) {
      index = vertices.length / 3;
      vertices.push(x, y, z);
      vertexIds.set(key, index);
    }
    indices.push(index);
  }
  const samples = new Float32Array(8);
  const points = corners.map(() => [0, 0, 0] as Point);
  function cross(a: number, b: number): Point {
    const t = samples[a] / (samples[a] - samples[b]);
    const p = points[a], q = points[b];
    return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]), p[2] + t * (q[2] - p[2])];
  }
  function polygonize(indices: number[]) {
    const inside = indices.filter(k => samples[k] < 0);
    if (!inside.length || inside.length === 4) return;
    const outside = indices.filter(k => samples[k] >= 0);
    // The interpolated zero plane separates inside and outside. An edge crossing
    // it gives the outward direction without six more distance calls per face.
    const p = points[inside[0]], q = points[outside[0]];
    const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
    function triangle(a: Point, b: Point, c: Point) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const facing = (uy * vz - uz * vy) * dx + (uz * vx - ux * vz) * dy + (ux * vy - uy * vx) * dz;
      addVertex(a);
      addVertex(facing < 0 ? c : b);
      addVertex(facing < 0 ? b : c);
    }
    if (inside.length === 1) {
      const [a] = inside, [b, c, d] = outside;
      triangle(cross(a, b), cross(a, c), cross(a, d));
    } else if (inside.length === 3) {
      const [a] = outside, [b, c, d] = inside;
      triangle(cross(a, b), cross(a, c), cross(a, d));
    } else {
      const [a, b] = inside, [c, d] = outside;
      const ac = cross(a, c), ad = cross(a, d), bc = cross(b, c), bd = cross(b, d);
      triangle(ac, ad, bc);
      triangle(ad, bd, bc);
    }
  }
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      for (let k = 0; k < nz; k++) {
        const base = i * plane + j * row + k;
        let mask = 0;
        for (let n = 0; n < 8; n++) {
          samples[n] = values[base + offsets[n]];
          if (samples[n] < 0) mask |= 1 << n;
        }
        if (mask === 0 || mask === 255) continue;
        for (let n = 0; n < 8; n++) {
          points[n][0] = x0 + (i + corners[n][0]) * sx;
          points[n][1] = y0 + (j + corners[n][1]) * sy;
          points[n][2] = z0 + (k + corners[n][2]) * sz;
        }
        tetrahedra.forEach(polygonize);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const positions = geometry.getAttribute('position');
  const colors = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    colors.fill(tint(positions.getX(i), positions.getY(i), positions.getZ(i)), i * 3, i * 3 + 3);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return geometry;
}
