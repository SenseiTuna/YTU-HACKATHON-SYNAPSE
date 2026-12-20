import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferGeometry, CatmullRomCurve3, DoubleSide, Group, Mesh, TubeGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LOOP_SECONDS, rhythmFrame } from './rhythm';
import {
  chamberParts, leaflets, trabeculae, tube, valveSupports, type Point,
} from './heartSection';

export const cameraTarget: Point = [0, 0, 0];
const sinusNode: Point = [-.79, .855, .17];
const avNode: Point = [-.095, .235, .20];
export const anchors: { id:string; label:string; position:Point }[] = [
  {id:'atrium-dextrum',label:'Atrium dextrum (sağ kulakçık)',position:[-.56,.59,.05]},
  {id:'atrium-sinistrum',label:'Atrium sinistrum (sol kulakçık)',position:[.48,.60,.01]},
  {id:'nodus-sinuatrialis',label:'Nodus sinuatrialis (sinüs düğümü)',position:sinusNode},
  {id:'nodus-atrioventricularis',label:'Nodus atrioventricularis (atriyoventriküler düğüm)',position:avNode},
];
export interface ArrhythmiaModelProps {
  variant:'healthy'|'affected';
  time:{current:number};
  electrical:boolean;
}
type Frame = ReturnType<typeof rhythmFrame>;

function joined(parts:BufferGeometry[]) {
  const geometry=mergeGeometries(parts);
  geometry.morphTargetsRelative = parts[0].morphTargetsRelative;
  parts.forEach(part=>part.dispose());
  return geometry;
}
const anatomy = (['right','left'] as const).map(side=>{
  const {ring,pillars,cords}=valveSupports(side);
  return {
  side,
  atrium:chamberParts(side,true),
  ventricle:chamberParts(side,false),
  leaflets:leaflets(side),
  ridges:joined([...trabeculae(side), ...pillars]),
  cords:joined(cords),
  ring,
  };
});

// Vessel lumens are open at their resection planes. The cut edge and inner
// lining remain visible when the observer rotates the anterior section.
const vessels: {name:string; color:string; points:Point[]; radius:number}[] = [
  {name:'vena-cava-superior',color:'#538c9d',points:[[-.60,.79,-.40],[-.71,.92,-.25],[-.73,1.19,-.18],[-.77,1.36,-.14]],radius:.136},
  {name:'vena-cava-inferior',color:'#467989',points:[[-.72,.39,-.24],[-.91,.15,-.35],[-.98,-.09,-.37],[-1.00,-.23,-.31]],radius:.124},
  // Keep the root on the ventricular side of the basal septum. Its proximal
  // wall previously protruded through the exposed left atrial endocardium.
  {name:'arcus-aortae',color:'#8c80ac',points:[[.146,.065,-.291],[.065,.365,-.42],[.01,.63,-.45],[-.17,.98,-.41],[-.08,1.26,-.44],[.18,1.36,-.51],[.43,1.26,-.54],[.50,.98,-.56],[.51,.74,-.57]],radius:.151},
  {name:'truncus-brachiocephalicus',color:'#8c80ac',points:[[-.10,1.23,-.47],[-.16,1.38,-.45],[-.23,1.49,-.41]],radius:.067},
  {name:'arteria-carotis-communis-sinistra',color:'#8c80ac',points:[[.085,1.33,-.50],[.065,1.44,-.49],[.078,1.54,-.47]],radius:.047},
  {name:'arteria-subclavia-sinistra',color:'#8c80ac',points:[[.26,1.31,-.53],[.31,1.42,-.55],[.39,1.50,-.51]],radius:.051},
  {name:'truncus-pulmonalis',color:'#599e9b',points:[[-.43,.04,-.48],[-.29,.53,-.49],[.02,.94,-.30],[.26,1.075,-.27],[.48,1.09,-.36]],radius:.13},
  {name:'arteria-pulmonalis-sinistra',color:'#599e9b',points:[[.28,1.073,-.29],[.56,1.07,-.36],[.83,1.12,-.37]],radius:.099},
  {name:'arteria-pulmonalis-dextra',color:'#528889',points:[[.30,1.07,-.34],[-.03,1.06,-.60],[-.46,1.02,-.58],[-.65,1.03,-.56]],radius:.084},
  {name:'venae-pulmonales-sinistrae-superior',color:'#7f749e',points:[[.58,.64,-.32],[.76,.75,-.28],[.98,.81,-.19]],radius:.080},
  {name:'venae-pulmonales-sinistrae-inferior',color:'#7f749e',points:[[.63,.45,-.31],[.84,.48,-.28],[1.02,.54,-.20]],radius:.073},
];
const vesselMeshes=vessels.map(v=>{
  const wall=tube(v.points,v.radius,26,18);
  const lining=tube(v.points,v.radius*.76,26,18);
  const end=new Vector3(...v.points.at(-1)!);
  const direction=end.clone().sub(new Vector3(...v.points.at(-2)!)).normalize();
  return {...v,wall,lining,end,direction};
});
function GreatVessels() {
  return <group name="vasa-cordis">{vesselMeshes.map(v=><group name={v.name} key={v.name}>
    <mesh geometry={v.wall}><meshStandardMaterial color={v.color} roughness={.48} metalness={.16} side={DoubleSide}/></mesh>
    <mesh geometry={v.lining}><meshStandardMaterial color="#263746" roughness={.82} side={DoubleSide}/></mesh>
    <mesh position={v.end} onUpdate={m=>m.quaternion.setFromUnitVectors(new Vector3(0,0,1),v.direction)}>
      <ringGeometry args={[v.radius*.76,v.radius,20]}/><meshStandardMaterial color={v.color} roughness={.46} side={DoubleSide}/>
    </mesh>
  </group>)}</group>;
}

