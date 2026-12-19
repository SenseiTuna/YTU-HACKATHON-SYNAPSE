import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  Color, DoubleSide, Float32BufferAttribute, InstancedMesh, LatheGeometry, MathUtils,
  MeshStandardMaterial, Object3D, Vector2, Vector3,
} from 'three';
import {
  AORTIC_ANCHORS, deposits, flowPoint, jetOpening, leaflets, lumenBackdrop, openingAt, wallSegment, type AorticVariant,
} from './aorticGeometry';
import { ejectionStart, ejectionEnd } from '../../atlas/valveClock';
import { tissueMap } from './tissueMap';

export { AORTIC_ANCHORS, AORTIC_TARGET, openingAt } from './aorticGeometry';
export type { AorticVariant } from './aorticGeometry';

export interface AorticModelProps {
  variant: AorticVariant;
  /** 0 = closed in diastole. Ejection is 0.18–0.78; maximum opening includes 0.5. */
  phase: number;
  flow?: boolean;
  /** 0 = short-axis specimen, 1 = anterior cutaway exposing the outflow tract. */
  section?: number;
  onFind?: (mineral:boolean)=>void;
}

const UP = new Vector3(0, 1, 0);
const strands = [0, 4, 8], steps = 34;
const satellites = [1, 2, 3, 4, 5, 6, 7, 8], satelliteCount = 5;
// Relative marker scale is intentionally enlarged for readability.
const cellProfile = Array.from({length:21},(_,i)=>{
  const a = i/20 * Math.PI;
  return new Vector2(Math.sin(a),Math.cos(a)*(.17+.68*Math.sin(a)**2));
});
const arrowProfile = [
  [0, -0.5], [0.10, -0.49], [0.25, -0.31], [0.28, 0.11],
  [1, 0.015], [0, 0.5],
].map(([radius, y]) => new Vector2(radius, y));
const wakeTint = new Color('#52988f');
const tipTint = new Color('#ddfff0');

function Flow({ phase, variant, opening }: { phase: number; variant: AorticVariant; opening: number }) {
  const heads = useRef<InstancedMesh>(null);
  const tails = useRef<InstancedMesh>(null);
  const paths = useRef<InstancedMesh>(null);
  const arrows = useRef<InstancedMesh>(null);
  const pose = useMemo(() => new Object3D(), []);
  const arrowGeometry = useMemo(() => {
    const mesh = new LatheGeometry(arrowProfile, 18);
    const data = mesh.getAttribute('position');
    const colors: number[] = [];
    for (let i=0; i<data.count; i++) {
      const fade = MathUtils.smoothstep(data.getY(i), -0.49, 0.10);
      colors.push(...wakeTint.clone().lerp(tipTint, fade).toArray());
    }
    mesh.setAttribute('color', new Float32BufferAttribute(colors, 3));
    return mesh;
  }, []);
  useEffect(() => () => arrowGeometry.dispose(), [arrowGeometry]);
  const spread = jetOpening(opening);
  const active = spread > 0;
  useLayoutEffect(() => {
    if (!active || !heads.current || !tails.current || !paths.current || !arrows.current) return;
    const width = 0.035 * spread;
    // One identifiable central packet traverses the entire tract once during ejection.
    const travel = MathUtils.clamp((phase-ejectionStart)/(ejectionEnd-ejectionStart),0,1);
    const at = (t: number, lane: number) => flowPoint(MathUtils.clamp(t,0,1), lane, variant, opening);
    const delta = new Vector3();
    function segment(mesh: InstancedMesh, i: number, from: Vector3, to: Vector3, radius: number) {
      delta.subVectors(to, from);
      const length = delta.length();
      pose.position.copy(from).lerp(to, 0.5);
      pose.quaternion.setFromUnitVectors(UP, delta.normalize());
      pose.scale.set(radius, length, radius);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
    }
    for (let i=0; i<3; i++) {
      const mark = i === 0 ? travel : (travel + i/3) % 1;
      const lane = 0;
      const length = i === 0 ? 0.136 : 0.094;
      const radius = (i === 0 ? 0.112 : 0.082) * spread;
      segment(arrows.current, i, at(mark-length,lane), at(mark,lane), radius);
      arrows.current.setColorAt(i, new Color(i === 0 ? '#ffffff' : '#a1d9c8'));
    }
    satellites.forEach((lane, strand) => {
      for (let packet = 0; packet < satelliteCount; packet++) {
        const mark = (travel + (packet + strand*0.57 + 0.29)/satelliteCount) % 1;
        const head = at(mark, lane);
        const i = strand*satelliteCount + packet;
        segment(tails.current!, i, at(mark-0.032,lane), head, width*.38);
        pose.position.copy(head);
        pose.rotation.set(mark*9+lane,6*mark,lane*2.3);
        pose.scale.setScalar(width*(variant==='diseased' ? .81 : 1));
        pose.updateMatrix();
        heads.current!.setMatrixAt(i, pose.matrix);
      }
    });
    strands.forEach((lane, strand) => {
      for (let i=0; i<steps; i++) {
        segment(paths.current!, strand*steps+i, at(i/steps,lane), at((i+1)/steps,lane), width*.21);
      }
    });
    if (arrows.current.instanceColor) arrows.current.instanceColor.needsUpdate = true;
    for (const mesh of [heads.current, tails.current, paths.current, arrows.current]) mesh.instanceMatrix.needsUpdate = true;
  }, [active, opening, phase, pose, spread, variant]);
  return <group visible={active} name="sol-karinciktan-aorta-ileri-akim">
    <instancedMesh ref={paths} args={[undefined, undefined, strands.length*steps]} frustumCulled={false}>
      <cylinderGeometry args={[1,1,1,5]} />
      <meshBasicMaterial color="#93eee0" transparent opacity={0.44} depthWrite={false} />
    </instancedMesh>
    <instancedMesh ref={tails} args={[undefined, undefined, satellites.length*satelliteCount]} frustumCulled={false}>
      <cylinderGeometry args={[0.8,0.04,1,6]} />
      <meshBasicMaterial color="#ff8062" transparent opacity={0.42} depthWrite={false} />
    </instancedMesh>
    <instancedMesh ref={heads} args={[undefined, undefined, satellites.length*satelliteCount]} frustumCulled={false}>
      <latheGeometry args={[cellProfile,12]}/><meshStandardMaterial color="#ff4833" emissive="#a62319" roughness={.43} side={DoubleSide} />
    </instancedMesh>
    <instancedMesh ref={arrows} args={[arrowGeometry, undefined, 3]} frustumCulled={false}>
      <meshBasicMaterial vertexColors toneMapped={false} />
    </instancedMesh>
  </group>;
}

