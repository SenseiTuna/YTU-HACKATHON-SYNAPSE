import { useMemo, type JSX } from 'react';
import { kidneyScale } from './Kidney';
import {
  BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute,
  Vector3, type MeshStandardMaterialParameters, type MeshStandardMaterial,
} from 'three';

type Point = [number, number, number];
type Profile = [number, number]; // Radius across the coronal plane and in depth.
type SectionShader = Parameters<MeshStandardMaterial['onBeforeCompile']>[0];

// Sweep an elliptical, open-ended lumen. Geometry stays in the same local
// coordinates as the kidney, including after the user rotates the model.
function duct(points: Point[], radii: Profile[], wall = 0) {
  const curve = new CatmullRomCurve3(points.map(p => new Vector3(...p)));
  const rings = (points.length - 1) * 10;
  const sides = 28;
  const vertices: number[] = [], indices: number[] = [];
  const forward = new Vector3(0, 0, 1);
  for (let j = 0; j <= rings; j++) {
    const t = j / rings, center = curve.getPoint(t), tangent = curve.getTangent(t);
    const across = forward.clone().cross(tangent).normalize();
    const depth = tangent.clone().cross(across).normalize();
    const profile = t * (radii.length - 1);
    const k = Math.min(radii.length - 2, Math.floor(profile));
    const f = profile - k;
    const rx = radii[k][0] * (1 - f) + radii[k+1][0] * f - wall;
    const rz = radii[k][1] * (1 - f) + radii[k+1][1] * f - wall;
    for (let i = 0; i <= sides; i++) {
      const a = Math.PI * 2 * i / sides;
      const p = center.clone().addScaledVector(across,rx*Math.cos(a)).addScaledVector(depth,rz*Math.sin(a));
      vertices.push(p.x,p.y,p.z);
      if (i<sides && j<rings) {
        const v = j*(sides+1)+i;
        indices.push(v,v+1,v+sides+2,v,v+sides+2,v+sides+1);
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(vertices,3));
  geo.setIndex(indices); geo.computeVertexNormals();
  return geo;
}

const ureter: Point[] = [[-.22,-1.91,-.19],[-.20,-1.48,-.18],[-.19,-1.07,-.145],
  [-.22,-.68,-.105],[-.20,-.43,-.065],[-.20,-.185,-.010],[-.075,-.12,-.025]];
const pelvis: Point[] = [ureter[6],[.05,-.055,-.04],[.19,-.005,-.052],[.34,.025,-.064],[.46,.013,-.073]];
const forks:Point[]=[[.43,.40,-.065],pelvis[4],[.43,-.37,-.064]];
const majorCalyces: Point[][]=[
  [[.20,.015,-.055],[.31,.16,-.075],[.38,.29,-.069],forks[0]],
  [[.20,-.045,-.06],[.32,-.19,-.073],[.38,-.29,-.070],forks[2]],
];
// Each minor calyx has a flared lip embracing the apex of one pyramid.
const apices:[Point,Point][]=[
  [[.49,.53,-.055],[.70,1.18,-.055]], [[.58,.48,-.060],[1.16,.85,-.060]],
  [[.64,.08,-.080],[1.30,.32,-.080]], [[.64,-.04,-.080],[1.32,-.22,-.080]],
  [[.55,-.49,-.050],[1.11,-.86,-.050]], [[.49,-.55,-.070],[.66,-1.20,-.070]],
];
const papillae=apices.map(([tip,base])=>{
  const direction=new Vector3(...base).sub(new Vector3(...tip)).normalize();
  const point=(d:number)=>new Vector3(...tip).addScaledVector(direction,d).toArray() as Point;
  return {point,geometry:duct([point(-.005),point(.025),point(.08),point(.19)],
    [[.012,.018],[.042,.048],[.070,.074],[.098,.10]])};
});
const ureterProfile: Profile[] = [[.04,.043],[.041,.044],[.043,.044],[.041,.046],[.042,.047],[.041,.047],[.045,.047]];
const pelvisProfile: Profile[] = [[.045,.047],[.073,.063],[.105,.081],[.081,.069],[.048,.05]];
const calyxProfile: Profile[] = [[.075,.062],[.058,.052],[.046,.048],[.044,.047]];
const tract=[
  {name:'Ureter',points:ureter,radii:ureterProfile,internal:false},
  {name:'Pelvis renalis',points:pelvis,radii:pelvisProfile,internal:true},
  ...majorCalyces.map((points,i)=>({name:'Calix renalis '+i,points,radii:calyxProfile,internal:true})),
  ...papillae.map(({point},i)=>({name:'Calix renalis minor '+i,internal:true,
    points:[forks[Math.floor(i/2)],point(-.044),point(.010),point(.063)],
    radii:[[.040,.042],[.035,.040],[.051,.054],[.085,.092]] as Profile[]})),
].map(p=>({...p,outer:duct(p.points,p.radii),inner:duct(p.points,p.radii,.009)}));

// At the left hilum the vein lies anterior to the artery, and the pelvis
// is posterior. Continue both trunks into the sinus wall before sectioning.
const landmarks=[
  {name:'Aorta abdominalis', color:'#76515e', points:[[-.55,-1.43,-.40],[-.57,-.6,-.39],[-.59,.2,-.43],[-.61,1.26,-.44]],radius:.092},
  {name:'Vena cava inferior', color:'#3b5b70', points:[[-.82,-1.43,-.46],[-.83,-.56,-.43],[-.85,.31,-.43],[-.86,1.23,-.45]],radius:.103},
  {name:'Arteria renalis sinistra', color:'#9a6471', points:[[-.60,.20,-.43],[-.41,.24,-.28],[-.18,.245,-.086],[.02,.232,.049],[.32,.217,.066],[.665,.188,.084]],radius:.047},
  {name:'Vena renalis sinistra', color:'#67899f', points:[[-.84,.13,-.40],[-.71,.095,-.24],[-.54,.077,-.16],[-.28,.065,.018],[.022,.047,.173],[.29,.028,.189],[.524,-.008,.184]],radius:.051},
].map(p=>({...p,geometry:duct(p.points as Point[],[[p.radius,p.radius],[p.radius,p.radius]])}));

export interface CollectingProps { diseased:boolean; stage:number; slice:number }

export function Collecting({slice,diseased,stage}:CollectingProps): JSX.Element {
  const uniform = useMemo(()=>({value:slice}),[]);
  uniform.value=slice;
  const scale = useMemo(()=>({value:new Vector3(1,1,1)}),[]);
  scale.value.set(...kidneyScale(diseased,stage));
  const sectionMaterial = useMemo<MeshStandardMaterialParameters>(()=>({side:DoubleSide,roughness:.55}),[]);
  const section = useMemo(()=>(shader:SectionShader)=>{
    shader.uniforms.renalSlice=uniform;
    shader.uniforms.renalScale=scale;
    shader.vertexShader='uniform vec3 renalScale; varying vec3 vRenalLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n transformed *= mix(vec3(1.),renalScale,smoothstep(-.03,.16,position.x)); vRenalLocal=transformed;');
    shader.fragmentShader='uniform float renalSlice; varying vec3 vRenalLocal;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\n if(vRenalLocal.x > -.06 && vRenalLocal.z > renalSlice) discard;');
  },[uniform,scale]);
  // When the moving plane passes behind the hilum, keep only a faint
  // outline of the removed segments. It follows the same scaled geometry
  // and fades into the parenchyma instead of leaving free vessel stumps.
  const context = useMemo(()=>(shader:SectionShader)=>{
    section(shader);
    shader.fragmentShader=shader.fragmentShader.replace(
      'if(vRenalLocal.x > -.06 && vRenalLocal.z > renalSlice) discard;',
      `if(vRenalLocal.x <= -.06 || vRenalLocal.z <= renalSlice) discard;
       float fade = smoothstep(-.06,.055,vRenalLocal.x);
       diffuseColor.a *= mix(1.,.38,fade) * (1.-smoothstep(.47,.78,vRenalLocal.x));`);
  },[section]);
  function removed(geometry:BufferGeometry,color:string) {
    return <mesh geometry={geometry}>
      <meshStandardMaterial color={color} transparent depthWrite={false} roughness={.62} onBeforeCompile={context}/>
    </mesh>;
  }
  return <group name="renal-hilum">
    {landmarks.map(({name,color,geometry})=><mesh name={name} key={name} geometry={geometry}><meshStandardMaterial color={color} side={DoubleSide} roughness={.62} onBeforeCompile={section}/></mesh>)}
    {landmarks.slice(2).map(({name,color,geometry})=><group key={name+'-context'}>{removed(geometry,color)}</group>)}
    {tract.map(({name,internal,outer,inner})=><group key={name} name={name}>
      <mesh geometry={outer}><meshStandardMaterial {...sectionMaterial} {...(internal?{onBeforeCompile:section}:{})} color="#c1a479"/></mesh>
      {internal && removed(outer,'#c1a479')}
      <mesh geometry={inner}><meshStandardMaterial {...sectionMaterial} {...(internal?{onBeforeCompile:section}:{})} color="#f4ddb0"/></mesh>
    </group>)}
    {papillae.map(({geometry},i)=><mesh key={i} geometry={geometry} name={'Papilla renalis '+i}>
      <meshStandardMaterial {...sectionMaterial} onBeforeCompile={section} color="#ad8c9a"/>
    </mesh>)}
    <object3D name="pelvis" position={[.19*scale.value.x,-.005*scale.value.y,.028*scale.value.z]}/>
  </group>;
}
