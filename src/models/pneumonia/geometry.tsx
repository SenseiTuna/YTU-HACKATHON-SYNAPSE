import { useEffect, useMemo } from 'react';
import { BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, TubeGeometry, Vector3 } from 'three';
import type { Point } from '../../anatomy/geometry';

export type { Point };
export const tau = 2 * Math.PI;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const unit = (x: number) => Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0));
export const breathVolume = (phase: number) => .5 - .5 * Math.cos(tau * unit(phase));
export const curveThrough = (points: Point[]) => new CatmullRomCurve3(points.map(p => new Vector3(...p)), false, 'centripetal');

type Surface = (u: number, v: number) => Point;
export function sheet(cols: number, rows: number, point: Surface, tint?: (u: number, v: number) => Color) {
  const vertices: number[] = [], colors: number[] = [], indices: number[] = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, v = j / rows;
      vertices.push(...point(u, v));
      if (tint) colors.push(...tint(u, v).toArray());
      if (i < cols && j < rows) {
        const a = j * (cols + 1) + i, b = a + cols + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  if (tint) geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function SurfaceMesh({ geometry, color = '#ffffff', opacity = 1, order = 0, roughness = .78 }: {
  geometry: BufferGeometry; color?: string; opacity?: number; order?: number; roughness?: number;
}) {
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} renderOrder={order}>
    <meshStandardMaterial color={color} vertexColors={!!geometry.attributes.color} side={DoubleSide}
      roughness={roughness} transparent={opacity < 1} opacity={opacity} depthWrite={opacity >= 1}/>
  </mesh>;
}
export function Tube({ path, radius, color, opacity = 1, detail = 30 }: {
  path: Point[]; radius: number; color: string; opacity?: number; detail?: number;
}) {
  const geometry = useMemo(() => new TubeGeometry(curveThrough(path), detail, radius, 8, false), [path,radius,detail]);
  return <SurfaceMesh geometry={geometry} color={color} opacity={opacity}/>;
}