/** Procedural, locally shaded R3F model. Parent supplies the camera, lighting and shared phase. */
export function AorticModel({ variant, phase, flow = true, section = 0, onFind }: AorticModelProps) {
  const cut = MathUtils.clamp(section, 0, 1);
  const time = MathUtils.clamp(phase, 0, 1);
  const opening = openingAt(time);
  const cusps = useMemo(() => leaflets(variant), [variant]);
  const ventricle = useMemo(() => wallSegment(-3.45, -0.16), []);
  const aorta = useMemo(() => wallSegment(-0.16, 2.05), []);
  const backdrop = useMemo(lumenBackdrop, []);
  const tissue = useMemo(()=>tissueMap(true),[]);
  const wall = useMemo(()=>tissueMap(false),[]);
  const clip = useMemo(() => ({ value: 2.0 }), []);
  const cuspMaterial = useMemo(() => {
    const material = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide,
      map:tissue, bumpMap:tissue, bumpScale:.0045, roughness:.45 });
    // Retain a central slice in the oblique view. The posterior commissure
    // would otherwise project across the open lumen and look like a closed valve.
    material.onBeforeCompile = shader => {
      shader.uniforms.anteriorLimit = clip;
      shader.vertexShader = 'varying float cuspDepth;\n' + shader.vertexShader.replace(
        '#include <morphtarget_vertex>', '#include <morphtarget_vertex>\ncuspDepth = transformed.z;');
      shader.fragmentShader = 'uniform float anteriorLimit; varying float cuspDepth;\n' +
        shader.fragmentShader.replace('#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\nif(cuspDepth > anteriorLimit || cuspDepth < -anteriorLimit - 0.36) discard;');
    };
    return material;
  }, [clip,tissue]);
  clip.value = MathUtils.lerp(1.32, 0, cut);
  const wallMaterial = useMemo(() => new MeshStandardMaterial({
    side: DoubleSide, vertexColors:true, roughness:.54, map:wall, bumpMap:wall, bumpScale:.008,
  }), [wall]);
  useEffect(() => () => {
    for (const { sheet, edge } of cusps) { sheet.dispose(); edge.dispose(); }
  }, [cusps]);
  useEffect(() => () => {
    for (const patch of [...ventricle, ...aorta]) patch.dispose();
    cuspMaterial.dispose();
    wallMaterial.dispose();
    backdrop.dispose();
    tissue.dispose();
    wall.dispose();
  }, [ventricle, aorta, cuspMaterial, wallMaterial, backdrop, tissue, wall]);
  return <group name={`aortic-${variant}`} onClick={onFind ? e=>{
    e.stopPropagation();
    if(e.delta>5) return;
    const cusp=e.object.userData.cuspIndex;
    onFind(variant==='diseased' && e.uv!==undefined && typeof cusp==='number' && deposits(e.uv.x,e.uv.y,cusp)>=.21);
  } : undefined}>
    {cut<.16 && <mesh geometry={backdrop}>
      <meshBasicMaterial vertexColors side={DoubleSide} transparent opacity={1-cut/.16} depthWrite={false}/>
    </mesh>}
    <group name="ventriculus-sinister">
      {ventricle.map((g,i) => <mesh key={i} geometry={g} material={wallMaterial} morphTargetInfluences={[cut]} />)}
    </group>
    <group name="aorta-ascendens">
      {aorta.map((g,i) => <mesh key={i} geometry={g} material={wallMaterial} morphTargetInfluences={[cut]} />)}
    </group>
    <group name="valva-aortae">
      {cusps.map(({ sheet, edge },i) => <group key={i} name={`semilunar-cusp-${i+1}`}>
        <mesh name="leaflet-body" userData={{cuspIndex:i}} geometry={sheet} material={cuspMaterial} morphTargetInfluences={[opening]} />
        <mesh name="free-margin" geometry={edge} material={cuspMaterial} morphTargetInfluences={[opening]} />
      </group>)}
    </group>
    {flow && cut > 0.18 && <Flow variant={variant} phase={time} opening={opening} />}
    {AORTIC_ANCHORS.map(({id, position}) => <group key={id} name={`anchor-${id}`} position={position} />)}
  </group>;
}

export default AorticModel;
