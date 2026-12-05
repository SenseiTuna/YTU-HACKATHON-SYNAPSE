import { useMemo } from 'react';
import { Color, Quaternion, Vector3 } from 'three';
import { ease, mix, curve, surface, tau, Tissue, Tube, type Point } from './geometry';
import { stretchAt } from './ColonSection';

const cortexColor=new Color('#847c9b'), grooveColor=new Color('#4a506b');
const brainCenter:Point=[.38,.95,-.065];
function sulcus(u:number,v:number) {
  const longitude=(u-.5)*Math.PI, latitude=(v-.5)*Math.PI;
  const field=longitude*9.4+2.3*Math.sin(latitude*5.1+Math.sin(2.7*longitude))
    +.72*Math.cos(3.6*longitude-2.3*latitude);
  return Math.exp(-((Math.cos(field)-.11)**2)/.068);
}
function cortexPoint(side:number,u:number,v:number): Point {
  // Each hemisphere is half of one shared ellipsoid. The opposed medial
  // faces leave only the longitudinal fissure instead of two separate lobes.
  const a=(u-.5)*Math.PI, latitude=(v-.5)*Math.PI;
  const c=Math.cos(latitude), h=Math.sin(latitude), g=sulcus(u,v);
  const relief=(1-.052*g);
  const breadth=.335*(1+.078*h-.057*Math.max(0,-h));
  const lateral=c*Math.cos(a);
  const sylvian=.014*Math.exp(-((h+.29-.14*lateral)**2)/.019)*lateral;
  return [brainCenter[0]+side*(.004+(breadth*relief-sylvian)*lateral),
    brainCenter[1]+.219*h*relief-.021*lateral*Math.max(0,-h),
    brainCenter[2]+.211*c*Math.sin(a)*relief+.022*h];
}
const stemPath=curve([[.40,.29,-.13],[.413,.49,-.11],[.403,.61,-.088],[.387,.704,-.062],[.381,.80,-.075],[.38,.87,-.076]]);
const cord:Point[]=[[.40,-.79,-.14],[.416,-.56,-.12],[.415,-.30,-.12],[.404,.07,-.13],[.405,.36,-.13]];
const spineRoot:Point[]=[[.22,-.45,-.02],[.29,-.40,-.04],[.36,-.34,-.05],[.415,-.32,-.065]];
const terminals:Point[]=[[.29,.98,.113],[.48,1.035,.098],[.55,.91,.106]];
function CentralNervousSystem() {
  const hemispheres=useMemo(()=>[-1,1].map(side=>surface(88,52,(u,v)=>cortexPoint(side,u,v),
    (u,v)=>cortexColor.clone().lerp(grooveColor,.64*sulcus(u,v)))),[]);
  const stem=useMemo(()=>surface(40,28,(u,v)=>{
    const p=stemPath.getPointAt(v);
    const radius=.046+.064*Math.exp(-((v-.64)**2)/.031)+.021*ease((v-.22)/.4);
    return [p.x+radius*Math.cos(u*tau),p.y,p.z+radius*.84*Math.sin(u*tau)];
  },()=>new Color('#7c8799')),[]);
  const cerebellum=useMemo(()=>surface(54,28,(u,v)=>{
    const a=u*tau,b=(v-.5)*Math.PI,c=Math.cos(b);
    const ridge=1+.035*Math.cos(b*29);
    return [.38+.188*ridge*c*Math.cos(a),.793+.085*Math.sin(b),-.121+.124*ridge*c*Math.sin(a)];
  },(_u,v)=>new Color('#766c86').multiplyScalar(.85+.13*Math.sin(v*58)**2)),[]);
  return <group name="conceptual-central-relay">
    <Tube path={cord} radius={.050} color="#708395" segments={28}/>
    <Tissue geometry={cerebellum}/>
    <Tissue geometry={stem}/>    <Tube path={spineRoot} radius={.017} color="#9b93a7" segments={16}/>
    <mesh position={[.225,-.45,-.02]} rotation={[0,0,-.35]} scale={[.051,.025,.028]}>
      <sphereGeometry args={[1,18,12]}/><meshStandardMaterial color="#939ba8"/>
    </mesh>
    {hemispheres.map((g,i)=><Tissue key={i} geometry={g}/>)}
  </group>;
}

