import { BufferGeometry, DoubleSide, MathUtils, Vector3 } from 'three';
import { Kidney } from './Kidney';
import { Collecting } from './Collecting';

export interface KidneyProps {
  diseased: boolean;
  phase: number;
  /** World z-coordinate of the coronal plane. Null follows the authored sequence. */
  depth?: number | null;
}
export const anatomicalLabels = {
  capsule: 'Capsula fibrosa renis (böbreğin fibröz kapsülü)',
  cortex: 'Cortex renalis (korteks)',
  medulla: 'Medulla renalis (medulla)',
  pelvis: 'Pelvis renalis (böbrek havuzcuğu)',
  cyst: 'Kist duvarı',
  parenchyma: 'Parenchyma renis (böbrek parankimi)',
};
export function kidneyState(phase:number) {
  const smooth = (from:number,to:number) => MathUtils.smoothstep(phase,from,to);
  const stage = smooth(.40,.74);
  const slice = 1.5 - 1.46*smooth(.15,.40) - .46*smooth(.75,.86) + .38*smooth(.88,.98);
  return { stage, slice };
}
export function kidneyFraming(phase:number) {
  const approach = MathUtils.smoothstep(phase,.15,.36);
  const target: [number,number,number] = [.53, -.03, 0];
  return {height:MathUtils.lerp(5.18,4.72,approach),target};
}
const planeOutline = new BufferGeometry().setFromPoints(
  [[-.28,-1.9],[2.18,-1.9],[2.18,1.9],[-.28,1.9]]
    .map(([x,y]) => new Vector3(x,y,0))
);

export function PolycysticKidneyModel({diseased,phase,depth}:KidneyProps) {
  const timeline=kidneyState(phase);
  const slice=depth ?? timeline.slice;
  const planeAlpha=MathUtils.smoothstep(phase,.10,.16)*(1-MathUtils.smoothstep(phase,.29,.39));
  return <group name="polycystic-kidney">
    <Kidney diseased={diseased} stage={timeline.stage} slice={slice}/>
    <Collecting diseased={diseased} stage={timeline.stage} slice={slice}/>
    {planeAlpha>0 && <group position={[0,0,slice+.006]} name="planum-coronale">
      <lineLoop geometry={planeOutline}><lineBasicMaterial color="#a4dccb" transparent opacity={.65*planeAlpha} depthWrite={false}/></lineLoop>
      <mesh position={[.95,0,0]}><planeGeometry args={[2.46,3.8]}/><meshBasicMaterial color="#8cc4bc" side={DoubleSide} transparent opacity={.045*planeAlpha} depthWrite={false}/></mesh>
    </group>}
  </group>;
}
