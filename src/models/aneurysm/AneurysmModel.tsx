import { useEffect, useMemo } from 'react';
import { DoubleSide } from 'three';
import { ANEURYSM_ANCHORS, kidneyGeometry, pulseAt, radiusAt, sectionY, vascularWall, wallAt } from './geometry';
export { ANEURYSM_ANCHORS, ANEURYSM_TARGET, sectionY, radiusAt, pulseAt } from './geometry';

export interface AneurysmModelProps {
  variant:'healthy'|'diseased';
  phase:number;
  level:number;
  growth?:number;
  transverse?:boolean;
  flow?:boolean;
}

function Kidneys() {
  const shapes=useMemo(()=>[-1,1].map(kidneyGeometry),[]);
  useEffect(()=>()=>shapes.forEach(g=>g.dispose()),[shapes]);
  return <group name="renes">{shapes.map((g,i)=>
    <mesh key={i} geometry={g} name={i===0?'ren-dexter':'ren-sinister'}>
      <meshStandardMaterial vertexColors side={DoubleSide} roughness={.67}/>
    </mesh>)}</group>;
}

function Section({outer,wall}:{outer:number;wall:number}){
  const inner=outer-wall;
  return <group name="sectio-transversalis">
    <mesh><ringGeometry args={[inner,outer,96]}/><meshStandardMaterial color="#95c9bc" roughness={.58} side={DoubleSide}/></mesh>
    <mesh position-z={.001}><ringGeometry args={[outer-.008,outer,96]}/><meshBasicMaterial color="#b6e6cb" side={DoubleSide}/></mesh>
    <mesh position-z={.001}><ringGeometry args={[inner,inner+.008,96]}/><meshBasicMaterial color="#609da6" side={DoubleSide}/></mesh>
    <mesh position-z={-.016}><circleGeometry args={[inner,96]}/><meshBasicMaterial color="#102b3a" side={DoubleSide}/></mesh>
  </group>;
}

function Longitudinal({phase,level,growth,flow}:{phase:number;level:number;growth:number;flow:boolean}){
  const walls=useMemo(vascularWall,[]);
  useEffect(()=>()=>walls.forEach(g=>g.dispose()),[walls]);
  const y=sectionY(level), p=pulseAt(phase), r=radiusAt(y,growth,phase);
  return <group name="aorta-abdominalis-et-rami">
    <Kidneys/>
    <group scale={[p,1,p]}>
      {walls.map((g,i)=><mesh key={i} geometry={g} name={i?'paries-internus':'paries-externus'} morphTargetInfluences={[growth]}>
        <meshStandardMaterial vertexColors roughness={.42} metalness={.1} side={DoubleSide}/>
      </mesh>)}
      <mesh rotation-x={-Math.PI/2} position-y={2.67}>
        <ringGeometry args={[radiusAt(2.67,0,0)-wallAt(2.67,0),radiusAt(2.67,0,0),72]}/><meshStandardMaterial color="#9ebfad" side={DoubleSide}/>
      </mesh>
      {[-1,1].map(s=><mesh key={s} position={[s*.768,-2.67,.12]} rotation-x={Math.PI/2}>
        <ringGeometry args={[.105,.135,72]}/><meshStandardMaterial color="#9ebfad" side={DoubleSide}/>
      </mesh>)}
    </group>
    <group name="planum-sectionis" position-y={y} rotation-x={Math.PI/2}>
      <mesh><ringGeometry args={[r+.004,r+.046,96]}/><meshBasicMaterial color="#a9ead9" side={DoubleSide}/></mesh>
      <mesh><torusGeometry args={[r+.007,.012,8,96]}/><meshBasicMaterial color="#d5f6df"/></mesh>
    </group>
    {flow && <group name="fluxus-aortae">
      {Array.from({length:8},(_,i)=>{
        const t=(phase+i/8)%1, h=2.45-4*t;
        return <mesh key={i} position={[.045*Math.sin(i*2.4),h,0]} rotation-z={Math.PI} renderOrder={4}>
          <coneGeometry args={[.026,.105,8]}/><meshBasicMaterial color="#bbe4db" depthTest={false} depthWrite={false}/>
        </mesh>;
      })}
    </group>}
    {ANEURYSM_ANCHORS.map(a=><group key={a.id} name={a.id} position={a.position}/>)}
  </group>;
}

/** Local units are schematic. Level runs from the proximal neck to the distal neck. */
export function AneurysmModel({variant,phase,level,growth=1,transverse=false,flow=false}:AneurysmModelProps) {
  const extent=variant==='healthy'?0:Math.max(0,Math.min(1,growth));
  const y=sectionY(level);
  return transverse
    ? <Section outer={radiusAt(y,extent,phase)} wall={wallAt(y,extent)*pulseAt(phase)}/>
    : <Longitudinal phase={phase} level={level} growth={extent} flow={flow}/>;
}
export default AneurysmModel;