const chamberNames={right:['atrium-dextrum','ventriculus-dexter','valva-tricuspidalis'],left:['atrium-sinistrum','ventriculus-sinister','valva-mitralis']};
function Myocardium() {
  return <group name="myocardium">{anatomy.map(({side,atrium,ventricle,leaflets: cusps,ridges,ring,cords})=>
    <group key={side}>
      {[atrium,ventricle].map((pieces,i)=><group key={i} name={chamberNames[side][i]}>
        {pieces.map(({geometry,layer},k)=><mesh key={k} geometry={geometry}>
          <meshStandardMaterial side={DoubleSide} vertexColors roughness={layer==='outer'?.39:.68} metalness={layer==='outer'?.20:.036}/>
        </mesh>)}
      </group>)}
      <group name={chamberNames[side][2]}>
        <mesh geometry={ring}><meshStandardMaterial color={side==='right'?'#7fa8a8':'#ac99bb'} roughness={.63}/></mesh>
        {cusps.map((geometry,i)=><mesh key={i} geometry={geometry}><meshStandardMaterial vertexColors side={DoubleSide} roughness={.48}/></mesh>)}
        <mesh name={'chordae-tendineae-'+side} geometry={cords}><meshStandardMaterial color="#b2b2c1" roughness={.74}/></mesh>
      </group>
      <mesh name={'trabeculae-carneae-'+side} geometry={ridges}><meshStandardMaterial color={side==='right'?'#35616a':'#5b5079'} roughness={.73}/></mesh>
    </group>
  )}</group>;
}

const sinusal:Point[][]=[
  [sinusNode,[-.82,.72,.18],[-.77,.50,.16],[-.55,.34,.03],[-.30,.29,.06],avNode],
  [sinusNode,[-.55,.91,.15],[-.24,.84,.13],[.03,.79,.09],[.32,.84,.11],[.65,.79,.14],[.81,.59,.15],[.78,.38,.14]],
];
const localWaves:Point[][]=[
  [[-.66,.85,.17],[-.83,.73,.17],[-.80,.53,.16],[-.58,.37,.085],[-.33,.28,.11],avNode],
  [[.83,.56,.17],[.72,.77,.16],[.41,.855,.14],[.15,.75,.06],[-.012,.56,.13],avNode],
  [[-.14,.53,.15],[-.25,.73,.05],[-.52,.88,.16],[-.73,.81,.17],[-.86,.63,.17]],
  [[.16,.76,.14],[.34,.81,.13],[.66,.73,.12],[.81,.52,.18],[.72,.35,.16],[.57,.29,.06]],
];
const distal:Point[][]=[
  [avNode,[-.018,.10,.23],[.04,-.20,.22],[.13,-.56,.22],[.24,-.86,.18],[.32,-1.03,.12]],
  [[.26,-.90,.16],[.03,-.89,.09],[-.29,-.65,.07],[-.56,-.38,.09],[-.72,-.14,.15]],
  [[.29,-.92,.17],[.47,-1.09,.12],[.66,-.85,.11],[.79,-.55,.13],[.84,-.25,.15]],
];

