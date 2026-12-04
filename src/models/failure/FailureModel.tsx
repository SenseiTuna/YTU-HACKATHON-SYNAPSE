import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { BasalStructures } from './BasalStructures'
import { getFailureCycle } from './timing'
import { buildVentricle, muscleTexture } from './ventricle'

export interface FailureModelProps {
  variant: 'healthy' | 'failure'
  /** A normalized beat, from end-diastole (0) through end-systole (.45) to the next filling endpoint (1). */
  position: number
  particles: boolean
  monochrome: boolean
}
export const failureAnchors = {
  ventriculusSinister: [.20,-.56,.10], myocardium: [-.69,-.89,.14],
  valvaAortae: [-.48,.58,.17], atriumSinistrum: [.38,1.02,-.11],
} as const satisfies Record<string, readonly [number,number,number]>

/** An anterior oblique longitudinal cut. Both variants use identical ED geometry. */
export function FailureModel(props: FailureModelProps) {
  const { position, variant, monochrome } = props
  const geometry=useMemo(buildVentricle,[])
  const grain=useMemo(muscleTexture,[])
  useEffect(()=>()=>grain.dispose(),[grain])
  const amount=getFailureCycle(position).contraction*(variant==='healthy'?1:.34)
  const tissue=monochrome?'#8a8a8a':'#b68ba4'
  const dark=monochrome?'#383838':'#224451'
  const outer=monochrome?'#777777':'#795e7b'
  const landmarks=monochrome?'#d6d6d6':'#b5ebd8'
  return <group name={'failure-'+variant}>
    <mesh name="epicardium" geometry={geometry.shell}><meshStandardMaterial color={outer} side={DoubleSide} roughness={.52}/></mesh>
    <mesh name="ventriculus-sinister" geometry={geometry.interior} morphTargetInfluences={[amount]}>
      <meshStandardMaterial color={dark} side={DoubleSide} roughness={.7}/>
    </mesh>
    {geometry.ridges.map((geo,i)=><mesh key={i} name="trabecula-carnea" geometry={geo} morphTargetInfluences={[amount]}>
      <meshStandardMaterial color={monochrome?'#414141':'#2a4d58'} side={DoubleSide} roughness={.68}/>
    </mesh>)}
    <mesh name="ventricular-blood-pool" geometry={geometry.bloodSection} morphTargetInfluences={[amount]} renderOrder={2}>
      <meshPhysicalMaterial color={monochrome?'#b7b7b7':'#529398'} transparent opacity={.63} depthWrite={false}
        roughness={.27} clearcoat={.45} side={DoubleSide}/>
    </mesh>
    {[geometry.left,geometry.right].map((geo,i)=><mesh key={i} name={'myocardium-'+(i?'lateral':'septal')} geometry={geo} morphTargetInfluences={[amount]}>
      <meshStandardMaterial color={tissue} map={grain} side={DoubleSide} roughness={.86}/>
    </mesh>)}
    <group name="end-diastolic-contour">
      {geometry.reference.map((geo,i)=><mesh key={i} geometry={geo}><meshBasicMaterial color={landmarks} transparent opacity={.72}/></mesh>)}
    </group>
    {geometry.rim.map((geo,i)=><mesh key={i} name="epicardial-rim" geometry={geo}>
      <meshStandardMaterial color={outer} transparent opacity={.65} roughness={.32}/>
    </mesh>)}
    <group name="ventriculus-dexter-context">
      <mesh geometry={geometry.rvShell}><meshStandardMaterial color={outer} side={DoubleSide}/></mesh>
      <mesh geometry={geometry.rvLumen}><meshStandardMaterial color={monochrome?'#484848':'#3c4757'} side={DoubleSide}/></mesh>
      <mesh geometry={geometry.rvWall}><meshStandardMaterial color={tissue} map={grain} side={DoubleSide}/></mesh>
    </group>
    <BasalStructures {...props}/>
  </group>
}