const terminalCurves=terminals.map((p,i)=>{
  const spread=(i-1)*.040;
  return curve([[-.078,-.28,.053],[.025,-.31+spread,.052],[.115,-.41+spread,.035],[.22,-.445+spread*.26,.015],
    [.32,-.379+spread*.5,.023],[.406+spread,-.30,-.037],[.414+spread,-.06,-.04],[.405+spread,.31,-.048],
    [.405+spread,.62,-.004],[.382+spread,.78,.022],[p[0],.85,.070],p]);
});
const fiberPoints=terminalCurves.map(c=>c.getPoints(78).map(p=>p.toArray() as Point));
const neuronBranches:Point[][]=[
  [[-.074,-.28,.053],[-.103,-.19,.055],[-.115,-.12,.041],[-.099,-.063,.029]],
  [[-.103,-.19,.055],[-.143,-.156,.061],[-.147,-.11,.053]],
  [[-.074,-.28,.053],[-.106,-.36,.058],[-.106,-.405,.041],[-.126,-.462,.021]],
  [[-.105,-.36,.058],[-.14,-.392,.052],[-.153,-.416,.035]],
  [[-.074,-.28,.053],[-.138,-.267,.068],[-.163,-.30,.045]],
];
const axisY=new Vector3(0,1,0);
function Impulse({ fiber, phase, active }: { fiber:number; phase:number; active:boolean }) {
  const path=terminalCurves[fiber];
  const delay=.225+.052*fiber;
  const t=ease((phase-delay)/.53);
  const response=active?ease((phase-delay-.41)/.17):0;
  const terminal=terminals[fiber];
  return <group name={'afferent-fiber-'+fiber}>
    <Tube path={fiberPoints[fiber]} radius={.009} color={response>.05?'#76ac9e':'#708397'}/>
    {active && phase>delay && t<1 && Array.from({length:6},(_,i)=>{
      const k=Math.max(0,t-i*.024), position=path.getPointAt(k);
      const direction=path.getTangentAt(k);
      return <mesh key={i} position={position} quaternion={new Quaternion().setFromUnitVectors(axisY,direction)}>
        {i===0?<coneGeometry args={[.026,.075,10]}/>:<sphereGeometry args={[.020*(1-i*.085),9,6]}/>}
        <meshBasicMaterial color={i===0?'#d0ffe0':'#86dfbd'}/>
      </mesh>;
    })}
    <mesh position={terminal} scale={.016+.023*response}>
      <sphereGeometry args={[1,16,10]}/><meshBasicMaterial color={response>.02?'#bafaaf':'#85929d'}/>
    </mesh>
    {response>.001 && <mesh position={terminal} scale={.053+.024*response}>
      <sphereGeometry args={[1,14,10]}/><meshBasicMaterial color="#a7edba" opacity={response*.21} transparent depthWrite={false}/>
    </mesh>}
  </group>;
}
export function SensoryRoute({phase,affected}: {phase:number;affected:boolean}) {
  const shift=.055*stretchAt(phase);
  // The readout is a model of afferent recruitment at equal local stretch.
  // The gross spinal and cerebral forms mark scale changes along this schematic route.
  return <group name="wall-to-central-sensory-path">
    <CentralNervousSystem/>
    <group name="plexus-entericus" position={[shift,0,0]}>
      {neuronBranches.map((p,i)=><Tube key={i} path={p} radius={.008} color="#92b7ae" segments={12}/>)}
      <mesh position={[-.074,-.28,.053]} scale={[.026,.036,.018]}>
        <sphereGeometry args={[1,14,9]}/><meshStandardMaterial color="#a0c8ba"/>
      </mesh>
      <group name="anchor:plexus" position={[-.106,-.36,.058]}/>
    </group>
    <mesh position={[-.074+.5*shift,-.28,.05]} rotation={[0,0,Math.PI/2]}>
      <cylinderGeometry args={[.008,.008,.006+shift,9]}/><meshStandardMaterial color="#91b8ad"/>
    </mesh>
    {terminalCurves.map((_,i)=><Impulse key={i} fiber={i} phase={phase} active={affected || i===0}/>)}
    <group name="anchor:afferent" position={[.31,-.39,.03]}/>
  </group>;
}
