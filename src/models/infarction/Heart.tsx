import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, DoubleSide, InstancedMesh, MathUtils, Object3D,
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
  return { name, curve, geometry, radii, supply, traces };
}

// Anterior projection, patient left at screen right. Track the anterior
// interventricular sulcus used by the ventricular loft, all the way to the apex.
const groove = (y: number) => .225-.24*y+.035*Math.sin(6*y);
const lad = (y: number, lift = .024) => heartAnterior(groove(y),y,lift);
const leftFork = heartAnterior(.261,.448,.029);
const firstDiagonal = lad(.285,.029);
const secondDiagonal = lad(.105,.028);
const thirdDiagonal = lad(-.264,.022);
const apicalFork = lad(-.64,.015);
const marginal = heartAnterior(.623,.343,.021);
const rightMarginal = heartAnterior(-.603,.175,.021);
const d1 = heartAnterior(.464,.191,.018);
const d3 = heartAnterior(.435,-.343,.014);
const trees = [
  // The left main emerges behind the pulmonary trunk. The circumflex
  // follows the left AV groove under the auricle and turns posteriorly.
  artery('Truncus arteriae coronariae sinistrae', [[.124,.604,-.13],[.198,.583,-.035],[.234,.543,.15],leftFork], [.042,.04,.038], 'patent', 3),
  artery('Ramus circumflexus', [leftFork,...front([[.34,.431],[.479,.398],[.572,.365]],.025),marginal,
    [.705,.301,.007],[.716,.281,-.121],[.65,.252,-.29],[.52,.228,-.398]], [.032,.029,.024,.017,.011], 'patent', 6),
  artery('Ramus marginalis sinister', [marginal,...front([[.686,.22],[.716,.107],[.73,-.06],[.708,-.195],[.647,-.357],[.627,-.486]],.015)], [.021,.017,.012,.005], 'patent', 4),
  artery('Ramus interventricularis anterior proximalis', [leftFork,lad(.378,.03),firstDiagonal,lad(.18,.028),secondDiagonal,lad(.04,.029),lesionTarget], [.035,.032,.029], 'proximal', 5),
  artery('Ramus interventricularis anterior distalis', [lesionTarget,lad(-.12),lad(-.196),thirdDiagonal,lad(-.34,.02),lad(-.486,.017),lad(-.571,.016),apicalFork,
    lad(-.75,.014),lad(-.83,.012),lad(-.934,.009),lad(-1.01,.008),heartAnterior(.458,-1.052,.005)], [.03,.026,.019,.014,.01,.005], 'distal', 10),
  artery('Ramus diagonalis primus', [firstDiagonal,heartAnterior(.324,.244,.02),d1,...front([[.542,.095],[.621,.021],[.651,-.109],[.632,-.23]],.012)], [.024,.021,.016,.011,.005], 'patent', 6),
  artery('Ramus diagonalis primus lateralis', [d1,...front([[.525,.163],[.593,.126],[.658,.042]],.009)], [.012,.009,.004], 'patent', 2),
  artery('Ramus diagonalis secundus', [secondDiagonal,...front([[.31,.071],[.394,-.009],[.487,-.086],[.514,-.196],[.534,-.268]],.013)], [.02,.015,.01,.004], 'patent', 4),
  artery('Ramus diagonalis tertius', [thirdDiagonal,heartAnterior(.36,-.296,.016),d3,...front([[.493,-.442],[.548,-.518],[.576,-.637]],.011)], [.018,.014,.01,.005], 'distal', 3),
  artery('Ramus diagonalis tertius medialis', [d3,...front([[.451,-.411],[.451,-.486],[.473,-.565]],.008)], [.011,.008,.004], 'distal', 2),
  artery('Ramus apicalis', [apicalFork,...front([[.466,-.686],[.51,-.761],[.519,-.878]],.008)], [.011,.008,.003], 'distal', 2),
  artery('Arteria coronaria dextra', [[-.121,.581,-.082],[-.165,.523,.13],[-.217,.411,.333],
    ...front([[-.328,.353],[-.463,.299],[-.556,.251]],.025),rightMarginal,[-.698,.106,.093],[-.702,.045,-.05],[-.635,-.039,-.251],[-.48,-.102,-.38]], [.033,.03,.025,.022,.014], 'patent', 6),
  artery('Ramus marginalis dexter', [rightMarginal,...front([[-.574,.07],[-.506,-.104],[-.438,-.232],[-.322,-.386],[-.169,-.538],[-.034,-.627]],.015)], [.022,.019,.013,.009,.004], 'patent', 5),
  artery('Ramus ventricularis dexter', [heartAnterior(-.463,.299,.025),...front([[-.348,.204],[-.267,.049],[-.189,-.061],[-.14,-.229],[-.07,-.358]],.014)], [.018,.014,.01,.004], 'patent', 4),
  // Septal branches dive posteriorly into the septum, not across the RV surface.
  ...[secondDiagonal,lad(-.12),thirdDiagonal,lad(-.486,.017)].map(([x,y,z],i) =>
    artery('Ramus septalis '+(i+1),[[x,y,z],[x-.027,y-.023,z-.04],[x-.051,y-.068,z-.17],[x-.062,y-.094,z-.26]],
      [.014,.011,.005],i===0?'patent':'distal',0)),
];

