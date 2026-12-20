import { phaseProgress } from '../../atlas/cardiacCycle';
import { useEffect, useMemo } from 'react';
import { Color, DoubleSide, Quaternion, type BufferGeometry, type MeshStandardMaterial, type Texture, TubeGeometry, Vector3 } from 'three';
import {
  archPath, clamp, contraction, curve, makeOverview, makeSection, mix, ringPoint, surface,
  tau, tissueTexture, valveOpening, type Point,
} from './tissue';

export { contraction as hypertensionContraction, valveOpening as hypertensionValveOpening } from './tissue';
export type HypertensionView = 'overview' | 'section';
export interface HypertensionModelProps {
  view: HypertensionView;
  variant: 'healthy' | 'affected';
  phase: number;
  remodeling: number;
  guides?: boolean;
  flow?: boolean;
}
export const hypertensionCameraTargets: Record<HypertensionView, Point> = { overview: [0, 0, 0], section: [0, 0, 0] };
export const hypertensionLabels = [
  { name: 'anchor:ventriculus-sinister', latin: 'Ventriculus sinister', turkish: 'sol karıncık', views: ['overview', 'section'] },
  { name: 'anchor:myocardium', latin: 'Myocardium', turkish: 'kalp kası', views: ['overview', 'section'] },
  { name: 'anchor:aorta', latin: 'Aorta', turkish: 'ana atardamar', views: ['overview'] },
] as const;

function Tissue({ name, geometry, texture, disease = 0, beat = 0 }: {
  name: string;
  geometry: BufferGeometry;
  texture?: Texture;
  disease?: number;
  beat?: number;
}) {
  return <mesh name={name} geometry={geometry} morphTargetInfluences={geometry.morphAttributes.position ? [disease, beat] : undefined}>
    <meshStandardMaterial vertexColors map={texture} side={DoubleSide} roughness={.82} metalness={.04} />
  </mesh>;
}

function Rail({ a, b, radius = .008, color }: { a: Point; b: Point; radius?: number; color: string }) {
  const start = new Vector3(...a);
  const end = new Vector3(...b);
  const direction = end.clone().sub(start);
  const center = start.clone().lerp(end, .5);
  const axis = new Vector3(0, 1, 0);
  return <mesh position={center} quaternion={new Quaternion().setFromUnitVectors(axis, direction.clone().normalize())}>
    <cylinderGeometry args={[radius, radius, direction.length(), 8]} />
    <meshBasicMaterial color={color} />
  </mesh>;
}

function Guide({ disease, beat }: { disease: number; beat: number }) {
  const theta = -.26;
  const a = ringPoint(theta, 'inner', disease, beat);
  const b = ringPoint(theta, 'outer', disease, beat);
  a[2] = .143;
  b[2] = .143;
  const tick = (p: Point, sign: number): Point => [p[0] + sign * .029 * Math.sin(theta), p[1] - sign * .029 * Math.cos(theta), p[2]];
  return <group name="myocardium:radial-guide">
    <Rail a={a} b={b} color="#ddfff0" radius={.009} />
    {[a, b].map((p, i) => <Rail key={i} a={tick(p, -1)} b={tick(p, 1)} color="#ddfff0" radius={.008} />)}
  </group>;
}

function Section({ disease, beat, guides, texture }: { disease: number; beat: number; guides: boolean; texture: Texture }) {
  const parts = useMemo(makeSection, []);
  const edge = useMemo(() => surface(144, 2, (u, v, d, s) => {
    const a = mix(4.08,tau+1.13,u);
    const p = ringPoint(a, 'outer', d, s);
    return [p[0] - (v * .008) * Math.cos(a), p[1] - (v * .008) * Math.sin(a), .118];
  }, () => new Color('#f0cc9f')), []);
  useEffect(() => () => {
    const geometries = [
      parts.face, parts.outer, parts.cavity, parts.rvFace,
      parts.rvCavity, parts.rvOuter, ...parts.papillary, ...parts.trabeculae, edge,
    ];
    geometries.forEach(geometry => geometry.dispose());
  }, [parts, edge]);
  const moving = { disease, beat, texture };
  const marker = ringPoint(-.36, 'inner', disease, beat);
  const outer = ringPoint(-.36, 'outer', disease, beat);
  return <group name="hypertension:midventricular-short-axis">
    <Tissue name="ventriculus-dexter:free-wall" geometry={parts.rvFace} {...moving} />
    <Tissue name="ventriculus-dexter:cavity" geometry={parts.rvCavity} {...moving} />
    <Tissue name="ventriculus-dexter:epicardium" geometry={parts.rvOuter} {...moving} />
    <Tissue name="myocardium:epicardium" geometry={parts.outer} {...moving} />
    <Tissue name="ventriculus-sinister:endocardium" geometry={parts.cavity} {...moving} />
    <Tissue name="myocardium:section" geometry={parts.face} {...moving} />
    <Tissue name="myocardium:epicardial-edge" geometry={edge} disease={disease} beat={beat} />
    {parts.papillary.map((g, i) => <Tissue key={i} name={'musculus-papillaris:' + i} geometry={g} {...moving} />)}
    {parts.trabeculae.map((g, i) => <Tissue key={i} name={'trabecula-carnea:' + i} geometry={g} {...moving} />)}
    {guides && <Guide disease={disease} beat={beat} />}
    <group name={hypertensionLabels[0].name} position={[.19, -.03, .04]} />
    <group name={hypertensionLabels[1].name} position={[mix(marker[0], outer[0], .5), mix(marker[1], outer[1], .5), .14]} />
  </group>;
}

