import { useMemo } from 'react';
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MathUtils, Vector3, CatmullRomCurve3, TubeGeometry } from 'three';

type Point = [number, number, number];
type Sample = (a: number, b: number) => Point;
const ease = (v: number, a: number, b: number) => MathUtils.smoothstep(v, a, b);
const tau = Math.PI * 2;
const halfLength = 1.35;

function sheet(fn: Sample, cols = 48, rows = 60, color?: (u: number, v: number) => Color) {
  const pos: number[] = [], rgb: number[] = [], idx: number[] = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, v = j / rows;
      pos.push(...fn(u, v));
      if (color) rgb.push(...color(u,v).toArray());
      const k = j * (cols + 1) + i;
      if (i < cols && j < rows) idx.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  if (color) geo.setAttribute('color', new Float32BufferAttribute(rgb,3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// Radius varies with axial position to form a shallow valve sinus.
const radius = (y: number) => .405 + .059 * Math.exp(-((y - .09) ** 2) / .11);
const angle = (y: number) => 1.47 * (1 - ease(Math.abs(y), 1.05, 1.28));
function ring(y: number, a: number, offset: number): Point {
  const r = radius(y) + offset;
  return [r * Math.sin(a), y, r * Math.cos(a)];
}
const layers = [
  { offset: 0, color: '#83c9ca' }, { offset: .013, color: '#b0d9ce' },
  { offset: .026, color: '#73779b' }, { offset: .066, color: '#a1a0be' },
  { offset: .078, color: '#507c88' },
];
const wall = [0, .086].map((offset, i) => sheet((u,v) => {
  const y = (v * 2 - 1) * halfLength, cut = angle(y);
  return ring(y, cut + (tau - 2 * cut) * u, offset);
}, 68, 86, (u,v) => new Color(i ? '#476577' : '#274858').multiplyScalar(1 + .09 * Math.cos(v*80+u*11) * Math.sin(u*22-v*19))));
const margins = layers.flatMap(({offset,color}, i) => [-1,1].flatMap(side => {
  const next = layers[i+1]?.offset ?? .086;
  return [
    {geo:sheet((u,v) => { const y=(v*2-1)*halfLength; return ring(y,side*angle(y),offset+u*(next-offset)); },2,90),color},
    {geo:sheet((u,v) => ring(side*halfLength,u*tau,offset+v*(next-offset)),64,2),color},
  ];
}));

// Two pocket valves open toward the heart. The longitudinal cut removes the
// near commissure to expose the full line between the two free margins.
function leaflet(side: number, aperture: number, u: number, v: number): Point {
  // Section through the central leaflet band; the posterior commissure otherwise projects across the aperture.
  const zFraction = -.52 + .65 * u;
  const chord = Math.sqrt(1 - zFraction*zFraction);
  const baseY = -.42 + .57 * zFraction*zFraction;
  const freeY = .145 + .055 * zFraction*zFraction + .047 * (1-aperture);
  const y = MathUtils.lerp(baseY,freeY,v);
  const z = radius(y) * zFraction;
  const inward = (1 - aperture) * (v * v * (.77 + .23 * v));
  return [side * radius(y) * chord * (1 - inward), y, z];
}

// Morph matching meshes with identical topology so scrubbing stays reversible.
function cuspGeometry(side: number, rim: boolean) {
  const make = (aperture: number) => {
    if (!rim) return sheet((u,v) => leaflet(side,aperture,u,v),42,30);
    const curve = new CatmullRomCurve3(Array.from({length:41}, (_,i) => new Vector3(...leaflet(side,aperture,i/40,1))));
    return new TubeGeometry(curve,48,.0065,8,false);
  };
  const shut = make(0), open = make(1);
  shut.morphAttributes.position = [open.attributes.position];
  shut.morphAttributes.normal = [open.attributes.normal];
  return shut;
}
const cusps = [-1,1].map(side => ({surface:cuspGeometry(side,false),rim:cuspGeometry(side,true)}));
const cells = [
  {x:-.037,z:.008,start:-.95,top:.78,reverse:true},
  {x:.014,z:.034,start:-1.10,top:.60,reverse:true},
  {x:.054,z:-.045,start:-1.24,top:.42,reverse:true},
  {x:-.094,z:-.07,start:-.63,top:.98,reverse:false},
  {x:.082,z:-.02,start:-.54,top:1.10,reverse:false},
];
export function Valve({diseased,phase}: {diseased:boolean;phase:number}) {
  const rise = ease(phase,.13,.50), back = ease(phase,.55,.90);
  const closure = ease(phase,.48,.62);
  const resting = diseased ? .31 : 0;
  const aperture = resting + (.80-resting)*ease(phase,.07,.20)*(1-closure);
  const weights = useMemo(() => [aperture],[aperture]);
  return <group name="superficial-venous-valve-section">
    <object3D name="valvula" position={[0,.17,.07]}/>
    {wall.map((geometry,i) => <mesh key={i} geometry={geometry}><meshStandardMaterial vertexColors side={DoubleSide} roughness={i?.32:.68} metalness={.12}/></mesh>)}
    {margins.map(({geo,color},i) => <mesh key={i} geometry={geo}><meshStandardMaterial color={color} side={DoubleSide} roughness={.48}/></mesh>)}
    {cusps.map(({surface,rim},i) => <group key={i} name={'valve-cusp-'+i}>
      <mesh geometry={surface} morphTargetInfluences={weights}><meshStandardMaterial color="#b3cbc1" side={DoubleSide} roughness={.52} metalness={.08}/></mesh>
      <mesh geometry={rim} morphTargetInfluences={weights}><meshStandardMaterial color="#eef3d5" side={DoubleSide} roughness={.46}/></mesh>
    </group>)}
    {cells.map((cell,i) => {
      const goal = cell.reverse ? diseased ? cell.start : .26 + i*.055 : 1.53+i*.13;
      const y = MathUtils.lerp(cell.start,cell.top,rise) + (goal-cell.top)*back;
      const changing = phase > .15 && phase < .48 || phase > .565 && phase < .885;
      const down = phase>.55 && goal<cell.top;
      const scale = (1-ease(Math.abs(y),1.20,1.34)) * ease(phase,0,.09) * (1-ease(phase,.94,1));
      return <group key={i} name={'tracer-'+i} position={[cell.x,y,cell.z]} scale={scale}>
        <mesh scale={[.85,1.06,.57]}><sphereGeometry args={[i===0?.035:.028,16,12]}/><meshStandardMaterial color={i===0?'#ffd590':'#9cf9de'} emissive={i===0?'#e49a44':'#4aa892'} emissiveIntensity={.30}/></mesh>
        {changing && <mesh position={[0,down?.053:-.053,0]} rotation={[0,0,down?0:Math.PI]}><coneGeometry args={[.014,.078,10]}/><meshBasicMaterial color={i===0?'#e1ad69':'#78b8a9'}/></mesh>}
      </group>;
    })}
  </group>;
}