// An illustrative mid-LAD occlusion spares D1 and D2. The downstream field
// expands along D3 over the anterior LV, then wraps around the apical tip.
// It is not a patient-specific perfusion contour.
function territory({x,y,z}: Vector3) {
  const depth = -y;
  const lateral = MathUtils.smoothstep(depth,.11,.34) * (1-MathUtils.smoothstep(depth,.58,.84));
  const d = x-groove(y);
  const width = d < 0 ? .105+.066*depth : .143+.169*lateral;
  const edge = Math.abs(d)/width + .055*Math.sin(39*y+20*x)+.04*Math.sin(61*x);
  const anterior = (1-MathUtils.smoothstep(edge,.57,1.1))*MathUtils.smoothstep(z,.015,.21);
  const apex = MathUtils.smoothstep(depth,.85,1.045)*MathUtils.smoothstep(z,-.14,.02);
  return Math.max(anterior,apex)*MathUtils.smoothstep(depth,.047,.259);
}

// One rest-space displacement field for myocardium, epicardial arteries and
// tracer centres. Fix the great vessels and keep the cutaway target stable.
function displacement(p: Vector3, damage: number) {
  const strength = (1-MathUtils.smoothstep(p.y,-.44,.42))*(1-.9*damage*territory(p));
  const x = p.x-(.075-.211*p.y);
  return new Vector3(-.118*x-.044*p.z, -.074*p.y, -.12*p.z+.044*x).multiplyScalar(strength);
}
function attachMotion(g: BufferGeometry) {
  const position = g.getAttribute('position');
  const p = new Vector3(), perfusion = [];
  const moving = [[],[]] as number[][];
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i);
    perfusion.push(territory(p));
    for(const injury of [0,1]) moving[injury].push(...displacement(p,injury).toArray());
  }
  g.setAttribute('ischemicWeight',new Float32BufferAttribute(perfusion,1));
  g.morphTargetsRelative = true;
  g.morphAttributes.position = moving.map(points=>new Float32BufferAttribute(points,3));
  const normals = g.getAttribute('normal');
  g.morphAttributes.normal = moving.map(points=>{
    const shape = new BufferGeometry();
    shape.setIndex(g.index);
    shape.setAttribute('position',new Float32BufferAttribute(points.map((v,k)=>v+position.array[k]),3));
    shape.computeVertexNormals();
    const delta = Array.from(shape.getAttribute('normal').array,(v,k)=>v-normals.array[k]);
    shape.dispose();
    return new Float32BufferAttribute(delta,3);
  });
}
const base = buildHeartBase(true);
// Blend the proximal pulmonary trunk into the right ventricular outflow
// tract. Its distal arch and bifurcation match the shared thoracic model.
base[8].geometry.dispose();
base[8].geometry = makeVessel([
  [-.103,.183,.169],[-.063,.333,.285],[.005,.526,.364],[.027,.644,.372],
  [.192,.87,.28],[.438,1.012,.12],[.704,.981,-.085],[.857,.951,-.208],
], [.179,.197,.182,.154,.133,.116],56,22,true);
attachMotion(base[0].geometry);
trees.forEach(vessel=>attachMotion(vessel.geometry));
const baseNames = ['Myocardium','Atrium dextrum','Auricula dextra','Atrium sinistrum','Auricula sinistra',
  'Aorta','Vena cava superior','Vena cava inferior','Truncus pulmonalis','Arteria pulmonalis dextra',
  'Truncus brachiocephalicus','Arteria carotis communis sinistra','Arteria subclavia sinistra'];
