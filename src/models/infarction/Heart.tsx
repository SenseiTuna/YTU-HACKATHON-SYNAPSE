import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  CatmullRomCurve3, Color, DoubleSide, InstancedMesh, MathUtils, Object3D,
  Vector3, type MeshStandardMaterial,
} from 'three';
import { buildHeartBase, heartAnterior, makeVessel, type Point } from '../../anatomy/geometry';

export const lesionTarget = heartAnterior(.25, -.03, .035);
export const heartAnchors = {
  lad: heartAnterior(.23, .12, .045),
  lumen: lesionTarget,
  myocardium: heartAnterior(.43, -.53, .01),
};

type Site = [number, number];
type Supply = 'patent' | 'proximal' | 'distal';
const front = (sites: Site[], lift: number) => sites.map(([x, y]) => heartAnterior(x, y, lift));

function artery(name: string, sites: Point[], radii: number[], supply: Supply, traces: number) {
  const curve = new CatmullRomCurve3(sites.map(p => new Vector3(...p)));
  const geometry = makeVessel(sites, radii, 8 * sites.length, 12, false);
  return { name, curve, geometry, radius: radii[0], supply, traces };
}

const bifurcation = front([[.246,.35]], .036)[0];
const trees = [
  artery('Truncus arteriae coronariae sinistrae', [[.085,.64,-.13],[.17,.59,.02],[.25,.55,.23],...front([[.206,.485]],.037),bifurcation], [.049,.046,.037], 'patent', 4),
  artery('Ramus interventricularis anterior proximalis', [bifurcation,...front([[.226,.22],[.223,.13],[.235,.045]],.036),lesionTarget], [.037,.035,.032], 'proximal', 4),
  artery('Ramus interventricularis anterior distalis', [lesionTarget,...front([[.278,-.14],[.314,-.32],[.325,-.50],[.37,-.71],[.436,-.92],[.455,-1.012]],.031)], [.032,.028,.025,.017,.009], 'distal', 9),
  artery('Ramus diagonalis patens', [bifurcation,...front([[.35,.305],[.46,.245],[.53,.12],[.63,.02],[.683,-.12],[.663,-.23]],.025)], [.029,.026,.019,.012,.008], 'patent', 7),
  artery('Ramus diagonalis secundarius', front([[.53,.12],[.53,.035],[.55,-.075],[.57,-.19]],.025), [.014,.011,.005], 'patent', 2),
  artery('Ramus diagonalis distalis', front([[.31,-.32],[.405,-.378],[.463,-.47],[.50,-.61],[.498,-.73]],.029), [.019,.013,.009,.005], 'distal', 3),
  artery('Ramus apicalis', front([[.372,-.71],[.401,-.76],[.43,-.84],[.46,-.91]],.024), [.011,.008,.003], 'distal', 2),
  artery('Arteria coronaria dextra', [[-.085,.62,-.11],[-.27,.54,.07],...front([[-.34,.43],[-.457,.33],[-.56,.20],[-.61,.05],[-.59,-.14],[-.52,-.26]],.024)], [.03,.025,.018,.008], 'patent', 6),
  artery('Ramus marginalis dexter', front([[-.56,.20],[-.45,.10],[-.38,-.05],[-.29,-.26],[-.21,-.41]],.025), [.019,.015,.010,.005], 'patent', 4),
];

const base = buildHeartBase(true);
const baseNames = ['Myocardium','Atrium dextrum','Auricula dextra','Atrium sinistrum','Auricula sinistra',
  'Aorta','Vena cava superior','Vena cava inferior','Truncus pulmonalis','Arteria pulmonalis dextra',
  'Truncus brachiocephalicus','Arteria carotis communis sinistra','Arteria subclavia sinistra'];
const largeColors = ['#61798a','#677f93','#7b99a5','#746f93','#9190ab','#7795a0','#5e7192',
  '#687e92','#6d8ea6','#6d8da5','#7795a0','#7795a0','#7795a0'];

const elevation = new Vector3(0, 0, 1);
const travelAxis = new Vector3(0, 1, 0);
const tracerCount = trees.reduce((sum, vessel) => sum + vessel.traces, 0);

function Flow({ beat, obstruction }: { beat: number; obstruction: number }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const particle = new Object3D();
    const tangent = new Vector3();
    let instance = 0;
    for (const { curve, traces, radius, supply } of trees) {
      for (let i = 0; i < traces; i++) {
        // Integer spacings keep the motion continuous across cardiac cycle wraps.
        const u = ((i + beat * 2 + .31) / traces) % 1;
        curve.getPointAt(u, particle.position);
        curve.getTangentAt(u, tangent);
        particle.position.addScaledVector(elevation, radius * (.91 - .30 * u));
        particle.quaternion.setFromUnitVectors(travelAxis, tangent);
        const size = supply === 'distal' ? 1 - obstruction : 1;
        const width = radius * .43 + .002;
        particle.scale.set(width * size, (width * 2.3) * size, width * size);
        particle.updateMatrix();
        ref.current.setMatrixAt(instance++, particle.matrix);
      }
    }
    ref.current.instanceMatrix.needsUpdate = true;
  }, [beat, obstruction]);
  return <instancedMesh ref={ref} args={[undefined, undefined, tracerCount]} frustumCulled={false} name="Akım izleri">
    <sphereGeometry args={[1, 7, 5]}/><meshBasicMaterial color="#c3ffcf" toneMapped={false}/>
  </instancedMesh>;
}