function Tube({ path, radius, color }: { path: Point[]; radius: number; color: string }) {
  const tube = useMemo(() => new TubeGeometry(curve(path), 22, radius, 10, false), [path, radius]);
  useEffect(() => () => tube.dispose(), [tube]);
  return <mesh geometry={tube}><meshStandardMaterial color={color} roughness={.76} /></mesh>;
}
const branches: Point[][] = [
  [[-.15, 1.08, -.055], [-.18, 1.20, -.055], [-.24, 1.32, -.065]],
  [[-.015, 1.12, -.09], [.002, 1.24, -.09], [.008, 1.35, -.10]],
  [[.12, 1.12, -.13], [.18, 1.22, -.14], [.25, 1.28, -.15]],
];
const ejectionPath = curve([
  [.14, -.54, .055], [.08, -.34, .055], [-.10, .03, .05], [-.225, .39, .085],
  ...archPath.map(([x, y, z]): Point => [x, y, z + .02]),
]);

function ForwardFlow({ phase }: { phase: number }) {
  // Show the tracer train while the leaflets have ample clearance around the whole streamline.
  if (valveOpening(phase) < .72) return null;
  const distance = phaseProgress(phase, 'pumping');
  return <group name="flow:forward-ejection">
    {Array.from({ length: 9 }, (_, i) => {
      const head = (distance + i / 9) % 1;
      const tip = ejectionPath.getPointAt(head);
      const tail = ejectionPath.getPointAt(Math.max(0, head - .033));
      const tangent = ejectionPath.getTangentAt(head);
      const lateral = .026 * Math.sin(i * 2.4);
      tip.x += lateral;
      tail.x += lateral;
      return <group key={i}>
        <Rail a={tail.toArray()} b={tip.toArray()} color="#83d2bd" radius={.009} />
        <mesh position={tip} quaternion={new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), tangent)}>
          <coneGeometry args={[.025, .066, 10]} />
          <meshBasicMaterial color="#caffe9" />
        </mesh>
      </group>;
    })}
  </group>;
}
// A central longitudinal slice through the cusps exposes coaptation and the open
// orifice. Clip after morphing so the section intersects the moving tissue itself.
const sliceCusps: MeshStandardMaterial['onBeforeCompile'] = shader => {
  shader.vertexShader = 'varying float cuspDepth;\n' + shader.vertexShader.replace(
    '#include <project_vertex>',
    'cuspDepth = transformed.z;\n#include <project_vertex>',
  );
  shader.fragmentShader = 'varying float cuspDepth;\n' + shader.fragmentShader.replace(
    '#include <clipping_planes_fragment>',
    '#include <clipping_planes_fragment>\nif (cuspDepth > 0.109 || cuspDepth < 0.053) discard;',
  );
};
const overviewPlane = curve([[-.88, -.16, .00], [-.43, -.21, .13], [.08, -.26, .17], [.65, -.32, .13], [.85, -.34, .00]]);
function Overview({ disease, beat, phase, flow, guides, texture }: { disease: number; beat: number; phase: number; flow: boolean; guides: boolean; texture: Texture }) {
  const parts = useMemo(makeOverview, []);
  const slice = useMemo(() => new TubeGeometry(overviewPlane, 44, .009, 8, false), []);
  useEffect(() => () => {
    const geometries = [
      parts.face, parts.outside, parts.cavity, parts.arch,
      parts.rv, parts.rvBed, ...parts.valve, ...parts.archRims,
      slice,
    ];
    geometries.forEach(geometry => geometry.dispose());
  }, [parts, slice]);
  const morph = { disease, beat, texture };
  return <group name="hypertension:ventricular-outflow">
    <Tissue name="ventriculus-dexter:wall" geometry={parts.rv} texture={texture} />
    <Tissue name="ventriculus-dexter:cavity" geometry={parts.rvBed} />
    <Tissue name="myocardium:exterior" geometry={parts.outside} texture={texture} />
    <Tissue name="ventriculus-sinister:endocardium" geometry={parts.cavity} {...morph} />
    <Tissue name="myocardium:long-axis" geometry={parts.face} {...morph} />
    {branches.map((path, i) => <Tube key={i} path={path} radius={[.045, .035, .034][i]} color="#547482" />)}
    <Tissue name="aorta:arch-and-outflow" geometry={parts.arch} />
    {parts.archRims.map((rim, i) => <Tissue key={i} name={`aorta:cut-rim-${i}`} geometry={rim} />)}
    {parts.valve.map((geometry, i) => (
      <mesh key={i} name={'valva-aortae:cuspis-' + i} geometry={geometry}
        morphTargetInfluences={[0, valveOpening(phase)]}>
        <meshStandardMaterial vertexColors side={DoubleSide} roughness={.72} onBeforeCompile={sliceCusps} />
      </mesh>
    ))}
    {guides && <mesh name="midventricular-cut-plane" geometry={slice}><meshBasicMaterial color="#8ad3c5" transparent opacity={.8} /></mesh>}
    {flow && <ForwardFlow phase={phase} />}
    <group name={hypertensionLabels[0].name} position={[.09, -.36, .16]} />
    <group name={hypertensionLabels[1].name} position={[.61, -.34, .14]} />
    <group name={hypertensionLabels[2].name} position={[-.25, .84, .15]} />
  </group>;
}

/** Anatomy only. Parent controls the camera, projection, lighting and the two independent clocks. */
export function HypertensionModel({ view, variant, phase, remodeling, guides = false, flow = true }: HypertensionModelProps) {
  const texture = useMemo(tissueTexture, []);
  useEffect(() => () => texture.dispose(), [texture]);
  const beat = contraction(phase), disease = variant === 'affected' ? clamp(remodeling) : 0;
  return view === 'section'
    ? <Section disease={disease} beat={beat} guides={guides} texture={texture} />
    : <Overview disease={disease} beat={beat} phase={phase} flow={flow} guides={guides} texture={texture} />;
}