const segments=52, sides=6;
interface WaveProps {
  path:Point[]; color:string; progress:(frame:Frame)=>number;
  frame:{current:Frame}; width?:number;
}
function Wave({path,color,progress,frame,width=.021}:WaveProps) {
  const head=useRef<Mesh>(null);
  const curve=useMemo(()=>new CatmullRomCurve3(path.map(p=>new Vector3(...p))),[path]);
  const geometry=useMemo(()=>new TubeGeometry(curve,segments,width,sides,false),[curve,width]);
  useFrame(()=>{
    const p=progress(frame.current), active=p>=0&&p<=1;
    if(head.current) {
      head.current.visible=active;
      if(active) curve.getPointAt(Math.min(.99999,p),head.current.position);
    }
    const from=Math.max(0,Math.floor((p-.29)*segments)), end=Math.min(segments,Math.ceil(p*segments));
    geometry.setDrawRange(active?from*sides*6:0,active?Math.max(0,end-from)*sides*6:0);
  });
  return <group><mesh geometry={geometry}><meshBasicMaterial color={color} toneMapped={false}/></mesh>
    <mesh ref={head}><sphereGeometry args={[width*1.6,10,8]}/><meshBasicMaterial color="#f4ffe5" toneMapped={false}/></mesh>
  </group>;
}
function Electrical({frame,variant}: {frame:{current:Frame};variant:ArrhythmiaModelProps['variant']}) {
  const color=variant==='healthy'?'#b9ffc9':'#edb8ff';
  return <group name="systema-conducens-cordis">
    {[sinusNode,avNode].map((p,i)=><mesh key={i} name={anchors[i+2].id} position={p} scale={[1.05,1.2,.62]}>
      <sphereGeometry args={[i===0?.043:.047,16,12]}/><meshStandardMaterial color={i===0?'#a8cbac':'#d8da94'} emissive={i===0?'#526b52':'#686c3e'} emissiveIntensity={.55}/>
    </mesh>)}
    {variant==='healthy'?sinusal.map((p,i)=><Wave key={i} path={p} color={color} frame={frame} progress={f=>f.sinus}/>):
      localWaves.map((p,i)=><Wave key={i} path={p} color={color} frame={frame} progress={f=>f.atrialWaves.find(w=>w.lane===i)?.progress??-1}/>)}
    {distal.map((p,i)=><Wave key={i} path={p} width={.022} color="#c2ff9e" frame={frame}
      progress={f=> f.conducted<0 ? -1 : i===0 ? f.conducted/.68 : (f.conducted-.59)/.41}/>)}
  </group>;
}

function FillingTraces({frame}:{frame:{current:Frame}}) {
  const root=useRef<Group>(null);
  useFrame(()=>{
    const {filling,ventricular,conducted}=frame.current;
    root.current?.children.forEach((m,i)=>{
      const s=i<3?-1:1;
      const u=filling*1.6-(i%3)*.19;
      // Suppress the decreasing volume coordinate at onset of systole.
      m.visible=u>=0 && u<=1 && conducted<0 && ventricular<.11 && filling>.025;
      if(!m.visible) return;
      const x= s<0 ? -.47+u*.22 : .38+u*.11;
      m.position.set(x+.017*(i%3),.44-u*(s<0?.95:1.21),-.045+.018*Math.sin(u*Math.PI));
      m.scale.set(.010,.022+.012*Math.sin(u*Math.PI),.012);
    });
  });
  return <group ref={root} name="remplissage-passif">{Array.from({length:6},(_,i)=><mesh key={i}><sphereGeometry args={[1,8,6]}/><meshBasicMaterial color="#86c4ca" toneMapped={false}/></mesh>)}</group>;
}
export function ArrhythmiaModel({variant,time,electrical}:ArrhythmiaModelProps) {
  const tissue = useRef<Group>(null);
  const meshes=useRef<Mesh[]>([]);
  const frame=useRef(rhythmFrame(variant,time.current));
  useLayoutEffect(()=>{
    const all:Mesh[]=[];
    tissue.current?.traverse(obj=>{
      if (!(obj instanceof Mesh) || !obj.geometry.morphAttributes.position) return;
      // R3F assigns geometry after Mesh construction. Initialise its seven weights.
      obj.updateMorphTargets();
      all.push(obj);
    });
    meshes.current=all;
  },[]);
  useFrame(()=>{
    const t=time.current;
    const state=frame.current=rhythmFrame(variant,t);
    const affected=variant==='affected';
    const weights=[state.ventricular,(1-state.filling)*(1-state.ventricular),state.atrial,
      affected?Math.cos(2*Math.PI*21*t/LOOP_SECONDS):0,affected?Math.sin(2*Math.PI*21*t/LOOP_SECONDS):0,
      affected?Math.cos(2*Math.PI*29*t/LOOP_SECONDS):0,affected?Math.sin(2*Math.PI*29*t/LOOP_SECONDS):0];
    for(const m of meshes.current) for(let k=0;k<weights.length;k++) m.morphTargetInfluences![k]=weights[k];
  },-1);
  return <group name={'arrhythmia-'+variant}>
    <GreatVessels/><group ref={tissue}><Myocardium/></group>
    {electrical&&<><FillingTraces frame={frame}/><Electrical frame={frame} variant={variant}/></>}
  </group>;
}