// The injury field lives on the ventricular surface. The same field modulates
// fibre relief, colour and radial shortening, so it follows the moving wall.
const muscleHeader = `
varying vec3 vTissuePoint;
uniform float uDamage;
uniform float uContraction;
float territory(vec3 p) {
  float center = .34 - .135 * p.y;
  vec2 d = vec2((p.x-center)/.234,(p.y+.53)/.485);
  float boundary = dot(d,d) + .06*sin(p.y*32.) + .05*cos(p.x*48.+p.y*14.);
  return (1.-smoothstep(.65,1.08,boundary))*smoothstep(.02,.23,p.z);
}
`;
function Myocardium({ damage, beat }: {damage: number; beat: number}) {
  const uniforms = useMemo(() => ({uDamage: {value: 0}, uContraction: {value: 0}}), []);
  useLayoutEffect(() => {
    uniforms.uDamage.value = damage;
    uniforms.uContraction.value = Math.pow(Math.max(0, Math.sin(beat * Math.PI * 2)), 2);
  }, [uniforms, damage, beat]);
  const customize = useMemo((): MeshStandardMaterial['onBeforeCompile'] => shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = muscleHeader + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vTissuePoint=position;
      float shorten=.014*uContraction*(1.-territory(position)*uDamage)*(1.-smoothstep(-.40,.52,position.y));
      transformed -= normal*shorten;
    `);
    shader.fragmentShader = muscleHeader + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 p=vTissuePoint;
      float threads = sin(p.y*151. + p.x*81. + p.z*36. + 4.*sin(p.x*4. + p.y*2.));
      float grain = sin(p.y*277.+p.x*73.)*sin(p.x*241.-p.z*167.);
      float damage=territory(p)*uDamage;
      vec3 living=mix(vec3(.057,.129,.148),vec3(.127,.244,.237),.5+.5*threads);
      vec3 injured=mix(vec3(.25,.109,.278),vec3(.51,.36,.49),.47+.25*grain+.23*threads);
      diffuseColor.rgb = mix(living,injured,damage) * (.94+.06*grain);
    `);
  }, [uniforms]);
  return <mesh name="Myocardium" geometry={base[0].geometry}>
    <meshStandardMaterial onBeforeCompile={customize} roughness={.72} metalness={.09} side={DoubleSide}/>
  </mesh>;
}

export interface HeartProps { diseased: boolean; phase: number; beat: number; }
export function Heart({ diseased, phase, beat }: HeartProps) {
  const obstruction = diseased ? MathUtils.smoothstep(phase,.38,.56) : 0;
  const injury = diseased ? MathUtils.smoothstep(phase,.77,.94) : 0;
  const discolor = new Color('#5a4769');
  return <group name="Cor">
    <Myocardium damage={injury} beat={beat}/>
    {base.slice(1).map(({geometry}, i) => <mesh key={baseNames[i+1]} name={baseNames[i+1]} geometry={geometry}>
      <meshStandardMaterial color={largeColors[i+1]} roughness={.43} metalness={.16} side={DoubleSide}/>
    </mesh>)}
    {trees.map(branch => <mesh key={branch.name} name={branch.name} geometry={branch.geometry}>
      <meshStandardMaterial color={new Color('#4aaca4').lerp(discolor, branch.supply === 'distal' ? obstruction * .92 : 0)} metalness={.16} roughness={.38}/>
    </mesh>)}
    {diseased && <group position={lesionTarget} name="Laesio coronaria">
      <mesh position={[-.016,0,.023]} scale={[.025,.061,.019]} name="Plaque"><sphereGeometry args={[1,16,10]}/><meshStandardMaterial color="#e3b68b" roughness={.65}/></mesh>
      {obstruction > 0 && <mesh position={[.002,0,.026]} scale={[.033*obstruction,.045*obstruction,.029*obstruction]} name="Thrombus">
        <icosahedronGeometry args={[1,1]}/><meshStandardMaterial color="#cb668a" roughness={.85}/>
      </mesh>}
    </group>}
    <Flow beat={beat} obstruction={obstruction}/>
    {Object.entries(heartAnchors).map(([name,position]) => <object3D key={name} name={`anchor.${name}`} position={position}/>)}
  </group>;
}
export default Heart;
