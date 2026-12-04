import { MathUtils } from 'three';
import { Leg, valveTarget } from './Leg';
import { Valve } from './Valve';

export type ModelView = 'sequence' | 'leg' | 'valve';
export interface VaricoseProps { diseased: boolean; phase: number; view?: ModelView }
export const anatomicalLabels = {
  saphena: 'Vena saphena magna (büyük safen toplardamarı)',
  valvula: 'Valvula venosa (toplardamar kapakçığı)',
  cutis: 'Cutis (deri)',
};
const valveScale = .12;
export function varicoseFraming(phase: number, view: ModelView = 'sequence') {
  const detail = view === 'leg' ? 0 : view === 'valve' ? 1 : MathUtils.smoothstep(phase, .075, .285);
  const target = valveTarget.map(v => v * detail) as [number, number, number];
  const height = Math.exp(MathUtils.lerp(Math.log(4.65), Math.log(valveScale * 3.15), detail));
  return { target, height, detail };
}

/** A common, reversible teaching timeline controls both specimens and both scales. */
export function VaricoseModel({ diseased, phase, view = 'sequence' }: VaricoseProps) {
  const { detail } = varicoseFraming(phase, view);
  const pump = MathUtils.clamp((phase - .25) / .75, 0, 1);
  return <group name="varicose">
    <group visible={detail < .74}><Leg diseased={diseased} phase={pump}/></group>
    <group name="valve-section" visible={detail >= .74} position={valveTarget} scale={valveScale}>
      <Valve diseased={diseased} phase={pump}/>
    </group>
  </group>;
}
