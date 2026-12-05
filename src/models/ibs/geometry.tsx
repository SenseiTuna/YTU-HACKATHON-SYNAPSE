import { useEffect, useMemo } from 'react';
import {
  BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute,
  TubeGeometry, Vector3, type MeshStandardMaterial,
} from 'three';
import type { Point } from '../../anatomy/geometry';

export type { Point };
export const tau = 2 * Math.PI;
export const mix = (a: number, b: number, f: number) => a + (b - a) * f;
export const clamp = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));
export function ease(t: number) {
  const f = clamp(t);
  return f*f*(3-2*f);
}
export function curve(points: Point[]) {
  return new CatmullRomCurve3(points.map(p => new Vector3(...p)), false, 'centripetal');
}

export function surface(cols: number, rows: number, sample: (u: number, v: number) => Point,
  tint?: (u: number, v: number) => Color) {
  const positions: number[] = [], indices: number[] = [], colors: number[] = [];
  for (let j=0; j<=rows; j++) {
    for (let i=0; i<=cols; i++) {
      const u=i/cols, v=j/rows;
      positions.push(...sample(u,v));
      if (tint) colors.push(...tint(u,v).toArray());
      if (i<cols && j<rows) {
        const a=j*(cols+1)+i, b=a+cols+1;
        indices.push(a,a+1,b,a+1,b+1,b);
      }
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(positions,3));
  if (tint) g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

type MaterialHook = MeshStandardMaterial['onBeforeCompile'];
export function Tissue({ geometry, color='#ffffff', opacity=1, shader, emissive, glow=0 }: {
  geometry:BufferGeometry; color?:string; opacity?:number; shader?:MaterialHook; emissive?:string; glow?:number;
}) {
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh geometry={geometry}>
    <meshStandardMaterial color={color} vertexColors={!!geometry.attributes.color} side={DoubleSide}
      transparent={opacity<1} opacity={opacity} depthWrite={opacity>=1} roughness={.72}
      emissive={emissive} emissiveIntensity={glow} {...(shader ? {onBeforeCompile:shader}: {})}/>
  </mesh>;
}
export function Tube({path,radius,color,opacity=1,segments=34,emissive,glow=0}: {
  path:Point[];radius:number;color:string;opacity?:number;segments?:number;emissive?:string;glow?:number;
}) {
  const g=useMemo(()=>new TubeGeometry(curve(path),segments,radius,9,false),[path,segments,radius]);
  return <Tissue geometry={g} color={color} opacity={opacity} emissive={emissive} glow={glow}/>;
}
