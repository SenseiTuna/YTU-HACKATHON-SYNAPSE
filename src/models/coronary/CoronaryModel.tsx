import { memo, useLayoutEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { Color, DoubleSide, InstancedMesh, MeshStandardMaterial, Object3D, Vector3 } from 'three';
import { cycleDurationMs } from '../../atlas/cardiacCycle';
import {
  circumflex, heart, pathLengths, sampleFlow, sections, tributaries, trunk, coronaryLabels,
} from './coronaryGeometry';
export { coronaryFraming, coronaryLabels } from './coronaryGeometry';

export interface CoronaryModelProps {
  variant: 'healthy' | 'stenosed';
  effort: 'rest' | 'exercise';
  /** Absolute illustrative playback time in seconds. Identical inputs produce identical frames. */
  time: number;
  particles?: boolean;
  /** Crossfade the anterior roof away along the common longitudinal cut. */
  section?: number;
}

const palette = {
  myocardium: '#505681', greatArtery: '#817598', pulmonary: '#536b91',
  vein: '#515478', artery: '#418e82', exterior: '#478b85',
  lumen: '#153e46', cut: '#96cead', deposit: '#dba777',
  core: '#bd7e50', flow: '#dcffad', trail: '#89d896',
};
const tissue = new MeshStandardMaterial({
  color: palette.myocardium, roughness:.65, metalness:.06, side:DoubleSide,
  emissive:'#191b38', emissiveIntensity:.24,
});

// Fine, irregular fibre bundles curve around the same 3-D muscle when orbited.
// This local procedural material has no texture downloads or baked-in labels.
tissue.onBeforeCompile = shader => {
  shader.vertexShader = 'varying vec3 musclePosition;\n'+shader.vertexShader
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n musclePosition=position;');
  shader.fragmentShader = 'varying vec3 musclePosition;\n'+shader.fragmentShader
    .replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 p = musclePosition;
      float angle = atan(p.x-0.16, p.z+0.07);
      float field = p.y + 0.26*angle + 0.15*sin(angle*2.0+p.y*2.4) + 0.046*sin(5.0*p.x-4.0*p.y);
      float wave = field*220.0 + 2.1*sin(field*31.0 + angle*4.0) + 0.8*sin(29.0*p.y);
      float fibre = smoothstep(0.17,0.93,sin(wave)) * (1.0-smoothstep(0.4,3.0,fwidth(wave)));
      float grain = sin(p.x*318.0+p.y*73.0)*sin(p.y*219.0-p.z*117.0);
      float band = sin(field*57.0+angle*3.0)*sin(p.x*12.0-p.y*2.0);
      diffuseColor.rgb *= 0.89 + 0.17*fibre + 0.075*band + 0.026*grain;
    `)
    .replace('#include <opaque_fragment>', `
      float edge = pow(1.0-max(0.0,dot(normalize(normal),normalize(vViewPosition))),3.3);
      outgoingLight += edge*vec3(0.035,0.062,0.105);
      #include <opaque_fragment>
    `);
};
const greatMaterial = [palette.greatArtery,palette.vein,palette.vein,palette.pulmonary,
  palette.pulmonary,palette.greatArtery,palette.greatArtery,palette.greatArtery];
const Organ = memo(function Organ() {
  return <group name="Myocardium">
    {heart.map((part,index) => index === 0 ?
      <mesh key={index} geometry={part.geometry} material={tissue} /> :
      <mesh key={index} geometry={part.geometry}>
        <meshStandardMaterial color={index < 5 ? palette.myocardium : greatMaterial[index-5]}
          side={DoubleSide} roughness={.58} metalness={.08}/>
      </mesh>)}
    <group name="Arteria coronaria sinistra">
      <mesh geometry={trunk}><meshStandardMaterial color={palette.artery} roughness={.42} side={DoubleSide}/></mesh>
      <mesh geometry={circumflex}><meshStandardMaterial color={palette.artery} roughness={.42} side={DoubleSide}/></mesh>
    </group>
    {tributaries.map((geometry,i)=><mesh key={i} geometry={geometry}>
      <meshStandardMaterial color={palette.artery} roughness={.5} side={DoubleSide}/>
    </mesh>)}
    {coronaryLabels.map(anchor=><object3D name={'anchor:'+anchor.id} position={anchor.position} key={anchor.id}/>)}
  </group>;
});
const fixedMaterial = (color:string) => new MeshStandardMaterial({color,roughness:.59,side:DoubleSide,
  emissive:new Color(color),emissiveIntensity:.12});
const arteryWall = fixedMaterial(palette.exterior), lining = fixedMaterial(palette.lumen),
  cutMaterial = fixedMaterial(palette.cut),
  plaqueMaterial = fixedMaterial(palette.deposit), coreMaterial = fixedMaterial(palette.core);
const capMaterial = new MeshStandardMaterial({vertexColors:true, roughness:.54, side:DoubleSide});

const VesselWall = memo(function VesselWall({variant,opening}:{variant:keyof typeof sections;opening:number}) {
  const geo = sections[variant];
  return <group name={variant === 'branch' ? 'Ramus diagonalis' : 'Ramus interventricularis anterior'}>
    {geo.outside.map((g,i)=><mesh key={i} geometry={g} material={arteryWall}/>)}
    {geo.interior.map((g,i)=><mesh key={i} geometry={g} material={lining}/>)}
    {geo.edges.map((g,i)=><mesh key={i} geometry={g} material={cutMaterial}/>)}
    {geo.deposits.map((deposit,i)=><group key={i} name="Plaque">
      <mesh geometry={deposit.cap} material={capMaterial}/>
      <mesh geometry={deposit.face} material={plaqueMaterial}/>
      <mesh geometry={deposit.core} material={coreMaterial}/>
    </group>)}
    {opening < .999 && <mesh geometry={geo.roof}>
      <meshStandardMaterial color={palette.artery} side={DoubleSide} roughness={.43}
        transparent={opening > .001} opacity={1-opening} depthWrite={opening <= .001}/>
    </mesh>}
  </group>;
});

// Sample actual, finite paths once. Do not allocate geometry in the animation loop.
const samples = 300;
const laneOffsets = [-.37,.12,.38,-.16];
function makeTrajectories(narrowed:boolean) {
  return [false,true].map(toBranch => {
    const length = toBranch ? pathLengths.diagonal : pathLengths.main;
    return laneOffsets.map(lane=>Array.from({length:samples+1},(_,i)=>
      sampleFlow(i/samples*length,toBranch,narrowed,lane)));
  });
}
const trajectories = { healthy: makeTrajectories(false), stenosed: makeTrajectories(true) };
const maximumTracers = 64;
const up = new Vector3(0,1,0);
function Tracers({variant,effort,time}:Pick<CoronaryModelProps,'variant'|'effort'|'time'>) {
  const heads = useRef<InstancedMesh>(null), tails = useRef<InstancedMesh>(null);
  const invalidate = useThree(state => state.invalidate);
  useLayoutEffect(()=>{
    if (!heads.current || !tails.current) return;
    const cycle = cycleDurationMs/1000;
    const perCycle = effort === 'rest' ? 8 : variant === 'healthy' ? 24 : 10;
    const period = cycle/perCycle;
    const speed = .33;
    const seconds = Number.isFinite(time) ? time : 0;
    // A monotonic travel clock accelerates in early filling. The modulated
    // component integrates to zero over one atlas cardiac cycle.
    const omega = 2*Math.PI/cycle;
    const now = seconds + .47/omega*(Math.sin(omega*seconds-2*Math.PI*.59)-Math.sin(-2*Math.PI*.59));
    const lastEmission = Math.floor(now/period);
    const pose = new Object3D(), direction = new Vector3(), point = new Vector3();
    let visible = 0;
    for (let i=0; i<maximumTracers; i++) {
      const sequence = lastEmission-i;
      const distance = (now-sequence*period)*speed;
      if (distance > Math.max(pathLengths.main,pathLengths.diagonal)) break;
      const isBranch = Math.abs(sequence%2);
      const length = isBranch ? pathLengths.diagonal : pathLengths.main;
      if (distance >= length) continue;
      const ordinal = ((sequence%perCycle)+perCycle)%perCycle;
      const track = trajectories[variant][isBranch][ordinal%laneOffsets.length];
      const index = distance/length*samples, k = Math.floor(index);
      const a = track[k], b = track[k+1];
      point.lerpVectors(a.point,b.point,index-k);
      direction.subVectors(b.point,a.point).normalize();
      const size = Math.min(.0105,a.radius*.48);
      pose.position.copy(point);
      pose.quaternion.setFromUnitVectors(up,direction);
      pose.scale.set(size,size*1.15,size);
      pose.updateMatrix();
      heads.current.setMatrixAt(visible,pose.matrix);
      pose.position.addScaledVector(direction,-size*1.92);
      pose.scale.set(size*.42,size*1.3,size*.42);
      pose.updateMatrix();
      tails.current.setMatrixAt(visible,pose.matrix);
      visible++;
    }
    for (const mesh of [heads.current,tails.current]) {
      mesh.count = visible;
      mesh.instanceMatrix.needsUpdate = true;
    }
    invalidate();
  },[effort,time,variant,invalidate]);
  return <group name="Antegrade flow">
    <instancedMesh ref={heads} args={[undefined,undefined,maximumTracers]} frustumCulled={false}>
      <sphereGeometry args={[1,9,6]}/><meshBasicMaterial color={palette.flow} toneMapped={false}/>
    </instancedMesh>
    <instancedMesh ref={tails} args={[undefined,undefined,maximumTracers]} frustumCulled={false}>
      <sphereGeometry args={[1,7,5]}/><meshBasicMaterial color={palette.trail} toneMapped={false}/>
    </instancedMesh>
  </group>;
}

export function CoronaryModel({variant,effort,time,particles=true,section=1}:CoronaryModelProps) {
  return <group name={'coronary-'+variant}>
    <Organ/>
    <VesselWall variant={variant} opening={section}/>
    <VesselWall variant="branch" opening={section}/>
    {particles && <Tracers variant={variant} effort={effort} time={time}/>}
  </group>;
}
