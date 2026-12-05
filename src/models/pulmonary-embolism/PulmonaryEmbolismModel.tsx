import { MathUtils } from 'three';
import { Thorax, target as segmentTarget } from './Thorax';
import { Segment } from './Segment';

export type ModelView = 'sequence' | 'thorax' | 'segment';
export interface PulmonaryEmbolismProps {
  diseased: boolean;
  phase: number;
  view?: ModelView;
}
export const anatomicalLabels = {
  rv: 'Ventriculus dexter (sağ karıncık)',
  trunk: 'Truncus pulmonalis (akciğer atardamarı gövdesi)',
  artery: 'Arteria pulmonalis segmentalis (segmental pulmoner arter)',
  bronchus: 'Bronchus segmentalis (segment bronşu)',
  capillaries: 'Rete capillare alveolare (alveoler kapiller ağ)',
};
const sectionScale = .24;
export function embolismFraming(phase: number, view: ModelView = 'sequence') {
  const detail = view === 'thorax' ? 0 : view === 'segment' ? 1 : MathUtils.smoothstep(phase, .28, .52);
  const target = segmentTarget.map(v => v * detail) as [number, number, number];
  const height = Math.exp(MathUtils.lerp(Math.log(4.6), Math.log(sectionScale * 3.85), detail));
  return { target, height, detail };
}
export function PulmonaryEmbolismModel({ diseased, phase, view = 'sequence' }: PulmonaryEmbolismProps) {
  const { detail } = embolismFraming(phase, view);
  return <group name="pulmonary-embolism">
    <group visible={detail < .74}><Thorax {...{ diseased, phase }}/></group>
    <group position={segmentTarget} visible={detail >= .74} scale={sectionScale}>
      <Segment {...{ diseased, phase }}/>
    </group>
  </group>;
}