const largeColors = ['#61798a','#677f93','#7b99a5','#746f93','#9190ab','#7795a0','#5e7192',
  '#687e92','#6d8ea6','#6d8da5','#7795a0','#7795a0','#7795a0'];

const elevation = new Vector3(0, 0, 1);
const travelAxis = new Vector3(0, 1, 0);
const tracerCount = trees.reduce((sum, vessel) => sum + vessel.traces, 0);

function Flow({ beat, obstruction, contraction, injury }: { beat: number; obstruction: number; contraction: number; injury: number }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const particle = new Object3D();
    const tangent = new Vector3();
    let instance = 0;
    for (const { curve, traces, radii, supply } of trees) {
      for (let i = 0; i < traces; i++) {
        // Integer spacings keep the motion continuous across cardiac cycle wraps.
        const u = ((i + beat * 2 + .31) / traces) % 1;
        curve.getPointAt(u, particle.position);
        curve.getTangentAt(u, tangent);
        const position = u*(radii.length-1), k = Math.floor(position);
        const radius = MathUtils.lerp(radii[k],radii[k+1],position-k);
        particle.position.addScaledVector(displacement(particle.position,injury),contraction);
        particle.position.addScaledVector(elevation, radius*.94);
        particle.quaternion.setFromUnitVectors(travelAxis, tangent);
        const size = supply === 'distal' ? 1 - obstruction : 1;
        const width = radius * .43 + .002;
        particle.scale.set(width * size, (width * 2.3) * size, width * size);
        particle.updateMatrix();
        ref.current.setMatrixAt(instance++, particle.matrix);
      }
    }
    ref.current.instanceMatrix.needsUpdate = true;
  }, [beat, obstruction, contraction, injury]);
  return <instancedMesh ref={ref} args={[undefined, undefined, tracerCount]} frustumCulled={false} name="Akım izleri">
    <sphereGeometry args={[1, 7, 5]}/><meshBasicMaterial color="#fff1bc" toneMapped={false}/>
  </instancedMesh>;
}

// The injury field lives on the ventricular surface. The same field modulates
// fibre relief, colour and radial shortening, so it follows the moving wall.
function Myocardium({ damage, weights }: {damage: number; weights: number[]}) {
  const uniforms = useMemo(() => ({uDamage: {value: 0}}), []);
  useLayoutEffect(() => { uniforms.uDamage.value = damage; }, [uniforms, damage]);
  const customize = useMemo((): MeshStandardMaterial['onBeforeCompile'] => shader => {
    Object.assign(shader.uniforms, uniforms);
    const header = 'varying vec3 vTissuePoint; varying float vWeight; uniform float uDamage;\n';
    shader.vertexShader = header + 'attribute float ischemicWeight;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vTissuePoint=position;
      vWeight=ischemicWeight;
    `);
    shader.fragmentShader = header + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 p=vTissuePoint;
      float wave = p.y*158. + p.x*65. + p.z*94. + 15.*sin(p.x*3. + 1.8*p.y);
      float threads = sin(wave + 1.6*sin(p.y*27.+p.x*18.))*sin(p.x*45.-p.z*19.);
      float fascicles = .5+.5*sin(wave*.34 + 4.*sin(p.x*4.+p.y*6.));
      float grain = sin(p.y*277.+p.x*73.)*sin(p.x*241.-p.z*167.);
      float damage = vWeight*uDamage;
      vec3 living=mix(vec3(.161,.049,.044),vec3(.239,.077,.065),.25+.5*fascicles+.31*threads);
      vec3 injured=mix(vec3(.103,.063,.116),vec3(.48,.344,.302),.48+.20*grain+.1*threads+.12*fascicles);
      float groove=.225-.24*p.y+.035*sin(6.*p.y);
      float fat=(1.-smoothstep(.034,.084,abs(p.x-groove)+.01*grain))
        * smoothstep(.10,.3,p.z) * (1.-smoothstep(.24,.47,p.y));
      diffuseColor.rgb = mix(mix(living,injured,damage),vec3(.59,.323,.139),fat*.61) * (.94+.11*grain);
    `);
  }, [uniforms]);
  return <mesh name="Myocardium" geometry={base[0].geometry} morphTargetInfluences={weights}>
    <meshStandardMaterial onBeforeCompile={customize} roughness={.72} metalness={.04} side={DoubleSide}/>
  </mesh>;
}

export interface HeartProps { diseased: boolean; phase: number; beat: number; }
export function Heart({ diseased, phase, beat }: HeartProps) {
  const obstruction = diseased ? MathUtils.smoothstep(phase,.38,.56) : 0;
  const injury = diseased ? MathUtils.smoothstep(phase,.77,.94) : 0;
  const contraction = Math.max(0,Math.sin(Math.PI*beat*2))**2;
  const weights = [contraction*(1-injury), contraction*injury];
  const moved = (point: Point) => {
    const p = new Vector3(...point);
    return p.addScaledVector(displacement(p,injury),contraction);
  };
  const discolor = new Color('#62536c');
  return <group name="Cor">
    <Myocardium damage={injury} weights={weights}/>
    {base.slice(1).map(({geometry}, i) => <mesh key={baseNames[i+1]} name={baseNames[i+1]} geometry={geometry}>
      <meshStandardMaterial color={largeColors[i+1]} roughness={.43} metalness={.16} side={DoubleSide}/>
    </mesh>)}
    {trees.map(branch => <mesh key={branch.name} name={branch.name} geometry={branch.geometry} morphTargetInfluences={weights}>
      <meshStandardMaterial color={new Color('#e77d5c').lerp(discolor, branch.supply === 'distal' ? obstruction * .92 : 0)} metalness={.16} roughness={.38}/>
    </mesh>)}
    {diseased && <group position={moved(lesionTarget)} name="Laesio coronaria">
      <mesh position={[-.016,0,.023]} scale={[.025,.061,.019]} name="Plaque"><sphereGeometry args={[1,16,10]}/><meshStandardMaterial color="#e3b68b" roughness={.65}/></mesh>
      {obstruction > 0 && <mesh position={[.002,0,.026]} scale={[.033*obstruction,.045*obstruction,.029*obstruction]} name="Thrombus">
        <icosahedronGeometry args={[1,1]}/><meshStandardMaterial color="#cb668a" roughness={.85}/>
      </mesh>}
    </group>}
    <Flow beat={beat} obstruction={obstruction} contraction={contraction} injury={injury}/>
    {Object.entries(heartAnchors).map(([name,position]) => <object3D key={name} name={`anchor.${name}`} position={moved(position)}/>)}
  </group>;
}
export default Heart;
